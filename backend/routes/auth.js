const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');

const router = express.Router();


// REGISTRAR UNA NUEVA CUENTA DE ESTUDIANTE
router.post('/registro', async (req, res) => {

    const {
        tipoDocumento,
        numeroDocumento,
        nombres,
        apellidos,
        correo,
        contrasena,
        confirmarContrasena
    } = req.body || {};

    // Limpiar los datos de texto
    const tipoDoc = String(tipoDocumento || '').trim();
    const documento = String(numeroDocumento || '').trim();
    const nombre = String(nombres || '').trim();
    const apellido = String(apellidos || '').trim();
    const email = String(correo || '').trim().toLowerCase();

    // Validar que los campos estén completos
    if (
        !tipoDoc ||
        !documento ||
        !nombre ||
        !apellido ||
        !email ||
        !contrasena ||
        !confirmarContrasena
    ) {
        return res.status(400).json({
            mensaje: 'Todos los campos son obligatorios.'
        });
    }

    // Validar tipo de documento
    const tiposPermitidos = ['TI', 'CC', 'CE', 'PPT', 'Otro'];

    if (!tiposPermitidos.includes(tipoDoc)) {
        return res.status(400).json({
            mensaje: 'El tipo de documento no es válido.'
        });
    }

    // Validar longitudes
    if (
        documento.length > 20 ||
        nombre.length > 100 ||
        apellido.length > 100 ||
        email.length > 100
    ) {
        return res.status(400).json({
            mensaje: 'Uno de los datos supera la longitud permitida.'
        });
    }

    // Validar correo electrónico
    const formatoCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!formatoCorreo.test(email)) {
        return res.status(400).json({
            mensaje: 'Ingresa un correo electrónico válido.'
        });
    }

    // Validar contraseña
    if (typeof contrasena !== 'string' || contrasena.length < 8) {
        return res.status(400).json({
            mensaje: 'La contraseña debe tener mínimo 8 caracteres.'
        });
    }

    if (Buffer.byteLength(contrasena, 'utf8') > 72) {
        return res.status(400).json({
            mensaje: 'La contraseña es demasiado larga.'
        });
    }

    if (contrasena !== confirmarContrasena) {
        return res.status(400).json({
            mensaje: 'Las contraseñas no coinciden.'
        });
    }

    let conexion;

    try {

        // Obtener conexión y comenzar transacción
        conexion = await db.getConnection();
        await conexion.beginTransaction();

        // Comprobar si ya existe el documento o el correo
        const [usuariosExistentes] = await conexion.execute(
            `SELECT id_usuario
             FROM usuario
             WHERE numero_documento = ? OR correo = ?
             LIMIT 1`,
            [documento, email]
        );

        if (usuariosExistentes.length > 0) {

            await conexion.rollback();

            return res.status(409).json({
                mensaje: 'El documento o el correo electrónico ya están registrados.'
            });
        }

        // Consultar el rol de estudiante
        const [roles] = await conexion.execute(
            `SELECT id_rol
             FROM rol
             WHERE nombre_rol = ?
             LIMIT 1`,
            ['Estudiante']
        );

        if (roles.length === 0) {

            await conexion.rollback();

            return res.status(500).json({
                mensaje: 'No se encontró el rol de estudiante en el sistema.'
            });
        }

        const idRolEstudiante = roles[0].id_rol;

        // Encriptar contraseña
        const contrasenaEncriptada = await bcrypt.hash(contrasena, 12);

        // Insertar usuario
        const [resultadoUsuario] = await conexion.execute(
            `INSERT INTO usuario
            (
                numero_documento,
                tipo_documento,
                nombres,
                apellidos,
                correo,
                contrasena,
                id_rol
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                documento,
                tipoDoc,
                nombre,
                apellido,
                email,
                contrasenaEncriptada,
                idRolEstudiante
            ]
        );

        const idUsuario = resultadoUsuario.insertId;

        // Crear el registro asociado del estudiante
        // Sus demás datos se completarán posteriormente
        const [resultadoEstudiante] = await conexion.execute(
            `INSERT INTO estudiante (id_usuario)
             VALUES (?)`,
            [idUsuario]
        );

        // Confirmar transacción
        await conexion.commit();

        return res.status(201).json({
            mensaje: '¡Tu cuenta fue creada correctamente! Ya puedes iniciar sesión.',
            id_usuario: idUsuario
        });

    } catch (error) {

        // Deshacer cambios si ocurre algún error
        if (conexion) {
            try {
                await conexion.rollback();
            } catch (errorRollback) {
                console.error('Error al deshacer la transacción:', errorRollback.message);
            }
        }

        console.error('Error al registrar usuario:', error.message);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                mensaje: 'El documento o el correo electrónico ya están registrados.'
            });
        }

        return res.status(500).json({
            mensaje: 'Ocurrió un error al crear la cuenta. Inténtalo nuevamente.'
        });

    } finally {

        if (conexion) {
            conexion.release();
        }

    }

});
// INICIAR SESIÓN
router.post('/login', async (req, res) => {

    try {

        const { correo, contrasena } = req.body || {};

        const email = String(correo || '').trim().toLowerCase();

        if (!email || !contrasena) {
            return res.status(400).json({
                mensaje: 'Debes ingresar tu correo y contraseña.'
            });
        }

        if (!process.env.JWT_SECRET) {
            return res.status(500).json({
                mensaje: 'No está configurada la clave de seguridad.'
            });
        }

        // Buscar al usuario y su rol
        const [usuarios] = await db.execute(
            `SELECT
                u.id_usuario,
                u.nombres,
                u.apellidos,
                u.correo,
                u.contrasena,
                u.id_rol,
                r.nombre_rol
             FROM usuario u
             INNER JOIN rol r ON u.id_rol = r.id_rol
             WHERE u.correo = ?
             LIMIT 1`,
            [email]
        );

        if (usuarios.length === 0) {
            return res.status(401).json({
                mensaje: 'El correo o la contraseña son incorrectos.'
            });
        }

        const usuario = usuarios[0];

        // Comparar contraseña con el hash almacenado
        const contrasenaValida = await bcrypt.compare(
            contrasena,
            usuario.contrasena
        );

        if (!contrasenaValida) {
            return res.status(401).json({
                mensaje: 'El correo o la contraseña son incorrectos.'
            });
        }

        // Crear token de sesión
        const token = jwt.sign(
            {
                id_usuario: usuario.id_usuario
            },
            process.env.JWT_SECRET,
            {
                expiresIn: '8h'
            }
        );

        // Guardar token en una cookie protegida
        res.cookie('sesion', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 8 * 60 * 60 * 1000,
            path: '/'
        });

        return res.json({
            mensaje: 'Inicio de sesión exitoso.',
            usuario: {
                id_usuario: usuario.id_usuario,
                nombres: usuario.nombres,
                apellidos: usuario.apellidos,
                correo: usuario.correo,
                id_rol: usuario.id_rol,
                rol: usuario.nombre_rol
            }
        });

    } catch (error) {

        console.error('Error al iniciar sesión:', error.message);

        return res.status(500).json({
            mensaje: 'Ocurrió un error al iniciar sesión.'
        });

    }

});


// CONSULTAR SESIÓN ACTUAL
router.get('/sesion', async (req, res) => {

    try {

        const token = req.cookies?.sesion;

        if (!token) {
            return res.status(401).json({
                mensaje: 'No hay una sesión activa.'
            });
        }

        const datosToken = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const [usuarios] = await db.execute(
            `SELECT
                u.id_usuario,
                u.nombres,
                u.apellidos,
                u.correo,
                u.id_rol,
                r.nombre_rol
             FROM usuario u
             INNER JOIN rol r ON u.id_rol = r.id_rol
             WHERE u.id_usuario = ?
             LIMIT 1`,
            [datosToken.id_usuario]
        );

        if (usuarios.length === 0) {
            return res.status(401).json({
                mensaje: 'El usuario ya no existe.'
            });
        }

        const usuario = usuarios[0];

        return res.json({
            usuario: {
                id_usuario: usuario.id_usuario,
                nombres: usuario.nombres,
                apellidos: usuario.apellidos,
                correo: usuario.correo,
                id_rol: usuario.id_rol,
                rol: usuario.nombre_rol
            }
        });

    } catch (error) {

        return res.status(401).json({
            mensaje: 'La sesión no es válida o ha expirado.'
        });

    }

});


// CERRAR SESIÓN
router.post('/logout', (req, res) => {

    res.clearCookie('sesion', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/'
    });

    return res.json({
        mensaje: 'Sesión cerrada correctamente.'
    });

});

// ============================================
// CONSULTAR TODOS LOS USUARIOS (SOLO ADMINISTRADOR)
// ============================================

router.get('/admin/usuarios', async (req, res) => {

    try {

        // Verificar la sesión
        const token = req.cookies?.sesion;

        if (!token) {
            return res.status(401).json({
                mensaje: 'Debes iniciar sesión.'
            });
        }

        const datosToken = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const idAdministrador = Number(datosToken.id_usuario);

        // Comprobar que el usuario sea administrador
        const [administradores] = await db.execute(
            `SELECT r.nombre_rol
             FROM usuario u
             INNER JOIN rol r ON u.id_rol = r.id_rol
             WHERE u.id_usuario = ?`,
            [idAdministrador]
        );

        if (
            administradores.length === 0 ||
            administradores[0].nombre_rol.toLowerCase() !== 'administrador'
        ) {
            return res.status(403).json({
                mensaje: 'No tienes permiso para consultar los usuarios.'
            });
        }

        // Consultar los usuarios registrados
        const [usuarios] = await db.execute(
            `SELECT
                u.id_usuario,
                u.tipo_documento,
                u.numero_documento,
                u.nombres,
                u.apellidos,
                u.correo,
                r.nombre_rol AS rol
             FROM usuario u
             INNER JOIN rol r ON u.id_rol = r.id_rol
             ORDER BY u.nombres ASC`
        );

        return res.json({
            usuarios
        });

    } catch (error) {

        if (
            error.name === 'JsonWebTokenError' ||
            error.name === 'TokenExpiredError'
        ) {
            return res.status(401).json({
                mensaje: 'La sesión no es válida o ha expirado.'
            });
        }

        console.error('Error al consultar usuarios:', error);

        return res.status(500).json({
            mensaje: 'No fue posible consultar los usuarios.'
        });

    }

});


// ============================================
// CAMBIAR EL ROL DE UN USUARIO (SOLO ADMINISTRADOR)
// ============================================

router.patch('/admin/usuarios/:id/rol', async (req, res) => {

    try {

        // Verificar la sesión
        const token = req.cookies?.sesion;

        if (!token) {
            return res.status(401).json({
                mensaje: 'Debes iniciar sesión.'
            });
        }

        const datosToken = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const idAdministrador = Number(datosToken.id_usuario);
        const idUsuario = Number(req.params.id);

        const nuevoRol = String(req.body?.rol || '')
            .trim()
            .toLowerCase();

        // Validar identificador
        if (!Number.isInteger(idUsuario) || idUsuario <= 0) {
            return res.status(400).json({
                mensaje: 'El identificador del usuario no es válido.'
            });
        }

        // Validar roles permitidos
        const rolesPermitidos = [
            'estudiante',
            'docente',
            'administrador'
        ];

        if (!rolesPermitidos.includes(nuevoRol)) {
            return res.status(400).json({
                mensaje: 'El rol seleccionado no es válido.'
            });
        }

        // Comprobar que quien realiza el cambio sea administrador
        const [administradores] = await db.execute(
            `SELECT r.nombre_rol
             FROM usuario u
             INNER JOIN rol r ON u.id_rol = r.id_rol
             WHERE u.id_usuario = ?`,
            [idAdministrador]
        );

        if (
            administradores.length === 0 ||
            administradores[0].nombre_rol.toLowerCase() !== 'administrador'
        ) {
            return res.status(403).json({
                mensaje: 'No tienes permiso para cambiar los roles.'
            });
        }

        // Evitar que el administrador cambie su propio rol
        if (idUsuario === idAdministrador) {
            return res.status(403).json({
                mensaje: 'No puedes modificar tu propio rol.'
            });
        }

        // Buscar el usuario que se desea modificar
        const [usuarios] = await db.execute(
            `SELECT
                u.id_usuario,
                r.nombre_rol
             FROM usuario u
             INNER JOIN rol r ON u.id_rol = r.id_rol
             WHERE u.id_usuario = ?
             LIMIT 1`,
            [idUsuario]
        );

        if (usuarios.length === 0) {
            return res.status(404).json({
                mensaje: 'No se encontró el usuario.'
            });
        }

        const rolActual = usuarios[0].nombre_rol.toLowerCase();

        // Evitar actualizaciones innecesarias
        if (rolActual === nuevoRol) {
            return res.json({
                mensaje: 'El usuario ya tiene asignado ese rol.',
                rol: usuarios[0].nombre_rol
            });
        }

        // Evitar que se elimine el último administrador
        if (
            rolActual === 'administrador' &&
            nuevoRol !== 'administrador'
        ) {

            const [cantidadAdministradores] = await db.execute(
                `SELECT COUNT(*) AS total
                 FROM usuario u
                 INNER JOIN rol r ON u.id_rol = r.id_rol
                 WHERE LOWER(r.nombre_rol) = 'administrador'`
            );

            if (Number(cantidadAdministradores[0].total) <= 1) {
                return res.status(409).json({
                    mensaje: 'No puedes quitar el rol del único administrador del sistema.'
                });
            }

        }

        // Buscar el identificador del nuevo rol
        const [roles] = await db.execute(
            `SELECT id_rol, nombre_rol
             FROM rol
             WHERE LOWER(nombre_rol) = ?
             LIMIT 1`,
            [nuevoRol]
        );

        if (roles.length === 0) {
            return res.status(404).json({
                mensaje: 'El rol seleccionado no existe en el sistema.'
            });
        }

        // Actualizar el rol del usuario
        await db.execute(
            `UPDATE usuario
             SET id_rol = ?
             WHERE id_usuario = ?`,
            [
                roles[0].id_rol,
                idUsuario
            ]
        );

        return res.json({
            mensaje: 'El rol del usuario se actualizó correctamente.',
            rol: roles[0].nombre_rol
        });

    } catch (error) {

        if (
            error.name === 'JsonWebTokenError' ||
            error.name === 'TokenExpiredError'
        ) {
            return res.status(401).json({
                mensaje: 'La sesión no es válida o ha expirado.'
            });
        }

        console.error('Error al cambiar el rol:', error);

        return res.status(500).json({
            mensaje: 'No fue posible actualizar el rol del usuario.'
        });

    }

});

module.exports = router;
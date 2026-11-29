const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');

const router = express.Router();

// Registrar una solicitud de prematrícula.
// REGISTRAR UNA PREMATRÍCULA PARA EL ESTUDIANTE AUTENTICADO
router.post('/prematriculas', async (req, res) => {

    const {
        fechaNacimiento,
        direccion,
        telefono,
        colegioAnterior,
        idSedeGrado,
        anioLectivo,
        acudiente
    } = req.body || {};


    // VERIFICAR LA SESIÓN
    const token = req.cookies?.sesion;

    if (!token) {
        return res.status(401).json({
            mensaje: 'Debes iniciar sesión para registrar una prematrícula.'
        });
    }

    let datosToken;

    try {
        datosToken = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
        return res.status(401).json({
            mensaje: 'La sesión no es válida o ha expirado.'
        });
    }

    const idUsuario = Number(datosToken.id_usuario);

    if (!Number.isInteger(idUsuario) || idUsuario <= 0) {
        return res.status(401).json({
            mensaje: 'No fue posible identificar al estudiante.'
        });
    }


    // ORGANIZAR LOS DATOS RECIBIDOS
    const fechaNacimientoTexto = String(fechaNacimiento || '').trim();
    const direccionTexto = String(direccion || '').trim();
    const telefonoTexto = String(telefono || '').trim();
    const colegioTexto = String(colegioAnterior || '').trim();

    const idCombinacion = Number(idSedeGrado);
    const anio = Number(anioLectivo);

    const datosAcudiente = {
        tipoDocumento: String(acudiente?.tipoDocumento || '').trim(),
        numeroDocumento: String(acudiente?.numeroDocumento || '').trim(),
        nombres: String(acudiente?.nombres || '').trim(),
        apellidos: String(acudiente?.apellidos || '').trim(),
        telefono: String(acudiente?.telefono || '').trim(),
        correo: String(acudiente?.correo || '').trim().toLowerCase(),
        parentesco: String(acudiente?.parentesco || '').trim()
    };


    // VALIDACIONES
    if (
        !fechaNacimientoTexto ||
        !direccionTexto ||
        !telefonoTexto ||
        !idSedeGrado ||
        !anioLectivo ||
        !acudiente
    ) {
        return res.status(400).json({
            mensaje: 'Debes completar todos los campos obligatorios.'
        });
    }

    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(fechaNacimientoTexto) ||
        !/^[0-9]{10}$/.test(telefonoTexto) ||
        !/^[0-9]{5,20}$/.test(datosAcudiente.numeroDocumento) ||
        !/^[0-9]{10}$/.test(datosAcudiente.telefono)
    ) {
        return res.status(400).json({
            mensaje: 'Revisa las fechas y los números de documento y teléfono.'
        });
    }

    if (
        !datosAcudiente.tipoDocumento ||
        !datosAcudiente.nombres ||
        !datosAcudiente.apellidos ||
        !datosAcudiente.parentesco
    ) {
        return res.status(400).json({
            mensaje: 'Debes completar los datos obligatorios del acudiente.'
        });
    }

    if (
        direccionTexto.length > 150 ||
        colegioTexto.length > 100
    ) {
        return res.status(400).json({
            mensaje: 'Uno de los datos supera la longitud permitida.'
        });
    }

    const fecha = new Date(`${fechaNacimientoTexto}T00:00:00`);
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    if (
        Number.isNaN(fecha.getTime()) ||
        fecha.toISOString().slice(0, 10) !== fechaNacimientoTexto ||
        fecha > hoy
    ) {
        return res.status(400).json({
            mensaje: 'La fecha de nacimiento no es válida.'
        });
    }

    const anioActual = new Date().getFullYear();

    if (
        !Number.isInteger(idCombinacion) ||
        idCombinacion <= 0 ||
        !Number.isInteger(anio) ||
        anio < anioActual ||
        anio > anioActual + 5
    ) {
        return res.status(400).json({
            mensaje: 'La sede, el grado o el año lectivo seleccionado no son válidos.'
        });
    }


    let conexion;

    try {

        conexion = await db.getConnection();

        await conexion.beginTransaction();


        // BUSCAR EL ESTUDIANTE DE LA SESIÓN ACTUAL
        const [estudiantes] = await conexion.execute(
            `SELECT id_estudiante
             FROM estudiante
             WHERE id_usuario = ?
             LIMIT 1`,
            [idUsuario]
        );

        if (estudiantes.length === 0) {

            await conexion.rollback();

            return res.status(404).json({
                mensaje: 'No se encontró el registro del estudiante asociado a tu cuenta.'
            });
        }

        const idEstudiante = estudiantes[0].id_estudiante;


        // COMPROBAR LA DISPONIBILIDAD DE SEDE Y GRADO
        const [combinaciones] = await conexion.execute(
            `SELECT id_sede_grado
             FROM sede_grado
             WHERE id_sede_grado = ?`,
            [idCombinacion]
        );

        if (combinaciones.length === 0) {

            await conexion.rollback();

            return res.status(400).json({
                mensaje: 'El grado no está disponible en la sede seleccionada.'
            });
        }


        // EVITAR DOS PREMATRÍCULAS PARA EL MISMO AÑO
        const [solicitudesExistentes] = await conexion.execute(
            `SELECT id_prematricula
             FROM prematricula
             WHERE id_estudiante = ?
             AND anio_lectivo = ?
             LIMIT 1`,
            [idEstudiante, anio]
        );

        if (solicitudesExistentes.length > 0) {

            await conexion.rollback();

            return res.status(409).json({
                mensaje: 'Ya tienes una prematrícula registrada para ese año lectivo.'
            });
        }


        // ACTUALIZAR LOS DATOS DEL ESTUDIANTE EXISTENTE
        await conexion.execute(
            `UPDATE estudiante
             SET fecha_nacimiento = ?,
                 direccion = ?,
                 telefono = ?,
                 colegio_anterior = ?
             WHERE id_estudiante = ?`,
            [
                fechaNacimientoTexto,
                direccionTexto,
                telefonoTexto,
                colegioTexto || null,
                idEstudiante
            ]
        );


        // BUSCAR SI EL ACUDIENTE YA EXISTE
        const [acudientesExistentes] = await conexion.execute(
            `SELECT id_acudiente
             FROM acudiente
             WHERE numero_documento = ?
             LIMIT 1`,
            [datosAcudiente.numeroDocumento]
        );

        let idAcudiente;

        if (acudientesExistentes.length > 0) {

            idAcudiente = acudientesExistentes[0].id_acudiente;

        } else {

            // REGISTRAR UN NUEVO ACUDIENTE
            const [nuevoAcudiente] = await conexion.execute(
                `INSERT INTO acudiente
                (
                    numero_documento,
                    tipo_documento,
                    nombres,
                    apellidos,
                    telefono,
                    correo
                )
                VALUES (?, ?, ?, ?, ?, ?)`,
                [
                    datosAcudiente.numeroDocumento,
                    datosAcudiente.tipoDocumento,
                    datosAcudiente.nombres,
                    datosAcudiente.apellidos,
                    datosAcudiente.telefono,
                    datosAcudiente.correo || null
                ]
            );

            idAcudiente = nuevoAcudiente.insertId;

        }


        // COMPROBAR LA RELACIÓN ENTRE ESTUDIANTE Y ACUDIENTE
        const [relaciones] = await conexion.execute(
            `SELECT id_estudiante
             FROM estudiante_acudiente
             WHERE id_estudiante = ?
             AND id_acudiente = ?
             LIMIT 1`,
            [idEstudiante, idAcudiente]
        );

        if (relaciones.length > 0) {

            await conexion.execute(
                `UPDATE estudiante_acudiente
                 SET parentesco = ?,
                     es_contacto_principal = 1
                 WHERE id_estudiante = ?
                 AND id_acudiente = ?`,
                [
                    datosAcudiente.parentesco,
                    idEstudiante,
                    idAcudiente
                ]
            );

        } else {

            await conexion.execute(
                `INSERT INTO estudiante_acudiente
                (
                    id_estudiante,
                    id_acudiente,
                    parentesco,
                    es_contacto_principal
                )
                VALUES (?, ?, ?, 1)`,
                [
                    idEstudiante,
                    idAcudiente,
                    datosAcudiente.parentesco
                ]
            );

        }


        // REGISTRAR LA PREMATRÍCULA
        const [nuevaPrematricula] = await conexion.execute(
            `INSERT INTO prematricula
            (
                fecha,
                anio_lectivo,
                estado,
                id_sede_grado,
                id_estudiante
            )
            VALUES (CURDATE(), ?, 'Pendiente', ?, ?)`,
            [
                anio,
                idCombinacion,
                idEstudiante
            ]
        );


        // CREAR UNA NOTIFICACIÓN
        await conexion.execute(
            `INSERT INTO notificacion
            (mensaje, estado, id_prematricula)
            VALUES (?, 'No leída', ?)`,
            [
                'Tu solicitud de pre-matrícula fue recibida y está pendiente de revisión.',
                nuevaPrematricula.insertId
            ]
        );


        // CONFIRMAR TODAS LAS OPERACIONES
        await conexion.commit();

        return res.status(201).json({
            mensaje: 'Tu solicitud de pre-matrícula fue registrada correctamente.',
            idPrematricula: nuevaPrematricula.insertId
        });


    } catch (error) {

        if (conexion) {
            try {
                await conexion.rollback();
            } catch (errorRollback) {
                console.error('Error al deshacer la transacción:', errorRollback);
            }
        }

        console.error('Error al registrar la prematrícula:', error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                mensaje: 'Ya existe una solicitud registrada para ese año lectivo.'
            });
        }

        return res.status(500).json({
            mensaje: 'Ocurrió un error al registrar la solicitud.'
        });

    } finally {

        if (conexion) {
            conexion.release();
        }

    }

});

// CONSULTAR LAS PREMATRÍCULAS DEL ESTUDIANTE
router.get('/prematriculas/mis-solicitudes', async (req, res) => {

    try {

        // Obtener el token de la sesión
        const token = req.cookies?.sesion;

        if (!token) {
            return res.status(401).json({
                mensaje: 'Debes iniciar sesión para consultar tus solicitudes.'
            });
        }

        // Verificar la sesión del usuario
        const datosToken = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const idUsuario = Number(datosToken.id_usuario);

        // Buscar las prematrículas del estudiante
        const [solicitudes] = await db.execute(
    `SELECT
        p.id_prematricula,
        p.fecha,
        p.anio_lectivo,
        p.estado,
        i.nombre_institucion AS institucion,
        s.nombre_sede AS sede,
        g.nombre_grado AS grado
     FROM prematricula p
     INNER JOIN estudiante e
        ON p.id_estudiante = e.id_estudiante
     INNER JOIN sede_grado sg
        ON p.id_sede_grado = sg.id_sede_grado
     INNER JOIN sede s
        ON sg.id_sede = s.id_sede
     INNER JOIN institucion i
        ON s.id_institucion = i.id_institucion
     INNER JOIN grado g
        ON sg.id_grado = g.id_grado
     WHERE e.id_usuario = ?
     ORDER BY p.fecha DESC, p.id_prematricula DESC`,
    [idUsuario]
);

        return res.json({
            solicitudes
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

        console.error('Error al consultar las prematrículas:', error);

        return res.status(500).json({
            mensaje: 'No fue posible consultar tus solicitudes.'
        });

    }

});

// CONSULTAR TODAS LAS PREMATRÍCULAS (SOLO ADMINISTRADOR)
router.get('/admin/prematriculas', async (req, res) => {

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

        const idUsuario = Number(datosToken.id_usuario);

        // Comprobar que el usuario tenga el rol de administrador
        const [usuarios] = await db.execute(
            `SELECT r.nombre_rol
             FROM usuario u
             INNER JOIN rol r ON u.id_rol = r.id_rol
             WHERE u.id_usuario = ?`,
            [idUsuario]
        );

        if (
            usuarios.length === 0 ||
            usuarios[0].nombre_rol.toLowerCase() !== 'administrador'
        ) {
            return res.status(403).json({
                mensaje: 'No tienes permiso para consultar estas solicitudes.'
            });
        }

        // Consultar todas las solicitudes registradas
        const [solicitudes] = await db.execute(
            `SELECT
                p.id_prematricula,
                p.fecha,
                p.anio_lectivo,
                p.estado,
                u.nombres,
                u.apellidos,
                u.numero_documento,
                u.correo,
                i.nombre_institucion AS institucion,
                s.nombre_sede AS sede,
                g.nombre_grado AS grado

             FROM prematricula p

             INNER JOIN estudiante e
                ON p.id_estudiante = e.id_estudiante

             INNER JOIN usuario u
                ON e.id_usuario = u.id_usuario

             INNER JOIN sede_grado sg
                ON p.id_sede_grado = sg.id_sede_grado

             INNER JOIN sede s
                ON sg.id_sede = s.id_sede

             INNER JOIN institucion i
                ON s.id_institucion = i.id_institucion

             INNER JOIN grado g
                ON sg.id_grado = g.id_grado

             ORDER BY p.fecha DESC, p.id_prematricula DESC`
        );

        return res.json({
            solicitudes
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

        console.error(
            'Error al consultar las solicitudes del administrador:',
            error
        );

        return res.status(500).json({
            mensaje: 'No fue posible consultar las solicitudes.'
        });

    }

});

// ACTUALIZAR EL ESTADO DE UNA PREMATRÍCULA (SOLO ADMINISTRADOR)
router.patch('/admin/prematriculas/:id/estado', async (req, res) => {

    try {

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

        const idUsuario = Number(datosToken.id_usuario);
        const idPrematricula = Number(req.params.id);
        const estado = String(req.body?.estado || '').trim();

        // Validar el identificador
        if (!Number.isInteger(idPrematricula) || idPrematricula <= 0) {
            return res.status(400).json({
                mensaje: 'El identificador de la solicitud no es válido.'
            });
        }

        // Validar los estados permitidos
        const estadosPermitidos = [
            'Pendiente',
            'Aprobada',
            'Rechazada'
        ];

        if (!estadosPermitidos.includes(estado)) {
            return res.status(400).json({
                mensaje: 'El estado seleccionado no es válido.'
            });
        }

        // Verificar el rol del usuario
        const [usuarios] = await db.execute(
            `SELECT r.nombre_rol
             FROM usuario u
             INNER JOIN rol r ON u.id_rol = r.id_rol
             WHERE u.id_usuario = ?`,
            [idUsuario]
        );

        if (
            usuarios.length === 0 ||
            usuarios[0].nombre_rol.toLowerCase() !== 'administrador'
        ) {
            return res.status(403).json({
                mensaje: 'No tienes permiso para modificar solicitudes.'
            });
        }

        // Comprobar que la prematrícula existe
        const [prematriculas] = await db.execute(
            `SELECT estado
             FROM prematricula
             WHERE id_prematricula = ?`,
            [idPrematricula]
        );

        if (prematriculas.length === 0) {
            return res.status(404).json({
                mensaje: 'No se encontró la solicitud.'
            });
        }

        // Evitar generar notificaciones si el estado no cambió
        const estadoAnterior = String(prematriculas[0].estado).trim();

        if (estadoAnterior === estado) {
            return res.json({
                mensaje: 'La solicitud ya se encontraba en ese estado.',
                estado
            });
        }

        // Actualizar el estado de la prematrícula
        await db.execute(
            `UPDATE prematricula
             SET estado = ?
             WHERE id_prematricula = ?`,
            [estado, idPrematricula]
        );

        // Crear el mensaje según el nuevo estado
        const mensajes = {
            Aprobada: '¡Buenas noticias! Tu solicitud de prematrícula ha sido aprobada.',
            Rechazada: 'Tu solicitud de prematrícula ha sido rechazada. Consulta con la institución para obtener más información.',
            Pendiente: 'El estado de tu solicitud de prematrícula ha cambiado a Pendiente.'
        };

        const mensaje = mensajes[estado];

        // Registrar automáticamente la notificación
        await db.execute(
            `INSERT INTO notificacion
             (mensaje, estado, id_prematricula)
             VALUES (?, ?, ?)`,
            [mensaje, 'No leída', idPrematricula]
        );

        return res.json({
            mensaje: 'El estado se actualizó y se creó una notificación para el estudiante.',
            estado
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

        console.error('Error al actualizar el estado:', error);

        return res.status(500).json({
            mensaje: 'No fue posible actualizar el estado de la solicitud.'
        });

    }

});

// CONSULTAR PREMATRÍCULAS (SOLO DOCENTE)
router.get('/docente/prematriculas', async (req, res) => {

    try {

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

        const idUsuario = Number(datosToken.id_usuario);

        // Verificar que sea docente
        const [usuarios] = await db.execute(
            `SELECT r.nombre_rol
             FROM usuario u
             INNER JOIN rol r ON u.id_rol = r.id_rol
             WHERE u.id_usuario = ?`,
            [idUsuario]
        );

        if (
            usuarios.length === 0 ||
            usuarios[0].nombre_rol.toLowerCase() !== 'docente'
        ) {
            return res.status(403).json({
                mensaje: 'No tienes permiso para consultar estas solicitudes.'
            });
        }

        // Consultar las solicitudes
        const [solicitudes] = await db.execute(
            `SELECT
                p.id_prematricula,
                p.fecha,
                p.anio_lectivo,
                p.estado,
                u.nombres,
                u.apellidos,
                u.numero_documento,
                i.nombre_institucion AS institucion,
                s.nombre_sede AS sede,
                g.nombre_grado AS grado
             FROM prematricula p
             INNER JOIN estudiante e
                ON p.id_estudiante = e.id_estudiante
             INNER JOIN usuario u
                ON e.id_usuario = u.id_usuario
             INNER JOIN sede_grado sg
                ON p.id_sede_grado = sg.id_sede_grado
             INNER JOIN sede s
                ON sg.id_sede = s.id_sede
             INNER JOIN institucion i
                ON s.id_institucion = i.id_institucion
             INNER JOIN grado g
                ON sg.id_grado = g.id_grado
             ORDER BY p.fecha DESC, p.id_prematricula DESC`
        );

        return res.json({ solicitudes });

    } catch (error) {

        if (
            error.name === 'JsonWebTokenError' ||
            error.name === 'TokenExpiredError'
        ) {
            return res.status(401).json({
                mensaje: 'La sesión no es válida o ha expirado.'
            });
        }

        console.error('Error al consultar solicitudes del docente:', error);

        return res.status(500).json({
            mensaje: 'No fue posible consultar las solicitudes.'
        });

    }

});

// CONSULTAR NOTIFICACIONES DEL ESTUDIANTE
router.get('/notificaciones/mis-notificaciones', async (req, res) => {

    try {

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

        const idUsuario = Number(datosToken.id_usuario);

        // Consultar únicamente las notificaciones del estudiante conectado
        const [notificaciones] = await db.execute(
            `SELECT
                n.id_notificacion,
                n.mensaje,
                n.fecha,
                n.estado,
                p.id_prematricula,
                p.anio_lectivo
             FROM notificacion n
             INNER JOIN prematricula p
                ON n.id_prematricula = p.id_prematricula
             INNER JOIN estudiante e
                ON p.id_estudiante = e.id_estudiante
             WHERE e.id_usuario = ?
             ORDER BY n.fecha DESC, n.id_notificacion DESC`,
            [idUsuario]
        );

        return res.json({
            notificaciones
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

        console.error('Error al consultar notificaciones:', error);

        return res.status(500).json({
            mensaje: 'No fue posible consultar las notificaciones.'
        });

    }

});

// MARCAR UNA NOTIFICACIÓN COMO LEÍDA
router.patch('/notificaciones/:id/leer', async (req, res) => {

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

        const idUsuario = Number(datosToken.id_usuario);
        const idNotificacion = Number(req.params.id);

        // Validar el identificador
        if (
            !Number.isInteger(idNotificacion) ||
            idNotificacion <= 0
        ) {
            return res.status(400).json({
                mensaje: 'El identificador de la notificación no es válido.'
            });
        }

        // Comprobar que la notificación pertenece al estudiante conectado
        const [notificaciones] = await db.execute(
            `SELECT n.id_notificacion
             FROM notificacion n
             INNER JOIN prematricula p
                ON n.id_prematricula = p.id_prematricula
             INNER JOIN estudiante e
                ON p.id_estudiante = e.id_estudiante
             WHERE n.id_notificacion = ?
             AND e.id_usuario = ?
             LIMIT 1`,
            [idNotificacion, idUsuario]
        );

        if (notificaciones.length === 0) {
            return res.status(404).json({
                mensaje: 'No se encontró la notificación.'
            });
        }

        // Actualizar el estado
        await db.execute(
            `UPDATE notificacion
             SET estado = 'Leída'
             WHERE id_notificacion = ?`,
            [idNotificacion]
        );

        return res.json({
            mensaje: 'La notificación se marcó como leída correctamente.'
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

        console.error('Error al marcar la notificación:', error);

        return res.status(500).json({
            mensaje: 'No fue posible marcar la notificación como leída.'
        });

    }

});

module.exports = router;
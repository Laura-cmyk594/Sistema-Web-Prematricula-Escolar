const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const db = require('../db');

const router = express.Router();

// CARPETA DONDE SE GUARDARÁN LOS DOCUMENTOS
const directorioDocumentos = path.join(
    __dirname,
    '..',
    'uploads',
    'documentos'
);

// Crear la carpeta automáticamente si no existe
fs.mkdirSync(directorioDocumentos, {
    recursive: true
});


// CONFIGURAR EL ALMACENAMIENTO
const almacenamiento = multer.diskStorage({

    destination: (req, file, callback) => {

        callback(null, directorioDocumentos);

    },

    filename: (req, file, callback) => {

        const extension = path.extname(file.originalname).toLowerCase();

        const nombreSeguro =
            crypto.randomBytes(16).toString('hex') + extension;

        callback(null, nombreSeguro);

    }

});


// VALIDAR LOS TIPOS DE ARCHIVO
const tiposPermitidos = {
    '.pdf': 'application/pdf',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png'
};

const subirArchivos = multer({

    storage: almacenamiento,

    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 10
    },

    fileFilter: (req, file, callback) => {

        const extension = path.extname(
            file.originalname
        ).toLowerCase();

        const tipoEsperado = tiposPermitidos[extension];

        if (
            !tipoEsperado ||
            file.mimetype !== tipoEsperado
        ) {
            return callback(
                new Error('Solo se permiten documentos PDF e imágenes JPG, JPEG o PNG.')
            );
        }

        callback(null, true);

    }

});


// VERIFICAR LA SESIÓN DEL USUARIO
const verificarSesion = (req, res, next) => {

    const token = req.cookies?.sesion;

    if (!token) {
        return res.status(401).json({
            mensaje: 'Debes iniciar sesión.'
        });
    }

    try {

        const datosToken = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.idUsuario = Number(datosToken.id_usuario);

        next();

    } catch (error) {

        return res.status(401).json({
            mensaje: 'La sesión no es válida o ha expirado.'
        });

    }

};

// ============================================
// VERIFICAR QUE EL USUARIO SEA ADMINISTRADOR
// ============================================

const verificarAdministrador = async (req, res, next) => {

    try {

        const [usuarios] = await db.execute(
            `SELECT r.nombre_rol
             FROM usuario u
             INNER JOIN rol r ON u.id_rol = r.id_rol
             WHERE u.id_usuario = ?
             LIMIT 1`,
            [req.idUsuario]
        );

        if (
            usuarios.length === 0 ||
            usuarios[0].nombre_rol.toLowerCase() !== 'administrador'
        ) {
            return res.status(403).json({
                mensaje: 'No tienes permiso para gestionar documentos.'
            });
        }

        next();

    } catch (error) {

        console.error('Error al verificar administrador:', error);

        return res.status(500).json({
            mensaje: 'No fue posible verificar los permisos.'
        });

    }

};

// VERIFICAR QUE LA PREMATRÍCULA PERTENEZCA AL ESTUDIANTE
const verificarPropiedadPrematricula = async (req, res, next) => {

    try {

        const idPrematricula = Number(req.params.id);

        if (
            !Number.isInteger(idPrematricula) ||
            idPrematricula <= 0
        ) {
            return res.status(400).json({
                mensaje: 'El identificador de la prematrícula no es válido.'
            });
        }

        const [solicitudes] = await db.execute(
            `SELECT p.id_prematricula
             FROM prematricula p
             INNER JOIN estudiante e
                ON p.id_estudiante = e.id_estudiante
             INNER JOIN usuario u
                ON e.id_usuario = u.id_usuario
             INNER JOIN rol r
                ON u.id_rol = r.id_rol
             WHERE p.id_prematricula = ?
             AND e.id_usuario = ?
             AND LOWER(r.nombre_rol) = 'estudiante'
             LIMIT 1`,
            [
                idPrematricula,
                req.idUsuario
            ]
        );

        if (solicitudes.length === 0) {
            return res.status(404).json({
                mensaje: 'No se encontró una prematrícula asociada a tu cuenta.'
            });
        }

        req.idPrematricula = idPrematricula;

        next();

    } catch (error) {

        console.error(
            'Error al verificar la prematrícula:',
            error
        );

        return res.status(500).json({
            mensaje: 'No fue posible verificar la solicitud.'
        });

    }

};


// ============================================
// SUBIR DOCUMENTOS DE UNA PREMATRÍCULA
// ============================================

router.post(
    '/prematriculas/:id/documentos',
    verificarSesion,
    verificarPropiedadPrematricula,
    subirArchivos.array('documentos', 10),
    async (req, res) => {

        let conexion;

        try {

           const archivos = req.files || [];

// Documentos obligatorios del proceso de prematrícula
const documentosPermitidos = [
    'Documento de identidad del estudiante',
    'Documento de identidad del acudiente',
    'Certificado de estudios o último boletín',
    'Certificado de afiliación a salud (EPS)',
    'Fotografía reciente del estudiante'
];

// Obtener los nombres de las categorías recibidas
const nombresRecibidos = archivos.map(
    archivo => path.parse(archivo.originalname).name.trim()
);

// Comprobar que estén los cinco documentos y que no haya duplicados
const documentosCompletos =
    archivos.length === documentosPermitidos.length &&
    new Set(nombresRecibidos).size === documentosPermitidos.length &&
    documentosPermitidos.every(
        nombre => nombresRecibidos.includes(nombre)
    );

// Si falta alguno o hay documentos incorrectos, eliminar los archivos temporales
if (!documentosCompletos) {

    for (const archivo of archivos) {
        try {
            await fs.promises.unlink(archivo.path);
        } catch (error) {
            console.error('No se pudo eliminar un archivo:', error);
        }
    }

    return res.status(400).json({
        mensaje: 'Debes adjuntar los cinco documentos requeridos, cada uno en su espacio correspondiente.'
    });

}

            conexion = await db.getConnection();

            await conexion.beginTransaction();

            const documentosRegistrados = [];

            for (const archivo of archivos) {

                // Conservar el nombre original como referencia
                const nombreDocumento = path.basename(
                    archivo.originalname
                ).slice(0, 100);

                // Guardar la ruta relativa del archivo
                const rutaArchivo = path.posix.join(
                    'uploads',
                    'documentos',
                    archivo.filename
                );

                // Registrar el documento en MySQL
                const [resultado] = await conexion.execute(
                    `INSERT INTO documento
                    (
                        nombre_documento,
                        ruta_archivo,
                        fecha_carga,
                        id_prematricula
                    )
                    VALUES (?, ?, CURDATE(), ?)`,
                    [
                        nombreDocumento,
                        rutaArchivo,
                        req.idPrematricula
                    ]
                );

                documentosRegistrados.push({
                    id_documento: resultado.insertId,
                    nombre_documento: nombreDocumento
                });

            }

            await conexion.commit();

            return res.status(201).json({
                mensaje: 'Los documentos se cargaron correctamente.',
                documentos: documentosRegistrados
            });

        } catch (error) {

            if (conexion) {
                try {
                    await conexion.rollback();
                } catch (errorRollback) {
                    console.error(
                        'Error al deshacer la transacción:',
                        errorRollback
                    );
                }
            }

            // Eliminar los archivos si no fue posible guardarlos en MySQL
            for (const archivo of req.files || []) {
                try {
                    await fs.promises.unlink(archivo.path);
                } catch (errorArchivo) {
                    console.error(
                        'No fue posible eliminar un archivo:',
                        errorArchivo
                    );
                }
            }

            console.error('Error al cargar documentos:', error);

            return res.status(500).json({
                mensaje: 'No fue posible guardar los documentos.'
            });

        } finally {

            if (conexion) {
                conexion.release();
            }

        }

    }
);

// ============================================
// CONSULTAR TODOS LOS DOCUMENTOS (ADMINISTRADOR)
// ============================================

router.get(
    '/admin/documentos',
    verificarSesion,
    verificarAdministrador,
    async (req, res) => {

        try {

            const [documentos] = await db.execute(
                `SELECT
                    d.id_documento,
                    d.nombre_documento,
                    d.fecha_carga,
                    d.estado,
                    d.observacion,
                    p.id_prematricula,
                    p.anio_lectivo,
                    u.nombres,
                    u.apellidos,
                    u.numero_documento
                 FROM documento d
                 INNER JOIN prematricula p
                    ON d.id_prematricula = p.id_prematricula
                 INNER JOIN estudiante e
                    ON p.id_estudiante = e.id_estudiante
                 INNER JOIN usuario u
                    ON e.id_usuario = u.id_usuario
                 ORDER BY d.fecha_carga DESC, d.id_documento DESC`
            );

            return res.json({
                documentos
            });

        } catch (error) {

            console.error('Error al consultar documentos:', error);

            return res.status(500).json({
                mensaje: 'No fue posible consultar los documentos.'
            });

        }

    }
);


// ============================================
// ABRIR UN DOCUMENTO (ADMINISTRADOR)
// ============================================

router.get(
    '/admin/documentos/:id/archivo',
    verificarSesion,
    verificarAdministrador,
    async (req, res) => {

        try {

            const idDocumento = Number(req.params.id);

            if (!Number.isInteger(idDocumento) || idDocumento <= 0) {
                return res.status(400).json({
                    mensaje: 'El identificador del documento no es válido.'
                });
            }

            const [documentos] = await db.execute(
                `SELECT ruta_archivo
                 FROM documento
                 WHERE id_documento = ?
                 LIMIT 1`,
                [idDocumento]
            );

            if (documentos.length === 0) {
                return res.status(404).json({
                    mensaje: 'No se encontró el documento.'
                });
            }

            const nombreArchivo = path.basename(
                documentos[0].ruta_archivo
            );

            const rutaSegura = path.resolve(
                directorioDocumentos,
                nombreArchivo
            );

            if (!rutaSegura.startsWith(directorioDocumentos + path.sep)) {
                return res.status(403).json({
                    mensaje: 'No tienes permiso para acceder a este archivo.'
                });
            }

            return res.sendFile(
                rutaSegura,
                {
                    headers: {
                        'Content-Disposition': 'inline'
                    }
                },
                (error) => {

                    if (error && !res.headersSent) {
                        console.error('Error al abrir documento:', error);

                        res.status(404).json({
                            mensaje: 'El archivo no está disponible en el servidor.'
                        });
                    }

                }
            );

        } catch (error) {

            console.error('Error al abrir documento:', error);

            return res.status(500).json({
                mensaje: 'No fue posible abrir el documento.'
            });

        }

    }
);


// ============================================
// APROBAR O RECHAZAR UN DOCUMENTO (ADMINISTRADOR)
// ============================================

router.patch(
    '/admin/documentos/:id/estado',
    verificarSesion,
    verificarAdministrador,
    async (req, res) => {

        let conexion;

        try {

            const idDocumento = Number(req.params.id);

            const estado = String(req.body?.estado || '').trim();

            const observacion = String(
                req.body?.observacion || ''
            ).trim();

            // Validar identificador
            if (!Number.isInteger(idDocumento) || idDocumento <= 0) {
                return res.status(400).json({
                    mensaje: 'El identificador del documento no es válido.'
                });
            }

            // Validar estados permitidos
            const estadosPermitidos = [
                'Pendiente',
                'Aprobado',
                'Rechazado'
            ];

            if (!estadosPermitidos.includes(estado)) {
                return res.status(400).json({
                    mensaje: 'El estado seleccionado no es válido.'
                });
            }

            // Validar observación
            if (observacion.length > 255) {
                return res.status(400).json({
                    mensaje: 'La observación no puede superar los 255 caracteres.'
                });
            }

            if (estado === 'Rechazado' && !observacion) {
                return res.status(400).json({
                    mensaje: 'Debes indicar el motivo del rechazo.'
                });
            }

            conexion = await db.getConnection();

            await conexion.beginTransaction();

            // Buscar el documento y su prematrícula
            const [documentos] = await conexion.execute(
                `SELECT
                    id_documento,
                    nombre_documento,
                    id_prematricula,
                    estado
                 FROM documento
                 WHERE id_documento = ?
                 LIMIT 1
                 FOR UPDATE`,
                [idDocumento]
            );

            if (documentos.length === 0) {

                await conexion.rollback();

                return res.status(404).json({
                    mensaje: 'No se encontró el documento.'
                });
            }

            const documentoActual = documentos[0];

            const estadoAnterior = String(
                documentoActual.estado || ''
            ).trim();

            // Actualizar el documento
            await conexion.execute(
                `UPDATE documento
                 SET estado = ?,
                     observacion = ?
                 WHERE id_documento = ?`,
                [
                    estado,
                    observacion || null,
                    idDocumento
                ]
            );

            // Generar notificación cuando cambie a aprobado o rechazado
            if (
                estadoAnterior !== estado &&
                ['Aprobado', 'Rechazado'].includes(estado)
            ) {

                let mensaje;

                if (estado === 'Aprobado') {

                    mensaje =
                        `Tu documento "${documentoActual.nombre_documento}" fue aprobado.`;

                } else {

                    mensaje =
                        `Tu documento "${documentoActual.nombre_documento}" fue rechazado. Consulta el motivo en Mis documentos.`;

                }

                await conexion.execute(
                    `INSERT INTO notificacion
                    (mensaje, estado, id_prematricula)
                    VALUES (?, 'No leída', ?)`,
                    [
                        mensaje,
                        documentoActual.id_prematricula
                    ]
                );

            }

            // Confirmar la actualización y la notificación
            await conexion.commit();

            return res.json({
                mensaje: estadoAnterior === estado
                    ? 'El documento ya tenía ese estado.'
                    : 'El documento se actualizó y se notificó al estudiante.',
                estado,
                observacion
            });

        } catch (error) {

            if (conexion) {
                try {
                    await conexion.rollback();
                } catch (errorRollback) {
                    console.error('Error al deshacer la transacción:', errorRollback);
                }
            }

            console.error('Error al actualizar documento:', error);

            return res.status(500).json({
                mensaje: 'No fue posible actualizar el documento.'
            });

        } finally {

            if (conexion) {
                conexion.release();
            }

        }

    }
);

// ============================================
// CONSULTAR DOCUMENTOS DEL ESTUDIANTE
// ============================================

router.get(
    '/prematriculas/mis-documentos',
    verificarSesion,
    async (req, res) => {

        try {

            // Comprobar que sea estudiante
            const [usuarios] = await db.execute(
                `SELECT r.nombre_rol
                 FROM usuario u
                 INNER JOIN rol r ON u.id_rol = r.id_rol
                 WHERE u.id_usuario = ?
                 LIMIT 1`,
                [req.idUsuario]
            );

            if (
                usuarios.length === 0 ||
                usuarios[0].nombre_rol.toLowerCase() !== 'estudiante'
            ) {
                return res.status(403).json({
                    mensaje: 'Esta consulta está disponible únicamente para estudiantes.'
                });
            }

            // Consultar los documentos del estudiante autenticado
            const [documentos] = await db.execute(
                `SELECT
                    d.id_documento,
                    d.nombre_documento,
                    d.fecha_carga,
                    d.estado,
                    d.observacion,
                    p.id_prematricula,
                    p.anio_lectivo
                 FROM documento d
                 INNER JOIN prematricula p
                    ON d.id_prematricula = p.id_prematricula
                 INNER JOIN estudiante e
                    ON p.id_estudiante = e.id_estudiante
                 WHERE e.id_usuario = ?
                 ORDER BY d.fecha_carga DESC, d.id_documento DESC`,
                [req.idUsuario]
            );

            return res.json({
                documentos
            });

        } catch (error) {

            console.error(
                'Error al consultar documentos del estudiante:',
                error
            );

            return res.status(500).json({
                mensaje: 'No fue posible consultar tus documentos.'
            });

        }

    }
);

// ============================================
// REEMPLAZAR UN DOCUMENTO RECHAZADO
// ============================================

router.post(
    '/prematriculas/:id/documentos/:idDocumento/reemplazar',
    verificarSesion,
    verificarPropiedadPrematricula,
    subirArchivos.single('documento'),
    async (req, res) => {

        try {

            const idDocumento = Number(req.params.idDocumento);
            const archivo = req.file;

            if (!Number.isInteger(idDocumento) || idDocumento <= 0) {
                return res.status(400).json({
                    mensaje: 'El identificador del documento no es válido.'
                });
            }

            if (!archivo) {
                return res.status(400).json({
                    mensaje: 'Debes seleccionar el documento corregido.'
                });
            }

            // Comprobar que el documento pertenezca al estudiante
            const [documentos] = await db.execute(
                `SELECT
                    d.id_documento,
                    d.nombre_documento,
                    d.ruta_archivo,
                    d.estado
                 FROM documento d
                 INNER JOIN prematricula p
                    ON d.id_prematricula = p.id_prematricula
                 INNER JOIN estudiante e
                    ON p.id_estudiante = e.id_estudiante
                 WHERE d.id_documento = ?
                 AND p.id_prematricula = ?
                 AND e.id_usuario = ?
                 LIMIT 1`,
                [
                    idDocumento,
                    req.idPrematricula,
                    req.idUsuario
                ]
            );

            if (documentos.length === 0) {

                await fs.promises.unlink(archivo.path);

                return res.status(404).json({
                    mensaje: 'No se encontró el documento solicitado.'
                });
            }

            const documentoAnterior = documentos[0];

            // Solo se pueden reemplazar documentos rechazados
            if (
                String(documentoAnterior.estado).toLowerCase() !== 'rechazado'
            ) {

                await fs.promises.unlink(archivo.path);

                return res.status(409).json({
                    mensaje: 'Solamente puedes reemplazar documentos que hayan sido rechazados.'
                });
            }

            // La fotografía debe continuar siendo una imagen
            const extension = path.extname(
                archivo.originalname
            ).toLowerCase();

            if (
                documentoAnterior.nombre_documento.toLowerCase().includes('fotograf') &&
                !['.jpg', '.jpeg', '.png'].includes(extension)
            ) {

                await fs.promises.unlink(archivo.path);

                return res.status(400).json({
                    mensaje: 'La fotografía debe estar en formato JPG o PNG.'
                });
            }

            // Guardar la nueva ruta
            const nuevaRuta = path.posix.join(
                'uploads',
                'documentos',
                archivo.filename
            );

            await db.execute(
                `UPDATE documento
                 SET ruta_archivo = ?,
                     fecha_carga = CURDATE(),
                     estado = 'Pendiente',
                     observacion = NULL
                 WHERE id_documento = ?
                 AND id_prematricula = ?`,
                [
                    nuevaRuta,
                    idDocumento,
                    req.idPrematricula
                ]
            );

            // Eliminar el archivo anterior después de actualizar MySQL
            if (documentoAnterior.ruta_archivo) {

                const nombreAnterior = path.basename(
                    documentoAnterior.ruta_archivo
                );

                const rutaAnterior = path.resolve(
                    directorioDocumentos,
                    nombreAnterior
                );

                if (
                    rutaAnterior.startsWith(directorioDocumentos + path.sep)
                ) {

                    try {
                        await fs.promises.unlink(rutaAnterior);
                    } catch (errorArchivo) {
                        console.error(
                            'No se pudo eliminar el archivo anterior:',
                            errorArchivo
                        );
                    }

                }

            }

            return res.json({
                mensaje: 'El documento corregido se cargó correctamente y quedó pendiente de revisión.',
                estado: 'Pendiente'
            });

        } catch (error) {

            // Eliminar el archivo nuevo si ocurrió un error
            if (req.file) {
                try {
                    await fs.promises.unlink(req.file.path);
                } catch (errorArchivo) {
                    console.error(
                        'Error al eliminar el archivo:',
                        errorArchivo
                    );
                }
            }

            console.error('Error al reemplazar documento:', error);

            return res.status(500).json({
                mensaje: 'No fue posible reemplazar el documento.'
            });

        }

    }
);

// MANEJAR ERRORES DE MULTER
router.use((error, req, res, next) => {

    if (error instanceof multer.MulterError) {

        let mensaje = 'Ocurrió un problema al cargar los documentos.';

        if (error.code === 'LIMIT_FILE_SIZE') {
            mensaje = 'Cada documento debe pesar máximo 5 MB.';
        }

        if (
            error.code === 'LIMIT_FILE_COUNT' ||
            error.code === 'LIMIT_UNEXPECTED_FILE'
        ) {
            mensaje = 'Puedes cargar máximo 10 documentos.';
        }

        return res.status(400).json({
            mensaje
        });

    }

    if (error.message?.includes('Solo se permiten documentos')) {
        return res.status(400).json({
            mensaje: error.message
        });
    }

    next(error);

});


module.exports = router;
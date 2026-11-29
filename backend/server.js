// Cargar las variables de entorno.
require('dotenv').config();

// Importar herramientas.
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const db = require('./db');

// Importar rutas.
const rutaPrematricula = require('./routes/prematricula');
const rutaAuth = require('./routes/auth');
const rutaDocumentos = require('./routes/documentos');

// Crear la aplicación.
const app = express();


// CONFIGURACIÓN DE CORS
const corsOptions = {
    origin: (origin, callback) => {
        if (
            !origin ||
            /^http:\/\/localhost:\d+$/.test(origin) ||
            /^http:\/\/127\.0\.0\.1:\d+$/.test(origin)
        ) {
            return callback(null, true);
        }

        return callback(new Error('Origen no permitido por CORS'));
    },
    credentials: true
};

app.use(cors(corsOptions));

// Configuración de cookies y JSON.
app.use(cookieParser());
app.use(express.json());

// REGISTRO DE LAS RUTAS
app.use('/api', rutaPrematricula);
app.use('/api/auth', rutaAuth);
app.use('/api', rutaDocumentos);

// COMPROBAR FUNCIONAMIENTO DEL BACKEND
app.get('/api/prueba', (req, res) => {
    res.json({
        mensaje: 'El servidor backend está funcionando correctamente.'
    });
});


// COMPROBAR CONEXIÓN CON MYSQL
app.get('/api/conexion-db', async (req, res) => {
    try {
        const [resultado] = await db.query(
            'SELECT DATABASE() AS base_datos, VERSION() AS version_mysql'
        );

        res.json({
            mensaje: 'Conexión con MySQL establecida correctamente.',
            base_datos: resultado[0].base_datos,
            version_mysql: resultado[0].version_mysql
        });

    } catch (error) {
        console.error('Error de conexión con MySQL:', error.message);

        res.status(500).json({
            mensaje: 'No fue posible conectar con la base de datos.'
        });
    }
});


// CONSULTAR INSTITUCIONES EDUCATIVAS
app.get('/api/instituciones', async (req, res) => {
    try {
        const [instituciones] = await db.query(`
            SELECT id_institucion, nombre_institucion
            FROM institucion
            ORDER BY nombre_institucion
        `);

        res.json(instituciones);

    } catch (error) {
        console.error('Error al consultar instituciones:', error.message);

        res.status(500).json({
            mensaje: 'Error al consultar las instituciones.'
        });
    }
});


// CONSULTAR SEDES DE UNA INSTITUCIÓN
app.get('/api/instituciones/:id/sedes', async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                mensaje: 'El identificador de la institución no es válido.'
            });
        }

        const [sedes] = await db.query(`
            SELECT id_sede, nombre_sede, direccion, telefono
            FROM sede
            WHERE id_institucion = ?
            ORDER BY nombre_sede
        `, [id]);

        res.json(sedes);

    } catch (error) {
        console.error('Error al consultar sedes:', error.message);

        res.status(500).json({
            mensaje: 'Error al consultar las sedes.'
        });
    }
});


// CONSULTAR GRADOS DISPONIBLES EN UNA SEDE
app.get('/api/sedes/:id/grados', async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                mensaje: 'El identificador de la sede no es válido.'
            });
        }

        const [grados] = await db.query(`
            SELECT
                sg.id_sede_grado,
                g.id_grado,
                g.nombre_grado,
                g.nivel_educativo,
                g.orden
            FROM sede_grado sg
            INNER JOIN grado g
                ON sg.id_grado = g.id_grado
            WHERE sg.id_sede = ?
            ORDER BY g.orden ASC
        `, [id]);

        res.json(grados);

    } catch (error) {
        console.error('Error al consultar grados:', error.message);

        res.status(500).json({
            mensaje: 'Error al consultar los grados.'
        });
    }
});


// PUERTO DEL SERVIDOR
const PORT = process.env.PORT || 3000;


// INICIAR SERVIDOR
app.listen(PORT, () => {
    console.log(
        `Servidor backend ejecutándose en http://localhost:${PORT}`
    );
});
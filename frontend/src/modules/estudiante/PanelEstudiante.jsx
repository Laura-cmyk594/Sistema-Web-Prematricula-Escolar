import { useEffect, useState } from 'react';
import './PanelEstudiante.css';

function PanelEstudiante({ usuario, alNuevaPrematricula, alCerrarSesion }) {

    const [seccion, setSeccion] = useState('inicio');

    const [instituciones, setInstituciones] = useState([]);
    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState('');

    // ESTADOS DE LAS SOLICITUDES
    const [solicitudes, setSolicitudes] = useState([]);
    const [cargandoSolicitudes, setCargandoSolicitudes] = useState(false);
    const [errorSolicitudes, setErrorSolicitudes] = useState('');

    // ESTADOS DE LAS NOTIFICACIONES
    const [notificaciones, setNotificaciones] = useState([]);
    const [cargandoNotificaciones, setCargandoNotificaciones] = useState(false);
    const [errorNotificaciones, setErrorNotificaciones] = useState('');
    const [notificacionProcesando, setNotificacionProcesando] = useState(null);

    // ESTADOS DE LOS DOCUMENTOS
const [documentos, setDocumentos] = useState([]);
const [cargandoDocumentos, setCargandoDocumentos] = useState(false);
const [errorDocumentos, setErrorDocumentos] = useState('');

// ESTADOS PARA CORREGIR DOCUMENTOS RECHAZADOS
const [archivosCorreccion, setArchivosCorreccion] = useState({});
const [documentoSubiendo, setDocumentoSubiendo] = useState(null);

    // CONSULTAR SOLICITUDES DEL ESTUDIANTE
    useEffect(() => {

        if (seccion !== 'solicitudes') return;

        const consultarSolicitudes = async () => {

            try {

                setCargandoSolicitudes(true);
                setErrorSolicitudes('');

                const respuesta = await fetch(
                    'http://localhost:3000/api/prematriculas/mis-solicitudes',
                    {
                        credentials: 'include'
                    }
                );

                const datos = await respuesta.json();

                if (!respuesta.ok) {
                    throw new Error(
                        datos.mensaje || 'No fue posible consultar las solicitudes.'
                    );
                }

                setSolicitudes(datos.solicitudes || []);

            } catch (error) {

                setErrorSolicitudes(error.message);

            } finally {

                setCargandoSolicitudes(false);

            }

        };

        consultarSolicitudes();

    }, [seccion]);


    // CONSULTAR NOTIFICACIONES DEL ESTUDIANTE
    const consultarNotificaciones = async () => {

        try {

            setCargandoNotificaciones(true);
            setErrorNotificaciones('');

            const respuesta = await fetch(
                'http://localhost:3000/api/notificaciones/mis-notificaciones',
                {
                    credentials: 'include'
                }
            );

            const datos = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    datos.mensaje || 'No fue posible consultar las notificaciones.'
                );
            }

            setNotificaciones(datos.notificaciones || []);

        } catch (error) {

            setErrorNotificaciones(error.message);

        } finally {

            setCargandoNotificaciones(false);

        }

    };

// MARCAR UNA NOTIFICACIÓN COMO LEÍDA
const marcarNotificacionComoLeida = async (idNotificacion) => {

    try {

        setNotificacionProcesando(idNotificacion);

        const respuesta = await fetch(
            `http://localhost:3000/api/notificaciones/${idNotificacion}/leer`,
            {
                method: 'PATCH',
                credentials: 'include'
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                resultado.mensaje || 'No fue posible marcar la notificación como leída.'
            );
        }

        // Actualizar inmediatamente la notificación en pantalla
        setNotificaciones((anteriores) =>
            anteriores.map((notificacion) =>
                Number(notificacion.id_notificacion) === Number(idNotificacion)
                    ? { ...notificacion, estado: 'Leída' }
                    : notificacion
            )
        );

    } catch (error) {

        console.error('Error al marcar como leída:', error);
        window.alert(error.message);

    } finally {

        setNotificacionProcesando(null);

    }

};

// CONSULTAR DOCUMENTOS DEL ESTUDIANTE
const consultarMisDocumentos = async () => {

    try {

        setCargandoDocumentos(true);
        setErrorDocumentos('');

        const respuesta = await fetch(
            'http://localhost:3000/api/prematriculas/mis-documentos',
            {
                credentials: 'include'
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                resultado.mensaje || 'No fue posible consultar tus documentos.'
            );
        }

        setDocumentos(resultado.documentos || []);

    } catch (error) {

        console.error('Error al consultar documentos:', error);
        setErrorDocumentos(error.message);

    } finally {

        setCargandoDocumentos(false);

    }

};

// SELECCIONAR UN DOCUMENTO CORREGIDO
const seleccionarDocumentoCorregido = (idDocumento, archivo, nombreDocumento) => {

    if (!archivo) return;

    const extension = archivo.name
        .split('.')
        .pop()
        .toLowerCase();

    const extensionesPermitidas = [
        'pdf',
        'jpg',
        'jpeg',
        'png'
    ];

    if (!extensionesPermitidas.includes(extension)) {
        window.alert('Solo puedes adjuntar archivos PDF, JPG, JPEG o PNG.');
        return;
    }

    // La fotografía solamente admite imágenes
    if (
        nombreDocumento.toLowerCase().includes('fotograf') &&
        !['jpg', 'jpeg', 'png'].includes(extension)
    ) {
        window.alert('La fotografía debe estar en formato JPG o PNG.');
        return;
    }

    if (archivo.size > 5 * 1024 * 1024) {
        window.alert('El archivo no puede superar los 5 MB.');
        return;
    }

    setArchivosCorreccion((anteriores) => ({
        ...anteriores,
        [idDocumento]: archivo
    }));

};


// SUBIR EL DOCUMENTO CORREGIDO
const reemplazarDocumento = async (idPrematricula, idDocumento) => {

    const archivo = archivosCorreccion[idDocumento];

    if (!archivo) {
        window.alert('Primero debes seleccionar el documento corregido.');
        return;
    }

    try {

        setDocumentoSubiendo(idDocumento);

        const datosArchivo = new FormData();

        datosArchivo.append('documento', archivo);

        const respuesta = await fetch(
            `http://localhost:3000/api/prematriculas/${idPrematricula}/documentos/${idDocumento}/reemplazar`,
            {
                method: 'POST',
                credentials: 'include',
                body: datosArchivo
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                resultado.mensaje || 'No fue posible reemplazar el documento.'
            );
        }

        // Quitar el archivo seleccionado anteriormente
        setArchivosCorreccion((anteriores) => {

            const actualizados = { ...anteriores };

            delete actualizados[idDocumento];

            return actualizados;

        });

        window.alert(resultado.mensaje);

        // Actualizar la información del documento
        await consultarMisDocumentos();

    } catch (error) {

        console.error('Error al reemplazar documento:', error);

        window.alert(error.message);

    } finally {

        setDocumentoSubiendo(null);

    }

};

    // CARGAR NOTIFICACIONES AL INGRESAR AL PANEL
    useEffect(() => {

        consultarNotificaciones();

    }, []);

// CONSULTAR DOCUMENTOS AL INGRESAR A SU SECCIÓN
useEffect(() => {

    if (seccion === 'documentos') {
        consultarMisDocumentos();
    }

}, [seccion]);

    // CONSULTAR INSTITUCIONES EDUCATIVAS
    useEffect(() => {

        if (seccion !== 'instituciones') return;

        const consultarInstituciones = async () => {

            try {

                setCargando(true);
                setError('');

                const respuesta = await fetch(
                    'http://localhost:3000/api/instituciones'
                );

                if (!respuesta.ok) {
                    throw new Error(
                        'No fue posible consultar las instituciones.'
                    );
                }

                const datos = await respuesta.json();

                setInstituciones(datos);

            } catch (error) {

                setError(error.message);

            } finally {

                setCargando(false);

            }

        };

        consultarInstituciones();

    }, [seccion]);


    // NOMBRE DEL USUARIO
    const nombreUsuario = usuario?.nombres || 'Estudiante';


    // IDENTIFICAR EL COLOR SEGÚN EL ESTADO DE LA SOLICITUD
    const obtenerClaseEstado = (estado) => {

        const valor = String(estado || '').trim().toLowerCase();

        if (valor.includes('aprob')) return 'aprobada';

        if (valor.includes('rechaz') || valor.includes('negad')) {
            return 'rechazada';
        }

        if (
            valor.includes('pend') ||
            valor.includes('revis') ||
            valor.includes('proceso')
        ) {
            return 'pendiente';
        }

        return 'otro';

    };


    // DAR FORMATO A LA FECHA
    const formatearFecha = (fecha) => {

        if (!fecha) return 'No disponible';

        const fechaTexto = String(fecha).slice(0, 10);
        const partes = fechaTexto.split('-');

        if (partes.length !== 3) return fechaTexto;

        const [anio, mes, dia] = partes;

        return `${dia}/${mes}/${anio}`;

    };


    // CONTAR NOTIFICACIONES NO LEÍDAS
    const totalNoLeidas = notificaciones.filter(
        n => String(n.estado || '').trim().toLowerCase() === 'no leída'
    ).length;


    return (

        <div className="estudiante-contenedor">

            {/* ENCABEZADO */}

            <header className="estudiante-header">

                <div className="estudiante-marca">

                    <div className="estudiante-logo">
                        <span>PE</span>
                    </div>

                    <div>
                        <h2>Prematrícula Escolar</h2>
                        <p>Sistema de gestión educativa</p>
                    </div>

                </div>


                <div className="estudiante-perfil">

                    <div className="estudiante-avatar">
                        {nombreUsuario.charAt(0).toUpperCase()}
                    </div>

                    <div className="estudiante-datos-perfil">
                        <strong>
                            {usuario.nombres} {usuario.apellidos}
                        </strong>

                        <span>Estudiante</span>
                    </div>

                    <button
                        className="estudiante-salir"
                        onClick={alCerrarSesion}
                    >
                        Cerrar sesión
                    </button>

                </div>

            </header>


            {/* CUERPO PRINCIPAL */}

            <div className="estudiante-cuerpo">


                {/* MENÚ LATERAL */}

                <aside className="estudiante-menu">

                    <p className="estudiante-menu-titulo">
                        MENÚ PRINCIPAL
                    </p>


                    {/* INICIO */}

                    <button
                        className={seccion === 'inicio' ? 'activo' : ''}
                        onClick={() => setSeccion('inicio')}
                    >
                        <span>⌂</span>
                        Inicio
                    </button>


                    {/* NUEVA PREMATRÍCULA */}

                    <button onClick={alNuevaPrematricula}>
                        <span>＋</span>
                        Nueva prematrícula
                    </button>


                    {/* MIS SOLICITUDES */}

                    <button
                        className={seccion === 'solicitudes' ? 'activo' : ''}
                        onClick={() => setSeccion('solicitudes')}
                    >
                        <span>▤</span>
                        Mis solicitudes
                    </button>


                    {/* NOTIFICACIONES */}

                    <button
                        className={seccion === 'notificaciones' ? 'activo' : ''}
                        onClick={() => setSeccion('notificaciones')}
                    >
                        <span>♧</span>
                        Notificaciones

                        {totalNoLeidas > 0 && (
                            <small className="notificaciones-contador">
                                {totalNoLeidas}
                            </small>
                        )}

                    </button>

{/* MIS DOCUMENTOS */}

<button
    className={seccion === 'documentos' ? 'activo' : ''}
    onClick={() => setSeccion('documentos')}
>
    <span>▧</span>
    Mis documentos
</button>

                    {/* INSTITUCIONES EDUCATIVAS */}

                    <button
                        className={seccion === 'instituciones' ? 'activo' : ''}
                        onClick={() => setSeccion('instituciones')}
                    >
                        <span>▦</span>
                        Instituciones educativas
                    </button>


                    {/* AYUDA Y SOPORTE */}

                    <button
                        className={seccion === 'ayuda' ? 'activo' : ''}
                        onClick={() => setSeccion('ayuda')}
                    >
                        <span>?</span>
                        Ayuda y soporte
                    </button>

                </aside>


                {/* CONTENIDO PRINCIPAL */}

                <main className="estudiante-contenido">

                    {/* ==================================
                        INICIO
                    ================================== */}

                    {seccion === 'inicio' && (

                        <>

                            <div className="estudiante-bienvenida">

                                <span>PORTAL DEL ESTUDIANTE</span>

                                <h1>
                                    ¡Bienvenido, {nombreUsuario}!
                                </h1>

                                <p>
                                    Desde este espacio podrás gestionar
                                    tu proceso de prematrícula escolar.
                                </p>

                                <button onClick={alNuevaPrematricula}>
                                    Iniciar nueva prematrícula →
                                </button>

                            </div>


                            <h2 className="estudiante-titulo-seccion">
                                Accesos rápidos
                            </h2>


                            {/* TARJETAS DE INICIO */}

                            <div className="estudiante-tarjetas">


                                {/* NUEVA PREMATRÍCULA */}

                                <button
                                    className="estudiante-tarjeta"
                                    onClick={alNuevaPrematricula}
                                >
                                    <span className="tarjeta-icono azul">
                                        ＋
                                    </span>

                                    <h3>Nueva prematrícula</h3>

                                    <p>
                                        Comienza el registro de una nueva
                                        solicitud escolar.
                                    </p>

                                    <strong>Comenzar →</strong>

                                </button>


                                {/* MIS SOLICITUDES */}

                                <button
                                    className="estudiante-tarjeta"
                                    onClick={() => setSeccion('solicitudes')}
                                >
                                    <span className="tarjeta-icono verde">
                                        ▤
                                    </span>

                                    <h3>Mis solicitudes</h3>

                                    <p>
                                        Consulta el seguimiento y estado
                                        de tus solicitudes.
                                    </p>

                                    <strong>Consultar →</strong>

                                </button>


                                {/* INSTITUCIONES EDUCATIVAS */}

                                <button
                                    className="estudiante-tarjeta"
                                    onClick={() => setSeccion('instituciones')}
                                >
                                    <span className="tarjeta-icono morado">
                                        ▦
                                    </span>

                                    <h3>Instituciones educativas</h3>

                                    <p>
                                        Conoce las instituciones disponibles
                                        para la prematrícula.
                                    </p>

                                    <strong>Ver instituciones →</strong>

                                </button>

                            </div>


                            {/* INFORMACIÓN IMPORTANTE */}

                            <div className="estudiante-informacion">

                                <div>

                                    <h3>Información importante</h3>

                                    <p>
                                        Antes de comenzar tu prematrícula,
                                        ten preparados tus documentos
                                        personales y los datos de tu acudiente.
                                    </p>

                                </div>

                                <span>i</span>

                            </div>

                        </>

                    )}


                    {/* ==================================
                        MIS SOLICITUDES
                    ================================== */}

                    {seccion === 'solicitudes' && (

                        <section className="estudiante-pagina">

                            <h1>Mis solicitudes</h1>

                            <p>
                                Consulta tus procesos de prematrícula y conoce
                                el estado de cada una de tus solicitudes.
                            </p>


                            {cargandoSolicitudes && (

                                <div className="solicitudes-mensaje">
                                    <span>⏳</span>
                                    <p>Consultando tus solicitudes...</p>
                                </div>

                            )}


                            {errorSolicitudes && (

                                <div className="solicitudes-error">
                                    <strong>
                                        No fue posible consultar tus solicitudes.
                                    </strong>

                                    <p>{errorSolicitudes}</p>
                                </div>

                            )}


                            {!cargandoSolicitudes &&
                                !errorSolicitudes &&
                                solicitudes.length === 0 && (

                                    <div className="estudiante-vacio">

                                        <span>▤</span>

                                        <h3>
                                            Aún no tienes solicitudes registradas
                                        </h3>

                                        <p>
                                            Cuando realices una prematrícula,
                                            podrás consultar aquí su fecha,
                                            año lectivo y estado.
                                        </p>

                                        <button onClick={alNuevaPrematricula}>
                                            Iniciar nueva prematrícula
                                        </button>

                                    </div>

                                )}


                            {!cargandoSolicitudes &&
                                !errorSolicitudes &&
                                solicitudes.length > 0 && (

                                    <>

                                        <div className="solicitudes-resumen">

                                            <strong>
                                                Tus solicitudes: {solicitudes.length}
                                            </strong>

                                            <span>
                                                Historial de prematrículas
                                            </span>

                                        </div>


                                        <div className="solicitudes-lista">

                                            {solicitudes.map((solicitud) => (

                                                <article
                                                    className="solicitud-item"
                                                    key={solicitud.id_prematricula}
                                                >

                                                    <div className="solicitud-cabecera">

                                                        <div>

                                                            <span className="solicitud-etiqueta">
                                                                SOLICITUD DE PREMATRÍCULA
                                                            </span>

                                                            <h3>
                                                                Solicitud #{solicitud.id_prematricula}
                                                            </h3>

                                                        </div>


                                                        <span
                                                            className={`solicitud-estado ${obtenerClaseEstado(solicitud.estado)}`}
                                                        >
                                                            {solicitud.estado || 'Sin estado'}
                                                        </span>

                                                    </div>


                                                    <div className="solicitud-detalles">

                                                        <div>
                                                            <span>Año lectivo</span>

                                                            <strong>
                                                                {solicitud.anio_lectivo || 'No disponible'}
                                                            </strong>
                                                        </div>


                                                        <div>
                                                            <span>Institución educativa</span>

                                                            <strong>
                                                                {solicitud.institucion || 'No disponible'}
                                                            </strong>
                                                        </div>


                                                        <div>
                                                            <span>Sede</span>

                                                            <strong>
                                                                {solicitud.sede || 'No disponible'}
                                                            </strong>
                                                        </div>


                                                        <div>
                                                            <span>Grado solicitado</span>

                                                            <strong>
                                                                {solicitud.grado || 'No disponible'}
                                                            </strong>
                                                        </div>


                                                        <div>
                                                            <span>Fecha de registro</span>

                                                            <strong>
                                                                {formatearFecha(solicitud.fecha)}
                                                            </strong>
                                                        </div>

                                                    </div>

                                                </article>

                                            ))}

                                        </div>

                                    </>

                                )}

                        </section>

                    )}


                    {/* ==================================
                        NOTIFICACIONES
                    ================================== */}

                    {seccion === 'notificaciones' && (

                        <section className="estudiante-pagina">

                            <div className="notificaciones-cabecera">

                                <div>

                                    <h1>Mis notificaciones</h1>

                                    <p>
                                        Aquí puedes consultar las novedades de tus
                                        solicitudes de prematrícula.
                                    </p>

                                </div>


                                <button
                                    className="notificaciones-actualizar"
                                    onClick={consultarNotificaciones}
                                    disabled={cargandoNotificaciones}
                                >
                                    ↻ Actualizar
                                </button>

                            </div>


                            {cargandoNotificaciones && (

                                <div className="solicitudes-mensaje">
                                    Consultando tus notificaciones...
                                </div>

                            )}


                            {errorNotificaciones && (

                                <div className="solicitudes-error">

                                    <strong>
                                        No fue posible consultar las notificaciones.
                                    </strong>

                                    <p>{errorNotificaciones}</p>

                                </div>

                            )}


                            {!cargandoNotificaciones &&
                                !errorNotificaciones &&
                                notificaciones.length === 0 && (

                                    <div className="estudiante-vacio">

                                        <span>♧</span>

                                        <h3>No tienes notificaciones</h3>

                                        <p>
                                            Aquí aparecerán los mensajes relacionados
                                            con tus solicitudes de prematrícula.
                                        </p>

                                    </div>

                                )}


                            {!cargandoNotificaciones &&
                                !errorNotificaciones &&
                                notificaciones.length > 0 && (

                                    <div className="notificaciones-lista">

                                        {notificaciones.map((notificacion) => (

                                            <article
                                                className="notificacion-item"
                                                key={notificacion.id_notificacion}
                                            >

                                                <div className="notificacion-icono">
                                                    ♧
                                                </div>


                                                <div className="notificacion-contenido">

                                                    <div className="notificacion-titulo">

                                                        <strong>
                                                            Solicitud #{notificacion.id_prematricula}
                                                        </strong>

                                                        <span className={`notificacion-estado ${
                                                            String(notificacion.estado || '').toLowerCase() === 'no leída'
                                                                ? 'no-leida'
                                                                : 'leida'
                                                        }`}>
                                                            {notificacion.estado || 'Sin estado'}
                                                        </span>

                                                    </div>


                                                    <p>
                                                        {notificacion.mensaje}
                                                    </p>


                                                    <div className="notificacion-informacion">

                                                        <span>
                                                            Año lectivo: {notificacion.anio_lectivo}
                                                        </span>

                                                        <span>
                                                            {notificacion.fecha
                                                                ? String(notificacion.fecha)
                                                                    .replace('T', ' ')
                                                                    .slice(0, 16)
                                                                : 'Fecha no disponible'}
                                                        </span>

                                                        {String(notificacion.estado || '').trim().toLowerCase() === 'no leída' && (

    <button
        type="button"
        className="notificacion-marcar-leida"
        onClick={() =>
            marcarNotificacionComoLeida(notificacion.id_notificacion)
        }
        disabled={
            String(notificacionProcesando) === String(notificacion.id_notificacion)
        }
    >
        {String(notificacionProcesando) === String(notificacion.id_notificacion)
            ? 'Guardando...'
            : 'Marcar como leída'}
    </button>

)}

                                                    </div>

                                                </div>

                                            </article>

                                        ))}

                                    </div>

                                )}

                        </section>

                    )}

{/* ==================================
    MIS DOCUMENTOS
================================== */}

{seccion === 'documentos' && (

    <section className="estudiante-pagina documentos-estudiante">

        <h1>Mis documentos</h1>

        <p>
            Consulta los documentos que has enviado y conoce
            el resultado de su revisión por parte de la institución.
        </p>

        <button
            className="notificaciones-actualizar"
            onClick={consultarMisDocumentos}
            disabled={cargandoDocumentos}
        >
            {cargandoDocumentos ? 'Consultando...' : '↻ Actualizar documentos'}
        </button>


        {cargandoDocumentos && (

            <div className="solicitudes-mensaje">
                Consultando tus documentos...
            </div>

        )}


        {errorDocumentos && (

            <div className="solicitudes-error">
                <strong>No fue posible consultar tus documentos.</strong>
                <p>{errorDocumentos}</p>
            </div>

        )}


        {!cargandoDocumentos &&
            !errorDocumentos &&
            documentos.length === 0 && (

                <div className="estudiante-vacio">

                    <span>▧</span>

                    <h3>Aún no tienes documentos registrados</h3>

                    <p>
                        Cuando adjuntes los documentos durante tu
                        prematrícula, podrás consultar aquí su estado.
                    </p>

                </div>

            )}


        {!cargandoDocumentos &&
            !errorDocumentos &&
            documentos.length > 0 && (

                <div className="documentos-estudiante-lista">

                    {documentos.map((documento) => (

                        <article
                            className="documento-estudiante-item"
                            key={documento.id_documento}
                        >

                            <div className="documento-estudiante-cabecera">

                                <div>

                                    <span className="solicitud-etiqueta">
                                        SOLICITUD #{documento.id_prematricula}
                                    </span>

                                    <h3>
                                        {documento.nombre_documento}
                                    </h3>

                                    <p>
                                        Año lectivo: {documento.anio_lectivo}
                                    </p>

                                </div>

                                <span className={`documento-estado-estudiante ${
    String(documento.estado || '').toLowerCase() === 'aprobado'
        ? 'aprobado'
        : String(documento.estado || '').toLowerCase() === 'rechazado'
            ? 'rechazado'
            : 'pendiente'
}`}>
    {documento.estado}
</span>

                            </div>


                            <div className="documento-estudiante-detalle">

                                <span>
                                    Fecha de carga:
                                    {' '}
                                    {formatearFecha(documento.fecha_carga)}
                                </span>


                                {documento.observacion && (

                                    <div className="documento-observacion">

                                        <strong>
                                            Observación del administrador:
                                        </strong>

                                        <p>
                                            {documento.observacion}
                                        </p>

                                    </div>

                                )}

                            </div>

                            {/* CORREGIR DOCUMENTOS RECHAZADOS */}

{String(documento.estado || '').trim().toLowerCase() === 'rechazado' && (

    <div className="documento-correccion">

        <h4>Corregir documento</h4>

        <p>
            El administrador ha rechazado este documento.
            Selecciona una versión corregida para enviarla nuevamente.
        </p>

        <label htmlFor={`corregir-${documento.id_documento}`}>
            Seleccionar archivo corregido
        </label>

        <input
            type="file"
            id={`corregir-${documento.id_documento}`}
            accept={
                String(documento.nombre_documento).toLowerCase().includes('fotograf')
                    ? '.jpg,.jpeg,.png'
                    : '.pdf,.jpg,.jpeg,.png'
            }
            onChange={(evento) =>
                seleccionarDocumentoCorregido(
                    documento.id_documento,
                    evento.target.files?.[0],
                    documento.nombre_documento
                )
            }
        />

        {archivosCorreccion[documento.id_documento] && (

            <p className="archivo-seleccionado">
                ✓ {archivosCorreccion[documento.id_documento].name}
            </p>

        )}

        <button
            type="button"
            className="boton-corregir-documento"
            disabled={
                !archivosCorreccion[documento.id_documento] ||
                Number(documentoSubiendo) === Number(documento.id_documento)
            }
            onClick={() =>
                reemplazarDocumento(
                    documento.id_prematricula,
                    documento.id_documento
                )
            }
        >
            {Number(documentoSubiendo) === Number(documento.id_documento)
                ? 'Subiendo documento...'
                : 'Subir documento corregido'}
        </button>

    </div>

)}

                        </article>

                    ))}

                </div>

            )}

    </section>

)}

                    {/* ==================================
                        INSTITUCIONES EDUCATIVAS
                    ================================== */}

                    {seccion === 'instituciones' && (

                        <section className="estudiante-pagina">

                            <h1>Instituciones educativas</h1>

                            <p>
                                Consulta las instituciones disponibles
                                en el sistema.
                            </p>


                            {cargando && (
                                <p>Cargando instituciones...</p>
                            )}


                            {error && (
                                <p className="estudiante-error">
                                    {error}
                                </p>
                            )}


                            <div className="lista-instituciones">

                                {instituciones.map((institucion) => (

                                    <div
                                        className="institucion-item"
                                        key={institucion.id_institucion}
                                    >

                                        <span>▦</span>

                                        <div>

                                            <h3>
                                                {institucion.nombre_institucion}
                                            </h3>

                                            <p>
                                                Institución educativa disponible
                                            </p>

                                        </div>

                                    </div>

                                ))}

                            </div>

                        </section>

                    )}


                    {/* ==================================
                        AYUDA Y SOPORTE
                    ================================== */}

                    {seccion === 'ayuda' && (

                        <section className="estudiante-pagina">

                            <h1>Ayuda y soporte</h1>

                            <p>
                                Estamos aquí para ayudarte durante
                                tu proceso de prematrícula.
                            </p>


                            <div className="estudiante-ayuda-card">

                                <span>?</span>

                                <h2>¿Necesitas asistencia?</h2>

                                <p>
                                    Comunícate con nuestro equipo de soporte
                                    mediante WhatsApp.
                                </p>

                                <a
                                    href="https://wa.me/573134040321?text=Hola%2C%20necesito%20ayuda%20con%20la%20prematr%C3%ADcula."
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    Contactar por WhatsApp
                                </a>

                            </div>

                        </section>

                    )}

                </main>

            </div>


            {/* PIE DE PÁGINA */}

            <footer className="estudiante-footer">
                Sistema Web de Prematrícula Escolar
            </footer>

        </div>

    );

}

export default PanelEstudiante;
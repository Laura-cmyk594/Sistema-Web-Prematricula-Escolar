import { useEffect, useState } from 'react';
import './PanelAdministrador.css';

function PanelAdministrador({ usuario, alCerrarSesion }) {

    const [solicitudes, setSolicitudes] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    // ESTADOS DE GESTIÓN DE USUARIOS
const [usuarios, setUsuarios] = useState([]);
const [cargandoUsuarios, setCargandoUsuarios] = useState(false);
const [errorUsuarios, setErrorUsuarios] = useState('');
const [usuarioProcesando, setUsuarioProcesando] = useState(null);

// ESTADOS DE GESTIÓN DE DOCUMENTOS
const [documentos, setDocumentos] = useState([]);
const [cargandoDocumentos, setCargandoDocumentos] = useState(false);
const [errorDocumentos, setErrorDocumentos] = useState('');
const [documentoProcesando, setDocumentoProcesando] = useState(null);

    // Consultar todas las solicitudes
    const cargarSolicitudes = async () => {

        try {

            setCargando(true);
            setError('');

            const respuesta = await fetch(
                'http://localhost:3000/api/admin/prematriculas',
                {
                    credentials: 'include'
                }
            );

            const resultado = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    resultado.mensaje || 'No fue posible consultar las solicitudes.'
                );
            }

            setSolicitudes(resultado.solicitudes || []);

        } catch (error) {

            console.error('Error al cargar solicitudes:', error);
            setError(error.message);

        } finally {

            setCargando(false);

        }

    };

    // CONSULTAR TODOS LOS USUARIOS
const cargarUsuarios = async () => {

    try {

        setCargandoUsuarios(true);
        setErrorUsuarios('');

        const respuesta = await fetch(
            'http://localhost:3000/api/auth/admin/usuarios',
            {
                credentials: 'include'
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                resultado.mensaje || 'No fue posible consultar los usuarios.'
            );
        }

        setUsuarios(resultado.usuarios || []);

    } catch (error) {

        console.error('Error al consultar usuarios:', error);
        setErrorUsuarios(error.message);

    } finally {

        setCargandoUsuarios(false);

    }

};

// CONSULTAR DOCUMENTOS DE LOS ESTUDIANTES
const cargarDocumentos = async () => {

    try {

        setCargandoDocumentos(true);
        setErrorDocumentos('');

        const respuesta = await fetch(
            'http://localhost:3000/api/admin/documentos',
            {
                credentials: 'include'
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                resultado.mensaje || 'No fue posible consultar los documentos.'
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

    // APROBAR O RECHAZAR UNA SOLICITUD
const cambiarEstado = async (idPrematricula, nuevoEstado) => {

    const confirmar = window.confirm(
        `¿Estás seguro de que deseas marcar esta solicitud como ${nuevoEstado.toLowerCase()}?`
    );

    if (!confirmar) return;

    try {

        const respuesta = await fetch(
            `http://localhost:3000/api/admin/prematriculas/${idPrematricula}/estado`,
            {
                method: 'PATCH',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    estado: nuevoEstado
                })
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                resultado.mensaje || 'No fue posible actualizar la solicitud.'
            );
        }

        window.alert(resultado.mensaje);

        // Actualizar la tabla con la información más reciente
        await cargarSolicitudes();

    } catch (error) {

        console.error('Error al cambiar el estado:', error);

        window.alert(error.message);

    }

};

// CAMBIAR EL ROL DE UN USUARIO
const cambiarRol = async (idUsuario, nuevoRol) => {

    const confirmar = window.confirm(
        `¿Estás seguro de que deseas asignar el rol ${nuevoRol} a este usuario?`
    );

    if (!confirmar) return;

    try {

        setUsuarioProcesando(idUsuario);

        const respuesta = await fetch(
            `http://localhost:3000/api/auth/admin/usuarios/${idUsuario}/rol`,
            {
                method: 'PATCH',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    rol: nuevoRol
                })
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                resultado.mensaje || 'No fue posible cambiar el rol.'
            );
        }

        // Actualizar el usuario en pantalla
        setUsuarios((anteriores) =>
            anteriores.map((usuario) =>
                Number(usuario.id_usuario) === Number(idUsuario)
                    ? { ...usuario, rol: resultado.rol }
                    : usuario
            )
        );

        window.alert(resultado.mensaje);

    } catch (error) {

        console.error('Error al cambiar el rol:', error);
        window.alert(error.message);

        await cargarUsuarios();

    } finally {

        setUsuarioProcesando(null);

    }

};

// ABRIR UN DOCUMENTO PARA SU REVISIÓN
const abrirDocumento = async (idDocumento) => {

    // Abrir una pestaña desde el clic del administrador
    const ventana = window.open('about:blank', '_blank');

    if (!ventana) {
        window.alert('El navegador bloqueó la ventana. Permite las ventanas emergentes para abrir el documento.');
        return;
    }

    try {

        const respuesta = await fetch(
            `http://localhost:3000/api/admin/documentos/${idDocumento}/archivo`,
            {
                credentials: 'include'
            }
        );

        if (!respuesta.ok) {

            const resultado = await respuesta.json();

            throw new Error(
                resultado.mensaje || 'No fue posible abrir el documento.'
            );

        }

        const archivo = await respuesta.blob();
        const urlArchivo = URL.createObjectURL(archivo);

        ventana.location.href = urlArchivo;

        // Liberar la dirección temporal después de un tiempo
        setTimeout(() => {
            URL.revokeObjectURL(urlArchivo);
        }, 60000);

    } catch (error) {

        ventana.close();

        console.error('Error al abrir documento:', error);
        window.alert(error.message);

    }

};


// APROBAR O RECHAZAR UN DOCUMENTO
const cambiarEstadoDocumento = async (idDocumento, nuevoEstado) => {

    let observacion = '';

    // Si se rechaza, solicitar obligatoriamente el motivo
    if (nuevoEstado === 'Rechazado') {

        const motivo = window.prompt(
            'Escribe el motivo por el cual se rechaza el documento:'
        );

        if (motivo === null) return;

        observacion = motivo.trim();

        if (!observacion) {
            window.alert('Debes escribir el motivo del rechazo.');
            return;
        }

    } else {

        observacion = window.prompt(
            'Puedes escribir una observación sobre el documento (opcional):'
        ) || '';

        observacion = observacion.trim();

    }

    if (observacion.length > 255) {
        window.alert('La observación no puede superar los 255 caracteres.');
        return;
    }

    const confirmar = window.confirm(
        `¿Confirmas que deseas marcar el documento como ${nuevoEstado.toLowerCase()}?`
    );

    if (!confirmar) return;

    try {

        setDocumentoProcesando(idDocumento);

        const respuesta = await fetch(
            `http://localhost:3000/api/admin/documentos/${idDocumento}/estado`,
            {
                method: 'PATCH',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    estado: nuevoEstado,
                    observacion
                })
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                resultado.mensaje || 'No fue posible actualizar el documento.'
            );
        }

        // Actualizar el documento en pantalla
        setDocumentos((anteriores) =>
            anteriores.map((documento) =>
                Number(documento.id_documento) === Number(idDocumento)
                    ? {
                        ...documento,
                        estado: resultado.estado,
                        observacion: resultado.observacion
                    }
                    : documento
            )
        );

        window.alert(resultado.mensaje);

    } catch (error) {

        console.error('Error al revisar el documento:', error);
        window.alert(error.message);

        await cargarDocumentos();

    } finally {

        setDocumentoProcesando(null);

    }

};

    useEffect(() => {
    cargarSolicitudes();
    cargarUsuarios();
    cargarDocumentos();
}, []);

    // Formatear fecha
    const formatearFecha = (fecha) => {

        if (!fecha) return 'No disponible';

        const partes = String(fecha).slice(0, 10).split('-');

        if (partes.length !== 3) return 'No disponible';

        return `${partes[2]}/${partes[1]}/${partes[0]}`;

    };

    // Identificar el estado de la solicitud
    const obtenerClaseEstado = (estado) => {

        const valor = String(estado || '').toLowerCase();

        if (valor.includes('pendiente')) return 'pendiente';
        if (valor.includes('aprobada')) return 'aprobada';
        if (valor.includes('rechazada')) return 'rechazada';

        return 'sin-estado';

    };

    const pendientes = solicitudes.filter(
        solicitud =>
            String(solicitud.estado || '').toLowerCase().includes('pendiente')
    ).length;

    const aprobadas = solicitudes.filter(
        solicitud =>
            String(solicitud.estado || '').toLowerCase().includes('aprobada')
    ).length;

    const rechazadas = solicitudes.filter(
        solicitud =>
            String(solicitud.estado || '').toLowerCase().includes('rechazada')
    ).length;

    return (

        <div className="admin-contenedor">

            {/* ENCABEZADO */}

            <header className="admin-encabezado">

                <div className="admin-marca">

                    <div className="admin-logo">PE</div>

                    <div>
                        <h2>Prematrícula Escolar</h2>
                        <span>Panel administrativo</span>
                    </div>

                </div>

                <div className="admin-usuario">

                    <div className="admin-avatar">
                        {usuario?.nombres?.charAt(0) || 'A'}
                    </div>

                    <div className="admin-datos-usuario">
                        <strong>
                            {usuario?.nombres} {usuario?.apellidos}
                        </strong>
                        <span>Administrador</span>
                    </div>

                    <button
                        className="admin-boton-salir"
                        onClick={alCerrarSesion}
                    >
                        Cerrar sesión
                    </button>

                </div>

            </header>


            {/* CONTENIDO PRINCIPAL */}

            <main className="admin-contenido">

                <section className="admin-bienvenida">

                    <div>
                        <h1>Panel de administración</h1>

                        <p>
                            Bienvenido. Aquí puedes consultar y gestionar
                            las solicitudes de prematrícula escolar.
                        </p>

<button
    className="admin-boton-usuarios"
    onClick={() =>
        document.getElementById('admin-usuarios')?.scrollIntoView({
            behavior: 'smooth'
        })
    }
>
    Gestionar usuarios ↓
</button>

                    </div>

                </section>


                {/* TARJETAS DE RESUMEN */}

                <section className="admin-resumen">

                    <article className="admin-tarjeta">

                        <span>Total de solicitudes</span>

                        <strong>{solicitudes.length}</strong>

                        <small>Solicitudes registradas</small>

                    </article>


                    <article className="admin-tarjeta">

                        <span>Pendientes</span>

                        <strong>{pendientes}</strong>

                        <small>Esperando revisión</small>

                    </article>


                    <article className="admin-tarjeta">

                        <span>Aprobadas</span>

                        <strong>{aprobadas}</strong>

                        <small>Solicitudes aprobadas</small>

                    </article>


                    <article className="admin-tarjeta">

                        <span>Rechazadas</span>

                        <strong>{rechazadas}</strong>

                        <small>Solicitudes rechazadas</small>

                    </article>

                </section>


                {/* TABLA DE SOLICITUDES */}

                <section className="admin-seccion-solicitudes">

                    <div className="admin-titulo-seccion">

                        <div>
                            <h2>Solicitudes de prematrícula</h2>

                            <p>
                                Consulta las solicitudes enviadas por los estudiantes.
                            </p>
                        </div>

                        <button
                            className="admin-boton-actualizar"
                            onClick={cargarSolicitudes}
                            disabled={cargando}
                        >
                            {cargando ? 'Cargando...' : '↻ Actualizar'}
                        </button>

                    </div>


                    {cargando ? (

                        <div className="admin-mensaje">
                            Cargando solicitudes...
                        </div>

                    ) : error ? (

                        <div className="admin-error">
                            <p>{error}</p>

                            <button onClick={cargarSolicitudes}>
                                Intentar nuevamente
                            </button>
                        </div>

                    ) : solicitudes.length === 0 ? (

                        <div className="admin-mensaje">
                            Todavía no hay solicitudes de prematrícula registradas.
                        </div>

                    ) : (

                        <div className="admin-tabla-contenedor">

                            <table className="admin-tabla">

                                <thead>
                                    <tr>
                                        <th>Solicitud</th>
                                        <th>Estudiante</th>
                                        <th>Documento</th>
                                        <th>Institución</th>
                                        <th>Sede</th>
                                        <th>Grado</th>
                                        <th>Año lectivo</th>
                                        <th>Fecha</th>
                                        <th>Estado</th>
                                        <th>Acciones</th>
                                    </tr>
                                </thead>

                                <tbody>

                                    {solicitudes.map((solicitud) => (

                                        <tr key={solicitud.id_prematricula}>

                                            <td>
                                                #{solicitud.id_prematricula}
                                            </td>

                                            <td>
                                                <strong>
                                                    {solicitud.nombres} {solicitud.apellidos}
                                                </strong>
                                            </td>

                                            <td>
                                                {solicitud.numero_documento || 'No disponible'}
                                            </td>

                                            <td>
                                                {solicitud.institucion}
                                            </td>

                                            <td>
                                                {solicitud.sede}
                                            </td>

                                            <td>
                                                {solicitud.grado}
                                            </td>

                                            <td>
                                                {solicitud.anio_lectivo}
                                            </td>

                                            <td>
                                                {formatearFecha(solicitud.fecha)}
                                            </td>

                                            <td>

                                                <span
                                                    className={`admin-estado ${obtenerClaseEstado(solicitud.estado)}`}
                                                >
                                                    {solicitud.estado || 'Sin estado'}
                                                </span>

                                            </td>
                                            <td>

    {String(solicitud.estado || '').toLowerCase() === 'pendiente' ? (

        <div className="admin-acciones">

            <button
                className="admin-boton-aprobar"
                onClick={() =>
                    cambiarEstado(solicitud.id_prematricula, 'Aprobada')
                }
            >
                Aprobar
            </button>

            <button
                className="admin-boton-rechazar"
                onClick={() =>
                    cambiarEstado(solicitud.id_prematricula, 'Rechazada')
                }
            >
                Rechazar
            </button>

        </div>

    ) : (

        <span className="admin-sin-acciones">
            Gestionada
        </span>

    )}

</td>

                                        </tr>

                                    ))}

                                </tbody>

                            </table>

                        </div>

                    )}

                </section>

{/* ==================================
    GESTIÓN DE USUARIOS
================================== */}

<section
    className="admin-seccion-usuarios"
    id="admin-usuarios"
>

    <div className="admin-titulo-seccion">

        <div>
            <h2>Gestión de usuarios</h2>

            <p>
                Consulta las cuentas registradas y administra
                los roles de acceso al sistema.
            </p>
        </div>

        <button
            className="admin-boton-actualizar"
            onClick={cargarUsuarios}
            disabled={cargandoUsuarios}
        >
            {cargandoUsuarios ? 'Cargando...' : '↻ Actualizar usuarios'}
        </button>

    </div>


    {cargandoUsuarios ? (

        <div className="admin-mensaje">
            Consultando usuarios...
        </div>

    ) : errorUsuarios ? (

        <div className="admin-error">
            <p>{errorUsuarios}</p>

            <button onClick={cargarUsuarios}>
                Intentar nuevamente
            </button>
        </div>

    ) : usuarios.length === 0 ? (

        <div className="admin-mensaje">
            No hay usuarios registrados.
        </div>

    ) : (

        <div className="admin-tabla-contenedor">

            <table className="admin-tabla">

                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Usuario</th>
                        <th>Documento</th>
                        <th>Correo electrónico</th>
                        <th>Rol actual</th>
                        <th>Asignar rol</th>
                    </tr>
                </thead>

                <tbody>

                    {usuarios.map((usuarioRegistrado) => (

                        <tr key={usuarioRegistrado.id_usuario}>

                            <td>
                                #{usuarioRegistrado.id_usuario}
                            </td>

                            <td>
                                <strong>
                                    {usuarioRegistrado.nombres}{' '}
                                    {usuarioRegistrado.apellidos}
                                </strong>
                            </td>

                            <td>
                                {usuarioRegistrado.numero_documento}
                            </td>

                            <td>
                                {usuarioRegistrado.correo}
                            </td>

                            <td>
                                {usuarioRegistrado.rol}
                            </td>

                            <td>

                                <select
                                    className="admin-selector-rol"
                                    value={String(usuarioRegistrado.rol).toLowerCase()}
                                    disabled={
                                        Number(usuarioRegistrado.id_usuario) ===
                                            Number(usuario.id_usuario) ||
                                        Number(usuarioProcesando) ===
                                            Number(usuarioRegistrado.id_usuario)
                                    }
                                    onChange={(e) =>
                                        cambiarRol(
                                            usuarioRegistrado.id_usuario,
                                            e.target.value
                                        )
                                    }
                                >

                                    <option value="estudiante">
                                        Estudiante
                                    </option>

                                    <option value="docente">
                                        Docente
                                    </option>

                                    <option value="administrador">
                                        Administrador
                                    </option>

                                </select>

                                {Number(usuarioRegistrado.id_usuario) ===
                                    Number(usuario.id_usuario) && (

                                    <small className="admin-texto-propio">
                                        Tu cuenta
                                    </small>

                                )}

                            </td>

                        </tr>

                    ))}

                </tbody>

            </table>

        </div>

    )}

</section>

{/* ==================================
    REVISIÓN DE DOCUMENTOS
================================== */}

<section
    className="admin-seccion-documentos"
    id="admin-documentos"
>

    <div className="admin-titulo-seccion">

        <div>
            <h2>Revisión de documentos</h2>

            <p>
                Consulta los documentos enviados por los estudiantes
                y verifica que cumplan con los requisitos.
            </p>
        </div>

        <button
            className="admin-boton-actualizar"
            onClick={cargarDocumentos}
            disabled={cargandoDocumentos}
        >
            {cargandoDocumentos
                ? 'Cargando...'
                : '↻ Actualizar documentos'}
        </button>

    </div>


    {cargandoDocumentos ? (

        <div className="admin-mensaje">
            Consultando documentos...
        </div>

    ) : errorDocumentos ? (

        <div className="admin-error">

            <p>{errorDocumentos}</p>

            <button onClick={cargarDocumentos}>
                Intentar nuevamente
            </button>

        </div>

    ) : documentos.length === 0 ? (

        <div className="admin-mensaje">
            Todavía no hay documentos cargados por los estudiantes.
        </div>

    ) : (

        <div className="admin-tabla-contenedor">

            <table className="admin-tabla">

                <thead>
                    <tr>
                        <th>Documento</th>
                        <th>Estudiante</th>
                        <th>Solicitud</th>
                        <th>Año lectivo</th>
                        <th>Fecha de carga</th>
                        <th>Estado</th>
                        <th>Observación</th>
                        <th>Acciones</th>
                    </tr>
                </thead>

                <tbody>

                    {documentos.map((documento) => (

                        <tr key={documento.id_documento}>

                            <td>
                                <strong>
                                    {documento.nombre_documento}
                                </strong>
                            </td>

                            <td>
                                {documento.nombres} {documento.apellidos}
                            </td>

                            <td>
                                #{documento.id_prematricula}
                            </td>

                            <td>
                                {documento.anio_lectivo}
                            </td>

                            <td>
                                {formatearFecha(documento.fecha_carga)}
                            </td>

                            <td>

                                <span className={`admin-estado ${
                                    String(documento.estado || '').toLowerCase().includes('pend')
                                        ? 'pendiente'
                                        : String(documento.estado || '').toLowerCase().includes('aprob')
                                            ? 'aprobada'
                                            : 'rechazada'
                                }`}>
                                    {documento.estado}
                                </span>

                            </td>

                            <td>
                                {documento.observacion || 'Sin observaciones'}
                            </td>

                            <td>

                                <div className="admin-acciones">

                                    <button
                                        type="button"
                                        className="admin-boton-ver"
                                        onClick={() =>
                                            abrirDocumento(documento.id_documento)
                                        }
                                    >
                                        Ver archivo
                                    </button>

                                    {String(documento.estado).toLowerCase() === 'pendiente' ? (

                                        <>
                                            <button
                                                type="button"
                                                className="admin-boton-aprobar"
                                                disabled={
                                                    Number(documentoProcesando) ===
                                                    Number(documento.id_documento)
                                                }
                                                onClick={() =>
                                                    cambiarEstadoDocumento(
                                                        documento.id_documento,
                                                        'Aprobado'
                                                    )
                                                }
                                            >
                                                Aprobar
                                            </button>

                                            <button
                                                type="button"
                                                className="admin-boton-rechazar"
                                                disabled={
                                                    Number(documentoProcesando) ===
                                                    Number(documento.id_documento)
                                                }
                                                onClick={() =>
                                                    cambiarEstadoDocumento(
                                                        documento.id_documento,
                                                        'Rechazado'
                                                    )
                                                }
                                            >
                                                Rechazar
                                            </button>
                                        </>

                                    ) : (

                                        <span className="admin-sin-acciones">
                                            Revisado
                                        </span>

                                    )}

                                </div>

                            </td>

                        </tr>

                    ))}

                </tbody>

            </table>

        </div>

    )}

</section>

            </main>

        </div>

    );

}

export default PanelAdministrador;
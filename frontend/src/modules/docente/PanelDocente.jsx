import { useEffect, useState } from 'react';
import './PanelDocente.css';

function PanelDocente({ usuario, alCerrarSesion }) {

    const [solicitudes, setSolicitudes] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    const cargarSolicitudes = async () => {

        try {

            setCargando(true);
            setError('');

            const respuesta = await fetch(
                'http://localhost:3000/api/docente/prematriculas',
                { credentials: 'include' }
            );

            const resultado = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    resultado.mensaje || 'No fue posible consultar las solicitudes.'
                );
            }

            setSolicitudes(resultado.solicitudes || []);

        } catch (error) {

            console.error(error);
            setError(error.message);

        } finally {

            setCargando(false);

        }

    };

    useEffect(() => {
        cargarSolicitudes();
    }, []);

    const formatearFecha = (fecha) => {

        if (!fecha) return 'No disponible';

        const partes = String(fecha).slice(0, 10).split('-');

        if (partes.length !== 3) return 'No disponible';

        return `${partes[2]}/${partes[1]}/${partes[0]}`;

    };

    const obtenerClaseEstado = (estado) => {

        const valor = String(estado || '').toLowerCase();

        if (valor.includes('pendiente')) return 'pendiente';
        if (valor.includes('aprobada')) return 'aprobada';
        if (valor.includes('rechazada')) return 'rechazada';

        return 'sin-estado';

    };

    return (

        <div className="docente-contenedor">

            <header className="docente-encabezado">

                <div className="docente-marca">
                    <div className="docente-logo">PE</div>

                    <div>
                        <h2>Prematrícula Escolar</h2>
                        <span>Panel docente</span>
                    </div>
                </div>

                <div className="docente-usuario">

                    <div>
                        <strong>
                            {usuario?.nombres} {usuario?.apellidos}
                        </strong>
                        <span>Docente</span>
                    </div>

                    <button onClick={alCerrarSesion}>
                        Cerrar sesión
                    </button>

                </div>

            </header>

            <main className="docente-contenido">

                <section className="docente-bienvenida">

                    <h1>Panel del docente</h1>

                    <p>
                        Consulta las solicitudes de prematrícula y revisa
                        la información académica de los estudiantes.
                    </p>

                </section>

                <section className="docente-resumen">

                    <div>
                        <span>Total de solicitudes</span>
                        <strong>{solicitudes.length}</strong>
                    </div>

                    <div>
                        <span>Pendientes</span>
                        <strong>
                            {solicitudes.filter(
                                s => String(s.estado).toLowerCase() === 'pendiente'
                            ).length}
                        </strong>
                    </div>

                    <div>
                        <span>Aprobadas</span>
                        <strong>
                            {solicitudes.filter(
                                s => String(s.estado).toLowerCase() === 'aprobada'
                            ).length}
                        </strong>
                    </div>

                </section>

                <section className="docente-solicitudes">

                    <div className="docente-titulo">

                        <div>
                            <h2>Solicitudes registradas</h2>
                            <p>Información de las prematrículas escolares.</p>
                        </div>

                        <button
                            onClick={cargarSolicitudes}
                            disabled={cargando}
                        >
                            ↻ Actualizar
                        </button>

                    </div>

                    {cargando ? (

                        <p className="docente-mensaje">
                            Cargando solicitudes...
                        </p>

                    ) : error ? (

                        <div className="docente-error">
                            {error}
                        </div>

                    ) : solicitudes.length === 0 ? (

                        <p className="docente-mensaje">
                            No hay solicitudes registradas.
                        </p>

                    ) : (

                        <div className="docente-tabla-contenedor">

                            <table className="docente-tabla">

                                <thead>
                                    <tr>
                                        <th>Solicitud</th>
                                        <th>Estudiante</th>
                                        <th>Documento</th>
                                        <th>Institución</th>
                                        <th>Sede</th>
                                        <th>Grado</th>
                                        <th>Año</th>
                                        <th>Fecha</th>
                                        <th>Estado</th>
                                    </tr>
                                </thead>

                                <tbody>

                                    {solicitudes.map((solicitud) => (

                                        <tr key={solicitud.id_prematricula}>

                                            <td>
                                                #{solicitud.id_prematricula}
                                            </td>

                                            <td>
                                                {solicitud.nombres} {solicitud.apellidos}
                                            </td>

                                            <td>
                                                {solicitud.numero_documento}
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
                                                <span className={`docente-estado ${obtenerClaseEstado(solicitud.estado)}`}>
                                                    {solicitud.estado}
                                                </span>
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

export default PanelDocente;
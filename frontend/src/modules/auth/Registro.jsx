import { useState } from 'react';
import './Registro.css';

function Registro({ alVolverLogin }) {
    const [datos, setDatos] = useState({
        tipoDocumento: '',
        numeroDocumento: '',
        nombres: '',
        apellidos: '',
        correo: '',
        contrasena: '',
        confirmarContrasena: ''
    });

    const [mensaje, setMensaje] = useState('');
    const [cargando, setCargando] = useState(false);

    const manejarCambio = (evento) => {
        const { name, value } = evento.target;

        setDatos((datosAnteriores) => ({
            ...datosAnteriores,
            [name]: value
        }));
    };

    const manejarRegistro = async (evento) => {

    evento.preventDefault();

    setMensaje('');

    // Comprobar que las contraseñas coincidan
    if (datos.contrasena !== datos.confirmarContrasena) {
        setMensaje('Las contraseñas no coinciden.');
        return;
    }

    try {

        setCargando(true);

        // Enviar información al backend
        const respuesta = await fetch(
            'http://localhost:3000/api/auth/registro',
            {
                method: 'POST',

                headers: {
                    'Content-Type': 'application/json'
                },

                body: JSON.stringify(datos)
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || 'No fue posible crear la cuenta.');
        }

        // Mostrar confirmación
        setMensaje(resultado.mensaje);

        // Limpiar las contraseñas
        setDatos((datosAnteriores) => ({
            ...datosAnteriores,
            contrasena: '',
            confirmarContrasena: ''
        }));

    } catch (error) {

        console.error('Error al registrar:', error);

        setMensaje(
            error.message === 'Failed to fetch'
                ? 'No fue posible conectar con el servidor. Comprueba que el backend esté funcionando.'
                : error.message
        );

    } finally {

        setCargando(false);

    }

};

    return (
        <main className="registro-contenedor">

            {/* PANEL INSTITUCIONAL */}
            <section className="registro-panel-institucional">

                <div className="registro-emblema">
                    <svg
                        viewBox="0 0 100 100"
                        role="img"
                        aria-label="Emblema institucional"
                    >
                        <circle cx="50" cy="50" r="47" fill="#FFFFFF" />

                        <path
                            d="M18 40 L50 22 L82 40 Z"
                            fill="#16A085"
                        />

                        <path
                            d="M23 42 H77 V72 H23 Z"
                            fill="#2563EB"
                        />

                        <path d="M31 45 V68" stroke="white" strokeWidth="5" />
                        <path d="M45 45 V68" stroke="white" strokeWidth="5" />
                        <path d="M59 45 V68" stroke="white" strokeWidth="5" />
                        <path d="M73 45 V68" stroke="white" strokeWidth="5" />

                        <path
                            d="M18 73 H82 V79 H18 Z"
                            fill="#16A085"
                        />

                        <path
                            d="M44 58 Q50 53 56 58 V72 H44 Z"
                            fill="#FFFFFF"
                        />

                        <path
                            d="M50 10 L72 19 L50 28 L28 19 Z"
                            fill="#2563EB"
                        />

                        <path
                            d="M68 21 V31"
                            stroke="#16A085"
                            strokeWidth="3"
                        />
                    </svg>
                </div>

                <h1>
                    Sistema de<br />
                    Prematrícula<br />
                    Escolar
                </h1>

                <div className="registro-linea"></div>

                <p>
                    Formamos hoy, el<br />
                    futuro de mañana
                </p>

            </section>


            {/* FORMULARIO DE REGISTRO */}
            <section className="registro-panel-formulario">

                <div className="registro-formulario-contenido">

                    <button
                        type="button"
                        className="registro-retorno"
                        onClick={alVolverLogin}
                    >
                        ← Volver al inicio de sesión
                    </button>

                    <h2>Crear una cuenta</h2>

                    <p className="registro-subtitulo">
                        Registra tus datos para ingresar al sistema.
                    </p>

                    <form onSubmit={manejarRegistro}>

                        <div className="registro-campos">

                            {/* Tipo de documento */}
                            <div className="registro-campo">

                                <label htmlFor="tipoDocumento">
                                    Tipo de documento
                                </label>

                                <select
                                    id="tipoDocumento"
                                    name="tipoDocumento"
                                    value={datos.tipoDocumento}
                                    onChange={manejarCambio}
                                    required
                                >
                                    <option value="">
                                        Selecciona una opción
                                    </option>

                                    <option value="TI">
                                        Tarjeta de identidad
                                    </option>

                                    <option value="CC">
                                        Cédula de ciudadanía
                                    </option>

                                    <option value="CE">
                                        Cédula de extranjería
                                    </option>

                                    <option value="PPT">
                                        Permiso por protección temporal
                                    </option>

                                    <option value="Otro">
                                        Otro
                                    </option>
                                </select>

                            </div>


                            {/* Número de documento */}
                            <div className="registro-campo">

                                <label htmlFor="numeroDocumento">
                                    Número de documento
                                </label>

                                <input
                                    type="text"
                                    id="numeroDocumento"
                                    name="numeroDocumento"
                                    placeholder="Ingresa tu documento"
                                    value={datos.numeroDocumento}
                                    onChange={manejarCambio}
                                    maxLength="20"
                                    required
                                />

                            </div>


                            {/* Nombres */}
                            <div className="registro-campo">

                                <label htmlFor="nombres">
                                    Nombres
                                </label>

                                <input
                                    type="text"
                                    id="nombres"
                                    name="nombres"
                                    placeholder="Ingresa tus nombres"
                                    value={datos.nombres}
                                    onChange={manejarCambio}
                                    maxLength="100"
                                    required
                                />

                            </div>


                            {/* Apellidos */}
                            <div className="registro-campo">

                                <label htmlFor="apellidos">
                                    Apellidos
                                </label>

                                <input
                                    type="text"
                                    id="apellidos"
                                    name="apellidos"
                                    placeholder="Ingresa tus apellidos"
                                    value={datos.apellidos}
                                    onChange={manejarCambio}
                                    maxLength="100"
                                    required
                                />

                            </div>


                            {/* Correo electrónico */}
                            <div className="registro-campo registro-campo-completo">

                                <label htmlFor="correoRegistro">
                                    Correo electrónico
                                </label>

                                <input
                                    type="email"
                                    id="correoRegistro"
                                    name="correo"
                                    placeholder="ejemplo@correo.com"
                                    value={datos.correo}
                                    onChange={manejarCambio}
                                    maxLength="100"
                                    autoComplete="email"
                                    required
                                />

                            </div>


                            {/* Contraseña */}
                            <div className="registro-campo">

                                <label htmlFor="contrasenaRegistro">
                                    Contraseña
                                </label>

                                <input
                                    type="password"
                                    id="contrasenaRegistro"
                                    name="contrasena"
                                    placeholder="Mínimo 8 caracteres"
                                    value={datos.contrasena}
                                    onChange={manejarCambio}
                                    minLength="8"
                                    autoComplete="new-password"
                                    required
                                />

                            </div>


                            {/* Confirmar contraseña */}
                            <div className="registro-campo">

                                <label htmlFor="confirmarContrasena">
                                    Confirmar contraseña
                                </label>

                                <input
                                    type="password"
                                    id="confirmarContrasena"
                                    name="confirmarContrasena"
                                    placeholder="Repite tu contraseña"
                                    value={datos.confirmarContrasena}
                                    onChange={manejarCambio}
                                    minLength="8"
                                    autoComplete="new-password"
                                    required
                                />

                            </div>

                        </div>


                        <div className="registro-nota-rol">
                            Tu cuenta será registrada con el rol de estudiante.
                        </div>


                        <button
    type="submit"
    className="registro-boton"
    disabled={cargando}
>
    {cargando ? 'Creando cuenta...' : 'Crear cuenta'}
</button>


                        {mensaje && (
                            <p className="registro-mensaje" role="status">
                                {mensaje}
                            </p>
                        )}

                    </form>


                    <p className="registro-inicio">
                        ¿Ya tienes una cuenta?

                        <button
                            type="button"
                            onClick={alVolverLogin}
                        >
                            Inicia sesión
                        </button>
                    </p>

                </div>

            </section>

        </main>
    );
}

export default Registro;
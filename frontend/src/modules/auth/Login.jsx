import { useState } from 'react';
import './Login.css';

function Login({ alIrARegistro, alIniciarSesion }) {
    const [mostrarContrasena, setMostrarContrasena] = useState(false);
    const [mensaje, setMensaje] = useState('');
    const [cargando, setCargando] = useState(false);

    const manejarEnvio = async (evento) => {
    evento.preventDefault();

    setMensaje('');

    try {
        setCargando(true);

        const correo = evento.target.correo.value;
        const contrasena = evento.target.contrasena.value;

        const respuesta = await fetch(
            'http://localhost:3000/api/auth/login',
            {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    correo,
                    contrasena
                })
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                resultado.mensaje || 'No fue posible iniciar sesión.'
            );
        }

        // Enviar los datos del usuario a App.jsx
        alIniciarSesion(resultado.usuario);

    } catch (error) {
        console.error('Error de inicio de sesión:', error);

        setMensaje(
            error.message === 'Failed to fetch'
                ? 'No fue posible conectar con el servidor.'
                : error.message
        );

    } finally {
        setCargando(false);
    }
};

    return (
        <main className="login-contenedor">

            {/* PANEL INSTITUCIONAL */}
            <section className="login-panel-institucional">

                {/* Emblema institucional */}
                <div className="login-logo">
                    <svg
                        viewBox="0 0 100 100"
                        role="img"
                        aria-label="Emblema institucional"
                    >
                        <circle
                            cx="50"
                            cy="50"
                            r="47"
                            fill="#FFFFFF"
                        />

                        {/* Techo del colegio */}
                        <path
                            d="M18 40 L50 22 L82 40 Z"
                            fill="#16A085"
                        />

                        {/* Estructura del edificio */}
                        <path
                            d="M23 42 H77 V72 H23 Z"
                            fill="#2563EB"
                        />

                        {/* Columnas */}
                        <path
                            d="M31 45 V68"
                            stroke="white"
                            strokeWidth="5"
                        />

                        <path
                            d="M45 45 V68"
                            stroke="white"
                            strokeWidth="5"
                        />

                        <path
                            d="M59 45 V68"
                            stroke="white"
                            strokeWidth="5"
                        />

                        <path
                            d="M73 45 V68"
                            stroke="white"
                            strokeWidth="5"
                        />

                        {/* Base del edificio */}
                        <path
                            d="M18 73 H82 V79 H18 Z"
                            fill="#16A085"
                        />

                        {/* Puerta */}
                        <path
                            d="M44 58 Q50 53 56 58 V72 H44 Z"
                            fill="#FFFFFF"
                        />

                        {/* Birrete */}
                        <path
                            d="M50 10 L72 19 L50 28 L28 19 Z"
                            fill="#2563EB"
                        />

                        {/* Borla del birrete */}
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

                <div className="login-linea" />

                <p className="login-eslogan">
                    Formamos hoy, el<br />
                    futuro de mañana
                </p>

                <div className="login-ilustracion" aria-hidden="true">
                    <span>✎</span>
                    <span>▥</span>
                    <span>📚</span>
                    <span>▤</span>
                </div>

            </section>


            {/* PANEL DE INICIO DE SESIÓN */}
            <section className="login-panel-formulario">

                <div className="login-formulario-contenido">

                    <h2>Bienvenido</h2>

                    <p className="login-subtitulo">
                        Inicia sesión para continuar
                    </p>

                    <form onSubmit={manejarEnvio}>

                        {/* Campo de correo */}
                        <div className="login-campo">

                            <label htmlFor="correoLogin">
                                Usuario o correo electrónico
                            </label>

                            <input
                                type="email"
                                id="correoLogin"
                                name="correo"
                                placeholder="Ingrese su correo electrónico"
                                autoComplete="username"
                                required
                            />

                        </div>


                        {/* Campo de contraseña */}
                        <div className="login-campo">

                            <label htmlFor="contrasenaLogin">
                                Contraseña
                            </label>

                            <div className="login-contrasena">

                                <input
                                    type={
                                        mostrarContrasena
                                            ? 'text'
                                            : 'password'
                                    }
                                    id="contrasenaLogin"
                                    name="contrasena"
                                    placeholder="Ingrese su contraseña"
                                    autoComplete="current-password"
                                    required
                                />

                                <button
                                    type="button"
                                    className="login-mostrar"
                                    onClick={() =>
                                        setMostrarContrasena(
                                            !mostrarContrasena
                                        )
                                    }
                                    aria-label={
                                        mostrarContrasena
                                            ? 'Ocultar contraseña'
                                            : 'Mostrar contraseña'
                                    }
                                >
                                    {mostrarContrasena ? 'Ocultar' : 'Ver'}
                                </button>

                            </div>

                        </div>


                        {/* Opciones adicionales */}
                        <div className="login-opciones">

                            <label className="login-recordar">

                                <input
                                    type="checkbox"
                                    name="recordarme"
                                />

                                Recordarme

                            </label>

                            <button
                                type="button"
                                className="login-enlace"
                                onClick={() =>
                                    setMensaje(
                                        'La recuperación de contraseña estará disponible próximamente.'
                                    )
                                }
                            >
                                ¿Olvidaste tu contraseña?
                            </button>

                        </div>


                        {/* Botón de inicio de sesión */}
                        <button
    type="submit"
    className="login-boton"
    disabled={cargando}
>
    {cargando ? 'Verificando...' : 'Iniciar sesión'}
</button>


                        {/* Enlace de registro */}
                        <p className="login-registro">

                            ¿No tienes una cuenta?

                            <button
                                type="button"
                                onClick={() => {
                                    setMensaje('');
                                    alIrARegistro();
                                }}
                            >
                                Regístrate aquí
                            </button>

                        </p>


                        {/* Mensajes del sistema */}
                        {mensaje && (
                            <p
                                className="login-mensaje"
                                role="status"
                            >
                                {mensaje}
                            </p>
                        )}

                    </form>

                </div>


                {/* ESPACIO DE AYUDA POR WHATSAPP */}
                <section className="login-ayuda">

                    <span className="login-ayuda-icono">
                        ?
                    </span>

                    <span className="login-ayuda-texto">
                        ¿Necesitas ayuda?
                    </span>

                    <a
                        href="https://wa.me/573134040321?text=Hola%2C%20necesito%20ayuda."
                        target="_blank"
                        rel="noopener noreferrer"
                        className="login-ayuda-boton"
                    >
                        WhatsApp
                    </a>

                </section>

            </section>

        </main>
    );
}

export default Login;
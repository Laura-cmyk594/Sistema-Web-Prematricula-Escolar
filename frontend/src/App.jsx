import { useState, useEffect } from 'react';

import './App.css';

import Login from './modules/auth/Login';
import Registro from './modules/auth/Registro';
import PanelEstudiante from './modules/estudiante/PanelEstudiante';
import FormularioPrematricula from './modules/prematricula/FormularioPrematricula';
import PanelAdministrador from './modules/administrador/PanelAdministrador';
import PanelDocente from './modules/docente/PanelDocente';

function App() {

    const [pantalla, setPantalla] = useState('verificando');
    const [usuario, setUsuario] = useState(null);


    // VERIFICAR SESIÓN
    useEffect(() => {

        const verificarSesion = async () => {

            try {

                const respuesta = await fetch(
                    'http://localhost:3000/api/auth/sesion',
                    {
                        credentials: 'include'
                    }
                );

                if (respuesta.status === 401) {
                    setPantalla('login');
                    return;
                }

                if (!respuesta.ok) {
                    throw new Error('No fue posible verificar la sesión.');
                }

                const resultado = await respuesta.json();

                setUsuario(resultado.usuario);
                setPantalla('panel');

            } catch (error) {

                console.error('Error al verificar sesión:', error);
                setPantalla('login');

            }
        };

        verificarSesion();

    }, []);


    // INICIAR SESIÓN
    const manejarInicioSesion = (datosUsuario) => {

        setUsuario(datosUsuario);
        setPantalla('panel');

    };


    // CERRAR SESIÓN
    const cerrarSesion = async () => {

        try {

            await fetch(
                'http://localhost:3000/api/auth/logout',
                {
                    method: 'POST',
                    credentials: 'include'
                }
            );

        } catch (error) {

            console.error('Error al cerrar sesión:', error);

        } finally {

            setUsuario(null);
            setPantalla('login');

        }
    };


    return (

        <div className="aplicacion">

            {/* VERIFICAR SESIÓN */}
            {pantalla === 'verificando' && (

                <div className="panel-temporal">
                    <h2>Verificando acceso...</h2>
                    <p>Estamos comprobando tu sesión.</p>
                </div>

            )}


            {/* LOGIN */}
            {pantalla === 'login' && (

                <Login
                    alIrARegistro={() => setPantalla('registro')}
                    alIniciarSesion={manejarInicioSesion}
                />

            )}


            {/* REGISTRO */}
            {pantalla === 'registro' && (

                <Registro
                    alVolverLogin={() => setPantalla('login')}
                />

            )}


            {/* PANEL DEL ESTUDIANTE */}
            {pantalla === 'panel' &&
                usuario &&
                String(usuario?.rol || '').trim().toLowerCase() === 'estudiante' && (

                    <PanelEstudiante
                        usuario={usuario}
                        alNuevaPrematricula={() => setPantalla('prematricula')}
                        alCerrarSesion={cerrarSesion}
                    />

                )}

                {pantalla === 'panel' &&
    usuario &&
    String(usuario?.rol || '').trim().toLowerCase() === 'administrador' && (
        <PanelAdministrador
            usuario={usuario}
            alCerrarSesion={cerrarSesion}
        />
    )}


            {/* NUEVA PREMATRÍCULA */}
            {pantalla === 'prematricula' && usuario && (

                <main className="pantalla-prematricula">

                    <button
                        className="volver-panel"
                        onClick={() => setPantalla('panel')}
                    >
                        ← Volver al panel
                    </button>

                    <FormularioPrematricula usuario={usuario} />

                </main>

            )}


            {/* PANEL DEL DOCENTE */}
{pantalla === 'panel' &&
    usuario &&
    String(usuario?.rol || '').trim().toLowerCase() === 'docente' && (

        <PanelDocente
            usuario={usuario}
            alCerrarSesion={cerrarSesion}
        />

    )}


{/* PANEL TEMPORAL PARA OTROS ROLES */}
{pantalla === 'panel' &&
    usuario &&
    !['estudiante', 'administrador', 'docente'].includes(
        String(usuario?.rol || '').trim().toLowerCase()
    ) && (

        <main className="panel-temporal">

            <h1>
                Bienvenido, {usuario.nombres}
            </h1>

            <h2>
                Panel de {usuario.rol}
            </h2>

            <p>
                Estamos preparando las herramientas
                correspondientes a tu perfil.
            </p>

            <button
                className="panel-cerrar-sesion"
                onClick={cerrarSesion}
            >
                Cerrar sesión
            </button>

        </main>

    )}

        </div>

    );

}

export default App;
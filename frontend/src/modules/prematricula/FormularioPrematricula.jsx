import { useState, useEffect } from 'react';

// Dirección del servidor backend.
const API_URL = 'http://localhost:3000';

// Componente encargado del registro de solicitudes.
function FormularioPrematricula({ usuario }) {

  const [mensaje, setMensaje] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [errorCatalogos, setErrorCatalogos] = useState('');

  // DOCUMENTOS DEL ESTUDIANTE
const [archivosSeleccionados, setArchivosSeleccionados] = useState([]);
const [idPrematriculaPendiente, setIdPrematriculaPendiente] = useState(null);

  // Datos consultados desde MySQL.
  const [instituciones, setInstituciones] = useState([]);
  const [sedes, setSedes] = useState([]);
  const [grados, setGrados] = useState([]);

  // Selecciones realizadas por el usuario.
  const [institucionSeleccionada, setInstitucionSeleccionada] = useState('');
  const [sedeSeleccionada, setSedeSeleccionada] = useState('');
  const [gradoSeleccionado, setGradoSeleccionado] = useState('');

  // Estados de carga.
  const [cargandoInstituciones, setCargandoInstituciones] = useState(true);
  const [cargandoSedes, setCargandoSedes] = useState(false);
  const [cargandoGrados, setCargandoGrados] = useState(false);

  // Consultar las instituciones al cargar el formulario.
  useEffect(() => {
    let componenteActivo = true;

    const cargarInstituciones = async () => {
      try {
        const respuesta = await fetch(`${API_URL}/api/instituciones`);

        if (!respuesta.ok) {
          throw new Error('No fue posible consultar las instituciones.');
        }

        const datos = await respuesta.json();

        if (componenteActivo) {
          setInstituciones(datos);
        }

      } catch (error) {
        if (componenteActivo) {
          setErrorCatalogos(error.message);
        }

      } finally {
        if (componenteActivo) {
          setCargandoInstituciones(false);
        }
      }
    };

    cargarInstituciones();

    return () => {
      componenteActivo = false;
    };
  }, []);

  // Consultar las sedes cuando se selecciona una institución.
  const manejarCambioInstitucion = async (evento) => {
    const idInstitucion = evento.target.value;

    setInstitucionSeleccionada(idInstitucion);
    setSedeSeleccionada('');
    setGradoSeleccionado('');

    setSedes([]);
    setGrados([]);

    setErrorCatalogos('');
    setMensaje('');

    if (!idInstitucion) return;

    try {
      setCargandoSedes(true);

      const respuesta = await fetch(
        `${API_URL}/api/instituciones/${idInstitucion}/sedes`
      );

      if (!respuesta.ok) {
        throw new Error('No fue posible consultar las sedes.');
      }

      const datos = await respuesta.json();
      setSedes(datos);

    } catch (error) {
      setErrorCatalogos(error.message);

    } finally {
      setCargandoSedes(false);
    }
  };

  // Consultar los grados cuando se selecciona una sede.
  const manejarCambioSede = async (evento) => {
    const idSede = evento.target.value;

    setSedeSeleccionada(idSede);
    setGradoSeleccionado('');
    setGrados([]);

    setErrorCatalogos('');
    setMensaje('');

    if (!idSede) return;

    try {
      setCargandoGrados(true);

      const respuesta = await fetch(
        `${API_URL}/api/sedes/${idSede}/grados`
      );

      if (!respuesta.ok) {
        throw new Error('No fue posible consultar los grados.');
      }

      const datos = await respuesta.json();
      setGrados(datos);

    } catch (error) {
      setErrorCatalogos(error.message);

    } finally {
      setCargandoGrados(false);
    }
  };

  // SELECCIONAR CADA DOCUMENTO POR SEPARADO
const seleccionarDocumento = (tipo, evento) => {

    const archivo = evento.target.files?.[0];

    setArchivosSeleccionados((anteriores) => [

        ...anteriores.filter(
            documento => documento.tipo !== tipo
        ),

        ...(archivo ? [{ tipo, archivo }] : [])

    ]);

    setErrorCatalogos('');

};

  // REGISTRAR LA PREMATRÍCULA Y CARGAR LOS DOCUMENTOS
const manejarEnvio = async (evento) => {

    evento.preventDefault();

    const formulario = evento.currentTarget;
    const datos = new FormData(formulario);

    setMensaje('');
    setErrorCatalogos('');

    // VALIDAR LOS DOCUMENTOS
    if (archivosSeleccionados.length === 0) {
        setErrorCatalogos('Debes seleccionar al menos un documento.');
        return;
    }

    if (archivosSeleccionados.length > 10) {
        setErrorCatalogos('Puedes seleccionar máximo 10 documentos.');
        return;
    }

    const extensionesPermitidas = [
        'pdf',
        'jpg',
        'jpeg',
        'png'
    ];

    for (const elemento of archivosSeleccionados) {

    const archivo = elemento.archivo;

    if (!archivo) {
        setErrorCatalogos('Hay un documento que no se seleccionó correctamente.');
        return;
    }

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
        setErrorCatalogos(
            `El archivo ${archivo.name} tiene un formato no permitido.`
        );
        return;
    }

    // La fotografía solamente admite imágenes
    if (
        elemento.tipo === 'Fotografía reciente del estudiante' &&
        !['jpg', 'jpeg', 'png'].includes(extension)
    ) {
        setErrorCatalogos(
            'La fotografía del estudiante debe estar en formato JPG o PNG.'
        );
        return;
    }

    if (archivo.size > 5 * 1024 * 1024) {
        setErrorCatalogos(
            `El archivo ${archivo.name} supera el límite de 5 MB.`
        );
        return;
    }

}

    setEnviando(true);

    let idPrematricula = idPrematriculaPendiente;

    try {

        // PRIMERA PARTE: REGISTRAR LA PREMATRÍCULA
        // Si ya fue registrada anteriormente, no volver a crearla.

        if (!idPrematricula) {

            const informacion = {

                fechaNacimiento: datos.get('fechaNacimiento'),

                direccion: datos.get('direccion'),

                telefono: datos.get('telefono'),

                colegioAnterior: datos.get('colegioAnterior'),

                idSedeGrado: Number(datos.get('id_sede_grado')),

                anioLectivo: Number(datos.get('anioLectivo')),

                acudiente: {

                    tipoDocumento: datos.get('acudienteTipoDocumento'),

                    numeroDocumento: datos.get('acudienteNumeroDocumento'),

                    nombres: datos.get('acudienteNombres'),

                    apellidos: datos.get('acudienteApellidos'),

                    telefono: datos.get('acudienteTelefono'),

                    correo: datos.get('acudienteCorreo'),

                    parentesco: datos.get('parentesco')

                }

            };

            const respuesta = await fetch(
                `${API_URL}/api/prematriculas`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    credentials: 'include',
                    body: JSON.stringify(informacion)
                }
            );

            const resultado = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    resultado.mensaje || 'No fue posible registrar la prematrícula.'
                );
            }

            idPrematricula = Number(resultado.idPrematricula);

            if (
                !Number.isInteger(idPrematricula) ||
                idPrematricula <= 0
            ) {
                throw new Error(
                    'No se recibió un número válido de prematrícula.'
                );
            }

            // Guardar el número para evitar registros duplicados
            setIdPrematriculaPendiente(idPrematricula);

            setMensaje(
                `Solicitud #${idPrematricula} registrada. Ahora estamos cargando tus documentos.`
            );

        }


        const datosArchivos = new FormData();

archivosSeleccionados.forEach((elemento) => {

    const archivo = elemento.archivo;

    const extension = archivo.name
        .split('.')
        .pop()
        .toLowerCase();

    // Guardar el documento con su categoría correspondiente
    const nombreArchivo = `${elemento.tipo}.${extension}`;

    datosArchivos.append(
        'documentos',
        archivo,
        nombreArchivo
    );

});

        const respuestaDocumentos = await fetch(
            `${API_URL}/api/prematriculas/${idPrematricula}/documentos`,
            {
                method: 'POST',
                credentials: 'include',
                body: datosArchivos
            }
        );

        const resultadoDocumentos = await respuestaDocumentos.json();

        if (!respuestaDocumentos.ok) {
            throw new Error(
                resultadoDocumentos.mensaje ||
                'No fue posible cargar los documentos.'
            );
        }


        // CONFIRMAR EL PROCESO COMPLETO

        setMensaje(
            `¡Excelente! La solicitud #${idPrematricula} y sus documentos fueron registrados correctamente.`
        );

        // Limpiar el formulario
        formulario.reset();

        setInstitucionSeleccionada('');
        setSedeSeleccionada('');
        setGradoSeleccionado('');

        setSedes([]);
        setGrados([]);

        setArchivosSeleccionados([]);
        setIdPrematriculaPendiente(null);

    } catch (error) {

        console.error('Error en el registro de prematrícula:', error);

        setErrorCatalogos(error.message);

        if (idPrematricula) {

            setMensaje(
                `Tu solicitud #${idPrematricula} ya está registrada. Puedes volver a intentar la carga de los documentos sin registrar otra solicitud.`
            );

        }

    } finally {

        setEnviando(false);

    }

};

  // Obtener la fecha actual.
  const hoy = new Date();

  const fechaMaxima = `${hoy.getFullYear()}-${String(
    hoy.getMonth() + 1
  ).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;

  return (
    <main className="contenido">

      {/* Título y descripción */}
      <section className="titulo-seccion">
        <h2>Solicitud de Pre-Matrícula</h2>
        <p>
          Complete la información solicitada para iniciar
          el proceso de pre-matrícula.
        </p>
      </section>

      <form className="formulario" onSubmit={manejarEnvio}>

        {/* DATOS DE LA CUENTA */}
<section className="grupo-formulario">

    <h3>1. Datos de la cuenta</h3>

    <p>
        Esta solicitud se registrará utilizando la cuenta
        con la que has iniciado sesión.
    </p>

    <div className="fila-campos">

        <div className="campo">
            <label>Nombre del estudiante</label>

            <input
                type="text"
                value={`${usuario?.nombres || ''} ${usuario?.apellidos || ''}`}
                readOnly
            />
        </div>

        <div className="campo">
            <label>Correo electrónico</label>

            <input
                type="email"
                value={usuario?.correo || ''}
                readOnly
            />
        </div>

    </div>

</section>


{/* DATOS PERSONALES DEL ESTUDIANTE */}
<section className="grupo-formulario">

    <h3>2. Datos personales del estudiante</h3>

    <div className="fila-campos">

        <div className="campo">

            <label htmlFor="fechaNacimiento">
                Fecha de nacimiento
            </label>

            <input
                type="date"
                id="fechaNacimiento"
                name="fechaNacimiento"
                max={fechaMaxima}
                required
            />

        </div>

        <div className="campo">

            <label htmlFor="direccion">
                Dirección de residencia
            </label>

            <input
                type="text"
                id="direccion"
                name="direccion"
                placeholder="Ingrese su dirección"
                minLength={5}
                maxLength={150}
                required
            />

        </div>

    </div>

</section>
        <h3>3. Información académica</h3>
        <section className="grupo-formulario">
          <div className="campo">
    <label htmlFor="anioLectivo">Año lectivo</label>

    <input
        type="number"
        id="anioLectivo"
        name="anioLectivo"
        min={new Date().getFullYear()}
        max={new Date().getFullYear() + 5}
        defaultValue={new Date().getFullYear()}
        required
    />
</div>

          {/* Selección de institución */}
          <div className="campo">
            <label htmlFor="institucion">
              Institución educativa
            </label>

            <select
              id="institucion"
              name="id_institucion"
              value={institucionSeleccionada}
              onChange={manejarCambioInstitucion}
              required
            >
              <option value="" disabled>
                {cargandoInstituciones
                  ? 'Cargando instituciones...'
                  : 'Seleccione una institución'}
              </option>

              {instituciones.map((institucion) => (
                <option
                  key={institucion.id_institucion}
                  value={institucion.id_institucion}
                >
                  {institucion.nombre_institucion}
                </option>
              ))}
            </select>
          </div>

          {/* Selección de sede */}
          <div className="campo">
            <label htmlFor="sede">Sede educativa</label>

            <select
              id="sede"
              name="id_sede"
              value={sedeSeleccionada}
              onChange={manejarCambioSede}
              disabled={!institucionSeleccionada || cargandoSedes}
              required
            >
              <option value="" disabled>
                {cargandoSedes
                  ? 'Cargando sedes...'
                  : 'Seleccione una sede'}
              </option>

              {sedes.map((sede) => (
                <option
                  key={sede.id_sede}
                  value={sede.id_sede}
                >
                  {sede.nombre_sede}
                </option>
              ))}
            </select>
          </div>

          {/* Selección de grado */}
          <div className="campo">
            <label htmlFor="grado">Grado solicitado</label>

            <select
              id="grado"
              name="id_sede_grado"
              value={gradoSeleccionado}
              onChange={(evento) => {
                setGradoSeleccionado(evento.target.value);
                setMensaje('');
              }}
              disabled={!sedeSeleccionada || cargandoGrados}
              required
            >
              <option value="" disabled>
                {cargandoGrados
                  ? 'Cargando grados...'
                  : 'Seleccione el grado'}
              </option>

              {grados.map((grado) => (
                <option
                  key={grado.id_sede_grado}
                  value={grado.id_sede_grado}
                >
                  {grado.nombre_grado}
                </option>
              ))}
            </select>
          </div>

          <div className="campo">
            <label htmlFor="colegioAnterior">
              Último colegio donde estudió
            </label>
            <input
              type="text"
              id="colegioAnterior"
              name="colegioAnterior"
              placeholder="Ingrese el nombre del colegio"
              minLength={2}
              maxLength={100}
              pattern="[A-Za-zÁÉÍÓÚáéíóúÑñÜü0-9'.,&() -]{2,100}"
              title="Ingrese un nombre de colegio de máximo 100 caracteres."
            />
          </div>
        </section>

        <h3>4. Información de contacto</h3>
        <section className="grupo-formulario">
          
          <div className="campo">
            <label htmlFor="telefono">Teléfono de contacto</label>
            <input
              type="tel"
              id="telefono"
              name="telefono"
              placeholder="Ingrese un teléfono de contacto"
              minLength={10}
              maxLength={10}
              pattern="[0-9]{10}"
              inputMode="numeric"
              title="Ingrese un teléfono de contacto de exactamente 10 dígitos, sin espacios ni símbolos."
              required
            />
          </div>
        </section>

        {/* Mensaje de error de consultas */}
        {errorCatalogos && (
          <p className="mensaje-informativo" role="alert">
            {errorCatalogos}
          </p>
        )}

<h3>5. Información del acudiente</h3>
<section className="grupo-formulario">

    <div className="fila-campos">
        <div className="campo">
            <label htmlFor="acudienteTipoDocumento">
                Tipo de documento
            </label>

            <select
                id="acudienteTipoDocumento"
                name="acudienteTipoDocumento"
                defaultValue=""
                required
            >
                <option value="" disabled>
                    Seleccione una opción
                </option>
                <option value="CC">Cédula de ciudadanía</option>
                <option value="CE">Cédula de extranjería</option>
                <option value="TI">Tarjeta de identidad</option>
                <option value="RC">Registro civil</option>
                <option value="PAS">Pasaporte</option>
            </select>
        </div>

        <div className="campo">
            <label htmlFor="acudienteNumeroDocumento">
                Número de documento
            </label>

            <input
                type="text"
                id="acudienteNumeroDocumento"
                name="acudienteNumeroDocumento"
                minLength={5}
                maxLength={20}
                pattern="[0-9]{5,20}"
                inputMode="numeric"
                required
            />
        </div>
    </div>

    <div className="fila-campos">
        <div className="campo">
            <label htmlFor="acudienteNombres">Nombres</label>

            <input
                type="text"
                id="acudienteNombres"
                name="acudienteNombres"
                minLength={2}
                maxLength={100}
                pattern="[A-Za-zÁÉÍÓÚáéíóúÑñÜü' -]+"
                required
            />
        </div>

        <div className="campo">
            <label htmlFor="acudienteApellidos">Apellidos</label>

            <input
                type="text"
                id="acudienteApellidos"
                name="acudienteApellidos"
                minLength={2}
                maxLength={100}
                pattern="[A-Za-zÁÉÍÓÚáéíóúÑñÜü' -]+"
                required
            />
        </div>
    </div>

    <div className="fila-campos">
        <div className="campo">
            <label htmlFor="acudienteTelefono">Teléfono</label>

            <input
                type="tel"
                id="acudienteTelefono"
                name="acudienteTelefono"
                minLength={10}
                maxLength={10}
                pattern="[0-9]{10}"
                inputMode="numeric"
                required
            />
        </div>

        <div className="campo">
            <label htmlFor="acudienteCorreo">Correo electrónico</label>

            <input
                type="email"
                id="acudienteCorreo"
                name="acudienteCorreo"
                maxLength={100}
            />
        </div>
    </div>

    <div className="campo">
        <label htmlFor="parentesco">
            Parentesco con el estudiante
        </label>

        <select
            id="parentesco"
            name="parentesco"
            defaultValue=""
            required
        >
            <option value="" disabled>
                Seleccione el parentesco
            </option>
            <option value="Madre">Madre</option>
            <option value="Padre">Padre</option>
            <option value="Abuelo/a">Abuelo/a</option>
            <option value="Tío/a">Tío/a</option>
            <option value="Hermano/a">Hermano/a</option>
            <option value="Acudiente legal">Acudiente legal</option>
            <option value="Otro">Otro</option>
        </select>
    </div>
</section>

{/* DOCUMENTOS REQUERIDOS */}

<h3>6. Documentos requeridos</h3>

<section className="grupo-formulario">

    <p>
        Adjunta cada documento en el espacio correspondiente.
        Verifica que las imágenes sean legibles y que los archivos
        estén completos.
    </p>


    {/* DOCUMENTO DEL ESTUDIANTE */}

    <div className="campo documento-campo">

        <label htmlFor="documentoEstudiante">
            1. Documento de identidad del estudiante
        </label>

        <input
            type="file"
            id="documentoEstudiante"
            accept=".pdf,.jpg,.jpeg,.png"
            required={!idPrematriculaPendiente}
            onChange={(evento) =>
                seleccionarDocumento(
                    'Documento de identidad del estudiante',
                    evento
                )
            }
        />

        <small>
            Adjunta la tarjeta de identidad, cédula o documento correspondiente.
        </small>

        {archivosSeleccionados.find(
            d => d.tipo === 'Documento de identidad del estudiante'
        ) && (
            <p className="archivo-seleccionado">
                ✓ {archivosSeleccionados.find(
                    d => d.tipo === 'Documento de identidad del estudiante'
                ).archivo.name}
            </p>
        )}

    </div>


    {/* DOCUMENTO DEL ACUDIENTE */}

    <div className="campo documento-campo">

        <label htmlFor="documentoAcudiente">
            2. Documento de identidad del acudiente
        </label>

        <input
            type="file"
            id="documentoAcudiente"
            accept=".pdf,.jpg,.jpeg,.png"
            required={!idPrematriculaPendiente}
            onChange={(evento) =>
                seleccionarDocumento(
                    'Documento de identidad del acudiente',
                    evento
                )
            }
        />

        <small>
            Adjunta una copia legible del documento del acudiente.
        </small>

        {archivosSeleccionados.find(
            d => d.tipo === 'Documento de identidad del acudiente'
        ) && (
            <p className="archivo-seleccionado">
                ✓ {archivosSeleccionados.find(
                    d => d.tipo === 'Documento de identidad del acudiente'
                ).archivo.name}
            </p>
        )}

    </div>


    {/* CERTIFICADO DE ESTUDIOS */}

    <div className="campo documento-campo">

        <label htmlFor="certificadoEstudios">
            3. Certificado de estudios o último boletín
        </label>

        <input
            type="file"
            id="certificadoEstudios"
            accept=".pdf,.jpg,.jpeg,.png"
            required={!idPrematriculaPendiente}
            onChange={(evento) =>
                seleccionarDocumento(
                    'Certificado de estudios o último boletín',
                    evento
                )
            }
        />

        <small>
            Adjunta el certificado o boletín académico correspondiente.
        </small>

        {archivosSeleccionados.find(
            d => d.tipo === 'Certificado de estudios o último boletín'
        ) && (
            <p className="archivo-seleccionado">
                ✓ {archivosSeleccionados.find(
                    d => d.tipo === 'Certificado de estudios o último boletín'
                ).archivo.name}
            </p>
        )}

    </div>


    {/* CERTIFICADO DE SALUD */}

    <div className="campo documento-campo">

        <label htmlFor="certificadoSalud">
            4. Certificado de afiliación a salud (EPS)
        </label>

        <input
            type="file"
            id="certificadoSalud"
            accept=".pdf,.jpg,.jpeg,.png"
            required={!idPrematriculaPendiente}
            onChange={(evento) =>
                seleccionarDocumento(
                    'Certificado de afiliación a salud (EPS)',
                    evento
                )
            }
        />

        <small>
            Adjunta el certificado de afiliación al sistema de salud.
        </small>

        {archivosSeleccionados.find(
            d => d.tipo === 'Certificado de afiliación a salud (EPS)'
        ) && (
            <p className="archivo-seleccionado">
                ✓ {archivosSeleccionados.find(
                    d => d.tipo === 'Certificado de afiliación a salud (EPS)'
                ).archivo.name}
            </p>
        )}

    </div>


    {/* FOTOGRAFÍA */}

    <div className="campo documento-campo">

        <label htmlFor="fotografiaEstudiante">
            5. Fotografía reciente del estudiante
        </label>

        <input
            type="file"
            id="fotografiaEstudiante"
            accept=".jpg,.jpeg,.png"
            required={!idPrematriculaPendiente}
            onChange={(evento) =>
                seleccionarDocumento(
                    'Fotografía reciente del estudiante',
                    evento
                )
            }
        />

        <small>
            Adjunta una fotografía reciente y clara del estudiante.
            Formatos permitidos: JPG y PNG.
        </small>

        {archivosSeleccionados.find(
            d => d.tipo === 'Fotografía reciente del estudiante'
        ) && (
            <p className="archivo-seleccionado">
                ✓ {archivosSeleccionados.find(
                    d => d.tipo === 'Fotografía reciente del estudiante'
                ).archivo.name}
            </p>
        )}

    </div>

</section>

        {/* Botón de envío */}
        <div className="acciones-formulario">
          <button
    type="submit"
    className="boton-principal"
    disabled={enviando}
>
    {enviando
    ? 'Procesando solicitud...'
    : idPrematriculaPendiente
        ? 'Reintentar carga de documentos'
        : 'Enviar solicitud'}
</button>
        </div>

        {/* Mensaje de respuesta */}
        {mensaje && (
          <p className="mensaje-informativo" role="status">
            {mensaje}
          </p>
        )}

      </form>
    </main>
  );
}

export default FormularioPrematricula;
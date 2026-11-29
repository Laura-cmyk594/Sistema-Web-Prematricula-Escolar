# ESTÁNDAR DE CODIFICACIÓN

## 1. Introducción

Para el desarrollo del Sistema Web de Pre-Matrícula Escolar se establecieron convenciones de codificación con el propósito de mantener el código organizado, comprensible y facilitar su mantenimiento.

Estas convenciones se aplican a los archivos JavaScript, componentes React, hojas de estilo CSS y consultas SQL del proyecto.

## 2. Convenciones para JavaScript

- Se utiliza camelCase para nombrar variables y funciones.
- Los nombres deben ser descriptivos y representar su propósito.
- Se utilizan nombres en español para facilitar la comprensión del código.
- Las constantes generales pueden escribirse en mayúsculas y separar palabras con guion bajo.
- Se utilizan comentarios para identificar funciones, procesos y secciones importantes.
- Se mantiene una organización lógica de las instrucciones y funciones.

Ejemplos:

```javascript
const nombreUsuario = 'Estudiante';

const cargarSolicitudes = async () => {
    // Consultar solicitudes registradas.
};
```

## 3. Convenciones para React

- Los componentes se nombran utilizando PascalCase.
- Los componentes se organizan en archivos independientes.
- Se utilizan componentes funcionales y hooks de React.
- Los estados se administran mediante useState.
- Los efectos secundarios se gestionan mediante useEffect.
- Los nombres de las propiedades deben ser descriptivos.

Ejemplos:

```jsx
function PanelEstudiante() {
    return (
        <main>
            <h1>Panel del estudiante</h1>
        </main>
    );
}
```

## 4. Convenciones para CSS

- Se utilizan nombres descriptivos para las clases.
- Se utiliza kebab-case para nombrar clases CSS.
- Se organizan los estilos por componentes y módulos.
- Se agrupan las propiedades relacionadas.
- Se utilizan comentarios para separar secciones.
- Se incluyen reglas de adaptación para diferentes tamaños de pantalla cuando corresponde.

Ejemplo:

```css
.estudiante-contenedor {
    background: white;
    padding: 20px;
    border-radius: 10px;
}
```

## 5. Convenciones para SQL y MySQL

- Los nombres de las tablas se escriben en minúsculas.
- Los nombres de campos utilizan snake_case.
- Se utilizan claves primarias para identificar los registros.
- Se utilizan claves foráneas para establecer relaciones entre tablas.
- Se emplean restricciones para proteger la integridad de la información.
- Se utilizan consultas parametrizadas para las operaciones realizadas desde el backend.

Ejemplo:

```sql
SELECT id_usuario, nombres, apellidos
FROM usuario
WHERE id_usuario = ?;
```

## 6. Comentarios en el código

Se incorporan comentarios para identificar las principales operaciones y facilitar la comprensión de los módulos.

Ejemplos:

- Consultar solicitudes del estudiante.
- Verificar la sesión del usuario.
- Registrar una nueva prematrícula.
- Actualizar el estado de un documento.
- Consultar las notificaciones.

## 7. Organización de los archivos

El proyecto se divide en dos partes principales:

Frontend: contiene los componentes, pantallas, estilos y funcionalidades de la interfaz.

Backend: contiene el servidor, las rutas, la lógica de procesamiento y la conexión con MySQL.

La base de datos se organiza mediante tablas relacionadas que permiten almacenar usuarios, estudiantes, acudientes, prematrículas, documentos y notificaciones.

## 8. Conclusión

La aplicación de estas convenciones permite mantener una estructura organizada y facilita la lectura, modificación y mantenimiento del Sistema Web de Pre-Matrícula Escolar.

También contribuye a que el desarrollo pueda continuar de manera ordenada y que otros desarrolladores comprendan la organización del código.
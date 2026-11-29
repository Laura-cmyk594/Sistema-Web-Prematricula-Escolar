# Sistema Web de Pre-Matrícula Escolar

## 1. Descripción del proyecto

El Sistema Web de Pre-Matrícula Escolar es una aplicación desarrollada para facilitar y organizar el proceso de pre-matrícula de estudiantes en instituciones educativas.

El sistema permite registrar usuarios, gestionar solicitudes de pre-matrícula, adjuntar documentos y consultar el estado de los procesos.

La aplicación cuenta con tres perfiles de usuario: estudiante, docente y administrador.

## 2. Objetivo general

Desarrollar un sistema web que permita gestionar de manera organizada los procesos de pre-matrícula escolar, facilitando el registro de información, la recepción de documentos, la revisión de solicitudes y la comunicación entre los usuarios.

## 3. Tecnologías utilizadas

**Frontend:**
- React.
- Vite.
- JavaScript.
- HTML5.
- CSS3.

**Backend:**
- Node.js.
- Express.
- Multer.
- JSON Web Token.
- bcryptjs.

**Base de datos:**
- MySQL.
- MySQL Workbench.
- mysql2.

**Versionamiento:**
- Git.
- GitHub.

## 4. Funcionalidades del sistema

### Estudiante
- Registro e inicio de sesión.
- Registro de solicitudes de pre-matrícula.
- Selección de institución, sede y grado.
- Registro de información personal y del acudiente.
- Carga de cinco documentos requeridos.
- Consulta de solicitudes.
- Consulta de notificaciones.
- Marcar notificaciones como leídas.
- Consulta del estado de los documentos.
- Reemplazo de documentos rechazados.

### Administrador
- Consulta de solicitudes de pre-matrícula.
- Aprobación y rechazo de solicitudes.
- Gestión de usuarios.
- Asignación de roles.
- Consulta de documentos cargados.
- Visualización de archivos.
- Aprobación y rechazo de documentos.
- Registro de observaciones.
- Generación de notificaciones.

### Docente
- Consulta de solicitudes de pre-matrícula.
- Visualización de información académica.
- Consulta de los estados de las solicitudes.

## 5. Estructura del proyecto

```text
Sistema_PreMatricula_Web/
│
├── backend/
│   ├── routes/
│   │   ├── auth.js
│   │   ├── documentos.js
│   │   └── prematricula.js
│   ├── db.js
│   ├── server.js
│   ├── package.json
│   └── .env.example
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   └── modules/
│   │       ├── administrador/
│   │       ├── auth/
│   │       ├── docente/
│   │       ├── estudiante/
│   │       └── prematricula/
│   └── package.json
│
├── database/
│   └── prematricula_escolar.sql
│
├── .gitignore
└── README.md
```

## 6. Requisitos para ejecutar el proyecto

Se requiere tener instalado:

- Node.js y npm.
- MySQL Server.
- MySQL Workbench.
- Visual Studio Code.
- Git.

## 7. Configuración de la base de datos

1. Abrir MySQL Workbench.
2. Crear la base de datos `prematricula_escolar`.
3. Importar el archivo `database/prematricula_escolar.sql`.
4. Cargar los datos iniciales necesarios, como roles, instituciones, sedes y grados.
5. Configurar las variables de conexión en el archivo `.env` del backend.

El archivo SQL incluido contiene la estructura de la base de datos. Los datos iniciales deben configurarse por separado.

## 8. Configuración del backend

Abrir una terminal y entrar a la carpeta backend:

```bash
cd backend
```

Instalar las dependencias:

```bash
npm install
```

Crear una copia del archivo `.env.example` con el nombre `.env`.

Configurar las variables de conexión:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=tu_contrasena
DB_NAME=prematricula_escolar
DB_PORT=3306
PORT=3000
JWT_SECRET=tu_clave_secreta
```

Iniciar el servidor:

```bash
npm run dev
```

El backend estará disponible en:

http://localhost:3000

## 9. Configuración del frontend

Abrir una segunda terminal y entrar a la carpeta frontend:

```bash
cd frontend
```

Instalar las dependencias:

```bash
npm install
```

Iniciar la aplicación:

```bash
npm run dev
```

Vite mostrará la dirección local para acceder a la aplicación.

## 10. Seguridad

El proyecto implementa diferentes mecanismos de protección:

- Autenticación mediante tokens JWT.
- Contraseñas almacenadas mediante hash.
- Validación de roles y permisos.
- Protección de rutas.
- Restricción de acceso a documentos.
- Validación de formatos y tamaños de archivos.
- Uso de variables de entorno para las credenciales.

## 11. Repositorio

GitHub:

https://github.com/Laura-cmyk594/Sistema-Web-Prematricula-Escolar

## 12. Conclusión

El desarrollo del Sistema Web de Pre-Matrícula Escolar integra herramientas de desarrollo web y almacenamiento de información para facilitar la gestión de solicitudes escolares.

La aplicación reúne funcionalidades de autenticación, registro, gestión administrativa, recepción de documentos y notificaciones, contribuyendo a organizar el proceso de pre-matrícula.
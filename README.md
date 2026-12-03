# 🎾 Gestor de Torneos de Tenis

Aplicación web full-stack desarrollada como Trabajo Final Integrador de la **Tecnicatura Universitaria en Programación** de la Universidad Tecnológica Nacional (UTN).

El sistema permite organizar y administrar torneos de tenis bajo la modalidad de eliminación directa, facilitando la gestión de participantes, inscripciones, sorteos, partidos, resultados y seguimiento de las competencias.

El proyecto busca digitalizar y simplificar el proceso de organización de torneos, reemplazando la gestión manual de participantes, cuadros y horarios por una aplicación centralizada.

## ✨ Características principales

- **Gestión de usuarios:** registro, inicio de sesión y autenticación mediante tokens JWT.
- **Roles y permisos:** tres tipos de usuarios con funcionalidades diferenciadas: organizador, jugador y espectador.
- **Administración de torneos:** creación, modificación, consulta y cancelación de torneos.
- **Categorías:** gestión y consulta de las categorías disponibles.
- **Inscripciones:** registro y baja de jugadores mientras el torneo tenga las inscripciones abiertas.
- **Sorteo automático:** generación aleatoria de los enfrentamientos iniciales.
- **Gestión de partidos:** consulta, programación y reprogramación de encuentros.
- **Registro de resultados:** carga de resultados mediante sets y determinación automática del ganador.
- **Avance de rondas:** generación automática de nuevos enfrentamientos cuando todos los partidos de la ronda actual tienen un ganador.
- **Finalización de torneos:** identificación del campeón y actualización del estado de la competencia.
- **Filtros y paginación:** herramientas para facilitar la consulta de torneos y otros registros.
- **Consulta del clima:** visualización de información meteorológica de la sede del torneo.

## 👥 Roles del sistema

| Rol | Funcionalidades |
|---|---|
| **Organizador** | Crear y administrar sus torneos, gestionar participantes, iniciar competencias, generar sorteos y registrar resultados. |
| **Jugador** | Consultar torneos disponibles, inscribirse o darse de baja mientras las inscripciones estén abiertas y seguir el desarrollo de las competencias. |
| **Espectador** | Consultar torneos en curso, cuadros de enfrentamientos, partidos y resultados sin realizar modificaciones. |

Cada cuenta tiene un único rol, seleccionado durante el registro.

## 🛠️ Tecnologías utilizadas

### Frontend

- **Angular:** framework utilizado para desarrollar la interfaz de usuario y organizar la aplicación en módulos funcionales.
- **TypeScript:** lenguaje utilizado para implementar la lógica del frontend mediante tipado estático.
- **Angular Router:** gestión de la navegación entre las distintas vistas.
- **Angular Forms:** creación y validación de formularios.
- **RxJS:** manejo de operaciones asíncronas y flujos de datos.

### Backend

- **Node.js:** entorno de ejecución de JavaScript en el servidor.
- **Express 5:** framework utilizado para desarrollar la API REST.
- **TypeScript:** implementación de la lógica del servidor mediante tipado estático.
- **JWT (JSON Web Tokens):** autenticación mediante tokens enviados en el encabezado HTTP Authorization.
- **bcrypt:** tratamiento seguro de contraseñas.
- **CORS:** configuración de los permisos de comunicación entre frontend y backend.
- **dotenv:** administración de variables de entorno.
- **TSX:** ejecución de archivos TypeScript durante el desarrollo.

### Base de datos

- **MySQL:** sistema de gestión de bases de datos relacional utilizado para almacenar la información.
- **mysql2/promise:** biblioteca utilizada para establecer conexiones con MySQL y ejecutar consultas SQL de forma asíncrona.

### Herramientas

- Git
- GitHub
- Visual Studio Code
- API REST

## 🏗️ Arquitectura y organización

El proyecto utiliza una arquitectura **frontend-backend**, separando la interfaz de usuario, la lógica de negocio y la persistencia de datos.

### Frontend

El frontend está organizado en tres áreas principales:

- **Core:** contiene los servicios de comunicación con el backend, las interfaces que definen las estructuras de datos y el interceptor HTTP.
- **Features:** reúne las funcionalidades principales de la aplicación, como autenticación, torneos, categorías, inscripciones, partidos, participaciones, personas y consulta del clima.
- **Shared:** contiene componentes reutilizables, como el encabezado, la paginación, los indicadores de carga y las tarjetas de usuario.

### Backend

El backend está organizado en las siguientes áreas:

- **Config:** configuración del servidor y conexión con la base de datos.
- **Controllers:** validación de solicitudes y gestión de respuestas HTTP.
- **Helpers:** funciones auxiliares reutilizables.
- **Middlewares:** procesos intermedios de autenticación, autorización y manejo de errores.
- **Models:** operaciones de acceso a la base de datos y lógica relacionada con las entidades.
- **Routes:** definición de los endpoints de la API.

### Base de datos

Se utiliza una base de datos relacional MySQL para almacenar y relacionar la información del sistema.

Entre sus principales entidades se encuentran:

- Personas y roles.
- Categorías.
- Torneos.
- Inscripciones.
- Participaciones.
- Partidos.
- Sets de partidos.

## ⚙️ Reglas principales de funcionamiento

- Los torneos admiten cupos de **16, 32 o 64 jugadores**.
- El organizador puede iniciar el sorteo cuando se alcanza la capacidad completa.
- El sorteo se realiza una única vez y genera los enfrentamientos de la primera ronda.
- Una vez iniciado el torneo, las inscripciones y bajas quedan bloqueadas.
- Los resultados se registran mediante los sets de cada partido.
- Cuando todos los encuentros de una ronda tienen un ganador, el sistema genera automáticamente la siguiente ronda.
- El torneo finaliza cuando se registra el resultado de la final y se determina al campeón.

## 🚀 Instalación y ejecución

El proyecto requiere tener instalado:

- Node.js
- npm
- MySQL
- Angular CLI

El repositorio contiene dos aplicaciones independientes: frontend y backend.

**1. Clonar el repositorio**

```bash
git clone https://github.com/brunoggd/proyecto-final-TUP-Bruno-Gonzalez.git
```

**2. Instalar las dependencias**

Ingresar a las carpetas correspondientes de frontend y backend y ejecutar:

```bash
npm install
```

**3. Configurar el backend**

Configurar las variables de entorno necesarias para la conexión con MySQL y la autenticación, incluyendo las credenciales de la base de datos y el secreto utilizado para JWT.

Crear la base de datos e importar el script SQL del proyecto.

**4. Iniciar el backend**

Desde su directorio:

```bash
npm run dev
```

**5. Iniciar el frontend**

Desde su directorio:

```bash
ng serve
```

Una vez iniciados ambos servidores, acceder a la dirección local indicada por Angular, normalmente `http://localhost:4200/`.

## 🎯 Objetivo del proyecto

Este trabajo integrador tiene como objetivo aplicar los conocimientos adquiridos durante la carrera mediante el desarrollo de una aplicación completa, modular y documentada.

A través de este proyecto se trabajaron conceptos de desarrollo frontend y backend, diseño de bases de datos relacionales, autenticación y autorización, comunicación mediante API REST, validaciones, reglas de negocio, organización modular y documentación técnica.

## 👨‍💻 Autor

**Bruno González**

Estudiante de la Tecnicatura Universitaria en Programación.

[GitHub](https://github.com/brunoggd)
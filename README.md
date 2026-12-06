<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

# 🚚 SMG Backend - Logística Automotor

API REST construida con NestJS, Prisma y PostgreSQL para el sistema de gestión de logística automotor.

## 🚀 Tecnologías Principales

- **Framework:** [NestJS](https://nestjs.com/) (Node.js)
- **Lenguaje:** TypeScript
- **ORM:** [Prisma](https://www.prisma.io/)
- **Base de Datos:** PostgreSQL
- **Seguridad:** Autenticación JWT, Bcrypt, y RBAC (Role-Based Access Control) personalizado.

---

## 🌿 Flujo de Trabajo (Git Flow)

Este repositorio utiliza una estrategia de ramas estructurada para separar el desarrollo, las pruebas de integración y las entregas estables.

### Estructura de Ramas Principales

- **`main`**: Versión estable y de producción. Solo recibe código completamente probado. Es la rama que se presenta en cada entrega.
- **`staging`**: Entorno de pruebas. Versión desplegada para que el frontend realice pruebas de integración contra la API real.
- **`develop`**: Rama principal de integración. Todo el trabajo en curso de los desarrolladores se fusiona aquí primero.

### Ciclo de Vida de una Tarea (Issue)

1. Se crea una rama a partir de `develop` con el formato `feat/nombre-del-issue`, `fix/nombre-del-bug` o `chore/tarea`.
2. Se realiza el desarrollo y se suben los commits a esa rama.
3. Se abre un **Pull Request (PR) hacia `develop`** para revisión e integración.
4. Periódicamente, se abre un **PR de `develop` a `staging`** para liberar nuevas características al equipo de frontend.
5. Previo a una entrega formal, se abre un **PR de `staging` a `main`**.

## 🌍 Entornos

- **Staging (API de Pruebas):** `https://smg-backend-git-staging-faculedesmabertalots-projects.vercel.app/`

## 🛠️ Instalación y Puesta en Marcha (Getting Started)

Sigue estos pasos para levantar el entorno de desarrollo local. Es fundamental completarlos en orden para garantizar que la base de datos y la seguridad inicial se configuren correctamente.

### 1. Requisitos Previos

- [Node.js](https://nodejs.org/) (v18 o superior)
- Motor de base de datos **PostgreSQL** corriendo localmente (o en la nube).

### 2. Clonar el repositorio e instalar dependencias

```bash
git clone https://github.com/team-GitPushAndPray/smg_backend
cd smg_backend
npm install
```

### 3. Configurar Variables de Entorno

Duplica el archivo de configuración de ejemplo y renómbralo a `.env`. Este paso es obligatorio, ya que contiene secretos que no se versionan en Git.

```bash
cp .env.example .env
```

Abre el archivo `.env` y asegúrate de configurar correctamente:

- `DATABASE_URL`: La cadena de conexión a tu base de datos PostgreSQL.
- `JWT_SECRET`: Una clave secreta segura para firmar los tokens.
- `SUPERADMIN_EMAIL` y `SUPERADMIN_PASSWORD`: Credenciales para el usuario raíz.

### 4. Base de Datos (Prisma)

Ejecuta las migraciones para crear las tablas en tu base de datos y sincronizar el esquema. Luego, corre el seed para poblar el sistema con los módulos requeridos, roles de seguridad y el superusuario inicial:

```bash
# 1. Sincronizar esquema y generar el cliente de Prisma
npx prisma migrate dev

# 2. Poblar la base de datos con configuración base (Ejecutar Seed)
npm run seed
```

### 5. Levantar el Servidor

```bash
# Modo desarrollo (con hot-reload)
npm run start:dev
```

El servidor estará corriendo en `http://localhost:3000`. Ya puedes comenzar a realizar peticiones a la API.

---

## 📂 Estructura del Proyecto

El proyecto sigue los principios de **Clean Architecture** y **SOLID**, separando responsabilidades por dominios lógicos (módulos).

- ### `prisma/` - Modelado y Base de Datos

Contiene la configuración de Prisma ORM, actuando como la fuente de la verdad para la estructura de la base de datos.

- **`schema.prisma`**: Archivo central donde se modelan las tablas, las relaciones y se autogeneran los tipos estrictos de TypeScript.
- **`seed.ts`**: Script de inicialización encargado de poblar la base de datos de forma predecible con configuraciones del sistema (módulos, roles, superadmin) y datos de prueba.

### `src/alquileres/` Gestión de Alquileres

Administra el ciclo de vida de los contratos de alquiler de maquinarias y aditamentos, controlando reservas, entregas, devoluciones, estados y cancelaciones.

- **`dto/`**: Contiene los objetos de transferencia de datos con validaciones estrictas y sanitización para las operaciones de alquiler:
  - **`anular-alquiler.dto.ts`**: Valida los datos requeridos para anular un alquiler, exigiendo el motivo de cancelación.
  - **`create-alquileres.dto.ts`**: Valida los datos de alta de un contrato de alquiler (cliente, equipos asignados, fechas estimadas de inicio/fin y condiciones comerciales).
  - **`get-alquileres-query.dto.ts`**: Valida y transforma los parámetros de consulta opcionales para paginación y filtros (por estado, cliente, equipo o rango de fechas).
  - **`update-alquiler.dto.ts`**: Define y valida los campos permitidos para la edición parcial o actualización del estado de un alquiler en curso.
  - **`index.ts`**: Archivo de barril (barrel export) que centraliza y reexporta todos los DTOs del módulo para simplificar sus importaciones.
- **`alquileres.controller.ts`**: Expone los endpoints REST para la consulta, creación, modificación y anulación de alquileres, protegiendo las rutas con validación de roles y permisos.
- **`alquileres.module.ts`**: Configura y encapsula el módulo en NestJS, registrando controladores, servicios y exportando dependencias para otros módulos del sistema.
- **`alquileres.service.ts`**: Contiene la lógica de negocio central de alquileres: transacciones de base de datos, validación de disponibilidad de equipos, cálculo de períodos y transiciones de estados.

- ### `src/auth/` Capa de Autenticación y Autorización (RBAC)

Gestiona la seguridad de la API, el inicio de sesión y el Control de Acceso Basado en Roles. Está subdividida según patrones de diseño estrictos:

- **`auth.controller.ts`**: Expone las rutas HTTP (ej. `POST /auth/login`). Recibe la petición y la delega, no contiene lógica de negocio.
- **`auth.service.ts`**: Contiene la lógica real: busca al usuario, compara el hash de la contraseña (con `bcrypt`) y genera el token JWT.
- **`auth.module.ts`**: El "empaquetador". Conecta los controladores, servicios, estrategias y el módulo oficial de JWT de NestJS.

- **`decorators/` (Etiquetas personalizadas)**
  - `modulo.decorator.ts`: Etiqueta las rutas indicando qué módulo y nivel de permiso exigen (ej: `@Modulo('MAQUINAS', { editar: true })`).
  - `public.decorator.ts`: Marca rutas específicas (como el login) para que ignoren el candado global de seguridad y sean de acceso público.

- **`dto/` (Validadores de entrada)**
  - `login.dto.ts`: Valida que el email tenga formato correcto y la contraseña no esté vacía al iniciar sesión.
  - `change-password.dto.ts`: Valida las reglas al solicitar un cambio de clave (contraseña actual vs. nueva).

- **`entities/` (Formateadores de salida)**
  - `auth.entity.ts`: Define la estructura exacta del JSON que se devuelve al hacer login (ej: el `accessToken` y los datos del usuario).
  - `usuario-auth.entity.ts`: Filtra los datos del usuario para asegurarse de que la contraseña hasheada jamás viaje al frontend.

- **`guards/` (Los "Porteros" de las rutas)**
  - `jwt-auth.guard.ts`: Verifica que la petición traiga un Token JWT válido, no expirado y bien firmado.
  - `modulos.guard.ts`: Lee la etiqueta `@Modulo`, revisa el rol del usuario y decide si tiene permiso para entrar a esa ruta específica.

- **`interfaces/` (Contratos de TypeScript)**
  - `jwt-payload.interface.ts`: Define qué datos viajan encriptados dentro del token (ej: `sub` (ID del usuario) y `rol_id`).
  - `auth-user.interface.ts`: Define la forma del objeto `req.user` que estará disponible en los controladores tras pasar la seguridad.

- **`strategies/` (Estrategias de Passport)**
  - `jwt.strategy.ts`: Es el motor detrás del `jwt-auth.guard`. Extrae el token de la cabecera (Bearer), lo decodifica y devuelve los datos del usuario para inyectarlos en la petición.

> **Nota de arquitectura:** La implementación de Guards y Decoradores sigue el principio de **Responsabilidad Única (SRP)** y **Programación Orientada a Aspectos**. Los controladores no contienen lógica de seguridad ni de permisos ("If user.rol === X"); simplemente declaran qué permisos requieren a través del decorador, y los Guards resuelven el acceso de forma agnóstica.

### `src/avisos/` Mantenimiento Preventivo y Avisos

Gestiona el motor de alertas preventivas para maquinaria pesada por acumulación de horómetro y vencimiento de certificaciones técnicas, coordinando la evaluación automática, la campanita de notificaciones, los escalones de servicio y el cierre en cascada.

- **`dto/`**: Define los contratos de entrada y validaciones para la consulta, gestión y configuración del mantenimiento:
  - **`atender-aviso.dto.ts`**: Valida los datos requeridos para registrar la atención de una alerta, exigiendo una nota técnica obligatoria.
  - **`filtro-avisos.dto.ts`**: Valida y parsea los query params opcionales para filtrar avisos por estado (`PENDIENTE`, `ATENDIDO`) y tipo (`SERVICIO`, `CERTIFICACION`).
  - **`update-escalon-servicio.dto.ts`**: Valida la actualización exclusiva de la descripción de un tipo de service, garantizando la inmutabilidad de su nombre y horas de intervalo fijas.
- **`entities/`**: Mapeo y serialización de salida hacia el cliente:
  - **`aviso.entity.ts`**: Modela el contrato de respuesta de la API, calculando en tiempo de ejecución las horas restantes para services y días restantes para certificaciones, junto a las relaciones con equipo, escalón y usuario auditor.
- **`avisos.controller.ts`**: Expone los endpoints protegidos para el listado ordenado por criticidad, métricas de resumen para la campanita, atención de alertas y la ejecución desatendida del cron job asegurada con secreto.
- **`escalones-servicio.controller.ts`**: Expone las rutas de consulta y actualización de los tres tipos fijos de service preventivo del sistema, bajo control de permisos de maquinaria.
- **`avisos.module.ts`**: Registra controladores y proveedores de mantenimiento preventivo, integrando Prisma y exportando el servicio para interoperar con Checklists y Equipos.
- **`avisos.service.ts`**: Núcleo de la lógica preventiva: evaluación idempotente por horómetro y calendario, atención técnica con cierre en cascada de servicios anteriores, recálculo ante renovación de certificaciones y consultas transaccionales.

- ### `src/catalogo/` Capa de Catálogo Público

Maneja la exposición del inventario hacia el exterior (ej. la web pública de clientes). Su objetivo principal es mostrar únicamente lo que la empresa quiere que se vea, protegiendo los datos internos.

- **`catalogo.controller.ts`**: Punto de entrada HTTP (`GET /catalogo`). Expone las rutas públicas para listar y ver detalles de los equipos, separando el tráfico público del tráfico administrativo.
- **`catalogo.service.ts`**: Capa de negocio. Implementa el patrón "Proxy" o "Fachada": en lugar de consultar a Prisma directamente, delega la búsqueda al `EquiposService`, pero le inyecta filtros estrictos y obligatorios de forma silenciosa (como `activo: true` y `estado: 'disponible'`).
- **`catalogo.module.ts`**: Empaqueta el controlador y el servicio. Importa el `EquiposModule` para poder inyectar sus servicios, fomentando la reutilización de código entre dominios sin duplicar consultas a la base de datos.

- **`dto/` (Filtros de Búsqueda y Validación)**
  - `filtro-catalogo.dto.ts`: Valida y limpia los parámetros de búsqueda que llegan por la URL (Query Params), asegurando que los tipos de datos (como `categoriaId`) sean correctos para filtrar el catálogo público.
  - `update-catalogo.dto.ts`: Valida las reglas de negocio en caso de que existan configuraciones o preferencias editables exclusivas para la vista del catálogo.

- **`entities/` (Serialización de Salida)**
  - `catalogo-equipo.entity.ts`: Define la estructura del JSON que se envía al exterior. Es una capa de seguridad vital: asegura que datos administrativos, métricas internas o historiales no se filtren accidentalmente a la web pública, devolviendo un objeto "limpio" solo con información comercial.

### `src/checklists/` Capa de Gestión e Inspección Técnica de Equipos (Checklists)

Módulo de negocio central que administra el ciclo de vida de los checklists operativos y preventivos de la flota. Gestiona tanto la consulta pública de plantillas dinámicas mediante código QR como la recepción, validación estricta y persistencia atómica de inspecciones en campo con evidencia fotográfica.

- **`config/` (Configuración de Reglas de Negocio)**
  - `checklist-opciones.config.ts`: Centraliza la matriz de compatibilidad de inspecciones según el tipo de equipo (`TIPOS_HABILITADOS_MAQUINA` y `TIPOS_HABILITADOS_ADITAMENTO`), vinculando en memoria cada tipo de checklist (`DIARIO`, `SEMANAL`, `ENTREGA`, `DEVOLUCION`) con su respectiva plantilla base (`TipoPlantilla`). Desacopla las reglas de asignación del servicio, facilitando su escalabilidad y mantenimiento sin modificar código procedural.

- **`dto/` (Contratos de Transferencia y Validación de Datos)**
  - `create-checklist.dto.ts`: Define las clases `CrearChecklistDto` y `ChecklistRespuestaItemDto`. Implementa decoradores de `class-validator` y `class-transformer` para validar en profundidad los datos de inspección: obligatoriedad del responsable, horas de motor, observaciones opcionales y la estructura del array de respuestas (`plantilla_item_id` y `estado` con el enum `EstadoItem`).
  - `update-checklist.dto.ts`: Extiende de `PartialType(CrearChecklistDto)` para permitir modificaciones parciales en etapas posteriores de auditoría o revisión administrativa sin duplicar esquemas de validación.

- **`entities/` (Serialización y Contratos de Respuesta)**
  - `public-checklist-response.entity.ts`: Modela la respuesta pública devuelta al escanear un QR (`GET /api/public/checklists/:qrToken`). Sanitiza la salida ocultando identificadores autoincrementales y datos internos sensibles de la base de datos, entregando al frontend un contrato limpio con el resumen del equipo (código, marca, categoría, estado y horas actuales) y las opciones de inspección con sus ítems activos ordenados.
  - `created-checklist-response.entity.ts`: Modela la respuesta emitida tras un registro exitoso (`201 Created`). Incluye la confirmación de horas registradas, el array de URLs seguras de las fotos persistidas en Cloudinary y un objeto `resumen` que totaliza los ítems (`normales`, `anormales` y `no_aplica`) para visualización inmediata en interfaces móviles.

- **`interceptors/` (Adaptación de Transporte Multipart)**
  - `parse-checklist-datos.interceptor.ts`: Interceptor que solventa la limitación de Multer al recibir envíos mixtos (`multipart/form-data`). Extrae el campo de texto `datos` enviado en formato JSON serializado por el cliente, lo parsea a un objeto JavaScript nativo y lo inyecta en `request.body`. Esto permite que el `ValidationPipe` global de NestJS y los decoradores de `class-validator` actúen sobre el DTO tipado sin perder compatibilidad con el streaming de fotos.

- **`public-checklists.controller.ts` (Controlador de Acceso Público)**
  - Expone los endpoints de libre acceso para operarios en campo sin requerir autenticación JWT (decorados con `@Public()`). Conecta el interceptor de archivos (`FilesInterceptor('fotos')`), el interceptor de parseo (`ParseChecklistDatosInterceptor`) y el pipe de validación multimedia (`ParseImagesPipe`) en una canalización secuencial y declarativa.

- **`checklists.service.ts` (Orquestación del Dominio y Transacciones)**
  - Coordina el flujo completo de inspecciones:
    1. Resuelve equipos por `qr_token` verificando su estado activo.
    2. Valida la coherencia de negocio (aditamentos vs máquinas y reglas de horómetro mediante `HorometroHelper`).
    3. Verifica la integridad matemática de las respuestas contra los ítems vigentes de la plantilla en base de datos (rechaza repetidos, sobrantes o faltantes).
    4. Sube las fotos a Cloudinary en memoria mediante `ImagesService` solo cuando el payload es 100% válido.
    5. Ejecuta una transacción atómica (`prisma.$transaction`) que actualiza concurrentemente las horas del equipo (con bloqueo optimista) y crea el checklist asociando sus respuestas y registros en `checklist_foto`.

- **`checklists.module.ts` (Módulo del Dominio)**
  - Integra y encapsula los controladores y servicios de checklists, importando `PrismaModule` para persistencia e `ImagesModule` para el soporte multimedia.

### `src/clientes/` Gestión de Clientes

Administra el registro y seguimiento comercial de las empresas y personas que contratan maquinaria o servicios, centralizando sus datos de contacto, razones sociales, identificación tributaria y estado crediticio/operativo.

- **`dto/`**: Define los esquemas de validación y sanitización para las operaciones sobre clientes:
  - **`create-cliente.dto.ts`**: Valida los datos requeridos para dar de alta un nuevo cliente (razón social o nombre, CUIT/identificación fiscal, correo, teléfono y dirección).
  - **`get-clientes-query.dto.ts`**: Valida los parámetros de consulta opcionales para la búsqueda por texto, filtrado por estado y paginación en el listado.
  - **`update-cliente.dto.ts`**: Define y valida los campos admitidos para la modificación parcial de los datos comerciales y de contacto de un cliente existente.
- **`clientes.controller.ts`**: Expone las rutas REST para listar, consultar en detalle, registrar, editar o dar de baja lógica a los clientes, resguardando el acceso mediante validación de roles y permisos.
- **`clientes.module.ts`**: Empaqueta el módulo en NestJS, registrando controladores, servicios y proveyendo la dependencia a otros módulos que requieran asociar clientes (como Alquileres).
- **`clientes.service.ts`**: Implementa la lógica de negocio y persistencia en base de datos: validación de duplicados (por CUIT o correo), consultas paginadas, integridad referencial con contratos y bajas lógicas.

### `src/common/` Capa de Utilidades Compartidas (Cross-Cutting Concerns)

Alberga recursos, clases y validaciones globales que son transversales a toda la aplicación. Su propósito es centralizar elementos que se repiten en múltiples módulos, garantizando la consistencia y respetando el principio **DRY (Don't Repeat Yourself)**.

- **`dto/` (Validadores Globales)**
  - `pagination.dto.ts`: Define y valida los parámetros de paginación universales (ej: `page` y `limit`) que se envían por Query Params. Al centralizar esto, se garantiza que todos los endpoints de listado (ya sean equipos, usuarios, o catálogo) paginen exactamente de la misma forma, unificando el contrato de la API para el equipo de Frontend.

- **`helpers/` (Lógica de Dominio Reutilizable)**
  - `horometro.helper.ts`: Centraliza las reglas de negocio e integridad para el registro de horómetros de motor. Valida que el valor sea obligatorio y no decreciente para máquinas, y nulo para aditamentos. Al desacoplar esta lógica, se reutiliza idénticamente tanto en la gestión de equipos (`EquiposService`) como en el registro de checklists en campo (`ChecklistsService`), evitando discrepancias operativas.

- **`pipes/` (Validación y Procesamiento de Entrada)**
  - `parse-images.pipe.ts`: Pipe parametrizable para la validación estricta de archivos multipart en memoria RAM antes de tocar cualquier servicio externo o base de datos. Controla rango de cantidad (1 a 4 fotos), formatos permitidos (`image/jpeg`, `image/png`, `image/webp`) y límite de peso individual (hasta 1.5 MB). Responde siempre con `400 Bad Request` legible en español y opera sin persistencia en disco, asegurando compatibilidad nativa con la infraestructura serverless de Vercel.

- ### `src/equipos/` Capa de Dominio de Inventario

Es el módulo central (Core Domain) del backend. Gestiona todo el ciclo de vida del parque automotor, equipos pesados y aditamentos, aplicando estrictas reglas de negocio para asegurar la integridad de los datos logísticos.

- **`equipos.controller.ts`**: Expone la API REST para el CRUD (crear, leer, actualizar) y las operaciones atómicas del inventario. Está fuertemente protegido por los Guards de autorización (`@Modulo('MAQUINAS')`).
- **`categorias.controller.ts`**: Maneja los endpoints específicos para la consulta de las categorías de los equipos. Al tener su propio controlador, se separa limpiamente la lógica (ideal para poblar los selectores o menús desplegables en el frontend de forma ágil).
- **`equipos.service.ts`**: Centraliza las reglas de negocio (invariantes). Maneja la mutación anidada en Prisma (polimorfismo entre `Equipo`, `Maquina` y `Aditamento`), validaciones de códigos internos únicos, y el ciclo de vida (bajas lógicas, horómetros que no pueden retroceder).
- **`equipos.module.ts`**: Empaqueta el dominio. Registra ambos controladores y exporta `EquiposService` para que otros módulos (como Catálogo o futuros Alquileres/Taller) puedan interactuar con el inventario sin duplicar lógica ni hacer consultas directas a Prisma.

- **`decorators/` (Validadores Personalizados)**
  - `is-maquina.decorator.ts`: Decorador de validación custom. Implementa lógica condicional avanzada para exigir que campos exclusivos de motores (año, modelo, número de serie, horómetro) solo se envíen si el tipo de equipo es "máquina", bloqueándolos si es un "aditamento".

- **`dto/` (Transferencia y Validación de Datos)**
  - `create-equipo.dto.ts` / `update-equipo.dto.ts`: Validan los datos generales de alta y edición de la ficha técnica. Trabajan en conjunto con el decorador `@IsMaquina()` para garantizar la coherencia de los datos entrantes.
  - `filtro-equipos.dto.ts`: Tipa y valida los parámetros de búsqueda (Query Params), permitiendo búsquedas insensibles a mayúsculas, filtrado por estados y categorías.
  - `update-horas-equipo.dto.ts` y `update-estado-equipo.dto.ts`: DTOs **atómicos**. Aplicando el Principio de Responsabilidad Única (SRP), separan las acciones críticas (actualizar un horómetro o cambiar un estado operativo) de la edición general, evitando vulnerabilidades de seguridad y garantizando que las reglas de negocio se respeten.

- **`entities/` (Representación de Salida)**
  - `equipo.entity.ts`: Mapea las respuestas de Prisma, aplanando las relaciones anidadas (ej: extrayendo las horas de la tabla `maquina` hacia el primer nivel del JSON) para entregarle al Frontend una estructura limpia, predecible y lista para renderizar.

### `src/ia/` Capa de Integración con Inteligencia Artificial (Claude)

Centraliza la comunicación con la API de Anthropic (`@anthropic-ai/sdk`, modelo `claude-haiku-5-5`), la generación de respuestas estructuradas en formato JSON, el versionado de *prompts* y el manejo resiliente de errores y tiempos de espera para el análisis de CVs y el resumen ejecutivo de vacantes.

- **`ia.controller.ts`**: Expone los endpoints internos de diagnóstico y prueba controlada de conectividad con el proveedor de IA.
- **`ia.service.ts`**: Servicio principal (`IaService`) que encapsula el cliente de Anthropic, configurado con *timeout* de 25 s y un reintento (`maxRetries: 1`). Implementa `generarJson` mediante `messages.create` con salida estructurada (`output_config.format` tipo `json_schema`), validación del `stop_reason`, traducción estandarizada de errores HTTP (`429`, `502`, `503`, `504`) y los métodos de dominio `analizarCv` (PDF como bloque `document` + requisitos de vacante) y `resumirVacante` (selección del top 3, comparación y recomendación con validación estricta de IDs).
- **`ia.module.ts`**: Empaqueta la configuración de IA y exporta `IaService` para ser consumido de forma desacoplada por los módulos de `Postulaciones` y `Vacantes`.

- **`constants/` (Configuración Base del Proveedor)**
  - `ia.constants.ts`: Define los valores por defecto del servicio (`IA_MODELO_DEFAULT = 'claude-haiku-5-5'`, `IA_TIMEOUT_MS = 25_000`, `IA_MAX_RETRIES = 1` e `IA_MAX_TOKENS = 16_000`), permitiendo sobrescribir el modelo mediante la variable `ANTHROPIC_MODEL` sin modificar el código.

- **`dto/` (Validación de Entrada)**
  - `prueba-ia.dto.ts`, `create-ia.dto.ts` y `update-ia.dto.ts`: DTOs de validación con `class-validator` para los payloads recibidos en los endpoints de prueba y gestión del módulo.

- **`entities/` (Formateo de Respuestas)**
  - `ia.entity.ts`: Estructura y tipa las respuestas serializadas expuestas por el controlador del módulo.

- **`interfaces/` (Contratos y Tipado Estricto)**
  - `ia.interfaces.ts`: Define los contratos de entrada y salida de `IaService` (`AnalizarCVParams`, `ResultadoAnalisisCV`, `ResumirVacanteParams`, `ResultadoResumenVacante`, `GenerarJsonParams`) junto con las interfaces *raw* utilizadas para validar la integridad estructural antes de mapear los resultados.

- **`prompts/` (Ingeniería y Versionado de Prompts)**
  - `analisis-cv.prompt.ts`: Contiene las instrucciones de sistema (`SYSTEM_INSTRUCTION_ANALISIS_CV`), el constructor del contexto de la vacante y la constante `VERSION_PROMPT_ANALISIS` para auditar qué versión generó cada evaluación.
  - `resumen-vacante.prompt.ts`: Define las reglas de selección imparcial (`SYSTEM_INSTRUCTION_RESUMEN_VACANTE`), el formateador textual de candidatos analizados y la constante `VERSION_PROMPT_RESUMEN`.

- **`schemas/` (Salidas Estructuradas / Structured Outputs)**
  - `ia.schemas.ts`: Define los esquemas en JSON Schema estándar (`SCHEMA_ANALISIS_CV` y `SCHEMA_RESUMEN_VACANTE`, con `additionalProperties: false`) para garantizar que Claude responda siempre con la estructura JSON esperada. Los rangos (ej. puntaje 0–100) se validan en código.

### `src/images/` Capa de Integración Multimedia y Almacenamiento Externo

Módulo de infraestructura que centraliza la comunicación con servicios externos de almacenamiento en la nube (Cloudinary). Su diseño desacopla a los módulos de dominio de los detalles de implementación de terceros, respetando el principio de **Responsabilidad Única (SRP)** y permitiendo la reutilización del servicio tanto en el registro de checklists como en la futura gestión de fotos de equipos (**F-05**).

- **`images.module.ts` (Encapsulamiento del Proveedor)**
  - Configura y exporta `ImagesService`. Al encapsular las dependencias del SDK de Cloudinary y de `ConfigModule`, permite que cualquier módulo de negocio consuma el servicio de almacenamiento simplemente importando `ImagesModule`, sin exponer configuraciones de bajo nivel ni credenciales en capas superiores.

- **`images.service.ts` (Servicio de Subida y Streaming en Memoria)**
  - Implementa el método reutilizable `subir(archivo, carpeta)` y su variante por lotes `subirMultiples(archivos, carpeta)`. Convierte el `Buffer` de cada archivo en memoria RAM en un stream legible (`Readable.from()`) y lo transmite directamente a la API de Cloudinary (`upload_stream`). Este enfoque evita la escritura en el sistema de archivos local, garantizando compatibilidad total con la arquitectura serverless de Vercel (entorno sin disco persistente). Además, mapea cualquier caída o error de red del proveedor externo a un `502 Bad Gateway`, protegiendo la apertura de transacciones atómicas en la base de datos si las imágenes no llegaron a asegurarse.

- ### `src/modulos/` Capa de Gestión de Módulos (Core RBAC)

Administra las entidades que representan las distintas secciones o dominios de la aplicación (ej: MAQUINAS, CONFIGURACION). Es una pieza fundamental de la arquitectura de seguridad y de la construcción de la UI, ya que alimenta dinámicamente el sistema de menús del frontend según los permisos del usuario.

- **`modulos.controller.ts`**: Expone las rutas para consultar los módulos disponibles. Esto permite que el frontend (React/Vite) dibuje dinámicamente la barra lateral (Sidebar) mostrando únicamente las pantallas a las que el usuario autenticado tiene acceso.
- **`modulos.service.ts`**: Consulta la base de datos para recuperar los módulos activos y su configuración, aislando a los controladores de las transacciones directas.
- **`modulos.module.ts`**: Empaqueta el dominio para inyectarlo de manera limpia en la aplicación.

- **`decorators/` (Metadatos de Seguridad)**
  - `modulo.decorator.ts`: _(Si decidiste ubicarlo o referenciarlo en este dominio)_ Define el decorador custom `@Modulo()` que inyecta la metadata exacta (nombre del módulo y nivel de acceso) que requiere una ruta, conectando directamente este dominio con el `ModuloAccessGuard` de la capa de Auth.

- **`entities/` (Sanitización y Serialización)**
  - `modulo.entity.ts`: Clase que mapea el resultado de la base de datos antes de enviarlo por la red. Se encarga de transformar y sanitizar los datos (por ejemplo, garantizando que códigos internos viajen en un formato predecible como MAYÚSCULAS) para evitar inconsistencias visuales o lógicas en el frontend.

### `src/notificaciones/` Capa de Notificaciones y Reglas de Envío

Administra la infraestructura de despacho multicanal (Telegram y Email), la configuración de reglas que determinan qué destinatarios reciben cada tipo de aviso (`SERVICIO` o `CERTIFICACION`) y la consulta del historial de envíos. Protege sus endpoints bajo el módulo `AVISOS` diferenciando permisos de lectura y edición (`@Modulo('AVISOS', { editar: true })`).

- **`notificaciones.controller.ts`**: Expone los endpoints bajo `/api/notificaciones`: envío de mensajes de prueba (`POST /prueba`), administración de reglas (`GET /reglas`, `POST /reglas`, `PATCH /reglas/:id`, sin `DELETE` para preservar la integridad del historial) y consulta paginada del registro de envíos (`GET /registro`).
- **`notificaciones.service.ts`**: Actúa como despachador/selector de canales, resolviendo dinámicamente la implementación concreta de `Notificador` (`TELEGRAM` o `EMAIL`) para ser consumida tanto por el endpoint de prueba como por el motor automático en `AvisosService`.
- **`notificaciones-gestion.service.ts`**: Centraliza la lógica de negocio y persistencia en Prisma para el CRUD parcial de `ReglaNotificacion` (incluyendo la validación cruzada entre `canal` y `destino`) y la consulta paginada y filtrada de `NotificacionEnviada` con datos enriquecidos de la máquina y la etiqueta de la regla.
- **`notificaciones.module.ts`**: Empaqueta el dominio importando `PrismaModule`, registra los notificadores y servicios de gestión, y exporta `NotificacionesService` para que otros módulos (como `AvisosModule`) puedan despachar alertas.

- **`dto/` (Validación y Contratos de Entrada)**
  - `crear-regla-notificacion.dto.ts`: Valida la creación de nuevas reglas (`tipo_aviso`, `canal`, `destino`, `etiqueta` de hasta 60 caracteres y `activo` opcional).
  - `actualizar-regla-notificaciones.dto.ts`: Define los campos opcionales para actualizaciones parciales (`PATCH`), incluyendo la baja lógica mediante `activo: false`.
  - `filtro-registro-notificaciones.dto.ts`: Valida y normaliza los parámetros de consulta del historial (`estado`, `canal`, `page` y `limit` con valor por defecto `20` y máximo `100`), tolerando filtros vacíos provenientes del frontend.
  - `prueba-notificacion.dto.ts`: Valida el `canal` y `destino` requeridos por el endpoint `POST /api/notificaciones/prueba`.

- **`interfaces/` (Contratos de Canales)**
  - `notificador.interface.ts`: Define la interfaz común `Notificador` con el método `enviar(destino, mensaje)`, desacoplando la lógica de negocio de los proveedores externos y facilitando la incorporación de nuevos canales.

- **`notificadores/` (Proveedores de Envío)**
  - `telegram.notificador.ts`: Implementa el envío de alertas hacia chats y grupos mediante la Bot API de Telegram usando `chat_id` numéricos.
  - `email.notificador.ts`: Implementa el envío de correos electrónicos mediante SMTP para las reglas configuradas con el canal `EMAIL`.

### `src/postulaciones/` Capa de Gestión, Recepción y Evaluación IA de Postulaciones (M-13)

Gestiona el ciclo de vida completo de las postulaciones laborales asociadas a vacantes activas. Implementa un canal híbrido que combina la recepción pública de candidatos sin autenticación previa con un panel administrativo interno protegido por control de acceso basado en módulos (RBAC), contemplando subida segura de archivos en memoria, validación binaria, almacenamiento externo en Cloudinary, registro de consentimiento y evaluación automatizada de afinidad mediante Inteligencia Artificial.

- **`postulaciones.controller.ts`**: Expone tanto el endpoint público para la recepción de postulaciones (`POST /api/postulaciones` con `@Public()`), procesando cargas `multipart/form-data` mediante interceptores de Multer en memoria, como las rutas operativas del panel administrativo (`GET /api/postulaciones`, `GET /api/postulaciones/:id`, `PATCH /api/postulaciones/:id/estado` y `POST /api/postulaciones/:id/analizar`) protegidas bajo la metadata `@Modulo('POSTULACIONES')` y requerimiento de edición (`editar: true`).
- **`postulaciones.service.ts`**: Orquesta la lógica de negocio del módulo: intercepta envíos automatizados vía técnica *honeypot*, verifica la vigencia de la vacante (`activa: true`), delega la subida por *stream* del PDF a Cloudinary, persiste la postulación junto con `consentimiento_en` y el registro inicial de análisis en PostgreSQL mediante Prisma, dispara la evaluación automática con IA sin bloquear la respuesta pública, gestiona las transiciones de estado (`NUEVO`, `EN_REVISION`, `ENTREVISTA`, `FINALISTA`, `DESCARTADO`) y resuelve el ordenamiento de la bandeja tanto cronológico (`recientes`) como por ranking de afinidad (`afinidad`).
- **`postulaciones-analisis.service.ts`**: Servicio dedicado al ciclo de vida del análisis de CVs con IA. Ejecuta el análisis inicial en memoria (`file.buffer`) al recibir una postulación pública y permite el re-análisis manual descargando el PDF desde `cv_url` en Cloudinary; actualiza el registro mediante `upsert` a `COMPLETADO` con puntaje y justificación, o captura cualquier fallo externo dejando estado `ERROR` con `error_detalle` y limpiando métricas previas para evitar datos inconsistentes.
- **`postulaciones.module.ts`**: Encapsula y declara los controladores, servicios (`PostulacionesService` y `PostulacionesAnalisisService`) y dependencias requeridas (`PrismaModule` e `IaModule`), integrando el dominio de postulaciones de forma limpia en el `AppModule`.

- **`dto/` (Validación y Transformación de Entrada)**
  - `create-postulacion.dto.ts`: Valida los datos del formulario público del candidato (saneamiento de cadenas con `trim`, tipado entero positivo para `vacante_id`, normalización y *casing* de email, longitudes máximas, aceptación obligatoria del consentimiento `acepta_tratamiento` y campo trampa anti-spam `website`).
  - `filter-postulaciones.dto.ts`: Gestiona y sanitiza los parámetros opcionales de búsqueda (`vacante_id` numérico con transformación segura ante valores vacíos, `estado` validado contra el enum de Prisma y `orden` mediante `OrdenPostulaciones`: `recientes` por defecto o `afinidad`) para las consultas y rankings de la bandeja de postulantes.
  - `update-estado-postulacion.dto.ts`: Valida y normaliza en mayúsculas la mutación del estado de una postulación desde el panel administrativo, rechazando estados inexistentes con `400 Bad Request`.
  - `index.ts`: *Barrel export* que centraliza y expone todos los DTOs y enums de filtrado del módulo para simplificar sus importaciones.

- **`entities/` (Sanitización y Serialización de Respuestas)**
  - `postulacion.entity.ts`: Define las entidades de transferencia hacia la red aplicando el principio de mínimo privilegio. Modela `PostulacionPublicaEntity` para omitir deliberadamente la URL del CV (`cv_url`) y las métricas internas de evaluación en respuestas públicas, y `PostulacionAdminEntity` para proveer al panel administrativo la ficha completa, el resultado del análisis (`analisis`), el cálculo centralizado de vigencia (`desactualizado` respecto a `vacante.requisitos_actualizados_en`) y la `posicion` correlativa cuando se consulta el ranking por afinidad.

- **`validators/` (Inspección Binaria de Archivos)**
  - `pdf-file.validator.ts`: Función de aserción de tipos (`asserts file is Express.Multer.File`) que analiza el archivo recibido en memoria antes de cualquier persistencia. Comprueba la presencia del *buffer*, impone un límite estricto de 4 MB y examina los primeros bytes en busca de la firma mágica `%PDF`, impidiendo la inyección de ejecutables o imágenes renombradas.

### `src/prisma/` - Capa de Persistencia

Centraliza la conexión a la base de datos utilizando **Prisma ORM**, garantizando una única instancia de conexión (patrón Singleton) para toda la aplicación y evitando fugas de memoria.

- **`prisma.service.ts`**: Extiende de `PrismaClient` y maneja el ciclo de vida de la conexión a la BD.
- **`prisma.module.ts`**: Empaqueta y exporta el servicio.

> **Nota de arquitectura:** Los controladores (`Controllers`) nunca interactúan directamente con Prisma. La base de datos solo es accedida a través de los Servicios (`Services`), respetando el principio de Responsabilidad Única.

- ### `src/roles/` Capa de Gestión de Roles y Permisos

Administra los perfiles de usuario y la asignación dinámica de privilegios en el sistema. Es el motor administrativo del esquema RBAC (Role-Based Access Control).

- **`roles.controller.ts`**: Expone los endpoints para el ABM (CRUD) de roles y la configuración de la matriz de permisos.
- **`roles.service.ts`**: Ejecuta la lógica de negocio. Se encarga de manejar operaciones transaccionales complejas en Prisma, como la actualización masiva de la matriz de permisos (asociando un Rol con múltiples Módulos y definiendo su bandera `puede_editar`).
- **`roles.module.ts`**: Empaqueta y aísla el dominio de roles.

- **`dto/` (Validación de Configuración)**
  - `create-rol.dto.ts` y `update-rol.dto.ts`: Validan los datos base de un perfil (nombre, descripción, si es un rol de sistema intocable, etc.).
  - `update-rol-modulos.dto.ts`: DTO estructural avanzado. Valida la recepción de la matriz de permisos completa (relación muchos a muchos), asegurando que los identificadores de los módulos y los booleanos de edición tengan el formato exacto antes de que el servicio borre o reemplace permisos en la base de datos.

- **`entities/` (Serialización y Relaciones)**
  - `rol.entity.ts`: Formatea la respuesta HTTP. Estructura limpiamente la información del rol junto con sus permisos asociados (resolviendo las relaciones anidadas de Prisma) para que el Frontend pueda construir las pantallas de administración de perfiles sin tener que parsear datos complejos.

- ### `src/usuarios/` Capa de Gestión de Usuarios y Cuentas

Administra el ciclo de vida de los operadores del sistema, la asignación de perfiles y la seguridad de las credenciales.

- **`usuarios.controller.ts`**: Expone la API REST para el ABM (Alta, Baja y Modificación) de las cuentas de usuario.
- **`usuarios.service.ts`**: Centraliza la lógica de negocio. Se encarga de validar invariantes (como la unicidad del correo electrónico) y de aplicar funciones hash criptográficas (con `bcrypt`) a las contraseñas antes de interactuar con Prisma.
- **`usuarios.module.ts`**: Empaqueta y aísla el dominio de usuarios.

- **`dto/` (Validación de Entrada y SRP)**
  - `create-usuario.dto.ts` y `update-usuario.dto.ts`: Validan la estructura de datos para la creación y edición general del perfil (nombres, email, ID de rol asignado).
  - `update-estado-usuario.dto.ts`: DTO **atómico**. Siguiendo el mismo patrón de Responsabilidad Única (SRP) aplicado en los equipos, separa la acción crítica de suspender o reactivar una cuenta (baja lógica) del endpoint de edición general, evitando modificaciones de seguridad accidentales.

- **`entities/` (Sanitización de Datos Sensibles)**
  - `usuario.entity.ts`: Capa fundamental para la seguridad perimetral. Formatea el objeto devuelto por Prisma y utiliza herramientas de interceptación (como `@Exclude()` de `class-transformer`) para garantizar matemáticamente que los hashes de las contraseñas **jamás** se incluyan en las respuestas HTTP enviadas al frontend.

### `src/vacantes/` Capa de Gestión de Vacantes Laborales y Resumen Ejecutivo IA (M-13)

Administra el catálogo de búsquedas y convocatorias laborales de la empresa junto con la síntesis ejecutiva asistida por Inteligencia Artificial para gerencia. Combina el acceso público para la visualización de ofertas laborales activas con una interfaz de administración interna bajo control de acceso granular (RBAC) para el alta, edición, consulta, baja lógica y generación de resúmenes comparativos de postulantes.

- **`vacantes.controller.ts`**: Expone las rutas de la API diferenciando el consumo público del administrativo. Provee la consulta pública de convocatorias abiertas (`GET /api/vacantes/publicas` con `@Public()`), las operaciones administrativas sobre convocatorias (`GET /api/vacantes`, `POST /api/vacantes`, `PATCH /api/vacantes/:id`) y los endpoints del resumen ejecutivo con IA (`POST /api/vacantes/:id/resumen-ia` y `GET /api/vacantes/:id/resumen-ia`), protegidos mediante la metadata `@Modulo('POSTULACIONES')` y el requerimiento de edición (`editar: true`) para las operaciones de mutación y generación.
- **`vacantes.service.ts`**: Encapsula las reglas de negocio y las consultas hacia la base de datos a través de Prisma. Se encarga de filtrar vacantes activas para el portal público, ordenar las convocatorias privadas con conteo de postulaciones, verificar la existencia previa de registros y actualizar `requisitos_actualizados_en` únicamente cuando cambian `titulo`, `descripcion` o `requisitos` (evitando invalidar análisis previos al simplemente activar o desactivar una vacante).
- **`vacantes-resumen.service.ts`**: Servicio dedicado a la generación y consulta del resumen ejecutivo de una vacante (`resumen_vacante_ia`). Toma hasta los 30 candidatos con análisis `COMPLETADO` ordenados por puntaje, invoca a `IaService.resumirVacante` enviando únicamente texto estructurado (sin PDFs), persiste el resultado mediante `upsert` y, al leerlo, enriquece el `top` con los nombres y puntajes vigentes mientras calcula dinámicamente `desactualizado` (cuando existen análisis o cambios de requisitos posteriores a `generado_en`).
- **`vacantes.module.ts`**: Define y empaqueta el módulo de vacantes, importando `PrismaModule` e `IaModule`, registrando `VacantesService` y `VacantesResumenService`, y exportando `VacantesService` para su consumo desacoplado en otros dominios.

- **`dto/` (Validación y Transformación de Entrada)**
  - `create-vacante.dto.ts`: Define las restricciones estructurales para la apertura de una nueva vacante (título obligatorio con longitud acotada, descripción detallada, requisitos del puesto y saneamiento de espacios en blanco mediante `Transform`).
  - `update-vacante.dto.ts`: Aplica modificaciones parciales sobre una vacante existente haciendo uso de `PartialType`, permitiendo actualizar campos individuales (como alternar el estado `activa` para pausar o reactivar convocatorias).
  - `index.ts`: *Barrel export* que centraliza y simplifica las importaciones de los DTOs de vacantes en controladores y servicios.

- **`entities/` (Sanitización y Serialización de Respuestas)**
  - `vacante.entity.ts`: Modela las vistas pública (`VacantePublicaEntity`) y privada (`VacantePrivadaEntity`) del recurso hacia el cliente, normalizando identificadores, título, contenido, estado de vigencia, conteo de postulaciones y marcas de tiempo.
  - `resumen-vacante.entity.ts`: Define `ResumenVacanteEntity` y `TopCandidatoResumenView` para estructurar y tipar la respuesta del resumen ejecutivo de IA hacia gerencia (`top` enriquecido con nombre y puntaje actual, `comparacion`, `recomendacion`, `cantidad_analizadas`, `modelo`, `generado_en` y el indicador `desactualizado`).

- ### `src/vendedores/` Capa de Gestión Comercial (Fuerza de Ventas)

Administra la información y el ciclo de vida de los representantes comerciales de la empresa. Este módulo es el pilar para futuras integraciones donde se vincule el alquiler o asignación de equipos con el equipo de ventas.

- **`vendedores.controller.ts`**: Expone los endpoints REST para el ABM del equipo comercial. Al igual que el resto del sistema, sus rutas están protegidas bajo el sistema dinámico de control de acceso (`@Modulo('VENDEDORES')`).
- **`vendedores.service.ts`**: Capa de negocio. Centraliza la comunicación con Prisma para procesar la creación, lectura, y modificación de los perfiles comerciales, manteniendo las reglas de negocio aisladas del controlador.
- **`vendedores.module.ts`**: Empaqueta el controlador y el servicio, manteniendo el dominio comercial encapsulado e independiente (cohesión alta y acoplamiento bajo).

- **`dto/` (Validación de Entrada)**
  - `create-vendedores.dto.ts`: Define y valida estáticamente el contrato de datos requeridos para registrar a un nuevo representante comercial (nombres, contactos, zonas, etc.), asegurando que no ingrese basura a la base de datos.
  - `update-vendedores.dto.ts`: Valida las modificaciones sobre vendedores existentes. Suele utilizar patrones de herencia (como `PartialType`) para permitir actualizaciones parciales seguras mediante peticiones PATCH.

- ### `src/` (Archivos Raíz) - main y Orquestación

Son los puntos de entrada que levantan y configuran el núcleo de la aplicación NestJS.

- **`main.ts`**: El archivo de arranque (main). Aquí se levanta el servidor HTTP, se configuran las políticas de seguridad (CORS) y se inyectan los "Pipes" globales (como el `ValidationPipe` que hace funcionar a todos los DTOs del sistema).
- **`app.module.ts`**: El módulo raíz de la aplicación. Actúa como el gran orquestador que importa y conecta todos los módulos de dominio (`EquiposModule`, `AuthModule`, etc.) y configura módulos globales (como el `ConfigModule` para las variables de entorno).
- **`app.controller.ts` y `app.service.ts`**: Generalmente utilizados como un "Health Check" (ej: `GET /` -> "API Online") para que los balanceadores de carga o servicios de hosting verifiquen que el servidor está vivo.

---

## ⚙️ Configuración y Variables de Entorno (Directorio Raíz)

Fuera de la carpeta `src/`, el proyecto cuenta con archivos críticos para el ecosistema, el despliegue y las dependencias:

- **`.env.example`**: Plantilla de seguridad que documenta todas las variables de entorno que el sistema necesita para funcionar (URL de la base de datos PostgreSQL, secretos de encriptación JWT, correos de superadmin, credenciales de Cloudinary, puertos). **Regla de oro:** Jamás se sube el archivo `.env` real al repositorio, cualquier desarrollador nuevo debe clonar este `.env.example`.
- **`package.json`**: Define las dependencias del proyecto (NestJS, Prisma, Bcrypt, Class-Validator) y los scripts de ejecución (`npm run start:dev`, `npm run seed`, etc.).
- **`.eslintrc.js` y `.prettierrc`**: Aseguran que todo el equipo de desarrollo mantenga el mismo estándar estricto de estilo de código (linting y formateo automático).

## 🧪 Pruebas y Documentación de la API

Las pruebas de los endpoints y flujos de negocio (ciclo de vida del inventario, horómetros, bajas lógicas, control de acceso) se validan a través de **Postman**.

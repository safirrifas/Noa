# Noa - Documentación Completa

## Descripción General

**Noa** es una plataforma web completa de gestión de proyectos impulsada por inteligencia artificial que centraliza múltiples capacidades de procesamiento y generación automatizada. Diseñada para uso personal, permite configurar aplicaciones, webs y crear soluciones informáticas mediante IA extractiva y generativa.

## Características Principales

### 1. Gestión de Proyectos
- **Creación y organización** de proyectos con tipos específicos (extracción, generación, mixto)
- **Estados de proyecto**: activo, completado, archivado
- **Historial de versiones** para seguimiento de cambios
- **Metadatos personalizables** para cada proyecto

### 2. Chatbot Conversacional
- **Asistente IA integrado** con contexto de proyectos
- **Historial de conversaciones** persistente
- **Respuestas en tiempo real** con streaming
- **Contexto específico** por proyecto o global

### 3. Módulo Extractivo
- Extracción de datos desde múltiples fuentes:
  - Documentos PDF, Word, TXT
  - Web scraping
  - Análisis de bases de datos
  - Parsing de JSON, YAML, XML
- **Procesamiento asíncrono** con estados de progreso
- **Almacenamiento de resultados** en base de datos

### 4. Módulo Generativo
- Generación de código en múltiples lenguajes:
  - Python, JavaScript, TypeScript
  - Componentes React y Vue
  - APIs REST completas
- Generación de configuraciones:
  - Archivos .env
  - Configuraciones de frameworks
  - Configuraciones de servidor
- **Sistema de plantillas** reutilizables
- **Integración con OpenAI API** para generación inteligente

### 5. Sistema de Plantillas
- **Plantillas personalizables** para generación
- **Plantillas públicas** compartidas entre usuarios
- **Variables dinámicas** en plantillas
- **Contador de uso** para popularidad

## Arquitectura Técnica

### Stack Tecnológico

| Componente | Tecnología |
|-----------|-----------|
| Frontend | React 19 + TypeScript + Tailwind CSS 4 |
| Backend | Node.js + Express + tRPC 11 |
| Base de Datos | MySQL/TiDB con Drizzle ORM |
| Autenticación | Manus OAuth + JWT |
| IA | OpenAI API (Gemini 2.5 Flash) |
| Almacenamiento | AWS S3 |

### Estructura de Base de Datos

#### Tabla: users
Gestión de usuarios con autenticación OAuth.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | int | ID único del usuario |
| openId | varchar(64) | Identificador OAuth |
| name | text | Nombre del usuario |
| email | varchar(320) | Correo electrónico |
| role | enum | Rol (user, admin) |
| createdAt | timestamp | Fecha de creación |
| lastSignedIn | timestamp | Último inicio de sesión |

#### Tabla: projects
Proyectos de IA del usuario.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | int | ID único del proyecto |
| userId | int | ID del propietario |
| name | varchar(255) | Nombre del proyecto |
| description | text | Descripción |
| type | enum | Tipo (extraction, generation, mixed) |
| status | enum | Estado (active, completed, archived) |
| metadata | json | Metadatos adicionales |
| createdAt | timestamp | Fecha de creación |
| updatedAt | timestamp | Última actualización |

#### Tabla: extractions
Resultados de extracción de datos.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | int | ID único |
| projectId | int | ID del proyecto |
| userId | int | ID del usuario |
| sourceType | enum | Tipo de fuente |
| sourceUrl | text | URL de origen |
| sourceFileName | varchar(255) | Nombre del archivo |
| extractedContent | text | Contenido extraído |
| status | enum | Estado del proceso |
| errorMessage | text | Mensaje de error |
| createdAt | timestamp | Fecha de creación |
| completedAt | timestamp | Fecha de finalización |

#### Tabla: generations
Código y configuraciones generadas.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | int | ID único |
| projectId | int | ID del proyecto |
| userId | int | ID del usuario |
| generationType | enum | Tipo de generación |
| prompt | text | Prompt del usuario |
| generatedContent | text | Contenido generado |
| language | varchar(50) | Lenguaje de programación |
| templateId | int | ID de plantilla usada |
| status | enum | Estado del proceso |
| createdAt | timestamp | Fecha de creación |
| completedAt | timestamp | Fecha de finalización |

#### Tabla: templates
Plantillas reutilizables.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | int | ID único |
| userId | int | ID del creador |
| name | varchar(255) | Nombre de la plantilla |
| description | text | Descripción |
| category | enum | Categoría |
| templateContent | text | Contenido de la plantilla |
| variables | json | Variables disponibles |
| isPublic | enum | Visibilidad |
| usageCount | int | Contador de uso |

#### Tabla: chatHistory
Historial de conversaciones.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | int | ID único |
| userId | int | ID del usuario |
| projectId | int | ID del proyecto (opcional) |
| role | enum | Rol (user, assistant, system) |
| content | text | Contenido del mensaje |
| metadata | json | Metadatos adicionales |
| createdAt | timestamp | Fecha de creación |

#### Tabla: projectVersions
Historial de versiones de proyectos.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | int | ID único |
| projectId | int | ID del proyecto |
| versionNumber | int | Número de versión |
| changes | text | Descripción de cambios |
| snapshot | json | Snapshot del estado |
| createdBy | int | ID del creador |
| createdAt | timestamp | Fecha de creación |

## API tRPC

### Routers Disponibles

#### auth
- `auth.me` - Obtener usuario actual
- `auth.logout` - Cerrar sesión

#### projects
- `projects.list` - Listar proyectos del usuario
- `projects.getById` - Obtener proyecto por ID
- `projects.create` - Crear nuevo proyecto
- `projects.update` - Actualizar proyecto
- `projects.delete` - Eliminar proyecto
- `projects.versions` - Obtener versiones del proyecto
- `projects.createVersion` - Crear nueva versión

#### extractions
- `extractions.list` - Listar extracciones del usuario
- `extractions.byProject` - Extracciones por proyecto
- `extractions.create` - Crear nueva extracción
- `extractions.updateStatus` - Actualizar estado

#### generations
- `generations.list` - Listar generaciones del usuario
- `generations.byProject` - Generaciones por proyecto
- `generations.generate` - Generar código/configuración

#### templates
- `templates.list` - Plantillas del usuario
- `templates.public` - Plantillas públicas
- `templates.getById` - Obtener plantilla por ID
- `templates.create` - Crear plantilla
- `templates.update` - Actualizar plantilla
- `templates.delete` - Eliminar plantilla

#### chat
- `chat.history` - Obtener historial de chat
- `chat.send` - Enviar mensaje al chatbot

## Guía de Uso

### 1. Crear un Proyecto

1. Navega a **Proyectos** desde el menú lateral
2. Haz clic en **Nuevo Proyecto**
3. Completa los campos:
   - **Nombre**: Nombre descriptivo del proyecto
   - **Descripción**: Detalles del proyecto
   - **Tipo**: Selecciona extraction, generation o mixed
4. Haz clic en **Crear Proyecto**

### 2. Usar el Chatbot

1. Navega a **Chat IA** desde el menú lateral
2. (Opcional) Selecciona un proyecto para contexto específico
3. Escribe tu mensaje en el campo de texto
4. Presiona Enter o haz clic en el botón de enviar
5. Noa responderá con información relevante

**Ejemplos de preguntas:**
- "¿Cómo puedo extraer datos de un PDF?"
- "Genera un componente React para un formulario de login"
- "Crea una configuración de servidor Nginx"

### 3. Generar Código

1. Navega a **Generaciones**
2. Selecciona el tipo de generación deseado
3. Escribe un prompt descriptivo
4. (Opcional) Selecciona una plantilla base
5. Haz clic en **Generar**
6. Revisa y descarga el código generado

### 4. Gestionar Plantillas

1. Navega a **Plantillas**
2. Explora plantillas públicas o crea las tuyas
3. Para crear una plantilla:
   - Haz clic en **Nueva Plantilla**
   - Define nombre, categoría y contenido
   - Marca variables con sintaxis `{{variable}}`
   - Selecciona visibilidad (privada/pública)

### 5. Historial de Versiones

1. Abre un proyecto
2. Ve a la pestaña **Versiones**
3. Revisa el historial de cambios
4. Crea nuevas versiones para puntos de control importantes

## Integración con OpenAI

Noa utiliza la API de OpenAI (modelo Gemini 2.5 Flash) para:

- **Generación de código** inteligente y contextual
- **Respuestas del chatbot** naturales y precisas
- **Análisis de contenido** extraído
- **Sugerencias** y optimizaciones

La integración está preconfigurada y no requiere configuración adicional.

## Seguridad

### Autenticación
- **OAuth 2.0** con Manus
- **JWT tokens** para sesiones
- **Cookies seguras** con httpOnly y sameSite

### Autorización
- **Control de acceso basado en roles** (user, admin)
- **Validación de permisos** en cada operación
- **Aislamiento de datos** por usuario

### Validación
- **Validación de entrada** con Zod schemas
- **Sanitización** de contenido
- **Rate limiting** para prevenir abuso

## Desarrollo

### Comandos Disponibles

```bash
# Desarrollo
pnpm dev          # Iniciar servidor de desarrollo

# Base de datos
pnpm db:push      # Aplicar cambios de esquema

# Testing
pnpm test         # Ejecutar tests unitarios

# Producción
pnpm build        # Compilar para producción
pnpm start        # Iniciar servidor de producción

# Calidad de código
pnpm check        # Verificar tipos TypeScript
pnpm format       # Formatear código
```

### Estructura de Archivos

```
noa/
├── client/                 # Frontend React
│   ├── src/
│   │   ├── components/    # Componentes reutilizables
│   │   ├── pages/         # Páginas de la aplicación
│   │   ├── lib/           # Utilidades y configuración
│   │   └── App.tsx        # Componente raíz
│   └── public/            # Archivos estáticos
├── server/                # Backend Node.js
│   ├── routers.ts         # Definición de routers tRPC
│   ├── db.ts              # Helpers de base de datos
│   ├── _core/             # Funcionalidad del framework
│   └── *.test.ts          # Tests unitarios
├── drizzle/               # Esquemas y migraciones
│   └── schema.ts          # Definición de tablas
├── shared/                # Código compartido
└── README.md              # Documentación del template
```

## Solución de Problemas

### El chatbot no responde
- Verifica la conexión a internet
- Revisa los logs del servidor para errores de API
- Asegúrate de que el proyecto esté activo

### Error al crear proyecto
- Verifica que todos los campos requeridos estén completos
- Revisa que el nombre no esté vacío
- Comprueba la conexión a la base de datos

### Tests fallan
- Ejecuta `pnpm db:push` para actualizar el esquema
- Verifica que la base de datos esté accesible
- Revisa los logs para errores específicos

## Soporte

Para reportar problemas o solicitar funcionalidades:
- Revisa la documentación completa
- Verifica los logs del servidor
- Contacta al administrador del sistema

## Licencia

MIT License - Uso personal y educativo.

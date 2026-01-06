# 🚀 Noa - IA Extractiva y Generativa con SEO Avanzado

**Noa** es una plataforma completa de IA y SEO profesional que incluye análisis de palabras clave, rank tracking, auditorías técnicas, análisis de competencia, backlinks, generación de contenido con IA y un sistema único de auto-mejora.

## ✨ Características Principales

### 🔍 **Funcionalidades SEO Profesionales**

**Fase 1: Fundamentos SEO**
- **Keyword Explorer Mejorado**: Análisis completo de palabras clave con métricas avanzadas (difficulty, CPC, CTR, intent, opportunity)
- **Rank Tracking**: Seguimiento diario de posiciones con histórico ilimitado, segmentación geográfica y visibility score
- **Site Audit**: Auditorías técnicas completas con Core Web Vitals, detección de errores y recomendaciones
- **Competitor Discovery**: Identificación automática de competidores con análisis de overlap y market share

**Fase 2: Análisis Avanzado**
- **Backlink Analysis**: Análisis completo de perfil de backlinks con métricas de calidad (DA, PA, Trust Score, Spam Score)
- **Content Analyzer**: Análisis SEO de contenido con scores de optimización, readability y sugerencias de mejora con IA
- **Competitor Keywords**: Análisis de keywords de competidores con keyword gap analysis

**Fase 3: Generación de Contenido con IA**
- **AI Writing Assistant**: Generación automática de contenido SEO optimizado (blog posts, descripciones de productos, landing pages, meta descriptions)
- **Content Brief Generator**: Creación de outlines SEO automáticos con análisis de competidores y estructura recomendada

### 🤖 **Sistema de Auto-Mejora Único**

- **Panel de Creador**: Interfaz exclusiva para dar órdenes en lenguaje natural
- **Auto-Ejecución Real**: Noa puede modificar su propio código automáticamente
- **Capacidades de Auto-Modificación**:
  - Lectura y escritura de archivos
  - Creación de nuevos componentes y servicios
  - Modificación de esquemas de base de datos
  - Ejecución automática de migraciones
  - Instalación de dependencias
  - Sistema de rollback con backups automáticos

### 🛠️ **Stack Tecnológico**

- **Frontend**: React 19, TypeScript, Tailwind CSS 4, Vite, Wouter
- **Backend**: Express 4, tRPC 11, Node.js 22
- **Base de Datos**: MySQL 8 / TiDB (Drizzle ORM)
- **IA**: OpenAI API (compatible con cualquier API de OpenAI)
- **Autenticación**: OAuth 2.0 (Manus Auth)

## 📦 Instalación Local

### Opción 1: Script Automático (Recomendado)

```bash
# 1. Navega al directorio del proyecto
cd noa

# 2. Ejecuta el script de setup
./setup-local.sh

# 3. Sigue las instrucciones en pantalla
```

### Opción 2: Instalación Manual

```bash
# 1. Instalar dependencias
pnpm install

# 2. Configurar variables de entorno
# Crea un archivo .env con las variables necesarias
# (consulta INSTALACION_LOCAL.md para detalles)

# 3. Ejecutar migraciones
pnpm db:push

# 4. Iniciar servidor de desarrollo
pnpm dev
```

### 📋 Requisitos Previos

- Node.js v22.13.0 o superior
- pnpm v9 o superior
- MySQL 8.0 o superior (o TiDB Cloud)
- API Key de OpenAI (para funcionalidades de IA)

## 📚 Documentación Completa

Para instrucciones detalladas de instalación, configuración y solución de problemas, consulta:

- **[INSTALACION_LOCAL.md](./INSTALACION_LOCAL.md)** - Guía completa de instalación paso a paso

## 🎯 Acceso al Sistema

Una vez instalado y ejecutando:

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3000
- **Panel de Creador**: http://localhost:5173/creator-panel (solo para el creador)

## 📊 Comandos Disponibles

```bash
# Desarrollo
pnpm dev              # Inicia servidor de desarrollo
pnpm build            # Compila para producción
pnpm start            # Inicia servidor de producción

# Base de Datos
pnpm db:push          # Aplica migraciones
pnpm db:studio        # Interfaz visual de BD

# Testing
pnpm test             # Ejecuta tests
pnpm test:watch       # Tests en modo watch

# Calidad de Código
pnpm lint             # Verifica código
pnpm format           # Formatea código
```

## 🔐 Configuración de Variables de Entorno

Las variables de entorno necesarias incluyen:

```env
# Base de Datos
DATABASE_URL="mysql://usuario:contraseña@localhost:3306/noa"

# Seguridad
JWT_SECRET="tu_secreto_jwt_seguro"

# OAuth
OAUTH_SERVER_URL="https://api.manus.im"
VITE_OAUTH_PORTAL_URL="https://portal.manus.im"
VITE_APP_ID="tu_app_id"

# Creador
OWNER_OPEN_ID="tu_email@example.com"
OWNER_NAME="Tu Nombre"

# API de IA
BUILT_IN_FORGE_API_URL="https://api.openai.com/v1"
BUILT_IN_FORGE_API_KEY="sk-tu-api-key"
```

Consulta `INSTALACION_LOCAL.md` para la lista completa y detalles de configuración.

## 🎨 Estructura del Proyecto

```
noa/
├── client/                 # Frontend React
│   ├── src/
│   │   ├── pages/         # Páginas de la aplicación
│   │   ├── components/    # Componentes reutilizables
│   │   ├── hooks/         # Custom hooks
│   │   └── lib/           # Utilidades y configuración
│   └── public/            # Assets estáticos
├── server/                # Backend Express + tRPC
│   ├── routers.ts         # Definición de routers tRPC
│   ├── db.ts              # Helpers de base de datos
│   ├── services/          # Lógica de negocio
│   └── _core/             # Código del sistema (no modificar)
├── drizzle/               # Esquemas y migraciones de BD
│   └── schema.ts          # Definición de tablas
└── shared/                # Código compartido
```

## 🚀 Funcionalidades Destacadas

### Panel de Creador

Accede a `/creator-panel` para dar órdenes en lenguaje natural como:

- "Implementa análisis SEO por lotes que permita analizar 50 keywords simultáneamente"
- "Agrega exportación de reportes en Excel"
- "Optimiza la velocidad del dashboard"
- "Implementa Local SEO con optimización de Google My Business"

Noa interpretará tu orden, generará un plan detallado y ejecutará los cambios automáticamente.

### Análisis SEO Completo

- Análisis de palabras clave con datos reales generados por IA
- Tracking de posiciones con histórico ilimitado
- Auditorías técnicas SEO completas
- Análisis de competencia y backlinks
- Generación de contenido optimizado

### Generación de Contenido con IA

- Crea blog posts, descripciones de productos, landing pages
- Genera meta descriptions optimizadas
- Crea content briefs automáticos con análisis de competidores
- 4 tonos disponibles: professional, casual, friendly, authoritative

## 📝 Notas Importantes

1. **Seguridad**: Cambia todas las contraseñas y secrets por valores seguros
2. **Base de Datos**: Haz backups regulares de tu base de datos
3. **API Keys**: Mantén tus API keys seguras y no las compartas
4. **Panel de Creador**: Solo el creador (definido en `OWNER_OPEN_ID`) tiene acceso

## 🆘 Soporte y Problemas

Si encuentras problemas:

1. Consulta `INSTALACION_LOCAL.md` para solución de problemas comunes
2. Revisa los logs del servidor en la consola
3. Verifica que todas las variables de entorno estén configuradas correctamente
4. Asegúrate de que los puertos 3000 y 5173 estén disponibles

## 📄 Licencia

Este proyecto es propiedad del creador y está protegido por derechos de autor.

## 🎉 ¡Disfruta de Noa!

Noa es una plataforma completa de SEO e IA que se mejora a sí misma. Explora todas las funcionalidades y usa el Panel de Creador para agregar nuevas características según tus necesidades.

---

**Desarrollado con ❤️ por el equipo de Noa**

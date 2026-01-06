# 🚀 Noa - IA Extractiva y Generativa con SEO Avanzado

**Noa** es una plataforma completa de IA y SEO profesional diseñada para uso personal del creador. Incluye análisis de palabras clave, rank tracking, auditorías técnicas, análisis de competencia, backlinks, generación de contenido con IA y un sistema único de auto-mejora que permite a Noa modificarse a sí misma mediante comandos en lenguaje natural.

## ✨ Características Principales

### 🔍 **Funcionalidades SEO Profesionales**

**Fase 1: Fundamentos SEO**
- **Keyword Explorer**: Análisis completo de palabras clave con métricas avanzadas (difficulty, CPC, CTR, intent, opportunity)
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
  - ✅ Lectura y escritura de archivos del proyecto
  - ✅ Creación de nuevos componentes y servicios
  - ✅ Modificación de esquemas de base de datos
  - ✅ Ejecución automática de migraciones (`pnpm db:push`)
  - ✅ Instalación automática de dependencias (`pnpm install`)
  - ✅ Sistema de rollback con backups automáticos
  - ✅ Validación de seguridad (no modifica archivos core)

### 🛠️ **Stack Tecnológico**

- **Frontend**: React 19, TypeScript, Tailwind CSS 4, Vite, Wouter
- **Backend**: Express 4, tRPC 11, Node.js 22
- **Base de Datos**: MySQL 8 / TiDB (Drizzle ORM)
- **IA**: OpenAI API (compatible con cualquier API de OpenAI)
- **Autenticación**: OAuth 2.0 (Manus Auth)
- **UI Components**: shadcn/ui, Radix UI
- **Gráficos**: Recharts
- **Testing**: Vitest

## 📦 Instalación Local

### Requisitos Previos

- Node.js v22.13.0 o superior
- pnpm v9 o superior
- MySQL 8.0 o superior (o TiDB Cloud)
- API Key de OpenAI (para funcionalidades de IA)

### Instalación Rápida

```bash
# 1. Descomprimir el proyecto
tar -xzf noa-instalacion-local.tar.gz
cd noa

# 2. Ejecutar script de setup automático
chmod +x setup-local.sh
./setup-local.sh

# 3. Editar variables de entorno
nano .env

# 4. Iniciar el servidor
pnpm dev
```

### Instalación Manual

```bash
# 1. Instalar dependencias
pnpm install

# 2. Configurar base de datos MySQL
mysql -u root -p
CREATE DATABASE noa CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'noa_user'@'localhost' IDENTIFIED BY 'tu_contraseña';
GRANT ALL PRIVILEGES ON noa.* TO 'noa_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;

# 3. Crear archivo .env (ver sección de Variables de Entorno)
touch .env

# 4. Ejecutar migraciones
pnpm db:push

# 5. Iniciar servidor
pnpm dev
```

**Documentación completa de instalación:** Ver [INSTALACION_LOCAL.md](./INSTALACION_LOCAL.md)

## 🔐 Variables de Entorno

Crea un archivo `.env` en la raíz del proyecto con las siguientes variables:

```env
# Base de Datos
DATABASE_URL="mysql://noa_user:tu_contraseña@localhost:3306/noa"

# Seguridad (genera con: openssl rand -base64 32)
JWT_SECRET="tu_secreto_jwt_muy_seguro_minimo_32_caracteres"

# OAuth
OAUTH_SERVER_URL="https://api.manus.im"
VITE_OAUTH_PORTAL_URL="https://portal.manus.im"
VITE_APP_ID="noa-local-dev"

# Información del Creador (para acceso al Panel de Creador)
OWNER_OPEN_ID="tu_email@example.com"
OWNER_NAME="Tu Nombre"

# API de IA (OpenAI)
BUILT_IN_FORGE_API_URL="https://api.openai.com/v1"
BUILT_IN_FORGE_API_KEY="sk-tu-api-key-de-openai"
VITE_FRONTEND_FORGE_API_URL="https://api.openai.com/v1"
VITE_FRONTEND_FORGE_API_KEY="sk-tu-api-key-de-openai"

# Configuración de la App
VITE_APP_TITLE="Noa - IA Extractiva y Generativa"
VITE_APP_LOGO="/logo.svg"
```

**⚠️ Importante:**
- Cambia todos los valores de ejemplo por valores reales
- Genera un JWT_SECRET seguro con: `openssl rand -base64 32`
- Obtén tu API key de OpenAI en: https://platform.openai.com/api-keys
- El email en `OWNER_OPEN_ID` debe coincidir con el tuyo para acceder al Panel de Creador

## 🎯 Acceso al Sistema

Una vez instalado y ejecutando:

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3000
- **Panel de Creador**: http://localhost:5173/creator-panel (solo para el creador)

## 📊 Comandos Disponibles

```bash
# Desarrollo
pnpm dev              # Inicia servidor de desarrollo (frontend + backend)
pnpm build            # Compila para producción
pnpm start            # Inicia servidor de producción

# Base de Datos
pnpm db:push          # Aplica migraciones a la base de datos
pnpm db:studio        # Abre interfaz visual de BD (Drizzle Studio)
pnpm db:generate      # Genera archivos de migración
pnpm db:check         # Verifica estado de migraciones

# Testing
pnpm test             # Ejecuta todos los tests (41 tests)
pnpm test:watch       # Tests en modo watch
pnpm test:coverage    # Tests con reporte de cobertura

# Calidad de Código
pnpm lint             # Verifica código con ESLint
pnpm format           # Formatea código con Prettier
pnpm type-check       # Verifica tipos de TypeScript
```

## 🎨 Estructura del Proyecto

```
noa/
├── client/                    # Frontend React
│   ├── src/
│   │   ├── pages/            # Páginas de la aplicación
│   │   │   ├── Home.tsx      # Dashboard principal
│   │   │   ├── SeoAnalysis.tsx
│   │   │   ├── RankTracking.tsx
│   │   │   ├── SiteAudit.tsx
│   │   │   ├── CompetitorAnalysis.tsx
│   │   │   ├── BacklinkAnalysis.tsx
│   │   │   ├── ContentAnalyzer.tsx
│   │   │   ├── CompetitorKeywords.tsx
│   │   │   ├── AIWritingAssistant.tsx
│   │   │   ├── ContentBriefGenerator.tsx
│   │   │   ├── CreatorPanel.tsx  # Panel de auto-mejora
│   │   │   └── ...
│   │   ├── components/       # Componentes reutilizables
│   │   │   ├── DashboardLayout.tsx
│   │   │   ├── ActivityLog.tsx
│   │   │   ├── ShareModal.tsx
│   │   │   └── ui/           # shadcn/ui components
│   │   ├── hooks/            # Custom hooks
│   │   │   ├── useAuth.ts
│   │   │   ├── useActivityLogger.ts
│   │   │   └── useResourcePermissions.ts
│   │   └── lib/              # Utilidades
│   │       └── trpc.ts       # Cliente tRPC
│   └── public/               # Assets estáticos
│       ├── icons/            # Iconos PWA
│       ├── manifest.json     # PWA manifest
│       └── sw.js             # Service Worker
├── server/                    # Backend Express + tRPC
│   ├── routers.ts            # Routers tRPC principales
│   ├── db.ts                 # Helpers de base de datos (40+)
│   ├── services/             # Lógica de negocio
│   │   ├── seo.ts           # Servicios SEO con IA (6 servicios)
│   │   └── auto-improvement.ts  # Sistema de auto-mejora
│   ├── _core/                # Código del sistema (no modificar)
│   │   ├── llm.ts           # Cliente LLM (OpenAI)
│   │   ├── context.ts       # Contexto tRPC
│   │   └── ...
│   └── *.test.ts             # Tests unitarios (41 tests)
├── drizzle/                   # Esquemas y migraciones
│   └── schema.ts             # Definición de 20+ tablas
├── shared/                    # Código compartido
├── package.json               # Dependencias y scripts
├── setup-local.sh            # Script de instalación automática
├── README.md                 # Este archivo
├── README_INSTALACION.md     # Resumen de instalación
└── INSTALACION_LOCAL.md      # Guía detallada paso a paso
```

## 🚀 Funcionalidades Destacadas

### Panel de Creador (/creator-panel)

El Panel de Creador es una funcionalidad única que permite dar órdenes en lenguaje natural para que Noa se mejore a sí misma automáticamente.

**Ejemplos de comandos:**

```
"Implementa análisis SEO por lotes que permita analizar 50 keywords simultáneamente"

"Agrega exportación de reportes en Excel con gráficos"

"Optimiza la velocidad del dashboard reduciendo consultas a la base de datos"

"Implementa Local SEO con optimización de Google My Business"

"Agrega integración con Google Search Console para datos reales de tráfico"
```

**Flujo de trabajo:**
1. Escribes tu orden en lenguaje natural
2. Noa interpreta el comando con IA
3. Genera un plan detallado con pasos específicos
4. Ejecuta el plan automáticamente:
   - Lee y modifica archivos
   - Crea nuevos componentes
   - Actualiza esquemas de BD
   - Ejecuta migraciones
   - Instala dependencias
5. Muestra logs en tiempo real
6. Permite rollback si algo sale mal

**Acceso:**
- Solo el creador (email en `OWNER_OPEN_ID`) tiene acceso
- URL: http://localhost:5173/creator-panel
- Verificación automática de permisos

### Análisis SEO Completo

**Keyword Explorer:**
- Análisis de palabras clave con datos reales generados por IA
- Métricas: volumen, competencia, CPC, dificultad, oportunidad, intención
- Palabras clave relacionadas
- Tendencias de búsqueda (12 meses)
- Comparación de múltiples keywords
- Exportación a PDF

**Ejemplo de análisis:**
```
Keyword: "hoteles en madrid"
- Volumen: 165,000 búsquedas/mes
- Competencia: High
- CPC: $3.50
- Dificultad: 92/100
- Oportunidad: 55/100
- Intención: Transactional

Palabras clave relacionadas:
- hoteles baratos madrid centro
- ofertas hoteles madrid
- hotel madrid cerca sol
- alojamiento madrid

Recomendaciones SEO:
1. Optimizar Google My Business
2. Desarrollar contenido long-tail
3. Implementar Schema Markup
4. Mejorar Core Web Vitals
```

### Generación de Contenido con IA

**AI Writing Assistant:**
- 4 tipos de contenido: blog_post, product_description, landing_page, meta_description
- 4 tonos: professional, casual, friendly, authoritative
- Métricas de calidad: SEO score, readability score
- Preview en tiempo real
- Descarga en formato Markdown

**Content Brief Generator:**
- Análisis automático de competidores (top 10)
- Estructura recomendada con headings
- LSI keywords
- Preguntas frecuentes
- Sugerencias de enlaces internos/externos
- Exportación a Markdown

## 📊 Base de Datos

Noa utiliza 20+ tablas organizadas en módulos:

### Módulo de Proyectos (2 tablas)
- `projects`: Proyectos principales
- `project_versions`: Versiones de proyectos

### Módulo SEO (10 tablas)
- `seo_analyses`: Análisis de keywords
- `rank_tracking`: Seguimiento de posiciones
- `site_audits`: Auditorías técnicas
- `competitors`: Competidores
- `backlinks`: Análisis de backlinks
- `content_analyses`: Análisis de contenido
- `ai_generated_content`: Contenido generado por IA
- `content_briefs`: Content briefs
- `keyword_gaps`: Keyword gap analysis
- `competitor_keywords`: Keywords de competidores

### Módulo de IA (5 tablas)
- `extractions`: Extracciones de datos
- `generations`: Generaciones de código
- `image_recognitions`: Reconocimiento de imagen
- `voice_recognitions`: Reconocimiento de voz
- `sentiment_analyses`: Análisis de sentimientos

### Módulo de Automatización (3 tablas)
- `web_integrations`: Integraciones web
- `web_automations`: Automatizaciones web
- `templates`: Plantillas personalizables

### Módulo de Sistema (10 tablas)
- `system_improvements`: Mejoras del sistema
- `improvement_logs`: Logs de mejoras
- `activity_logs`: Historial de actividad
- `notifications`: Notificaciones
- `favorites`: Favoritos
- `shares`: Recursos compartidos
- `comments`: Comentarios
- `alerts`: Alertas y monitoreo
- `diagnostics`: Diagnósticos del sistema
- `users`: Usuarios del sistema

## 🧪 Testing

Noa incluye 41 tests unitarios que cubren:

- Servicios SEO (análisis de keywords, rank tracking, auditorías)
- Servicios de IA (extracción, generación, reconocimiento)
- Sistema de auto-mejora
- Autenticación y autorización
- Helpers de base de datos

```bash
# Ejecutar todos los tests
pnpm test

# Tests en modo watch
pnpm test:watch

# Tests con coverage
pnpm test:coverage
```

**Resultado esperado:**
```
✓ server/auth.logout.test.ts (2)
✓ server/seo.test.ts (15)
✓ server/auto-improvement.test.ts (8)
✓ server/extractors.test.ts (9)
✓ server/generators.test.ts (7)

Test Files  5 passed (5)
Tests  41 passed (41)
```

## 🔒 Seguridad

### Mejores Prácticas Implementadas

1. **Autenticación OAuth 2.0**: Sistema de autenticación seguro con Manus Auth
2. **JWT Tokens**: Sesiones seguras con tokens firmados
3. **Validación de Permisos**: Sistema de roles (admin/user) y permisos de recursos
4. **Protección CSRF**: Tokens anti-CSRF en formularios
5. **SQL Injection Prevention**: Uso de ORM (Drizzle) con queries parametrizadas
6. **XSS Prevention**: Sanitización de inputs y outputs
7. **Rate Limiting**: Límites de peticiones por IP (preparado para implementar)
8. **Secrets Management**: Variables de entorno para credenciales sensibles

### Recomendaciones para Producción

1. **Cambia todos los secrets**: JWT_SECRET, contraseñas de BD, API keys
2. **Usa HTTPS**: Configura SSL/TLS en producción
3. **Haz backups regulares**: Exporta la BD diariamente
4. **Actualiza dependencias**: `pnpm update` mensualmente
5. **Monitorea logs**: Implementa logging centralizado
6. **Configura firewall**: Restringe acceso a puertos
7. **Usa variables de entorno**: Nunca hardcodees secrets en el código

## 🔧 Solución de Problemas

### Error: "Cannot connect to database"

```bash
# Verificar que MySQL esté corriendo
sudo systemctl status mysql  # Linux
brew services list           # macOS

# Verificar credenciales
mysql -u noa_user -p noa
```

### Error: "Port 3000 already in use"

```bash
# Ver qué proceso está usando el puerto
lsof -i :3000  # macOS/Linux
netstat -ano | findstr :3000  # Windows

# Matar el proceso
kill -9 <PID>  # macOS/Linux
taskkill /PID <PID> /F  # Windows
```

### Error: "OpenAI API key invalid"

1. Verifica tu API key en: https://platform.openai.com/api-keys
2. Verifica que tengas créditos en: https://platform.openai.com/usage
3. Actualiza `BUILT_IN_FORGE_API_KEY` en `.env`
4. Reinicia el servidor

### El Panel de Creador dice "Acceso Denegado"

1. Verifica el valor de `OWNER_OPEN_ID` en `.env`
2. Asegúrate de que sea exactamente tu email
3. Reinicia el servidor
4. Limpia la caché del navegador

**Más soluciones:** Ver [INSTALACION_LOCAL.md](./INSTALACION_LOCAL.md#solución-de-problemas)

## 📈 Roadmap Futuro

### Fase 4: Local SEO (Próximamente)
- Google My Business optimization
- Local citations analysis
- Review management
- Local pack tracking

### Fase 5: Automated Reporting (Próximamente)
- Scheduled reports
- White-label reports
- Email delivery
- Custom branding

### Fase 6: Integraciones (Próximamente)
- Google Search Console
- Google Analytics 4
- Google Ads
- Bing Webmaster Tools

### Fase 7: Colaboración (Próximamente)
- Multi-user support
- Team workspaces
- Role-based permissions
- Shared projects

## 📄 Licencia

Este proyecto es propiedad del creador y está diseñado para uso personal. Todos los derechos reservados.

## 🙏 Agradecimientos

Noa utiliza tecnologías de código abierto:
- React, TypeScript, Tailwind CSS
- Express, tRPC, Drizzle ORM
- OpenAI API
- shadcn/ui, Radix UI
- Y muchas más...

## 📞 Soporte

Para problemas o preguntas:

1. Consulta [INSTALACION_LOCAL.md](./INSTALACION_LOCAL.md) para guía detallada
2. Revisa los logs del servidor en la consola
3. Verifica que todas las variables de entorno estén configuradas
4. Usa el Panel de Creador para reportar bugs o solicitar mejoras

## 🎉 ¡Disfruta de Noa!

Noa es una plataforma completa de SEO e IA que se mejora a sí misma. Explora todas las funcionalidades y usa el Panel de Creador para agregar nuevas características según tus necesidades.

**Desarrollado con ❤️ para el creador**

---

**Versión**: 1.0.0  
**Última actualización**: Enero 2025  
**Estado**: Producción Ready ✅

# 📦 Guía de Instalación Local de Noa

Esta guía te ayudará a instalar y ejecutar Noa en tu ordenador local.

## 📋 Requisitos Previos

Antes de comenzar, asegúrate de tener instalado:

- **Node.js** v22.13.0 o superior ([Descargar aquí](https://nodejs.org/))
- **pnpm** v9 o superior (se instalará automáticamente con Node.js o ejecuta: `npm install -g pnpm`)
- **MySQL** 8.0 o superior ([Descargar aquí](https://dev.mysql.com/downloads/mysql/))
  - Alternativa: Puedes usar **TiDB Cloud** (base de datos en la nube compatible con MySQL, gratis)
- **Git** ([Descargar aquí](https://git-scm.com/downloads))

## 🚀 Instalación Paso a Paso

### 1. Descargar el Proyecto

Si tienes el código en un archivo ZIP:
```bash
# Descomprimir el archivo
unzip noa.zip
cd noa
```

Si tienes acceso al repositorio Git:
```bash
git clone <url-del-repositorio>
cd noa
```

### 2. Instalar Dependencias

```bash
pnpm install
```

Este comando instalará todas las dependencias necesarias del proyecto.

### 3. Configurar Base de Datos

#### Opción A: MySQL Local

1. Inicia MySQL y crea una base de datos:
```sql
CREATE DATABASE noa CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'noa_user'@'localhost' IDENTIFIED BY 'tu_contraseña_segura';
GRANT ALL PRIVILEGES ON noa.* TO 'noa_user'@'localhost';
FLUSH PRIVILEGES;
```

2. Tu `DATABASE_URL` será:
```
mysql://noa_user:tu_contraseña_segura@localhost:3306/noa
```

#### Opción B: TiDB Cloud (Recomendado para desarrollo)

1. Crea una cuenta gratuita en [TiDB Cloud](https://tidbcloud.com/)
2. Crea un nuevo cluster (el tier gratuito es suficiente)
3. Copia la cadena de conexión que te proporciona
4. Tu `DATABASE_URL` será algo como:
```
mysql://usuario:contraseña@gateway01.us-west-2.prod.aws.tidbcloud.com:4000/noa?ssl={"rejectUnauthorized":true}
```

### 4. Configurar Variables de Entorno

1. Copia el archivo de ejemplo:
```bash
cp .env.example .env
```

2. Edita el archivo `.env` con tus configuraciones:
```bash
nano .env  # o usa tu editor favorito
```

3. Configura las variables necesarias (ver sección "Variables de Entorno" más abajo)

### 5. Ejecutar Migraciones de Base de Datos

```bash
pnpm db:push
```

Este comando creará todas las tablas necesarias en tu base de datos.

### 6. Iniciar el Servidor de Desarrollo

```bash
pnpm dev
```

El servidor se iniciará en:
- **Frontend**: http://localhost:5173
- **Backend**: http://localhost:3000

## 🔐 Variables de Entorno

Edita tu archivo `.env` con las siguientes variables:

### Obligatorias

```env
# Base de Datos
DATABASE_URL="mysql://usuario:contraseña@host:puerto/noa"

# JWT Secret (genera uno aleatorio)
JWT_SECRET="tu_secreto_jwt_muy_seguro_y_aleatorio_minimo_32_caracteres"

# OAuth (si no tienes Manus OAuth, puedes desactivar auth temporalmente)
OAUTH_SERVER_URL="https://api.manus.im"
VITE_OAUTH_PORTAL_URL="https://portal.manus.im"
VITE_APP_ID="tu_app_id"

# Información del Creador
OWNER_OPEN_ID="tu_email@example.com"
OWNER_NAME="Tu Nombre"
```

### Opcionales (para funcionalidades avanzadas)

```env
# API de IA (si quieres usar tu propia API de OpenAI)
BUILT_IN_FORGE_API_URL="https://api.openai.com/v1"
BUILT_IN_FORGE_API_KEY="sk-tu-api-key-de-openai"
VITE_FRONTEND_FORGE_API_URL="https://api.openai.com/v1"
VITE_FRONTEND_FORGE_API_KEY="sk-tu-api-key-de-openai"

# Analíticas (opcional)
VITE_ANALYTICS_ENDPOINT="https://analytics.example.com"
VITE_ANALYTICS_WEBSITE_ID="tu_website_id"

# Logo y Título de la App
VITE_APP_TITLE="Noa - IA Extractiva y Generativa"
VITE_APP_LOGO="/logo.svg"
```

## 🎯 Acceso al Sistema

Una vez iniciado el servidor:

1. Abre tu navegador en `http://localhost:5173`
2. Como creador, tendrás acceso completo al sistema
3. Accede al **Panel de Creador** en: `http://localhost:5173/creator-panel`

## 📊 Comandos Útiles

```bash
# Desarrollo
pnpm dev              # Inicia servidor de desarrollo

# Base de Datos
pnpm db:push          # Aplica cambios del schema a la BD
pnpm db:studio        # Abre interfaz visual de la BD

# Testing
pnpm test             # Ejecuta tests
pnpm test:watch       # Ejecuta tests en modo watch

# Producción
pnpm build            # Compila para producción
pnpm start            # Inicia servidor de producción

# Linting y Formato
pnpm lint             # Verifica código
pnpm format           # Formatea código
```

## 🔧 Solución de Problemas

### Error de Conexión a Base de Datos

```
Error: connect ECONNREFUSED
```

**Solución**: Verifica que MySQL esté corriendo y que la `DATABASE_URL` sea correcta.

### Error de Puerto en Uso

```
Error: Port 3000 is already in use
```

**Solución**: Cambia el puerto en el archivo de configuración o mata el proceso:
```bash
# Linux/Mac
lsof -ti:3000 | xargs kill -9

# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

### Error de Dependencias

```
Error: Cannot find module
```

**Solución**: Reinstala las dependencias:
```bash
rm -rf node_modules
rm pnpm-lock.yaml
pnpm install
```

### Error de Migraciones

```
Error: Table already exists
```

**Solución**: Resetea la base de datos:
```bash
# CUIDADO: Esto borrará todos los datos
pnpm db:push --force
```

## 📝 Notas Importantes

1. **Seguridad**: Cambia todas las contraseñas y secrets por valores seguros en producción
2. **Base de Datos**: Haz backups regulares de tu base de datos
3. **Actualizaciones**: Mantén las dependencias actualizadas con `pnpm update`
4. **Panel de Creador**: Solo tú (el creador) tienes acceso al Panel de Auto-Mejora

## 🆘 Soporte

Si encuentras problemas durante la instalación:

1. Revisa los logs del servidor en la consola
2. Verifica que todas las variables de entorno estén configuradas
3. Asegúrate de que los puertos 3000 y 5173 estén disponibles
4. Consulta la documentación completa en `README.md`

## 🎉 ¡Listo!

Ahora tienes Noa corriendo en tu ordenador local. Puedes:

- Acceder al dashboard principal
- Usar todas las funcionalidades SEO
- Acceder al Panel de Creador para dar órdenes de auto-mejora
- Modificar el código según tus necesidades

¡Disfruta de Noa! 🚀

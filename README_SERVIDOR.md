# 🌟 Noa - IA Extractiva y Generativa

**Plataforma completa de gestión de proyectos impulsada por inteligencia artificial para extracción de datos, generación de código, análisis SEO avanzado y automatización.**

---

## 📖 Índice

- [Características Principales](#-características-principales)
- [Arquitectura del Sistema](#-arquitectura-del-sistema)
- [Instalación](#-instalación)
  - [Instalación Local](#instalación-local)
  - [Instalación en Servidor](#instalación-en-servidor)
- [Sincronización Local ↔ Servidor](#-sincronización-local--servidor)
- [Gestión de Usuarios](#-gestión-de-usuarios)
- [Despliegue Automático](#-despliegue-automático)
- [Mantenimiento](#-mantenimiento)
- [Troubleshooting](#-troubleshooting)

---

## ✨ Características Principales

### 🤖 Inteligencia Artificial Integrada
- **Extracción Inteligente**: Procesamiento de documentos, web scraping y análisis de datos
- **Generación de Código**: Creación automática de configuraciones y componentes
- **Chatbot IA**: Asistente conversacional integrado con contexto de proyectos
- **Análisis de Sentimientos**: Evaluación automática de contenido textual
- **Reconocimiento de Voz e Imagen**: Procesamiento multimodal

### 🔍 SEO Avanzado (7 Módulos)
1. **Análisis de Keywords**: Investigación y tracking de palabras clave
2. **Rank Tracking**: Seguimiento de posiciones en buscadores
3. **Site Audit**: Auditorías técnicas completas
4. **Análisis de Competencia**: Monitoreo de competidores
5. **Backlink Analysis**: Gestión de enlaces entrantes
6. **Content Analysis**: Optimización de contenido
7. **Keyword Gap Analysis**: Identificación de oportunidades

### 🛠️ Panel de Creador (Auto-Mejora)
- Órdenes en lenguaje natural para mejorar el sistema
- Historial de mejoras con capacidad de rollback
- Generación automática de contenido IA
- Briefs de contenido inteligentes

### 👥 Multi-Usuario
- **Roles**: Creador, Administrador, Usuario
- **Autenticación**: OAuth (Manus) + Email/Contraseña
- **Panel de Administración**: Gestión completa de usuarios (solo creador)
- **Permisos Granulares**: Control de acceso por rol

### 🔄 Sincronización Automática
- Base de datos compartida (TiDB Cloud)
- Despliegue automático vía webhooks de Git
- Sincronización bidireccional local ↔ servidor
- Rollback automático en caso de errores

---

## 🏗️ Arquitectura del Sistema

```
┌─────────────────────────────────────────────────────────────┐
│                     INSTALACIÓN LOCAL                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  Frontend    │  │   Backend    │  │   Database   │      │
│  │  React 19    │◄─┤  Express 4   │◄─┤  TiDB Cloud  │      │
│  │  Tailwind 4  │  │   tRPC 11    │  │   (Shared)   │      │
│  └──────────────┘  └──────────────┘  └──────┬───────┘      │
│                                               │               │
│                    Git Push                   │               │
│                       ▼                       │               │
│                ┌─────────────┐                │               │
│                │   GitHub/   │                │               │
│                │   GitLab    │                │               │
│                └──────┬──────┘                │               │
│                       │                       │               │
│                  Webhook                      │               │
│                       ▼                       │               │
├───────────────────────────────────────────────┼───────────────┤
│                SERVIDOR PRIVADO               │               │
│  ┌──────────────┐  ┌──────────────┐          │               │
│  │    Nginx     │  │     PM2      │          │               │
│  │  (SSL/HTTP2) │◄─┤  (Process    │          │               │
│  │              │  │   Manager)   │          │               │
│  └──────┬───────┘  └──────┬───────┘          │               │
│         │                 │                  │               │
│         ▼                 ▼                  │               │
│  ┌──────────────┐  ┌──────────────┐          │               │
│  │   Static     │  │  Node.js     │◄─────────┘               │
│  │   Assets     │  │   Server     │                          │
│  └──────────────┘  └──────────────┘                          │
│                                                               │
│  ┌──────────────────────────────────────────┐                │
│  │        Webhook Server (Port 9000)        │                │
│  │  Auto-deploy on Git push to main/master  │                │
│  └──────────────────────────────────────────┘                │
└───────────────────────────────────────────────────────────────┘
```

---

## 🚀 Instalación

### Instalación Local

Ver archivo: **[INSTALACION_LOCAL.md](./INSTALACION_LOCAL.md)**

**Resumen rápido:**

```bash
# 1. Clonar repositorio
git clone https://github.com/tuusuario/noa.git
cd noa

# 2. Instalar dependencias
pnpm install

# 3. Configurar .env
cp .env.example .env
# Editar .env con tus credenciales

# 4. Ejecutar migraciones
pnpm db:push

# 5. Iniciar servidor
pnpm dev
```

### Instalación en Servidor

Ver archivo: **[INSTALACION_SERVIDOR.md](./INSTALACION_SERVIDOR.md)**

**Resumen rápido:**

```bash
# 1. Preparar servidor (Ubuntu 20.04+)
sudo apt update && sudo apt upgrade -y
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs nginx git mysql-client
npm install -g pm2 pnpm

# 2. Clonar proyecto
sudo mkdir -p /var/www/noa
cd /var/www/noa
git clone https://github.com/tuusuario/noa.git .

# 3. Configurar
pnpm install
cp .env.example .env
# Editar .env con credenciales de producción

# 4. Compilar y desplegar
pnpm build
pnpm db:push
pm2 start ecosystem.config.js --env production
pm2 save

# 5. Configurar Nginx y SSL
sudo cp nginx.conf /etc/nginx/sites-available/noa
sudo ln -s /etc/nginx/sites-available/noa /etc/nginx/sites-enabled/
sudo certbot --nginx -d tudominio.com
sudo systemctl reload nginx
```

---

## 🔄 Sincronización Local ↔ Servidor

### Configuración de Base de Datos Compartida

Tanto la instalación local como el servidor usan la **misma base de datos en TiDB Cloud**:

```env
# En .env (local y servidor)
DATABASE_URL=mysql://usuario:password@host:4000/database?ssl={"rejectUnauthorized":true}
```

**Ventajas:**
- ✅ Sincronización automática de datos
- ✅ Sin necesidad de replicación
- ✅ Consistencia garantizada
- ✅ Acceso desde cualquier lugar

### Flujo de Trabajo

```bash
# 1. Desarrollar en local
cd /ruta/a/noa/local
# Hacer cambios en código...

# 2. Commit y push
git add .
git commit -m "Descripción de cambios"
git push origin main

# 3. Despliegue automático en servidor
# El webhook detecta el push y ejecuta deploy.sh automáticamente

# 4. Verificar despliegue
ssh usuario@tuservidor.com
pm2 logs noa-server
```

### Configuración de Webhooks

**GitHub:**
1. Settings → Webhooks → Add webhook
2. URL: `https://tudominio.com/webhook/github`
3. Secret: Tu `WEBHOOK_SECRET`
4. Events: Push events

**GitLab:**
1. Settings → Webhooks
2. URL: `https://tudominio.com/webhook/gitlab`
3. Secret token: Tu `WEBHOOK_SECRET`
4. Trigger: Push events

---

## 👥 Gestión de Usuarios

### Roles del Sistema

| Rol | Descripción | Permisos |
|-----|-------------|----------|
| **Creador** | Propietario del sistema | Acceso total + gestión de usuarios |
| **Administrador** | Usuario con permisos elevados | Gestión de proyectos y contenido |
| **Usuario** | Usuario estándar | Acceso a funcionalidades básicas |

### Panel de Administración

**Acceso**: `/user-management` (solo creador)

**Funcionalidades:**
- Listar todos los usuarios
- Ver estadísticas (total, admins, usuarios)
- Cambiar roles (user ↔ admin)
- Eliminar usuarios
- Buscar por nombre o email

### Autenticación

**Creador**: Manus OAuth (configurado en `.env`)

**Usuarios**: 
- Registro: `/register`
- Login: `/login`
- Contraseñas hasheadas con bcrypt

---

## 🚀 Despliegue Automático

### Scripts Disponibles

#### deploy.sh
Despliega la última versión desde Git:

```bash
cd /var/www/noa
./deploy.sh
```

**Proceso:**
1. Crea backup automático
2. Actualiza código desde Git
3. Instala dependencias
4. Ejecuta migraciones
5. Compila proyecto
6. Ejecuta tests
7. Reinicia servidor con PM2
8. Verifica estado

#### rollback.sh
Revierte a una versión anterior:

```bash
cd /var/www/noa
./rollback.sh nombre_del_backup
```

**Proceso:**
1. Detiene servidor
2. Crea backup del estado actual
3. Restaura backup especificado
4. Reinstala dependencias
5. Recompila proyecto
6. Reinicia servidor

### Webhook Server

**Puerto**: 9000  
**Endpoints**:
- `/webhook/github` - GitHub webhooks
- `/webhook/gitlab` - GitLab webhooks
- `/webhook/deploy` - Despliegue manual

**Testing manual:**

```bash
curl -X POST https://tudominio.com/webhook/deploy \
  -H "Content-Type: application/json" \
  -d '{"secret": "tu-webhook-secret", "branch": "main"}'
```

---

## 🛠️ Mantenimiento

### Comandos PM2

```bash
# Ver estado
pm2 status

# Ver logs
pm2 logs noa-server
pm2 logs noa-server --lines 100

# Reiniciar
pm2 restart noa-server

# Recargar (sin downtime)
pm2 reload noa-server

# Monitorear recursos
pm2 monit
```

### Comandos Nginx

```bash
# Verificar configuración
sudo nginx -t

# Recargar
sudo systemctl reload nginx

# Ver logs
sudo tail -f /var/log/nginx/noa_access.log
sudo tail -f /var/log/nginx/noa_error.log
```

### Backups

**Automático**: Configurado en cron (diario a las 2 AM)

```bash
# Manual
/usr/local/bin/backup-noa.sh

# Ver backups
ls -lh /var/backups/noa/
```

### Monitoreo

```bash
# Recursos del sistema
htop

# PM2 monitoring
pm2 monit

# Logs en tiempo real
pm2 logs noa-server --raw

# Estado de Nginx
sudo systemctl status nginx
```

---

## 🐛 Troubleshooting

### El sitio no carga

```bash
# 1. Verificar PM2
pm2 status
pm2 logs noa-server --lines 50

# 2. Verificar Nginx
sudo nginx -t
sudo systemctl status nginx

# 3. Verificar puerto
sudo netstat -tlnp | grep :3000

# 4. Reiniciar servicios
pm2 restart noa-server
sudo systemctl restart nginx
```

### Error de base de datos

```bash
# 1. Verificar conexión
mysql -h tu-host -P 4000 -u usuario -p -D database

# 2. Verificar .env
cat /var/www/noa/.env | grep DATABASE_URL

# 3. Re-ejecutar migraciones
cd /var/www/noa
pnpm db:push
```

### Webhook no funciona

```bash
# 1. Ver logs
pm2 logs noa-webhook

# 2. Verificar estado
pm2 status | grep webhook

# 3. Probar manualmente
curl -X POST https://tudominio.com/webhook/deploy \
  -H "Content-Type: application/json" \
  -d '{"secret": "tu-secret", "branch": "main"}'

# 4. Verificar Nginx
sudo tail -f /var/log/nginx/noa_error.log
```

### SSL no funciona

```bash
# 1. Verificar certificado
sudo certbot certificates

# 2. Renovar
sudo certbot renew

# 3. Reconfigurar
sudo certbot --nginx -d tudominio.com

# 4. Verificar Nginx
sudo nginx -t
sudo systemctl reload nginx
```

---

## 📊 Estructura del Proyecto

```
noa/
├── client/                  # Frontend React
│   ├── src/
│   │   ├── pages/          # Páginas de la aplicación
│   │   ├── components/     # Componentes reutilizables
│   │   ├── hooks/          # Custom hooks
│   │   └── lib/            # Utilidades y configuración
│   └── public/             # Assets estáticos
├── server/                  # Backend Express + tRPC
│   ├── routers.ts          # Definición de rutas tRPC
│   ├── db.ts               # Helpers de base de datos
│   ├── extractors.ts       # Lógica de extracción
│   ├── generators.ts       # Lógica de generación
│   └── services/           # Servicios (SEO, etc.)
├── drizzle/                 # Esquemas de base de datos
│   └── schema.ts           # Definición de tablas
├── shared/                  # Código compartido
│   └── config.ts           # Configuración multi-entorno
├── deploy.sh               # Script de despliegue
├── rollback.sh             # Script de rollback
├── nginx.conf              # Configuración de Nginx
├── ecosystem.config.js     # Configuración de PM2
├── webhook-server.js       # Servidor de webhooks
├── INSTALACION_LOCAL.md    # Guía de instalación local
├── INSTALACION_SERVIDOR.md # Guía de instalación servidor
└── README.md               # Este archivo
```

---

## 🔐 Seguridad

### Checklist de Seguridad

- [ ] Variables de entorno configuradas correctamente
- [ ] Certificado SSL activo y renovación automática
- [ ] Firewall configurado (solo puertos 22, 80, 443)
- [ ] Contraseñas fuertes para BD y webhooks
- [ ] Backups automáticos configurados
- [ ] Logs monitoreados regularmente
- [ ] PM2 configurado para reinicio automático
- [ ] Nginx con headers de seguridad
- [ ] Base de datos con SSL habilitado

---

## 📚 Tecnologías Utilizadas

### Frontend
- React 19
- Tailwind CSS 4
- tRPC Client
- Wouter (routing)
- shadcn/ui (componentes)

### Backend
- Node.js 22
- Express 4
- tRPC 11
- Drizzle ORM
- MySQL/TiDB

### Infraestructura
- PM2 (process manager)
- Nginx (reverse proxy)
- Let's Encrypt (SSL)
- Git (control de versiones)

---

## 📝 Licencia

Este proyecto es privado y propietario.

---

## 🆘 Soporte

Para soporte técnico:
1. Revisa la documentación completa
2. Consulta la sección de Troubleshooting
3. Revisa los logs: `pm2 logs noa-server`
4. Contacta al administrador del sistema

---

**Desarrollado con ❤️ por el equipo de Noa**

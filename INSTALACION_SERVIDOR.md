# 🚀 Guía de Instalación de Noa en Servidor Privado

Esta guía te llevará paso a paso por la instalación completa de Noa en tu servidor privado con sincronización automática desde tu instalación local.

---

## 📋 Requisitos Previos

### Servidor
- **Sistema Operativo**: Ubuntu 20.04 LTS o superior (recomendado)
- **RAM**: Mínimo 2GB, recomendado 4GB+
- **Disco**: Mínimo 20GB libres
- **Acceso**: SSH con permisos sudo
- **Dominio**: Dominio propio configurado apuntando al servidor

### Local
- Node.js 18+ y pnpm instalados
- Git configurado
- Acceso SSH al servidor

---

## 🔧 Fase 1: Preparación del Servidor

### 1.1 Conectar al Servidor

```bash
ssh usuario@tuservidor.com
```

### 1.2 Actualizar Sistema

```bash
sudo apt update && sudo apt upgrade -y
```

### 1.3 Instalar Dependencias del Sistema

```bash
# Instalar Node.js 22.x
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs

# Instalar pnpm
curl -fsSL https://get.pnpm.io/install.sh | sh -
source ~/.bashrc

# Instalar PM2 globalmente
sudo npm install -g pm2

# Instalar Nginx
sudo apt install -y nginx

# Instalar Git
sudo apt install -y git

# Instalar MySQL client (para conectar a TiDB)
sudo apt install -y mysql-client

# Herramientas adicionales
sudo apt install -y curl wget unzip build-essential
```

### 1.4 Configurar Firewall

```bash
# Permitir SSH, HTTP y HTTPS
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

---

## 📁 Fase 2: Configuración del Proyecto

### 2.1 Crear Directorio del Proyecto

```bash
sudo mkdir -p /var/www/noa
sudo chown -R $USER:$USER /var/www/noa
cd /var/www/noa
```

### 2.2 Clonar Repositorio

**Opción A: Desde GitHub/GitLab (Recomendado)**

```bash
# Configurar SSH key para Git
ssh-keygen -t ed25519 -C "tu@email.com"
cat ~/.ssh/id_ed25519.pub
# Copiar la clave pública y agregarla a GitHub/GitLab

# Clonar repositorio
git clone git@github.com:tuusuario/noa.git .
```

**Opción B: Transferir desde Local**

```bash
# Desde tu computadora local
cd /ruta/a/noa/local
tar -czf noa.tar.gz --exclude='node_modules' --exclude='.git' .
scp noa.tar.gz usuario@tuservidor.com:/var/www/noa/

# En el servidor
cd /var/www/noa
tar -xzf noa.tar.gz
rm noa.tar.gz
git init
```

### 2.3 Instalar Dependencias

```bash
cd /var/www/noa
pnpm install
```

### 2.4 Configurar Variables de Entorno

```bash
# Crear archivo .env
nano .env
```

Agregar las siguientes variables:

```env
# Entorno
NODE_ENV=production
APP_ENV=server

# Base de Datos (TiDB Cloud - Compartida con Local)
DATABASE_URL=mysql://usuario:password@host:4000/database?ssl={"rejectUnauthorized":true}

# Puerto del servidor
PORT=3000

# JWT y Sesiones
JWT_SECRET=tu-secret-super-seguro-cambiar-esto

# OAuth (Manus)
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://portal.manus.im
VITE_APP_ID=tu-app-id

# Owner (Creador)
OWNER_OPEN_ID=tu-open-id
OWNER_NAME=Tu Nombre
OWNER_EMAIL=tu@email.com

# Forge API (Manus)
BUILT_IN_FORGE_API_URL=https://forge.manus.im
BUILT_IN_FORGE_API_KEY=tu-forge-api-key
VITE_FRONTEND_FORGE_API_URL=https://forge.manus.im
VITE_FRONTEND_FORGE_API_KEY=tu-frontend-forge-key

# Analytics
VITE_ANALYTICS_ENDPOINT=https://analytics.manus.im
VITE_ANALYTICS_WEBSITE_ID=tu-website-id

# App Info
VITE_APP_TITLE=Noa - IA Extractiva y Generativa
VITE_APP_LOGO=/logo.svg

# Webhook para despliegue automático
WEBHOOK_SECRET=tu-webhook-secret-cambiar-esto
WEBHOOK_PORT=9000
```

**⚠️ IMPORTANTE**: Cambia todos los valores de ejemplo por tus credenciales reales.

### 2.5 Compilar Proyecto

```bash
pnpm build
```

---

## 🗄️ Fase 3: Configuración de Base de Datos

### 3.1 Verificar Conexión a TiDB

```bash
mysql -h tu-host.tidbcloud.com -P 4000 -u usuario -p -D database
```

### 3.2 Ejecutar Migraciones

```bash
cd /var/www/noa
pnpm db:push
```

### 3.3 Verificar Tablas

```sql
SHOW TABLES;
-- Deberías ver todas las tablas de Noa (users, projects, etc.)
```

---

## 🌐 Fase 4: Configuración de Nginx

### 4.1 Crear Configuración de Nginx

```bash
sudo nano /etc/nginx/sites-available/noa
```

Copiar el contenido del archivo `nginx.conf` del proyecto y **reemplazar**:
- `tudominio.com` por tu dominio real
- Rutas de certificados SSL (se configurarán en el siguiente paso)

### 4.2 Habilitar Sitio

```bash
sudo ln -s /etc/nginx/sites-available/noa /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default  # Opcional: eliminar sitio por defecto
```

### 4.3 Configurar SSL con Let's Encrypt

```bash
# Instalar Certbot
sudo apt install -y certbot python3-certbot-nginx

# Obtener certificado SSL
sudo certbot --nginx -d tudominio.com -d www.tudominio.com

# El certificado se renovará automáticamente
# Verificar renovación automática:
sudo certbot renew --dry-run
```

### 4.4 Verificar Configuración

```bash
sudo nginx -t
sudo systemctl reload nginx
```

---

## 🚀 Fase 5: Configuración de PM2

### 5.1 Iniciar Aplicación con PM2

```bash
cd /var/www/noa
pm2 start ecosystem.config.js --env production
```

### 5.2 Configurar Inicio Automático

```bash
# Generar script de inicio
pm2 startup

# Copiar y ejecutar el comando que PM2 te muestra

# Guardar configuración actual
pm2 save
```

### 5.3 Verificar Estado

```bash
pm2 status
pm2 logs noa-server
```

---

## 🔄 Fase 6: Configuración de Despliegue Automático

### 6.1 Configurar Webhook en GitHub/GitLab

**Para GitHub:**

1. Ir a tu repositorio → Settings → Webhooks → Add webhook
2. Configurar:
   - **Payload URL**: `https://tudominio.com/webhook/github`
   - **Content type**: `application/json`
   - **Secret**: El mismo valor que `WEBHOOK_SECRET` en tu `.env`
   - **Events**: Seleccionar "Just the push event"
   - **Active**: ✓

**Para GitLab:**

1. Ir a tu repositorio → Settings → Webhooks
2. Configurar:
   - **URL**: `https://tudominio.com/webhook/gitlab`
   - **Secret token**: El mismo valor que `WEBHOOK_SECRET` en tu `.env`
   - **Trigger**: Marcar "Push events"
   - **SSL verification**: ✓ Enable

### 6.2 Dar Permisos de Ejecución

```bash
chmod +x /var/www/noa/deploy.sh
chmod +x /var/www/noa/rollback.sh
```

### 6.3 Probar Webhook Manualmente

```bash
curl -X POST https://tudominio.com/webhook/deploy \
  -H "Content-Type: application/json" \
  -d '{"secret": "tu-webhook-secret", "branch": "main"}'
```

---

## 💻 Fase 7: Configuración Local para Sincronización

### 7.1 Configurar Git Remote

```bash
# En tu instalación local
cd /ruta/a/noa/local

# Agregar remote si no existe
git remote add origin git@github.com:tuusuario/noa.git

# Verificar
git remote -v
```

### 7.2 Flujo de Trabajo: Local → Servidor

```bash
# 1. Hacer cambios en local
# 2. Commit cambios
git add .
git commit -m "Descripción de cambios"

# 3. Push a GitHub/GitLab
git push origin main

# 4. El webhook automáticamente desplegará en el servidor
# 5. Verificar logs en el servidor:
ssh usuario@tuservidor.com
pm2 logs noa-webhook
```

---

## 🔐 Fase 8: Configuración de Seguridad

### 8.1 Configurar Logs

```bash
# Crear directorio de logs
sudo mkdir -p /var/log/noa
sudo chown -R $USER:$USER /var/log/noa

# Instalar rotación de logs para PM2
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 30
pm2 set pm2-logrotate:compress true
```

### 8.2 Configurar Backups Automáticos

```bash
# Crear script de backup
sudo nano /usr/local/bin/backup-noa.sh
```

Contenido:

```bash
#!/bin/bash
BACKUP_DIR="/var/backups/noa"
DATE=$(date +%Y%m%d_%H%M%S)
mkdir -p $BACKUP_DIR

# Backup de archivos
tar -czf $BACKUP_DIR/noa_files_$DATE.tar.gz \
  --exclude='node_modules' \
  --exclude='.git' \
  /var/www/noa

# Mantener solo últimos 7 backups
cd $BACKUP_DIR
ls -t noa_files_*.tar.gz | tail -n +8 | xargs -r rm

echo "Backup completado: noa_files_$DATE.tar.gz"
```

```bash
# Dar permisos
sudo chmod +x /usr/local/bin/backup-noa.sh

# Configurar cron para backup diario a las 2 AM
sudo crontab -e
# Agregar: 0 2 * * * /usr/local/bin/backup-noa.sh
```

### 8.3 Configurar Monitoreo

```bash
# Instalar herramientas de monitoreo
pm2 install pm2-server-monit

# Ver dashboard
pm2 monit
```

---

## 👥 Fase 9: Gestión de Usuarios

### 9.1 Crear Primer Usuario (Creador)

El creador se autentica con Manus OAuth. Los usuarios adicionales pueden registrarse en `/register`.

### 9.2 Acceder al Panel de Administración

1. Iniciar sesión como creador
2. Ir a `/user-management`
3. Gestionar usuarios, roles y permisos

---

## ✅ Verificación Final

### Checklist de Instalación

- [ ] Servidor actualizado y con todas las dependencias
- [ ] Proyecto clonado y compilado
- [ ] Variables de entorno configuradas
- [ ] Base de datos conectada y migrada
- [ ] Nginx configurado con SSL
- [ ] PM2 corriendo y configurado para inicio automático
- [ ] Webhooks configurados en GitHub/GitLab
- [ ] Logs y backups configurados
- [ ] Firewall configurado
- [ ] Sitio accesible en https://tudominio.com

### Pruebas

```bash
# 1. Verificar que el sitio carga
curl -I https://tudominio.com

# 2. Verificar API
curl https://tudominio.com/api/health

# 3. Verificar PM2
pm2 status

# 4. Verificar logs
pm2 logs noa-server --lines 50

# 5. Verificar Nginx
sudo nginx -t
sudo systemctl status nginx
```

---

## 🔧 Comandos Útiles

### Gestión de PM2

```bash
# Ver estado
pm2 status

# Ver logs
pm2 logs noa-server
pm2 logs noa-server --lines 100

# Reiniciar
pm2 restart noa-server

# Recargar sin downtime
pm2 reload noa-server

# Detener
pm2 stop noa-server

# Monitorear recursos
pm2 monit
```

### Gestión de Nginx

```bash
# Verificar configuración
sudo nginx -t

# Recargar configuración
sudo systemctl reload nginx

# Reiniciar
sudo systemctl restart nginx

# Ver logs
sudo tail -f /var/log/nginx/noa_access.log
sudo tail -f /var/log/nginx/noa_error.log
```

### Despliegue Manual

```bash
cd /var/www/noa
./deploy.sh
```

### Rollback

```bash
cd /var/www/noa
./rollback.sh nombre_del_backup
```

---

## 🐛 Troubleshooting

### Problema: El sitio no carga

```bash
# Verificar PM2
pm2 status
pm2 logs noa-server --lines 50

# Verificar Nginx
sudo nginx -t
sudo systemctl status nginx

# Verificar firewall
sudo ufw status

# Verificar puerto
sudo netstat -tlnp | grep :3000
```

### Problema: Error de base de datos

```bash
# Verificar conexión
mysql -h tu-host -P 4000 -u usuario -p -D database

# Verificar variables de entorno
cat /var/www/noa/.env | grep DATABASE_URL

# Re-ejecutar migraciones
cd /var/www/noa
pnpm db:push
```

### Problema: Webhook no funciona

```bash
# Ver logs del webhook
pm2 logs noa-webhook

# Verificar que el servidor de webhooks está corriendo
pm2 status | grep webhook

# Probar manualmente
curl -X POST https://tudominio.com/webhook/deploy \
  -H "Content-Type: application/json" \
  -d '{"secret": "tu-secret", "branch": "main"}'
```

### Problema: SSL no funciona

```bash
# Renovar certificado
sudo certbot renew

# Verificar certificado
sudo certbot certificates

# Reconfigurar
sudo certbot --nginx -d tudominio.com
```

---

## 📚 Recursos Adicionales

- [Documentación de PM2](https://pm2.keymetrics.io/docs/usage/quick-start/)
- [Documentación de Nginx](https://nginx.org/en/docs/)
- [Let's Encrypt](https://letsencrypt.org/getting-started/)
- [TiDB Cloud](https://docs.pingcap.com/tidbcloud/)

---

## 🆘 Soporte

Si encuentras problemas durante la instalación:

1. Revisa los logs: `pm2 logs noa-server`
2. Verifica la configuración: `sudo nginx -t`
3. Consulta la sección de Troubleshooting
4. Revisa el archivo `README.md` del proyecto

---

**¡Felicidades! 🎉 Noa está ahora instalado en tu servidor privado con sincronización automática desde local.**

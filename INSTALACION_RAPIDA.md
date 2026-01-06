# ⚡ Instalación Rápida de Noa en linkeamos.net

Esta guía te permite instalar Noa en tu servidor **con un solo comando**.

---

## 🚀 Instalación en Un Comando

### Opción 1: Desde el Repositorio (Recomendado)

```bash
curl -fsSL https://raw.githubusercontent.com/safirrifas/Noa/main/install-noa.sh | sudo bash
```

### Opción 2: Descarga y Ejecuta

```bash
wget https://raw.githubusercontent.com/safirrifas/Noa/main/install-noa.sh
chmod +x install-noa.sh
sudo ./install-noa.sh
```

### Opción 3: Desde Archivo Local

Si ya tienes el archivo `install-noa.sh`:

```bash
sudo bash install-noa.sh
```

---

## 📋 Información que te Solicitará

Durante la instalación, el script te pedirá:

1. **📧 Email del creador**: Tu email para ser administrador
2. **👤 Nombre del creador**: Tu nombre completo
3. **🗄️ Credenciales de TiDB Cloud**:
   - Host (ejemplo: `gateway01.us-west-2.prod.aws.tidbcloud.com`)
   - Puerto (default: `4000`)
   - Usuario
   - Contraseña
   - Nombre de la base de datos

**Nota**: El script generará automáticamente:
- `JWT_SECRET` (para sesiones)
- `WEBHOOK_SECRET` (para despliegue automático)

---

## ⏱️ Tiempo de Instalación

- **Instalación completa**: 10-15 minutos
- **Descarga de dependencias**: 5-7 minutos
- **Compilación**: 3-5 minutos
- **Configuración SSL**: 1-2 minutos

---

## ✅ Lo que Instala Automáticamente

El script realiza **12 fases** de instalación:

### 1️⃣ Actualización del Sistema
- Actualiza lista de paquetes
- Actualiza paquetes instalados

### 2️⃣ Instalación de Dependencias
- Node.js 22.x
- pnpm (gestor de paquetes)
- PM2 (gestor de procesos)
- Nginx (servidor web)
- Git
- MySQL Client
- Certbot (SSL)

### 3️⃣ Configuración del Firewall
- Puerto 22 (SSH)
- Puerto 80 (HTTP)
- Puerto 443 (HTTPS)

### 4️⃣ Clonación del Proyecto
- Clona desde https://github.com/safirrifas/Noa
- Crea directorios necesarios

### 5️⃣ Configuración de Variables
- Crea archivo `.env` con tus credenciales
- Genera secrets automáticamente

### 6️⃣ Instalación de Dependencias del Proyecto
- Instala todas las librerías necesarias

### 7️⃣ Configuración de Base de Datos
- Ejecuta migraciones automáticamente
- Crea todas las tablas necesarias

### 8️⃣ Compilación del Proyecto
- Compila frontend y backend
- Optimiza para producción

### 9️⃣ Configuración de Nginx
- Configura reverse proxy
- Habilita compresión Gzip
- Configura headers de seguridad

### 🔟 Configuración de SSL
- Obtiene certificado Let's Encrypt
- Configura HTTPS automáticamente
- Configura renovación automática

### 1️⃣1️⃣ Configuración de PM2
- Inicia la aplicación
- Configura inicio automático al reiniciar servidor
- Configura gestión de procesos

### 1️⃣2️⃣ Configuración de Backups
- Configura rotación de logs
- Configura límites de tamaño

---

## 🎯 Resultado Final

Al finalizar, tendrás:

✅ **Noa corriendo en**: https://linkeamos.net  
✅ **SSL configurado**: Certificado Let's Encrypt  
✅ **Inicio automático**: Se inicia al reiniciar el servidor  
✅ **Logs gestionados**: Rotación automática  
✅ **Backups configurados**: En `/var/backups/noa`  
✅ **Despliegue automático**: Listo para webhooks de GitHub  

---

## 📁 Ubicaciones Importantes

| Recurso | Ubicación |
|---------|-----------|
| **Proyecto** | `/var/www/noa` |
| **Logs** | `/var/log/noa` |
| **Backups** | `/var/backups/noa` |
| **Nginx Config** | `/etc/nginx/sites-available/noa` |
| **Variables de Entorno** | `/var/www/noa/.env` |
| **Certificado SSL** | `/etc/letsencrypt/live/linkeamos.net/` |

---

## 🔧 Comandos Útiles Post-Instalación

### Ver Estado de la Aplicación

```bash
pm2 status
```

### Ver Logs en Tiempo Real

```bash
pm2 logs noa-server
```

### Reiniciar Aplicación

```bash
pm2 restart noa-server
```

### Ver Estado de Nginx

```bash
sudo systemctl status nginx
```

### Ver Logs de Nginx

```bash
sudo tail -f /var/log/nginx/noa_access.log
sudo tail -f /var/log/nginx/noa_error.log
```

---

## 🔄 Configurar Despliegue Automático

### 1. Obtener el WEBHOOK_SECRET

```bash
cat /var/www/noa/.env | grep WEBHOOK_SECRET
```

### 2. Configurar en GitHub

1. Ir a: https://github.com/safirrifas/Noa/settings/hooks
2. Click en "Add webhook"
3. Configurar:
   - **Payload URL**: `https://linkeamos.net/webhook/github`
   - **Content type**: `application/json`
   - **Secret**: (pegar el WEBHOOK_SECRET)
   - **Events**: Seleccionar "Just the push event"
   - **Active**: ✓

### 3. Probar Webhook

```bash
# Hacer un push a main desde tu local
git push origin main

# Ver logs del despliegue
pm2 logs noa-webhook
```

---

## 🔐 Configuración Adicional (Opcional)

### Configurar Manus OAuth

Si quieres usar Manus OAuth para el creador:

```bash
sudo nano /var/www/noa/.env
```

Agregar/editar:
```env
VITE_APP_ID=tu-app-id-de-manus
BUILT_IN_FORGE_API_KEY=tu-api-key
VITE_FRONTEND_FORGE_API_KEY=tu-frontend-api-key
```

Reiniciar:
```bash
pm2 restart noa-server
```

---

## 🐛 Solución de Problemas

### El script falla en la instalación

```bash
# Ver el error específico en la salida del script
# Ejecutar nuevamente, el script es idempotente
sudo bash install-noa.sh
```

### El sitio no carga

```bash
# 1. Verificar PM2
pm2 status
pm2 logs noa-server --lines 50

# 2. Verificar Nginx
sudo nginx -t
sudo systemctl status nginx

# 3. Reiniciar todo
pm2 restart noa-server
sudo systemctl restart nginx
```

### Error de base de datos

```bash
# Verificar conexión
mysql -h tu-host -P 4000 -u usuario -p -D database

# Re-ejecutar migraciones
cd /var/www/noa
pnpm db:push
```

### SSL no funciona

```bash
# Verificar que el dominio apunta al servidor
dig linkeamos.net

# Reconfigurar SSL
sudo certbot --nginx -d linkeamos.net -d www.linkeamos.net
```

---

## 📞 Soporte

Si encuentras problemas:

1. **Revisa los logs**: `pm2 logs noa-server`
2. **Verifica Nginx**: `sudo nginx -t`
3. **Consulta la documentación completa**: `INSTALACION_SERVIDOR.md`

---

## ⚠️ Requisitos Previos

Antes de ejecutar el script, asegúrate de:

- ✅ Tener acceso SSH al servidor como root o con sudo
- ✅ El dominio `linkeamos.net` debe estar apuntando al servidor
- ✅ Tener las credenciales de TiDB Cloud listas
- ✅ El servidor debe tener Ubuntu 20.04+ (o Debian 10+)
- ✅ Al menos 2GB de RAM disponible
- ✅ Al menos 20GB de espacio en disco

---

## 🎉 ¡Listo!

Una vez completada la instalación, accede a:

**https://linkeamos.net**

Y comienza a usar Noa 🚀

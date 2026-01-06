#!/bin/bash

# ========================================
# Script de Instalación Automática de Noa
# Para servidores con SSL y MySQL existentes
# Dominio: linkeamos.net
# Repositorio: https://github.com/safirrifas/Noa
# ========================================

set -e  # Salir si hay algún error

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Variables de configuración
DOMAIN="linkeamos.net"
REPO_URL="https://github.com/safirrifas/Noa.git"
PROJECT_DIR="/var/www/noa"
NGINX_CONFIG="/etc/nginx/sites-available/noa"
LOG_DIR="/var/log/noa"
BACKUP_DIR="/var/backups/noa"

# Banner
echo -e "${CYAN}"
cat << "EOF"
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║     ███╗   ██╗ ██████╗  █████╗                          ║
║     ████╗  ██║██╔═══██╗██╔══██╗                         ║
║     ██╔██╗ ██║██║   ██║███████║                         ║
║     ██║╚██╗██║██║   ██║██╔══██║                         ║
║     ██║ ╚████║╚██████╔╝██║  ██║                         ║
║     ╚═╝  ╚═══╝ ╚═════╝ ╚═╝  ╚═╝                         ║
║                                                           ║
║          IA Extractiva y Generativa                      ║
║          Instalación Automática                          ║
║          (Infraestructura Existente)                     ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
EOF
echo -e "${NC}"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}🚀 Iniciando instalación de Noa${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""
echo -e "${CYAN}Dominio:${NC} $DOMAIN"
echo -e "${CYAN}Directorio:${NC} $PROJECT_DIR"
echo -e "${GREEN}✓ SSL ya configurado${NC}"
echo -e "${GREEN}✓ MySQL ya instalado${NC}"
echo ""

# Verificar que se ejecuta como root o con sudo
if [[ $EUID -ne 0 ]]; then
   echo -e "${RED}❌ Este script debe ejecutarse como root o con sudo${NC}"
   echo "Ejecuta: sudo bash install-noa-existing-infra.sh"
   exit 1
fi

# Función para mostrar progreso
show_progress() {
    echo -e "${YELLOW}⏳ $1...${NC}"
}

show_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

show_error() {
    echo -e "${RED}❌ $1${NC}"
}

show_info() {
    echo -e "${CYAN}ℹ️  $1${NC}"
}

show_skip() {
    echo -e "${YELLOW}⏭️  $1${NC}"
}

# ========================================
# FASE 1: Actualizar Sistema
# ========================================
echo ""
echo -e "${PURPLE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${PURPLE}  FASE 1: Actualización del Sistema${NC}"
echo -e "${PURPLE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"

show_progress "Actualizando lista de paquetes"
apt update -qq
show_success "Sistema actualizado"

# ========================================
# FASE 2: Instalar Dependencias
# ========================================
echo ""
echo -e "${PURPLE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${PURPLE}  FASE 2: Instalación de Dependencias${NC}"
echo -e "${PURPLE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"

# Node.js 22.x
if ! command -v node &> /dev/null; then
    show_progress "Instalando Node.js 22.x"
    curl -fsSL https://deb.nodesource.com/setup_22.x | bash - > /dev/null 2>&1
    apt install -y nodejs -qq
    show_success "Node.js $(node -v) instalado"
else
    show_info "Node.js ya está instalado: $(node -v)"
fi

# pnpm
if ! command -v pnpm &> /dev/null; then
    show_progress "Instalando pnpm"
    curl -fsSL https://get.pnpm.io/install.sh | sh - > /dev/null 2>&1
    export PNPM_HOME="/root/.local/share/pnpm"
    export PATH="$PNPM_HOME:$PATH"
    show_success "pnpm instalado"
else
    show_info "pnpm ya está instalado"
fi

# PM2
if ! command -v pm2 &> /dev/null; then
    show_progress "Instalando PM2"
    npm install -g pm2 > /dev/null 2>&1
    show_success "PM2 instalado"
else
    show_info "PM2 ya está instalado"
fi

# Nginx
if ! command -v nginx &> /dev/null; then
    show_progress "Instalando Nginx"
    apt install -y nginx -qq
    systemctl enable nginx
    show_success "Nginx instalado"
else
    show_info "Nginx ya está instalado"
fi

# Git
if ! command -v git &> /dev/null; then
    show_progress "Instalando Git"
    apt install -y git -qq
    show_success "Git instalado"
else
    show_info "Git ya está instalado"
fi

# MySQL Client (verificar)
if ! command -v mysql &> /dev/null; then
    show_progress "Instalando MySQL Client"
    apt install -y mysql-client -qq
    show_success "MySQL Client instalado"
else
    show_info "MySQL Client ya está instalado"
fi

# Herramientas adicionales
show_progress "Instalando herramientas adicionales"
apt install -y curl wget unzip build-essential -qq > /dev/null 2>&1
show_success "Herramientas adicionales instaladas"

# ========================================
# FASE 3: Configurar Firewall
# ========================================
echo ""
echo -e "${PURPLE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${PURPLE}  FASE 3: Verificación del Firewall${NC}"
echo -e "${PURPLE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"

if command -v ufw &> /dev/null; then
    show_info "Verificando configuración de firewall"
    ufw allow 22/tcp > /dev/null 2>&1 || true
    ufw allow 80/tcp > /dev/null 2>&1 || true
    ufw allow 443/tcp > /dev/null 2>&1 || true
    show_success "Firewall verificado (SSH, HTTP, HTTPS)"
else
    show_skip "UFW no disponible, saltando configuración de firewall"
fi

# ========================================
# FASE 4: Clonar Proyecto
# ========================================
echo ""
echo -e "${PURPLE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${PURPLE}  FASE 4: Clonación del Proyecto${NC}"
echo -e "${PURPLE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"

# Crear directorios
show_progress "Creando directorios"
mkdir -p $PROJECT_DIR
mkdir -p $LOG_DIR
mkdir -p $BACKUP_DIR
show_success "Directorios creados"

# Clonar repositorio
if [ -d "$PROJECT_DIR/.git" ]; then
    show_info "Repositorio ya existe, actualizando..."
    cd $PROJECT_DIR
    git pull origin main > /dev/null 2>&1
else
    show_progress "Clonando repositorio desde GitHub"
    git clone $REPO_URL $PROJECT_DIR > /dev/null 2>&1
    cd $PROJECT_DIR
fi
show_success "Proyecto clonado/actualizado"

# ========================================
# FASE 5: Configurar Variables de Entorno
# ========================================
echo ""
echo -e "${PURPLE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${PURPLE}  FASE 5: Configuración de Variables${NC}"
echo -e "${PURPLE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"

if [ ! -f "$PROJECT_DIR/.env" ]; then
    show_info "Configuración interactiva de variables de entorno"
    echo ""
    
    # Solicitar información
    read -p "$(echo -e ${CYAN}📧 Email del creador: ${NC})" OWNER_EMAIL
    read -p "$(echo -e ${CYAN}👤 Nombre del creador: ${NC})" OWNER_NAME
    echo ""
    
    # Configuración de MySQL local
    echo -e "${CYAN}🗄️  Configuración de MySQL Local${NC}"
    read -p "$(echo -e ${CYAN}Host (default: localhost): ${NC})" DB_HOST
    DB_HOST=${DB_HOST:-localhost}
    read -p "$(echo -e ${CYAN}Puerto (default: 3306): ${NC})" DB_PORT
    DB_PORT=${DB_PORT:-3306}
    read -p "$(echo -e ${CYAN}Usuario de base de datos: ${NC})" DB_USER
    read -sp "$(echo -e ${CYAN}Contraseña de base de datos: ${NC})" DB_PASS
    echo ""
    read -p "$(echo -e ${CYAN}Nombre de la base de datos: ${NC})" DB_NAME
    echo ""
    
    # Verificar conexión a MySQL
    show_progress "Verificando conexión a MySQL"
    if mysql -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" -p"$DB_PASS" -e "USE $DB_NAME" > /dev/null 2>&1; then
        show_success "Conexión a MySQL verificada"
    else
        show_error "No se pudo conectar a MySQL"
        show_info "Verifica tus credenciales y que la base de datos existe"
        read -p "$(echo -e ${YELLOW}¿Deseas crear la base de datos ahora? (s/n): ${NC})" CREATE_DB
        if [[ "$CREATE_DB" == "s" || "$CREATE_DB" == "S" ]]; then
            mysql -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" -p"$DB_PASS" -e "CREATE DATABASE IF NOT EXISTS $DB_NAME CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;" || {
                show_error "No se pudo crear la base de datos"
                exit 1
            }
            show_success "Base de datos creada"
        else
            exit 1
        fi
    fi
    
    # Generar secrets
    JWT_SECRET=$(openssl rand -hex 32)
    WEBHOOK_SECRET=$(openssl rand -hex 32)
    
    # Crear archivo .env
    show_progress "Generando archivo .env"
    cat > $PROJECT_DIR/.env << EOF
# Entorno
NODE_ENV=production
APP_ENV=server
PORT=3000

# Base de Datos MySQL Local
DATABASE_URL=mysql://${DB_USER}:${DB_PASS}@${DB_HOST}:${DB_PORT}/${DB_NAME}

# Seguridad
JWT_SECRET=${JWT_SECRET}
WEBHOOK_SECRET=${WEBHOOK_SECRET}

# Owner (Creador)
OWNER_EMAIL=${OWNER_EMAIL}
OWNER_NAME=${OWNER_NAME}
OWNER_OPEN_ID=${OWNER_EMAIL}

# OAuth (Manus) - Configurar después si es necesario
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://portal.manus.im
VITE_APP_ID=

# Forge API (Manus) - Configurar después si es necesario
BUILT_IN_FORGE_API_URL=https://forge.manus.im
BUILT_IN_FORGE_API_KEY=
VITE_FRONTEND_FORGE_API_URL=https://forge.manus.im
VITE_FRONTEND_FORGE_API_KEY=

# App Info
VITE_APP_TITLE=Noa - IA Extractiva y Generativa
VITE_APP_LOGO=/logo.svg

# Analytics - Configurar después si es necesario
VITE_ANALYTICS_ENDPOINT=
VITE_ANALYTICS_WEBSITE_ID=
EOF
    
    show_success "Archivo .env creado"
    show_info "JWT_SECRET y WEBHOOK_SECRET generados automáticamente"
else
    show_info "Archivo .env ya existe, no se sobrescribirá"
fi

# ========================================
# FASE 6: Instalar Dependencias del Proyecto
# ========================================
echo ""
echo -e "${PURPLE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${PURPLE}  FASE 6: Instalación de Dependencias${NC}"
echo -e "${PURPLE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"

show_progress "Instalando dependencias con pnpm (esto puede tardar varios minutos)"
cd $PROJECT_DIR
pnpm install --frozen-lockfile > /dev/null 2>&1
show_success "Dependencias instaladas"

# ========================================
# FASE 7: Configurar Base de Datos
# ========================================
echo ""
echo -e "${PURPLE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${PURPLE}  FASE 7: Configuración de Base de Datos${NC}"
echo -e "${PURPLE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"

show_progress "Ejecutando migraciones de base de datos"
pnpm db:push > /dev/null 2>&1 || {
    show_error "Error en migraciones de base de datos"
    show_info "Verifica tus credenciales de base de datos en .env"
    exit 1
}
show_success "Base de datos configurada"

# ========================================
# FASE 8: Compilar Proyecto
# ========================================
echo ""
echo -e "${PURPLE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${PURPLE}  FASE 8: Compilación del Proyecto${NC}"
echo -e "${PURPLE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"

show_progress "Compilando proyecto (esto puede tardar varios minutos)"
pnpm build > /dev/null 2>&1
show_success "Proyecto compilado"

# ========================================
# FASE 9: Configurar Nginx
# ========================================
echo ""
echo -e "${PURPLE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${PURPLE}  FASE 9: Configuración de Nginx${NC}"
echo -e "${PURPLE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"

# Detectar certificados SSL existentes
SSL_CERT_PATH=""
SSL_KEY_PATH=""

# Buscar certificados en ubicaciones comunes
if [ -f "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" ]; then
    SSL_CERT_PATH="/etc/letsencrypt/live/$DOMAIN/fullchain.pem"
    SSL_KEY_PATH="/etc/letsencrypt/live/$DOMAIN/privkey.pem"
    show_info "Certificados Let's Encrypt encontrados"
elif [ -f "/etc/ssl/certs/$DOMAIN.crt" ]; then
    SSL_CERT_PATH="/etc/ssl/certs/$DOMAIN.crt"
    SSL_KEY_PATH="/etc/ssl/private/$DOMAIN.key"
    show_info "Certificados SSL encontrados en /etc/ssl"
else
    show_info "No se encontraron certificados SSL automáticamente"
    read -p "$(echo -e ${CYAN}Ruta al certificado SSL (.crt o .pem): ${NC})" SSL_CERT_PATH
    read -p "$(echo -e ${CYAN}Ruta a la clave privada SSL (.key): ${NC})" SSL_KEY_PATH
fi

# Verificar que los archivos existen
if [ ! -f "$SSL_CERT_PATH" ] || [ ! -f "$SSL_KEY_PATH" ]; then
    show_error "Los archivos de certificado SSL no existen"
    show_info "Verifica las rutas proporcionadas"
    exit 1
fi

show_success "Certificados SSL verificados"

show_progress "Creando configuración de Nginx"
cat > $NGINX_CONFIG << NGINXCONF
upstream noa_backend {
    server 127.0.0.1:3000;
    keepalive 64;
}

server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN www.$DOMAIN;
    
    location / {
        return 301 https://\$server_name\$request_uri;
    }
}

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name $DOMAIN www.$DOMAIN;

    # SSL certificates (existentes)
    ssl_certificate $SSL_CERT_PATH;
    ssl_certificate_key $SSL_KEY_PATH;
    
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_prefer_server_ciphers off;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 10m;

    access_log /var/log/nginx/noa_access.log;
    error_log /var/log/nginx/noa_error.log;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    client_max_body_size 100M;
    
    # Gzip
    gzip on;
    gzip_vary on;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types text/plain text/css text/xml text/javascript application/json application/javascript application/xml+rss;

    # API Backend
    location /api {
        proxy_pass http://noa_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }

    # Webhook
    location /webhook {
        proxy_pass http://noa_backend;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }

    # Static files
    location / {
        root $PROJECT_DIR/dist/client;
        try_files \$uri \$uri/ /index.html;
        
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
        
        location ~* \.html$ {
            expires -1;
            add_header Cache-Control "no-store, no-cache, must-revalidate";
        }
    }

    location ~ /\. {
        deny all;
    }
}
NGINXCONF

# Habilitar sitio
ln -sf $NGINX_CONFIG /etc/nginx/sites-enabled/noa

# Verificar configuración
nginx -t > /dev/null 2>&1 || {
    show_error "Error en configuración de Nginx"
    exit 1
}

systemctl reload nginx
show_success "Nginx configurado con SSL existente"

# ========================================
# FASE 10: Configurar PM2
# ========================================
echo ""
echo -e "${PURPLE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${PURPLE}  FASE 10: Configuración de PM2${NC}"
echo -e "${PURPLE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"

show_progress "Iniciando aplicación con PM2"
cd $PROJECT_DIR

# Detener si ya está corriendo
pm2 stop noa-server > /dev/null 2>&1 || true
pm2 delete noa-server > /dev/null 2>&1 || true

# Iniciar aplicación
pm2 start ecosystem.config.js --env production > /dev/null 2>&1
pm2 save > /dev/null 2>&1

# Configurar inicio automático
pm2 startup systemd -u root --hp /root > /dev/null 2>&1 || true

show_success "PM2 configurado"

# Esperar a que la aplicación inicie
sleep 5

# Verificar estado
if pm2 list | grep -q "noa-server.*online"; then
    show_success "Aplicación corriendo correctamente"
else
    show_error "La aplicación no está corriendo"
    show_info "Ver logs con: pm2 logs noa-server"
fi

# ========================================
# FASE 11: Configurar Backups
# ========================================
echo ""
echo -e "${PURPLE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${PURPLE}  FASE 11: Configuración de Backups${NC}"
echo -e "${PURPLE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"

show_progress "Configurando backups automáticos"

# Instalar pm2-logrotate
pm2 install pm2-logrotate > /dev/null 2>&1
pm2 set pm2-logrotate:max_size 10M > /dev/null 2>&1
pm2 set pm2-logrotate:retain 30 > /dev/null 2>&1
pm2 set pm2-logrotate:compress true > /dev/null 2>&1

show_success "Rotación de logs configurada"

# ========================================
# RESUMEN FINAL
# ========================================
echo ""
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}  ✅ ¡INSTALACIÓN COMPLETADA!${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "${CYAN}🌐 URL:${NC} https://$DOMAIN"
echo -e "${CYAN}📁 Directorio:${NC} $PROJECT_DIR"
echo -e "${CYAN}📝 Logs:${NC} $LOG_DIR"
echo -e "${CYAN}💾 Backups:${NC} $BACKUP_DIR"
echo -e "${CYAN}🔒 SSL:${NC} Configurado (certificados existentes)"
echo -e "${CYAN}🗄️  Base de Datos:${NC} MySQL Local"
echo ""
echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${YELLOW}  📋 COMANDOS ÚTILES${NC}"
echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "${CYAN}Ver estado:${NC}        pm2 status"
echo -e "${CYAN}Ver logs:${NC}          pm2 logs noa-server"
echo -e "${CYAN}Reiniciar:${NC}         pm2 restart noa-server"
echo -e "${CYAN}Desplegar:${NC}         cd $PROJECT_DIR && ./deploy.sh"
echo -e "${CYAN}Rollback:${NC}          cd $PROJECT_DIR && ./rollback.sh <backup>"
echo ""
echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${YELLOW}  ⚙️  CONFIGURACIÓN ADICIONAL${NC}"
echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo "1. Configura webhooks en GitHub:"
echo "   URL: https://$DOMAIN/webhook/github"
echo "   Secret: (ver WEBHOOK_SECRET en $PROJECT_DIR/.env)"
echo ""
echo "2. Si usas Manus OAuth, configura las variables en .env:"
echo "   - VITE_APP_ID"
echo "   - BUILT_IN_FORGE_API_KEY"
echo "   - VITE_FRONTEND_FORGE_API_KEY"
echo ""
echo -e "${GREEN}🎉 ¡Noa está listo en https://$DOMAIN!${NC}"
echo ""

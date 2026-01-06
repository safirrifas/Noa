#!/bin/bash

# ========================================
# Script de Despliegue Automático para Noa
# Servidor Privado
# ========================================

set -e  # Salir si hay algún error

# Colores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}🚀 Iniciando despliegue de Noa${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Variables de configuración
APP_NAME="noa"
APP_DIR="/var/www/noa"  # Cambiar según tu servidor
GIT_BRANCH="main"
BACKUP_DIR="/var/backups/noa"
PM2_APP_NAME="noa-server"

# Verificar que estamos en el directorio correcto
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ Error: No se encontró package.json${NC}"
    echo "Asegúrate de ejecutar este script desde el directorio raíz del proyecto"
    exit 1
fi

# Crear backup antes de desplegar
echo -e "${YELLOW}📦 Creando backup...${NC}"
BACKUP_NAME="noa_backup_$(date +%Y%m%d_%H%M%S)"
mkdir -p "$BACKUP_DIR"

if [ -d "$APP_DIR" ]; then
    tar -czf "$BACKUP_DIR/$BACKUP_NAME.tar.gz" \
        --exclude='node_modules' \
        --exclude='.git' \
        --exclude='dist' \
        "$APP_DIR" 2>/dev/null || true
    echo -e "${GREEN}✅ Backup creado: $BACKUP_NAME.tar.gz${NC}"
else
    echo -e "${YELLOW}⚠️  Primera instalación, no hay backup previo${NC}"
fi

# Actualizar código desde Git
echo ""
echo -e "${YELLOW}📥 Actualizando código desde Git...${NC}"

if [ -d ".git" ]; then
    # Guardar cambios locales si existen
    git stash save "Auto-stash before deploy $(date +%Y%m%d_%H%M%S)" || true
    
    # Actualizar desde remoto
    git fetch origin
    git checkout "$GIT_BRANCH"
    git pull origin "$GIT_BRANCH"
    
    echo -e "${GREEN}✅ Código actualizado desde Git${NC}"
else
    echo -e "${YELLOW}⚠️  No es un repositorio Git, saltando actualización${NC}"
fi

# Instalar/actualizar dependencias
echo ""
echo -e "${YELLOW}📦 Instalando dependencias...${NC}"
pnpm install --frozen-lockfile
echo -e "${GREEN}✅ Dependencias instaladas${NC}"

# Ejecutar migraciones de base de datos
echo ""
echo -e "${YELLOW}🗄️  Ejecutando migraciones de base de datos...${NC}"
pnpm db:push
echo -e "${GREEN}✅ Migraciones completadas${NC}"

# Compilar proyecto
echo ""
echo -e "${YELLOW}🔨 Compilando proyecto...${NC}"
pnpm build
echo -e "${GREEN}✅ Proyecto compilado${NC}"

# Ejecutar tests (opcional, comentar si no quieres tests en deploy)
echo ""
echo -e "${YELLOW}🧪 Ejecutando tests...${NC}"
if pnpm test; then
    echo -e "${GREEN}✅ Tests pasados correctamente${NC}"
else
    echo -e "${RED}❌ Tests fallaron${NC}"
    read -p "¿Continuar con el despliegue de todas formas? (s/n): " -n 1 -r
    echo ""
    if [[ ! $REPLY =~ ^[Ss]$ ]]; then
        echo -e "${RED}Despliegue cancelado${NC}"
        exit 1
    fi
fi

# Reiniciar servidor con PM2
echo ""
echo -e "${YELLOW}🔄 Reiniciando servidor...${NC}"

if pm2 list | grep -q "$PM2_APP_NAME"; then
    # Aplicación ya existe, recargar
    pm2 reload "$PM2_APP_NAME"
    echo -e "${GREEN}✅ Servidor recargado${NC}"
else
    # Primera vez, iniciar aplicación
    pm2 start dist/server/index.js --name "$PM2_APP_NAME" \
        --max-memory-restart 500M \
        --log-date-format "YYYY-MM-DD HH:mm:ss Z"
    pm2 save
    echo -e "${GREEN}✅ Servidor iniciado${NC}"
fi

# Verificar estado del servidor
echo ""
echo -e "${YELLOW}🔍 Verificando estado del servidor...${NC}"
sleep 3
if pm2 list | grep -q "$PM2_APP_NAME.*online"; then
    echo -e "${GREEN}✅ Servidor corriendo correctamente${NC}"
else
    echo -e "${RED}❌ Error: El servidor no está corriendo${NC}"
    echo "Logs del servidor:"
    pm2 logs "$PM2_APP_NAME" --lines 20 --nostream
    exit 1
fi

# Limpiar archivos antiguos (opcional)
echo ""
echo -e "${YELLOW}🧹 Limpiando archivos antiguos...${NC}"
# Mantener solo los últimos 5 backups
cd "$BACKUP_DIR"
ls -t noa_backup_*.tar.gz | tail -n +6 | xargs -r rm
echo -e "${GREEN}✅ Limpieza completada${NC}"

# Resumen final
echo ""
echo -e "${BLUE}========================================${NC}"
echo -e "${GREEN}✅ ¡Despliegue completado exitosamente!${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""
echo "Información del despliegue:"
echo "  Fecha: $(date)"
echo "  Branch: $GIT_BRANCH"
echo "  Commit: $(git rev-parse --short HEAD 2>/dev/null || echo 'N/A')"
echo "  Backup: $BACKUP_NAME.tar.gz"
echo ""
echo "Estado del servidor:"
pm2 list | grep "$PM2_APP_NAME"
echo ""
echo "Comandos útiles:"
echo "  Ver logs:      pm2 logs $PM2_APP_NAME"
echo "  Reiniciar:     pm2 restart $PM2_APP_NAME"
echo "  Detener:       pm2 stop $PM2_APP_NAME"
echo "  Estado:        pm2 status"
echo "  Rollback:      ./rollback.sh $BACKUP_NAME"
echo ""
echo -e "${GREEN}🎉 ¡Noa está lista en el servidor!${NC}"

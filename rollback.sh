#!/bin/bash

# ========================================
# Script de Rollback para Noa
# Restaura una versión anterior desde backup
# ========================================

set -e  # Salir si hay algún error

# Colores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Variables de configuración
APP_DIR="/var/www/noa"
BACKUP_DIR="/var/backups/noa"
PM2_APP_NAME="noa-server"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}⏪ Script de Rollback de Noa${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Verificar argumento de backup
if [ -z "$1" ]; then
    echo -e "${YELLOW}Backups disponibles:${NC}"
    echo ""
    ls -lht "$BACKUP_DIR"/*.tar.gz 2>/dev/null || echo "No hay backups disponibles"
    echo ""
    echo "Uso: ./rollback.sh <nombre_backup>"
    echo "Ejemplo: ./rollback.sh noa_backup_20240106_120000"
    exit 1
fi

BACKUP_NAME="$1"
BACKUP_FILE="$BACKUP_DIR/${BACKUP_NAME}.tar.gz"

# Verificar que el backup existe
if [ ! -f "$BACKUP_FILE" ]; then
    echo -e "${RED}❌ Error: Backup no encontrado: $BACKUP_FILE${NC}"
    echo ""
    echo -e "${YELLOW}Backups disponibles:${NC}"
    ls -lht "$BACKUP_DIR"/*.tar.gz 2>/dev/null || echo "No hay backups disponibles"
    exit 1
fi

# Confirmar rollback
echo -e "${YELLOW}⚠️  ADVERTENCIA: Vas a restaurar el backup:${NC}"
echo "  Archivo: $BACKUP_FILE"
echo "  Tamaño: $(du -h "$BACKUP_FILE" | cut -f1)"
echo "  Fecha: $(stat -c %y "$BACKUP_FILE" 2>/dev/null || stat -f "%Sm" "$BACKUP_FILE")"
echo ""
read -p "¿Estás seguro de continuar? (escribe 'SI' para confirmar): " -r
echo ""
if [ "$REPLY" != "SI" ]; then
    echo -e "${YELLOW}Rollback cancelado${NC}"
    exit 0
fi

# Detener servidor
echo -e "${YELLOW}🛑 Deteniendo servidor...${NC}"
pm2 stop "$PM2_APP_NAME" || true
echo -e "${GREEN}✅ Servidor detenido${NC}"

# Crear backup del estado actual antes de rollback
echo ""
echo -e "${YELLOW}📦 Creando backup del estado actual...${NC}"
CURRENT_BACKUP="noa_before_rollback_$(date +%Y%m%d_%H%M%S)"
tar -czf "$BACKUP_DIR/$CURRENT_BACKUP.tar.gz" \
    --exclude='node_modules' \
    --exclude='.git' \
    --exclude='dist' \
    "$APP_DIR" 2>/dev/null || true
echo -e "${GREEN}✅ Backup actual creado: $CURRENT_BACKUP.tar.gz${NC}"

# Limpiar directorio actual
echo ""
echo -e "${YELLOW}🧹 Limpiando directorio actual...${NC}"
rm -rf "$APP_DIR"/*
echo -e "${GREEN}✅ Directorio limpiado${NC}"

# Restaurar backup
echo ""
echo -e "${YELLOW}📥 Restaurando backup...${NC}"
tar -xzf "$BACKUP_FILE" -C / --strip-components=3
echo -e "${GREEN}✅ Backup restaurado${NC}"

# Reinstalar dependencias
echo ""
echo -e "${YELLOW}📦 Reinstalando dependencias...${NC}"
cd "$APP_DIR"
pnpm install --frozen-lockfile
echo -e "${GREEN}✅ Dependencias instaladas${NC}"

# Recompilar proyecto
echo ""
echo -e "${YELLOW}🔨 Recompilando proyecto...${NC}"
pnpm build
echo -e "${GREEN}✅ Proyecto compilado${NC}"

# Reiniciar servidor
echo ""
echo -e "${YELLOW}🔄 Reiniciando servidor...${NC}"
pm2 restart "$PM2_APP_NAME"
echo -e "${GREEN}✅ Servidor reiniciado${NC}"

# Verificar estado
echo ""
echo -e "${YELLOW}🔍 Verificando estado del servidor...${NC}"
sleep 3
if pm2 list | grep -q "$PM2_APP_NAME.*online"; then
    echo -e "${GREEN}✅ Servidor corriendo correctamente${NC}"
else
    echo -e "${RED}❌ Error: El servidor no está corriendo${NC}"
    echo "Intentando restaurar backup del estado actual..."
    tar -xzf "$BACKUP_DIR/$CURRENT_BACKUP.tar.gz" -C / --strip-components=3
    cd "$APP_DIR"
    pnpm install --frozen-lockfile
    pnpm build
    pm2 restart "$PM2_APP_NAME"
    exit 1
fi

# Resumen final
echo ""
echo -e "${BLUE}========================================${NC}"
echo -e "${GREEN}✅ ¡Rollback completado exitosamente!${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""
echo "Información del rollback:"
echo "  Fecha: $(date)"
echo "  Backup restaurado: $BACKUP_NAME"
echo "  Backup del estado previo: $CURRENT_BACKUP.tar.gz"
echo ""
echo "Estado del servidor:"
pm2 list | grep "$PM2_APP_NAME"
echo ""
echo -e "${GREEN}🎉 Sistema restaurado correctamente${NC}"

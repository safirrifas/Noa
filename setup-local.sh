#!/bin/bash

# ========================================
# Script de Setup para Noa - Instalación Local
# ========================================

set -e  # Salir si hay algún error

echo "🚀 Iniciando instalación de Noa..."
echo ""

# Colores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Verificar Node.js
echo "📦 Verificando Node.js..."
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js no está instalado${NC}"
    echo "Por favor instala Node.js v22.13.0 o superior desde: https://nodejs.org/"
    exit 1
fi

NODE_VERSION=$(node -v)
echo -e "${GREEN}✅ Node.js encontrado: $NODE_VERSION${NC}"

# Verificar pnpm
echo "📦 Verificando pnpm..."
if ! command -v pnpm &> /dev/null; then
    echo -e "${YELLOW}⚠️  pnpm no está instalado. Instalando...${NC}"
    npm install -g pnpm
fi

PNPM_VERSION=$(pnpm -v)
echo -e "${GREEN}✅ pnpm encontrado: $PNPM_VERSION${NC}"

# Instalar dependencias
echo ""
echo "📥 Instalando dependencias..."
pnpm install

echo -e "${GREEN}✅ Dependencias instaladas${NC}"

# Verificar archivo .env
echo ""
echo "🔐 Verificando configuración..."
if [ ! -f .env ]; then
    echo -e "${YELLOW}⚠️  Archivo .env no encontrado${NC}"
    echo ""
    echo "Por favor crea un archivo .env con las siguientes variables:"
    echo ""
    echo "# Base de Datos"
    echo "DATABASE_URL=\"mysql://usuario:contraseña@localhost:3306/noa\""
    echo ""
    echo "# Seguridad"
    echo "JWT_SECRET=\"$(openssl rand -base64 32)\""
    echo ""
    echo "# OAuth"
    echo "OAUTH_SERVER_URL=\"https://api.manus.im\""
    echo "VITE_OAUTH_PORTAL_URL=\"https://portal.manus.im\""
    echo "VITE_APP_ID=\"tu_app_id\""
    echo ""
    echo "# Creador"
    echo "OWNER_OPEN_ID=\"tu_email@example.com\""
    echo "OWNER_NAME=\"Tu Nombre\""
    echo ""
    echo "# API de IA"
    echo "BUILT_IN_FORGE_API_URL=\"https://api.openai.com/v1\""
    echo "BUILT_IN_FORGE_API_KEY=\"sk-tu-api-key\""
    echo "VITE_FRONTEND_FORGE_API_URL=\"https://api.openai.com/v1\""
    echo "VITE_FRONTEND_FORGE_API_KEY=\"sk-tu-api-key\""
    echo ""
    echo "# App"
    echo "VITE_APP_TITLE=\"Noa - IA Extractiva y Generativa\""
    echo "VITE_APP_LOGO=\"/logo.svg\""
    echo ""
    echo -e "${YELLOW}Consulta INSTALACION_LOCAL.md para más detalles${NC}"
    echo ""
    read -p "¿Quieres que cree un archivo .env básico ahora? (s/n): " -n 1 -r
    echo ""
    if [[ $REPLY =~ ^[Ss]$ ]]; then
        cat > .env << EOF
# Base de Datos
DATABASE_URL="mysql://noa_user:password@localhost:3306/noa"

# Seguridad
JWT_SECRET="$(openssl rand -base64 32)"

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
VITE_FRONTEND_FORGE_API_URL="https://api.openai.com/v1"
VITE_FRONTEND_FORGE_API_KEY="sk-tu-api-key"

# App
VITE_APP_TITLE="Noa - IA Extractiva y Generativa"
VITE_APP_LOGO="/logo.svg"
EOF
        echo -e "${GREEN}✅ Archivo .env creado${NC}"
        echo -e "${YELLOW}⚠️  Por favor edita el archivo .env con tus valores reales${NC}"
    fi
else
    echo -e "${GREEN}✅ Archivo .env encontrado${NC}"
fi

# Preguntar si ejecutar migraciones
echo ""
read -p "¿Quieres ejecutar las migraciones de base de datos ahora? (s/n): " -n 1 -r
echo ""
if [[ $REPLY =~ ^[Ss]$ ]]; then
    echo "🗄️  Ejecutando migraciones..."
    pnpm db:push
    echo -e "${GREEN}✅ Migraciones completadas${NC}"
else
    echo -e "${YELLOW}⚠️  Recuerda ejecutar 'pnpm db:push' antes de iniciar el servidor${NC}"
fi

# Resumen final
echo ""
echo "========================================="
echo -e "${GREEN}✅ Instalación completada${NC}"
echo "========================================="
echo ""
echo "Para iniciar el servidor de desarrollo:"
echo -e "${GREEN}pnpm dev${NC}"
echo ""
echo "El servidor estará disponible en:"
echo "  Frontend: http://localhost:5173"
echo "  Backend:  http://localhost:3000"
echo ""
echo "Panel de Creador:"
echo "  http://localhost:5173/creator-panel"
echo ""
echo "Comandos útiles:"
echo "  pnpm dev          - Iniciar servidor de desarrollo"
echo "  pnpm build        - Compilar para producción"
echo "  pnpm test         - Ejecutar tests"
echo "  pnpm db:push      - Aplicar migraciones"
echo "  pnpm db:studio    - Abrir interfaz visual de BD"
echo ""
echo "Consulta INSTALACION_LOCAL.md para más información"
echo ""
echo "🎉 ¡Disfruta de Noa!"

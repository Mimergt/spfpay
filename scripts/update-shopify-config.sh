#!/bin/bash

# Script para actualizar las credenciales de Shopify en el servidor
# Uso: ./update-shopify-config.sh <API_KEY> <API_SECRET> <ADMIN_KEY>

set -e

if [ "$#" -lt 3 ]; then
  echo "Uso: $0 <SHOPIFY_API_KEY> <SHOPIFY_API_SECRET> <SPFPAY_ADMIN_KEY>"
  echo ""
  echo "Ejemplo:"
  echo "  $0 sk-1234567890 shpss-secret1234567890 admin-key-1234567890"
  exit 1
fi

SHOPIFY_API_KEY=$1
SHOPIFY_API_SECRET=$2
SPFPAY_ADMIN_KEY=$3

echo "[SPFPay] Actualizando credenciales de Shopify..."

# SSH al servidor y actualizar el .env
ssh root@216.238.89.55 << EOF
  cd /opt/spfpay
  
  # Actualizar variables en .env
  sed -i "s|SHOPIFY_API_KEY=.*|SHOPIFY_API_KEY=$SHOPIFY_API_KEY|g" .env
  sed -i "s|SHOPIFY_API_SECRET=.*|SHOPIFY_API_SECRET=$SHOPIFY_API_SECRET|g" .env
  sed -i "s|SPFPAY_ADMIN_KEY=.*|SPFPAY_ADMIN_KEY=$SPFPAY_ADMIN_KEY|g" .env
  
  echo "[SPFPay] Credenciales actualizadas"
  echo "[SPFPay] Reiniciando contenedores..."
  
  docker compose up -d --build
  
  echo "[SPFPay] Containers reiniciados"
  docker compose ps
EOF

echo "[SPFPay] ✅ Configuración completada"
echo ""
echo "Próximo paso:"
echo "  Abre: https://spfpay.epic.gt/"
echo "  Para instalar la app, usa: https://spfpay.epic.gt/auth/install?shop=tunegocio.myshopify.com"

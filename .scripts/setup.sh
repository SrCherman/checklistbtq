#!/bin/bash
export DEBIAN_FRONTEND=noninteractive

echo "Instalando Docker..."
curl -fsSL https://get.docker.com | sh
usermod -aG docker root

echo "Descompactando CheckFlow..."
apt-get install -y unzip
mkdir -p /var/www/checkflow
unzip -o /root/checkflow.zip -d /var/www/checkflow

cd /var/www/checkflow
echo "Instalando Node Modules..."
npm install

echo "Iniciando Supabase Backend Localmente..."
npx supabase start

echo "Resetando BD e injetando Seed de teste..."
npx supabase db reset

echo "Supabase finalizado."

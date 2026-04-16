#!/bin/bash
source ~/.bashrc
cd /var/www/checkflow
echo "Stopping PM2"
pm2 stop all
echo "Cleaning .next"
rm -rf .next
echo "Unzipping"
unzip -o /root/checkflow.zip
echo "NPM install"
npm install
echo "Building"
npm run build
echo "Starting PM2"
pm2 start all
pm2 save
echo "Done"

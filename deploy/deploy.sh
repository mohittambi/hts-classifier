#!/bin/bash

# Deployment Script for HTS Application
# Run this from the project root directory

set -e

APP_DIR="/opt/hts"
DEPLOY_USER="${DEPLOY_USER:-ubuntu}"

echo "🚀 Deploying HTS Application..."

# Check if running as root or with sudo
if [ "$EUID" -eq 0 ]; then
    echo "❌ Please don't run this script as root. Use your user account."
    exit 1
fi

# Check if we're in the project directory
if [ ! -f "package.json" ]; then
    echo "❌ Please run this script from the project root directory"
    exit 1
fi

# Build the project
echo "📦 Building project..."
npm install
npm run build
npm run frontend:build

# Copy files to deployment directory
echo "📁 Copying files to $APP_DIR..."
sudo mkdir -p $APP_DIR
sudo cp -r dist $APP_DIR/
sudo cp -r frontend/dist $APP_DIR/frontend-dist
sudo cp -r database $APP_DIR/
sudo cp package*.json $APP_DIR/
sudo cp docker-compose.prod.yml $APP_DIR/ 2>/dev/null || true
sudo cp docker-compose.yml $APP_DIR/ 2>/dev/null || true
sudo cp Dockerfile $APP_DIR/ 2>/dev/null || true
sudo cp Dockerfile.frontend $APP_DIR/ 2>/dev/null || true

# Create necessary directories
sudo mkdir -p $APP_DIR/logs
sudo mkdir -p $APP_DIR/chapters
sudo mkdir -p $APP_DIR/backups

# Set permissions
sudo chown -R $USER:$USER $APP_DIR

# Check for .env file
if [ ! -f "$APP_DIR/.env" ]; then
    echo "⚠️  No .env file found. Creating from template..."
    if [ -f "deploy/.env.production.example" ]; then
        cp deploy/.env.production.example $APP_DIR/.env
        echo "📝 Please edit $APP_DIR/.env with your configuration"
    else
        echo "❌ No .env template found. Please create $APP_DIR/.env manually"
    fi
fi

# Docker deployment
if command -v docker &> /dev/null && [ -f "$APP_DIR/docker-compose.prod.yml" ]; then
    echo "🐳 Deploying with Docker..."
    cd $APP_DIR
    docker-compose -f docker-compose.prod.yml pull || true
    docker-compose -f docker-compose.prod.yml up -d --build
    
    echo "⏳ Waiting for services to start..."
    sleep 5
    
    # Check health
    echo "🏥 Checking API health..."
    sleep 3
    curl -f http://localhost:3001/api/health || echo "⚠️  API health check failed"
    
    echo "✅ Docker deployment completed!"
else
    echo "📦 Deploying with Node.js/PM2..."
    cd $APP_DIR
    npm install --production
    
    # Restart PM2 processes
    pm2 delete hts-api 2>/dev/null || true
    pm2 start dist/api/server.js --name hts-api
    pm2 save
    
    echo "✅ Node.js deployment completed!"
fi

echo ""
echo "✅ Deployment completed!"
echo ""
echo "📋 Next steps:"
echo "1. Verify API: curl http://localhost:3001/api/health"
echo "2. Setup Nginx: sudo cp deploy/nginx.conf /etc/nginx/sites-available/hts"
echo "3. Enable site: sudo ln -s /etc/nginx/sites-available/hts /etc/nginx/sites-enabled/"
echo "4. Test Nginx: sudo nginx -t"
echo "5. Restart Nginx: sudo systemctl restart nginx"
echo "6. Setup SSL: sudo certbot --nginx -d yourdomain.com"


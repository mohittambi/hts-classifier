#!/bin/bash

# EC2 Initial Setup Script for HTS Application
# Run this script on a fresh Ubuntu 22.04 EC2 instance

set -e

echo "🚀 Starting EC2 setup for HTS Application..."

# Update system
echo "📦 Updating system packages..."
sudo apt update && sudo apt upgrade -y

# Install Node.js 20.x
echo "📦 Installing Node.js 20.x..."
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Verify Node.js installation
node --version
npm --version

# Install Docker
echo "🐳 Installing Docker..."
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER

# Install Docker Compose
echo "🐳 Installing Docker Compose..."
DOCKER_COMPOSE_VERSION=$(curl -s https://api.github.com/repos/docker/compose/releases/latest | grep 'tag_name' | cut -d\" -f4)
sudo curl -L "https://github.com/docker/compose/releases/download/${DOCKER_COMPOSE_VERSION}/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Install PostgreSQL (optional, if not using RDS)
echo "🐘 Installing PostgreSQL..."
sudo apt install -y postgresql postgresql-contrib

# Install Nginx
echo "🌐 Installing Nginx..."
sudo apt install -y nginx

# Install PM2 (for Node.js process management)
echo "⚙️ Installing PM2..."
sudo npm install -g pm2

# Install Certbot (for SSL)
echo "🔒 Installing Certbot..."
sudo apt install -y certbot python3-certbot-nginx

# Install additional utilities
echo "📦 Installing utilities..."
sudo apt install -y git curl wget unzip build-essential

# Create application directory
echo "📁 Creating application directory..."
sudo mkdir -p /opt/hts
sudo mkdir -p /opt/hts/logs
sudo mkdir -p /opt/hts/chapters
sudo mkdir -p /opt/hts/backups
sudo chown -R $USER:$USER /opt/hts

# Setup PostgreSQL (if using local database)
echo "🐘 Configuring PostgreSQL..."
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Create database and user
echo "Creating database and user..."
sudo -u postgres psql << EOF || true
CREATE DATABASE hts;
CREATE USER hts_user WITH PASSWORD 'change_me_secure_password';
ALTER DATABASE hts OWNER TO hts_user;
GRANT ALL PRIVILEGES ON DATABASE hts TO hts_user;
\q
EOF

# Configure PostgreSQL
echo "Configuring PostgreSQL access..."
sudo sed -i "s/#listen_addresses = 'localhost'/listen_addresses = 'localhost'/" /etc/postgresql/*/main/postgresql.conf

# Add local authentication
if ! grep -q "local   all             all                                     md5" /etc/postgresql/*/main/pg_hba.conf; then
    echo "local   all             all                                     md5" | sudo tee -a /etc/postgresql/*/main/pg_hba.conf
fi

if ! grep -q "host    all             all             127.0.0.1/32            md5" /etc/postgresql/*/main/pg_hba.conf; then
    echo "host    all             all             127.0.0.1/32            md5" | sudo tee -a /etc/postgresql/*/main/pg_hba.conf
fi

# Restart PostgreSQL
sudo systemctl restart postgresql

# Configure firewall
echo "🔥 Configuring firewall..."
sudo ufw --force enable
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw status

# Setup log rotation
echo "📝 Setting up log rotation..."
sudo tee /etc/logrotate.d/hts > /dev/null << EOF
/opt/hts/logs/*.log {
    daily
    missingok
    rotate 14
    compress
    delaycompress
    notifempty
    create 0640 ubuntu ubuntu
    sharedscripts
}
EOF

echo ""
echo "✅ EC2 setup completed!"
echo ""
echo "📋 Next steps:"
echo "1. Log out and log back in for Docker group to take effect"
echo "2. Clone your repository to /opt/hts"
echo "3. Copy deploy/.env.production.example to .env and configure"
echo "4. Run: docker-compose -f docker-compose.prod.yml up -d --build"
echo "5. Setup Nginx: sudo cp deploy/nginx.conf /etc/nginx/sites-available/hts"
echo "6. Setup SSL: sudo certbot --nginx -d yourdomain.com"
echo ""
echo "⚠️  IMPORTANT: Change PostgreSQL password!"
echo "   Run: sudo -u postgres psql -c \"ALTER USER hts_user WITH PASSWORD 'your_secure_password';\""


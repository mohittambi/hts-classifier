# EC2 Deployment Guide

Complete guide for deploying the HTS application on AWS EC2.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [EC2 Instance Setup](#ec2-instance-setup)
3. [Initial Server Configuration](#initial-server-configuration)
4. [Database Setup](#database-setup)
5. [Application Deployment](#application-deployment)
6. [Nginx Reverse Proxy](#nginx-reverse-proxy)
7. [SSL/HTTPS Setup](#sslhttps-setup)
8. [Monitoring & Maintenance](#monitoring--maintenance)
9. [Troubleshooting](#troubleshooting)

## Prerequisites

- AWS EC2 instance (Ubuntu 22.04 LTS recommended)
- Domain name (optional, for SSL)
- SSH access to EC2 instance
- Basic knowledge of Linux commands

## EC2 Instance Setup

### 1. Launch EC2 Instance

**Recommended Instance Type:**
- **Minimum**: `t3.small` (2 vCPU, 2 GB RAM)
- **Recommended**: `t3.medium` (2 vCPU, 4 GB RAM) or `t3.large` (2 vCPU, 8 GB RAM)
- **For Production**: `t3.xlarge` or higher

**Storage:**
- Minimum 20 GB SSD (gp3)
- Recommended 40 GB+ for database and logs

**Security Group Rules:**
```
Inbound Rules:
- SSH (22) - Your IP only
- HTTP (80) - 0.0.0.0/0 (for Let's Encrypt)
- HTTPS (443) - 0.0.0.0/0
- Custom TCP (3001) - 127.0.0.1/32 (API, internal only)

Outbound Rules:
- All traffic - 0.0.0.0/0
```

### 2. Connect to EC2 Instance

```bash
# Replace with your key file and instance IP
ssh -i ~/.ssh/your-key.pem ubuntu@your-ec2-ip
```

## Initial Server Configuration

### Option A: Automated Setup Script

```bash
# On your local machine, upload the setup script
scp -i ~/.ssh/your-key.pem deploy/ec2-setup.sh ubuntu@your-ec2-ip:~/

# SSH into EC2
ssh -i ~/.ssh/your-key.pem ubuntu@your-ec2-ip

# Run setup script
chmod +x ec2-setup.sh
./ec2-setup.sh
```

### Option B: Manual Setup

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 20.x
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Install Docker (if using Docker deployment)
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker ubuntu

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Install PostgreSQL (if not using RDS)
sudo apt install -y postgresql postgresql-contrib

# Install Nginx
sudo apt install -y nginx

# Install PM2 (for Node.js process management, if not using Docker)
sudo npm install -g pm2

# Install Certbot (for SSL)
sudo apt install -y certbot python3-certbot-nginx

# Create application directory
sudo mkdir -p /opt/hts
sudo chown ubuntu:ubuntu /opt/hts
```

## Database Setup

### Option A: PostgreSQL on EC2 (Simple)

```bash
# Start PostgreSQL
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Create database and user
sudo -u postgres psql << EOF
CREATE DATABASE hts;
CREATE USER hts_user WITH PASSWORD 'your_secure_password';
ALTER DATABASE hts OWNER TO hts_user;
GRANT ALL PRIVILEGES ON DATABASE hts TO hts_user;
\q
EOF

# Configure PostgreSQL to accept connections
sudo nano /etc/postgresql/*/main/postgresql.conf
# Set: listen_addresses = 'localhost'

sudo nano /etc/postgresql/*/main/pg_hba.conf
# Add: local   all             all                                     md5
# Add: host    all             all             127.0.0.1/32            md5

# Restart PostgreSQL
sudo systemctl restart postgresql
```

### Option B: AWS RDS (Recommended for Production)

1. Create RDS PostgreSQL instance in AWS Console
2. Configure security group to allow EC2 instance access
3. Note the endpoint, port, username, and password
4. Use these credentials in your `.env` file

## Application Deployment

### Option A: ECR Deployment (Recommended for Production)

**Best for:** Production deployments, CI/CD pipelines, version control

See `deploy/ECR_DEPLOYMENT.md` for complete guide.

**Quick Start:**
```bash
# 1. Build and push to ECR (from local machine)
./deploy/build-and-push-ecr.sh v1.0.0

# 2. Deploy on EC2
./deploy/deploy-from-ecr.sh v1.0.0
```

**Benefits:**
- ✅ Versioned images for easy rollback
- ✅ No build time on EC2
- ✅ Faster deployments
- ✅ CI/CD ready

### Option B: Docker Deployment (Build on EC2)

#### 1. Clone Repository

```bash
cd /opt/hts
git clone https://github.com/your-username/hts-explorer.git .
# Or upload files via SCP
```

#### 2. Configure Environment

```bash
# Copy environment template
cp deploy/env.production.template .env

# Edit environment variables
nano .env
```

**Required `.env` settings:**
```env
# Database
DB_HOST=localhost  # or RDS endpoint
DB_PORT=5432
DB_NAME=hts
DB_USER=hts_user
DB_PASSWORD=your_secure_password

# API
API_PORT=3001
NODE_ENV=production

# Gemini (optional)
GEMINI_API_KEY=your_gemini_api_key

# HTS Data
HTS_YEAR=2025
HTS_REVISION=21
```

#### 3. Deploy with Docker Compose

```bash
# Use production docker-compose
docker-compose -f docker-compose.prod.yml up -d --build

# Check logs
docker-compose -f docker-compose.prod.yml logs -f

# Populate database
docker-compose -f docker-compose.prod.yml exec api npm start
```

#### 4. Setup Systemd Service (Auto-start)

```bash
# Copy systemd service file
sudo cp deploy/hts-docker.service /etc/systemd/system/

# Edit if needed
sudo nano /etc/systemd/system/hts-docker.service

# Enable and start
sudo systemctl daemon-reload
sudo systemctl enable hts-docker
sudo systemctl start hts-docker

# Check status
sudo systemctl status hts-docker
```

### Option B: Direct Node.js Deployment

#### 1. Clone and Build

```bash
cd /opt/hts
git clone https://github.com/your-username/hts-explorer.git .
npm install
npm run build
npm run frontend:build
```

#### 2. Configure Environment

```bash
cp deploy/env.production.template .env
nano .env
```

#### 3. Start with PM2

```bash
# Start API server
pm2 start dist/api/server.js --name hts-api

# Start frontend (if not using Nginx)
cd frontend
pm2 serve dist 3000 --name hts-frontend --spa

# Save PM2 configuration
pm2 save

# Setup PM2 to start on boot
pm2 startup
# Follow the instructions shown
```

#### 4. Setup Systemd Service

```bash
sudo cp deploy/hts-api.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable hts-api
sudo systemctl start hts-api
```

## Nginx Reverse Proxy

### 1. Configure Nginx

```bash
# Copy Nginx configuration
sudo cp deploy/nginx.conf /etc/nginx/sites-available/hts

# Create symlink
sudo ln -s /etc/nginx/sites-available/hts /etc/nginx/sites-enabled/

# Remove default site (optional)
sudo rm /etc/nginx/sites-enabled/default

# Test configuration
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

### 2. Nginx Configuration Details

The configuration file includes:
- Frontend static file serving
- API proxy to `http://localhost:3001`
- Gzip compression
- Security headers
- Rate limiting

Edit `/etc/nginx/sites-available/hts` to customize:
- Server name (domain)
- SSL certificate paths
- Rate limits

## SSL/HTTPS Setup

### Using Let's Encrypt (Free SSL)

```bash
# Replace with your domain
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Test auto-renewal
sudo certbot renew --dry-run

# Certbot automatically configures Nginx and sets up auto-renewal
```

### Manual SSL Configuration

If you have your own SSL certificates:

```bash
# Copy certificates
sudo mkdir -p /etc/nginx/ssl
sudo cp your-cert.crt /etc/nginx/ssl/
sudo cp your-key.key /etc/nginx/ssl/

# Edit Nginx config to use certificates
sudo nano /etc/nginx/sites-available/hts
# Uncomment and configure SSL sections
```

## Monitoring & Maintenance

### Health Checks

```bash
# API health
curl http://localhost:3001/api/health

# Frontend
curl http://localhost

# Database connection
docker-compose exec api npm run db:check
# Or
node dist/api/dbCheck.js
```

### Logs

**Docker:**
```bash
# API logs
docker-compose logs -f api

# All services
docker-compose logs -f
```

**PM2:**
```bash
# View logs
pm2 logs hts-api

# Monitor
pm2 monit
```

**Systemd:**
```bash
# Service logs
sudo journalctl -u hts-api -f
sudo journalctl -u hts-docker -f
```

**Nginx:**
```bash
# Access logs
sudo tail -f /var/log/nginx/access.log

# Error logs
sudo tail -f /var/log/nginx/error.log
```

### Database Backup

```bash
# Create backup script
cat > /opt/hts/backup-db.sh << 'EOF'
#!/bin/bash
BACKUP_DIR="/opt/hts/backups"
DATE=$(date +%Y%m%d_%H%M%S)
mkdir -p $BACKUP_DIR

# Docker
docker-compose exec -T postgres pg_dump -U postgres hts > $BACKUP_DIR/hts_$DATE.sql

# Or direct PostgreSQL
# pg_dump -U hts_user -h localhost hts > $BACKUP_DIR/hts_$DATE.sql

# Keep only last 7 days
find $BACKUP_DIR -name "hts_*.sql" -mtime +7 -delete
EOF

chmod +x /opt/hts/backup-db.sh

# Add to crontab (daily at 2 AM)
(crontab -l 2>/dev/null; echo "0 2 * * * /opt/hts/backup-db.sh") | crontab -
```

### Update Application

```bash
cd /opt/hts

# Pull latest changes
git pull

# Rebuild (Docker)
docker-compose -f docker-compose.prod.yml up -d --build

# Or rebuild (Node.js)
npm install
npm run build
npm run frontend:build
pm2 restart hts-api

# Refresh HTS data
docker-compose exec api npm start
# Or
npm start
```

## Troubleshooting

### API Not Starting

```bash
# Check logs
docker-compose logs api
# Or
pm2 logs hts-api

# Check environment variables
docker-compose exec api env | grep DB_
# Or check .env file

# Test database connection
docker-compose exec api npm run db:check
```

### Database Connection Issues

```bash
# Test PostgreSQL connection
psql -U hts_user -h localhost -d hts

# Check PostgreSQL status
sudo systemctl status postgresql

# Check PostgreSQL logs
sudo tail -f /var/log/postgresql/postgresql-*.log

# Verify firewall
sudo ufw status
```

### Nginx 502 Bad Gateway

```bash
# Check if API is running
curl http://localhost:3001/api/health

# Check Nginx error logs
sudo tail -f /var/log/nginx/error.log

# Verify Nginx configuration
sudo nginx -t
```

### Port Already in Use

```bash
# Find process using port
sudo lsof -i :3001
sudo lsof -i :80
sudo lsof -i :443

# Kill process if needed
sudo kill -9 <PID>
```

### Out of Memory

```bash
# Check memory usage
free -h
docker stats

# Increase swap (if needed)
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

### SSL Certificate Issues

```bash
# Check certificate expiration
sudo certbot certificates

# Renew manually
sudo certbot renew

# Check Nginx SSL configuration
sudo nginx -t
```

## Security Best Practices

1. **Firewall (UFW)**
   ```bash
   sudo ufw enable
   sudo ufw allow 22/tcp
   sudo ufw allow 80/tcp
   sudo ufw allow 443/tcp
   ```

2. **SSH Hardening**
   - Disable password authentication
   - Use SSH keys only
   - Change default SSH port (optional)

3. **Regular Updates**
   ```bash
   sudo apt update && sudo apt upgrade -y
   ```

4. **Database Security**
   - Use strong passwords
   - Limit database access to localhost
   - Regular backups

5. **Application Security**
   - Keep dependencies updated
   - Use environment variables for secrets
   - Enable rate limiting in Nginx

## Cost Optimization

1. **Use Reserved Instances** for long-term deployments
2. **Stop instance** when not in use (dev/test)
3. **Use RDS** only if needed (EC2 PostgreSQL is cheaper for small scale)
4. **Enable CloudWatch** monitoring to track usage
5. **Use S3** for backups instead of EBS snapshots

## Next Steps

- Set up CloudWatch alarms for monitoring
- Configure automated backups to S3
- Set up CI/CD pipeline (GitHub Actions, etc.)
- Add load balancer for high availability
- Configure CloudFront CDN for frontend assets


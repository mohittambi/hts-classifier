# Quick EC2 Deployment Guide

## Prerequisites

- EC2 instance (Ubuntu 22.04) with SSH access
- Domain name (optional, for SSL)
- 5-10 minutes

## Step-by-Step Deployment

### 1. Initial Server Setup (One-time)

```bash
# SSH into your EC2 instance
ssh -i ~/.ssh/your-key.pem ubuntu@your-ec2-ip

# Run setup script
curl -fsSL https://raw.githubusercontent.com/your-repo/hts-explorer/main/deploy/ec2-setup.sh | bash

# Log out and back in for Docker group
exit
ssh -i ~/.ssh/your-key.pem ubuntu@your-ec2-ip
```

### 2. Clone and Configure

```bash
# Create app directory
sudo mkdir -p /opt/hts
sudo chown ubuntu:ubuntu /opt/hts
cd /opt/hts

# Clone your repository (or upload files)
git clone https://github.com/your-username/hts-explorer.git .

# Configure environment
cp deploy/env.production.template .env
nano .env
# Update: DB_PASSWORD, GEMINI_API_KEY (optional), etc.
```

### 3. Deploy Application

```bash
# Build and deploy
./deploy/deploy.sh

# Or manually with Docker
docker-compose -f docker-compose.prod.yml up -d --build

# Populate database
docker-compose -f docker-compose.prod.yml exec api npm start
```

### 4. Setup Nginx

```bash
# Copy Nginx config
sudo cp deploy/nginx.conf /etc/nginx/sites-available/hts

# Edit server name (replace _ with your domain)
sudo nano /etc/nginx/sites-available/hts

# Enable site
sudo ln -s /etc/nginx/sites-available/hts /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default  # Remove default

# Test and restart
sudo nginx -t
sudo systemctl restart nginx
```

### 5. Setup SSL (Optional but Recommended)

```bash
# Install Certbot (if not already installed)
sudo apt install -y certbot python3-certbot-nginx

# Get SSL certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Test auto-renewal
sudo certbot renew --dry-run
```

### 6. Verify Deployment

```bash
# Check API health
curl http://localhost:3001/api/health

# Check frontend
curl http://localhost

# Check services
docker-compose -f docker-compose.prod.yml ps
# Or
pm2 status
```

## Common Commands

### View Logs

```bash
# Docker
docker-compose -f docker-compose.prod.yml logs -f api

# Systemd
sudo journalctl -u hts-docker -f
```

### Restart Services

```bash
# Docker
docker-compose -f docker-compose.prod.yml restart

# Systemd
sudo systemctl restart hts-docker
```

### Update Application

```bash
cd /opt/hts
git pull
./deploy/deploy.sh
```

### Database Backup

```bash
# Create backup
docker-compose -f docker-compose.prod.yml exec postgres pg_dump -U postgres hts > backup_$(date +%Y%m%d).sql

# Restore
docker-compose -f docker-compose.prod.yml exec -T postgres psql -U postgres hts < backup_20250101.sql
```

## Troubleshooting

### API not responding

```bash
# Check if running
docker-compose -f docker-compose.prod.yml ps

# Check logs
docker-compose -f docker-compose.prod.yml logs api

# Restart
docker-compose -f docker-compose.prod.yml restart api
```

### Database connection error

```bash
# Test connection
docker-compose -f docker-compose.prod.yml exec api npm run db:check

# Check PostgreSQL
docker-compose -f docker-compose.prod.yml exec postgres psql -U postgres -d hts -c "SELECT 1;"
```

### Nginx 502 error

```bash
# Check Nginx error log
sudo tail -f /var/log/nginx/error.log

# Verify API is running
curl http://localhost:3001/api/health
```

## Security Checklist

- [ ] Changed default PostgreSQL password
- [ ] Configured firewall (UFW)
- [ ] Setup SSL certificate
- [ ] Updated `.env` with secure passwords
- [ ] Restricted database access to localhost
- [ ] Enabled automatic security updates

## Next Steps

- Setup automated backups
- Configure CloudWatch monitoring
- Setup CI/CD pipeline
- Add load balancer (for high availability)
- Configure CloudFront CDN

For detailed information, see `EC2_DEPLOYMENT.md` in the project root.


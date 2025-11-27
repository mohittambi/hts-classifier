# Deployment Scripts and Configuration

This directory contains scripts and configuration files for deploying the HTS application to EC2.

## Files

- **`ec2-setup.sh`** - Initial EC2 server setup script (run once on fresh instance)
- **`deploy.sh`** - Application deployment script (builds on EC2)
- **`build-and-push-ecr.sh`** - Build and push Docker images to AWS ECR
- **`deploy-from-ecr.sh`** - Deploy application from ECR (recommended)
- **`nginx.conf`** - Nginx reverse proxy configuration
- **`hts-api.service`** - Systemd service file for Node.js deployment
- **`hts-docker.service`** - Systemd service file for Docker deployment
- **`docker-compose.prod.yml`** - Production Docker Compose (builds on EC2)
- **`docker-compose.ecr.yml`** - Production Docker Compose (uses ECR images)
- **`env.production.template`** - Environment variables template

## Quick Start

### 1. Initial EC2 Setup

```bash
# On EC2 instance
wget https://raw.githubusercontent.com/your-repo/hts-explorer/main/deploy/ec2-setup.sh
chmod +x ec2-setup.sh
./ec2-setup.sh
```

### 2. Deploy Application

```bash
# On your local machine or CI/CD
scp -r deploy/ ubuntu@your-ec2-ip:/tmp/
ssh ubuntu@your-ec2-ip
cd /opt/hts
# Clone your repo or upload files
cp deploy/env.production.template .env
nano .env  # Configure your settings
./deploy/deploy.sh
```

### 3. Configure Nginx

```bash
sudo cp deploy/nginx.conf /etc/nginx/sites-available/hts
sudo nano /etc/nginx/sites-available/hts  # Update server_name
sudo ln -s /etc/nginx/sites-available/hts /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 4. Setup SSL

```bash
sudo certbot --nginx -d yourdomain.com
```

## Deployment Methods

### ECR Deployment (Recommended for Production) ⭐

**Best for:** Production, CI/CD, version control, faster deployments

```bash
# 1. Build and push to ECR (from local machine)
./deploy/build-and-push-ecr.sh v1.0.0

# 2. Deploy on EC2
./deploy/deploy-from-ecr.sh v1.0.0
```

**Benefits:**
- ✅ Versioned images for easy rollback
- ✅ No build time on EC2 (faster deployments)
- ✅ CI/CD ready
- ✅ Consistent builds across environments

See `ECR_DEPLOYMENT.md` for complete guide.

### Docker (Build on EC2)

1. Use `docker-compose.prod.yml`
2. Setup systemd service: `hts-docker.service`
3. Services run in containers, isolated and easy to manage
4. Requires build resources on EC2

### Node.js Direct

1. Build and run with PM2 or systemd
2. Setup systemd service: `hts-api.service`
3. More control, but requires manual dependency management

## Environment Variables

Copy `env.production.template` to `/opt/hts/.env` and configure:

- Database credentials
- Gemini API key (optional)
- HTS data source settings

**Never commit `.env` to version control!**

## Security Checklist

- [ ] Change default PostgreSQL password
- [ ] Use strong database passwords
- [ ] Configure firewall (UFW)
- [ ] Setup SSL/TLS certificates
- [ ] Enable rate limiting in Nginx
- [ ] Use AWS Secrets Manager for production
- [ ] Regular security updates
- [ ] Database backups configured

## Troubleshooting

See `EC2_DEPLOYMENT.md` in the project root for detailed troubleshooting guide.


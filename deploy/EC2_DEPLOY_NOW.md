# Deploy on EC2 - Step by Step

Your images are now in ECR! Follow these steps to deploy on EC2.

## Prerequisites Check

Make sure your EC2 instance has:
- ✅ Docker installed
- ✅ Docker Compose installed
- ✅ AWS CLI installed
- ✅ IAM role with ECR permissions (or AWS credentials configured)

## Step 1: Prepare Deployment Files on EC2

### Option A: Use Deployment Package (Recommended - Minimal Files)

**On your local machine:**
```bash
# Create deployment package
./deploy/prepare-ec2-deployment.sh

# Upload to EC2
scp ec2-deployment-package-*.tar.gz ubuntu@your-ec2-ip:~/
```

**On EC2:**
```bash
# SSH to EC2
ssh -i ~/.ssh/your-key.pem ubuntu@your-ec2-ip

# Extract package
tar -xzf ec2-deployment-package-*.tar.gz

# Move to app directory
sudo mkdir -p /opt/hts
sudo mv ec2-deployment-package/* /opt/hts/
cd /opt/hts
```

### Option B: Clone Repository (Full Source)

**On EC2:**
```bash
# SSH to EC2
ssh -i ~/.ssh/your-key.pem ubuntu@your-ec2-ip

# Clone repository
sudo mkdir -p /opt/hts
sudo chown ubuntu:ubuntu /opt/hts
cd /opt/hts
git clone https://github.com/your-repo/hts-classifier.git .
```

## Step 2: Configure Environment

**On EC2:**
```bash
cd /opt/hts

# Create .env file from template
cp deploy/env.production.template .env

# Edit .env with your settings
nano .env
```

**Required settings in `.env`:**
```env
# Database (use your actual values)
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

# ECR Configuration (optional - script will auto-detect)
AWS_REGION=ap-south-1
ECR_REPOSITORY=hts-classifier
```

## Step 3: Deploy from ECR

**On EC2:**
```bash
cd /opt/hts

# Deploy version v1.0.0
./deploy/deploy-from-ecr.sh v1.0.0
```

**What this does:**
1. ✅ Logs in to ECR
2. ✅ Pulls images (API and Frontend)
3. ✅ Tags images locally
4. ✅ Updates docker-compose.ecr.yml
5. ✅ Stops old containers
6. ✅ Starts new containers
7. ✅ Health check

## Step 4: Verify Deployment

**Check if containers are running:**
```bash
docker-compose -f docker-compose.ecr.yml ps
```

**Check API health:**
```bash
curl http://localhost:3001/api/health
```

**View logs:**
```bash
docker-compose -f docker-compose.ecr.yml logs -f
```

## Step 5: Setup Nginx (Optional but Recommended)

**On EC2:**
```bash
# Copy Nginx configuration
sudo cp /opt/hts/deploy/nginx.conf /etc/nginx/sites-available/hts

# Edit server name (replace _ with your domain)
sudo nano /etc/nginx/sites-available/hts

# Enable site
sudo ln -s /etc/nginx/sites-available/hts /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default  # Remove default

# Test configuration
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

## Step 6: Setup SSL (Optional but Recommended)

**On EC2:**
```bash
# Install Certbot if not already installed
sudo apt install -y certbot python3-certbot-nginx

# Get SSL certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

## Troubleshooting

### "docker-compose.ecr.yml not found"

**Solution:** Make sure you extracted the deployment package or cloned the repository.

### "Can't login to ECR"

**Solution:** 
```bash
# Check AWS credentials
aws sts get-caller-identity

# Or configure AWS CLI
aws configure
```

### "Image not found"

**Solution:** Check if image exists:
```bash
aws ecr list-images --repository-name hts-classifier-api --region ap-south-1
```

### "API not responding"

**Solution:**
```bash
# Check logs
docker-compose -f docker-compose.ecr.yml logs api

# Check if container is running
docker-compose -f docker-compose.ecr.yml ps

# Restart
docker-compose -f docker-compose.ecr.yml restart api
```

## Quick Commands Reference

```bash
# View logs
docker-compose -f docker-compose.ecr.yml logs -f

# Restart services
docker-compose -f docker-compose.ecr.yml restart

# Stop services
docker-compose -f docker-compose.ecr.yml down

# Deploy new version
./deploy/deploy-from-ecr.sh v1.0.1

# Rollback to previous version
./deploy/deploy-from-ecr.sh v1.0.0
```

## Next Steps

- ✅ Application is running on port 3001 (API) and 3000 (Frontend, if enabled)
- ✅ Setup Nginx to proxy requests
- ✅ Setup SSL for HTTPS
- ✅ Configure firewall (UFW) if needed
- ✅ Setup database backups
- ✅ Monitor logs and health

## Summary

1. **Upload deployment files** to EC2 (or clone repo)
2. **Configure `.env`** with your settings
3. **Run deploy script:** `./deploy/deploy-from-ecr.sh v1.0.0`
4. **Verify:** Check health endpoint and logs
5. **Setup Nginx** (optional) for reverse proxy
6. **Setup SSL** (optional) for HTTPS

That's it! Your application should now be running on EC2! 🚀


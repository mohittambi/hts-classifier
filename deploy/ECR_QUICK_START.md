# ECR Deployment - Quick Start

> **Understanding the Workflow:** See `ECR_WORKFLOW.md` for a detailed explanation of how ECR deployment works (images vs source code).

## One-Time Setup

### 1. Configure AWS CLI

```bash
aws configure
# Enter your AWS credentials
```

### 2. Set Repository Name (Optional)

```bash
export ECR_REPOSITORY=hts-explorer
export AWS_REGION=us-east-1
```

## Build and Push (Local Machine)

```bash
# Build and push with version tag
./deploy/build-and-push-ecr.sh v1.0.0

# Or use latest
./deploy/build-and-push-ecr.sh
```

This will:
- ✅ Create ECR repository if needed
- ✅ Build API and Frontend images
- ✅ Tag with version, latest, and timestamp
- ✅ Push to ECR

## Deploy on EC2

### First Time Setup

**Option A: Use Deployment Package (Recommended - Minimal Files)**

```bash
# On local machine: Create deployment package
./deploy/prepare-ec2-deployment.sh

# Upload to EC2
scp ec2-deployment-package-*.tar.gz ubuntu@your-ec2-ip:~/

# SSH to EC2
ssh -i ~/.ssh/key.pem ubuntu@your-ec2-ip

# Extract and setup
tar -xzf ec2-deployment-package-*.tar.gz
sudo mkdir -p /opt/hts
sudo mv ec2-deployment-package/* /opt/hts/
cd /opt/hts

# Configure environment
cp deploy/env.production.template .env
nano .env  # Update with your settings

# Setup IAM role on EC2 (recommended) or configure AWS CLI
```

**Option B: Clone Full Repository**

```bash
# SSH to EC2
ssh -i ~/.ssh/key.pem ubuntu@your-ec2-ip

# Clone repository
cd /opt/hts
git clone https://github.com/your-repo/hts-classifier.git .

# Configure environment
cp deploy/env.production.template .env
nano .env  # Update with your settings

# Setup IAM role on EC2 (recommended) or configure AWS CLI
```

> **Note:** With ECR deployment, you don't need the full source code on EC2. Only the deployment files are needed (docker-compose.ecr.yml, deploy script, .env).

### Deploy

```bash
# Deploy latest version
./deploy/deploy-from-ecr.sh

# Deploy specific version
./deploy/deploy-from-ecr.sh v1.0.0
```

## Future Deployments

Just run these two commands:

**On your local machine:**
```bash
./deploy/build-and-push-ecr.sh v1.0.1
```

**On EC2:**
```bash
./deploy/deploy-from-ecr.sh v1.0.1
```

That's it! 🎉

## Common Commands

```bash
# View logs
docker-compose -f docker-compose.ecr.yml logs -f

# Restart
docker-compose -f docker-compose.ecr.yml restart

# Rollback
./deploy/deploy-from-ecr.sh v1.0.0  # Previous version

# Check status
docker-compose -f docker-compose.ecr.yml ps
```

## Troubleshooting

**Can't login to ECR:**
```bash
aws ecr get-login-password --region us-east-1 | \
    docker login --username AWS --password-stdin \
    ${AWS_ACCOUNT_ID}.dkr.ecr.us-east-1.amazonaws.com
```

**Image not found:**
```bash
# List available images
aws ecr list-images --repository-name hts-explorer
```

## Local Testing

```bash
# Build images locally (without pushing to ECR)
./deploy/build-local.sh

# Test with docker-compose
docker-compose -f docker-compose.prod.yml up
```

## Documentation

- **`ECR_WORKFLOW.md`** - Detailed explanation of how ECR deployment works
- **`ECR_DEPLOYMENT.md`** - Complete deployment guide with CI/CD examples


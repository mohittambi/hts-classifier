# ECR Deployment - Complete Guide

## Quick Answer to Your Question

**Q: How will `deploy-from-ecr.sh` work on EC2 if code is on ECR, not EC2?**

**A:** The Docker images in ECR **contain the compiled application**. EC2 only needs:
- `docker-compose.ecr.yml` (tells Docker which images to use)
- `.env` (configuration)
- `deploy/deploy-from-ecr.sh` (script to pull and run images)

**EC2 does NOT need source code** because the images already have everything compiled and ready to run.

## Workflow Overview

```
┌─────────────────────────────────────────────────────────┐
│ STEP 1: Build & Push (Local Machine)                    │
│                                                          │
│ Source Code → Docker Build → Push to ECR                 │
│                                                          │
│ Command: ./deploy/build-and-push-ecr.sh v1.0.0          │
└─────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────┐
│ STEP 2: ECR Stores Images                              │
│                                                          │
│ ECR Repository:                                         │
│   - hts-classifier-api:v1.0.0 (compiled app)            │
│   - hts-classifier-frontend:v1.0.0 (compiled app)       │
└─────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────┐
│ STEP 3: Deploy on EC2                                  │
│                                                          │
│ EC2 pulls images from ECR → Runs containers             │
│                                                          │
│ Command: ./deploy/deploy-from-ecr.sh v1.0.0            │
│                                                          │
│ Files needed on EC2:                                    │
│   - docker-compose.ecr.yml (which images to use)        │
│   - .env (configuration)                                 │
│   - deploy/deploy-from-ecr.sh (deployment script)       │
└─────────────────────────────────────────────────────────┘
```

## Complete Setup Process

### 1. Build and Push to ECR (Local Machine)

```bash
# Build images and push to ECR
./deploy/build-and-push-ecr.sh v1.0.0
```

**What this does:**
- Builds Docker images from your source code
- Tags them with version (v1.0.0, latest, timestamp)
- Pushes to AWS ECR
- Images are now stored in ECR

### 2. Prepare EC2 Deployment Package (Local Machine)

```bash
# Create minimal package for EC2
./deploy/prepare-ec2-deployment.sh
```

**What this creates:**
- `ec2-deployment-package-YYYYMMDD-HHMMSS.tar.gz`
- Contains only: docker-compose.ecr.yml, deploy script, env template
- **NO source code** (not needed!)

### 3. Setup EC2 (One-time)

```bash
# Upload package
scp ec2-deployment-package-*.tar.gz ubuntu@ec2-ip:~/

# SSH to EC2
ssh ubuntu@ec2-ip

# Extract
tar -xzf ec2-deployment-package-*.tar.gz
sudo mkdir -p /opt/hts
sudo mv ec2-deployment-package/* /opt/hts/
cd /opt/hts

# Configure
cp deploy/env.production.template .env
nano .env  # Update DB credentials, etc.
```

### 4. Deploy from ECR (EC2)

```bash
# On EC2
cd /opt/hts
./deploy/deploy-from-ecr.sh v1.0.0
```

**What this does:**
1. Logs in to ECR
2. Pulls images from ECR (v1.0.0)
3. Tags images locally
4. Updates docker-compose.ecr.yml
5. Stops old containers
6. Starts new containers
7. Health check

## Local Testing

### Build Images Locally (Without Pushing)

```bash
# Build for local testing
./deploy/build-local.sh

# Test locally
docker-compose -f docker-compose.prod.yml up
```

### Test ECR Images Locally

```bash
# After pushing to ECR, test pulling
aws ecr get-login-password --region ap-south-1 | \
    docker login --username AWS --password-stdin \
    ${AWS_ACCOUNT_ID}.dkr.ecr.ap-south-1.amazonaws.com

docker pull ${ECR_REGISTRY}/hts-classifier-api:v1.0.0
docker run -p 3001:3001 ${ECR_REGISTRY}/hts-classifier-api:v1.0.0
```

## Files Structure

### On Local Machine (For Building)

```
HTS/
├── src/                    # Source code
├── frontend/               # Frontend source
├── Dockerfile              # API image definition
├── Dockerfile.frontend     # Frontend image definition
└── deploy/
    ├── build-and-push-ecr.sh    # Build & push script
    ├── build-local.sh           # Local build script
    └── prepare-ec2-deployment.sh # Create deployment package
```

### On EC2 (For Running)

```
/opt/hts/
├── docker-compose.ecr.yml  # Which images to use
├── .env                    # Configuration
└── deploy/
    └── deploy-from-ecr.sh  # Deployment script
```

**Note:** No source code needed on EC2!

## Key Concepts

### Docker Images Contain Everything

When you build a Docker image:
- ✅ TypeScript is compiled to JavaScript
- ✅ Dependencies are installed (node_modules)
- ✅ Everything is packaged into the image
- ✅ Image is self-contained and ready to run

### EC2 Just Runs Images

EC2 doesn't need:
- ❌ Source code
- ❌ Build tools
- ❌ node_modules
- ❌ TypeScript compiler

EC2 only needs:
- ✅ Docker (to run containers)
- ✅ docker-compose.ecr.yml (which images to use)
- ✅ .env (configuration)
- ✅ Script to pull and run images

## Future Deployments

**After initial setup, deployments are simple:**

1. **Update code** (local machine)
2. **Build & push:** `./deploy/build-and-push-ecr.sh v1.0.1`
3. **Deploy on EC2:** `./deploy/deploy-from-ecr.sh v1.0.1`

That's it! No need to upload source code to EC2.

## Documentation

- **`ECR_WORKFLOW.md`** - Detailed explanation of the workflow
- **`ECR_DEPLOYMENT.md`** - Complete deployment guide
- **`ECR_QUICK_START.md`** - Quick reference

## Troubleshooting

### "docker-compose.ecr.yml not found"

**Solution:** Use the deployment package:
```bash
./deploy/prepare-ec2-deployment.sh
scp ec2-deployment-package-*.tar.gz ubuntu@ec2-ip:~/
```

### "Image not found in ECR"

**Solution:** Check if image exists:
```bash
aws ecr list-images --repository-name hts-classifier --region ap-south-1
```

### "Can't login to ECR"

**Solution:** Check AWS credentials or IAM role:
```bash
aws sts get-caller-identity
```

## Summary

✅ **Build once** (local) → Push to ECR  
✅ **Deploy anywhere** (EC2) → Pull from ECR  
✅ **No source code** needed on EC2  
✅ **Fast deployments** (just pull and run)  
✅ **Easy rollback** (deploy any version)

This is the standard container deployment pattern! 🚀


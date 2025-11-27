# ECR Deployment Workflow Explained

## How ECR Deployment Works

### Key Concept: Images vs Source Code

**ECR (Elastic Container Registry)** stores pre-built Docker images, not source code. The images contain:
- ✅ Compiled application code
- ✅ All dependencies (node_modules)
- ✅ Runtime environment
- ✅ Everything needed to run the app

**EC2** only needs:
- ✅ Docker and Docker Compose
- ✅ `docker-compose.ecr.yml` file
- ✅ `.env` configuration file
- ✅ Deployment script

**EC2 does NOT need:**
- ❌ Source code
- ❌ node_modules
- ❌ TypeScript files
- ❌ Build tools

## Complete Workflow

### Step 1: Build and Push (Local Machine or CI/CD)

```bash
# On your local machine or CI/CD server
./deploy/build-and-push-ecr.sh v1.0.0
```

**What happens:**
1. Builds Docker images from your source code
2. Tags images with version (v1.0.0, latest, timestamp)
3. Pushes images to AWS ECR
4. Images are now stored in ECR, ready to use

**Result:** Images are in ECR, accessible from anywhere with AWS credentials.

### Step 2: Prepare EC2 Deployment Package (One-time)

```bash
# On your local machine
./deploy/prepare-ec2-deployment.sh
```

**What happens:**
1. Creates a minimal package with only:
   - `docker-compose.ecr.yml`
   - `deploy/deploy-from-ecr.sh`
   - `deploy/env.production.template`
2. Creates a tarball for easy upload

**Result:** `ec2-deployment-package-YYYYMMDD-HHMMSS.tar.gz`

### Step 3: Setup EC2 (One-time)

```bash
# Upload deployment package to EC2
scp ec2-deployment-package-*.tar.gz ubuntu@your-ec2-ip:~/

# SSH to EC2
ssh ubuntu@your-ec2-ip

# Extract and setup
tar -xzf ec2-deployment-package-*.tar.gz
sudo mkdir -p /opt/hts
sudo mv ec2-deployment-package/* /opt/hts/
cd /opt/hts

# Configure environment
cp deploy/env.production.template .env
nano .env  # Update with your settings (DB credentials, etc.)
```

**Result:** EC2 is ready to deploy from ECR.

### Step 4: Deploy from ECR (On EC2)

```bash
# On EC2
cd /opt/hts
./deploy/deploy-from-ecr.sh v1.0.0
```

**What happens:**
1. Logs in to ECR (using AWS credentials or IAM role)
2. Pulls Docker images from ECR (v1.0.0)
3. Tags images locally for docker-compose
4. Updates docker-compose.ecr.yml with image tags
5. Stops old containers
6. Starts new containers with pulled images
7. Waits for health check

**Result:** Application is running with the specified version.

## Visual Flow

```
┌─────────────────┐
│  Local Machine  │
│  (Source Code)  │
└────────┬────────┘
         │
         │ 1. Build & Push
         │    build-and-push-ecr.sh
         ▼
┌─────────────────┐
│   AWS ECR       │
│  (Docker Images)│
│  - api:v1.0.0   │
│  - frontend:v1.0│
└────────┬────────┘
         │
         │ 2. Pull Images
         │    deploy-from-ecr.sh
         ▼
┌─────────────────┐
│   EC2 Instance  │
│  (Runtime Only)  │
│  - Docker        │
│  - docker-compose│
│  - .env          │
└─────────────────┘
```

## Files Needed on EC2

### Minimum Required Files

```
/opt/hts/
├── docker-compose.ecr.yml    # Docker Compose config
├── .env                       # Environment variables
└── deploy/
    └── deploy-from-ecr.sh    # Deployment script
```

### How to Get These Files

**Option 1: Deployment Package (Recommended)**
```bash
# On local machine
./deploy/prepare-ec2-deployment.sh
scp ec2-deployment-package-*.tar.gz ubuntu@ec2-ip:~/
```

**Option 2: Clone Repository (Full)**
```bash
# On EC2
git clone https://github.com/your-repo/hts-classifier.git /opt/hts
cd /opt/hts
# Only deploy/ directory and docker-compose.ecr.yml are needed
```

**Option 3: Manual Upload**
```bash
# Upload specific files
scp deploy/docker-compose.ecr.yml ubuntu@ec2-ip:/opt/hts/
scp deploy/deploy-from-ecr.sh ubuntu@ec2-ip:/opt/hts/deploy/
```

## Testing Locally

### Build Images Locally (For Testing)

```bash
# Build without pushing to ECR
./deploy/build-local.sh

# Test with docker-compose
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

## Common Questions

### Q: Why doesn't EC2 need source code?

**A:** The Docker images already contain the compiled application. When you build the image, it:
- Compiles TypeScript → JavaScript
- Installs all dependencies
- Copies everything needed to run

The image IS the application, ready to run.

### Q: What if I need to update the code?

**A:** 
1. Update code on your local machine
2. Build and push new version: `./deploy/build-and-push-ecr.sh v1.0.1`
3. Deploy on EC2: `./deploy/deploy-from-ecr.sh v1.0.1`

No need to upload source code to EC2!

### Q: Can I build on EC2 instead?

**A:** Yes, but it's not recommended:
- Slower deployments (build time)
- Requires build tools on EC2
- Uses EC2 resources for building
- Less consistent (different build environments)

### Q: What about the database?

**A:** Database is separate:
- Can use RDS (AWS managed)
- Can use PostgreSQL on EC2
- Configured via `.env` file
- Not included in Docker images

### Q: How do I rollback?

**A:** Simply deploy a previous version:
```bash
./deploy/deploy-from-ecr.sh v1.0.0  # Previous version
```

All versions are stored in ECR, so rollback is instant!

## Summary

1. **Build once** (local/CI) → Push to ECR
2. **Deploy anywhere** (EC2) → Pull from ECR
3. **No source code needed** on EC2
4. **Fast deployments** (just pull and run)
5. **Easy rollback** (deploy any previous version)

This is the standard Docker/container deployment pattern used by Kubernetes, ECS, and other container platforms.


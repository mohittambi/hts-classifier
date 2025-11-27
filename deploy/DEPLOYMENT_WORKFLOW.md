# Deployment Workflow - When to Run What

## One-Time Setup (First Time Only)

### Step 1: Create Deployment Package (Local Machine)

```bash
./deploy/prepare-ec2-deployment.sh
```

**When to run:**
- ✅ First time setting up EC2
- ✅ When deployment files change (docker-compose.ecr.yml, deploy script, etc.)
- ❌ NOT needed for each deployment

**Output:** `ec2-deployment-package-YYYYMMDD-HHMMSS.tar.gz`

### Step 2: Upload and Extract on EC2 (One Time)

```bash
# On local machine
scp ec2-deployment-package-*.tar.gz ec2-user@your-ec2-ip:~/

# On EC2
ssh ec2-user@your-ec2-ip
tar -xzf ec2-deployment-package-*.tar.gz
mv ec2-deployment-package/* ~/workspace/
cd ~/workspace

# Configure environment (one time)
cp deploy/env.production.template .env
nano .env  # Update with your settings
```

## Regular Deployments (Every Time You Push New Version)

### Step 1: Build and Push to ECR (Local Machine)

```bash
./deploy/build-and-push-ecr.sh v1.0.1
```

### Step 2: Deploy on EC2

```bash
# On EC2
cd ~/workspace
./deploy/deploy-from-ecr.sh v1.0.1
```

**That's it!** No need to:
- ❌ Re-run `prepare-ec2-deployment.sh`
- ❌ Re-upload files
- ❌ Re-extract package
- ❌ Re-configure .env (unless settings changed)

## Summary

| Action | When | Frequency |
|--------|------|-----------|
| `prepare-ec2-deployment.sh` | First setup or when deployment files change | Once (or rarely) |
| `build-and-push-ecr.sh` | When you have new code to deploy | Every deployment |
| `deploy-from-ecr.sh` | Deploy new version on EC2 | Every deployment |

## Example Workflow

### First Time Setup
```bash
# Local
./deploy/prepare-ec2-deployment.sh
scp ec2-deployment-package-*.tar.gz ec2-user@ec2-ip:~/

# EC2
tar -xzf ec2-deployment-package-*.tar.gz
mv ec2-deployment-package/* ~/workspace/
cd ~/workspace
cp deploy/env.production.template .env
nano .env  # Configure
./deploy/deploy-from-ecr.sh v1.0.0
```

### Regular Deployments (v1.0.1, v1.0.2, etc.)
```bash
# Local - Build and push
./deploy/build-and-push-ecr.sh v1.0.1

# EC2 - Deploy (that's it!)
cd ~/workspace
./deploy/deploy-from-ecr.sh v1.0.1
```

## Quick Reference

**First time on EC2:**
```bash
# Extract package once
tar -xzf ec2-deployment-package-*.tar.gz
mv ec2-deployment-package/* ~/workspace/
cd ~/workspace
cp deploy/env.production.template .env
nano .env
```

**Every deployment:**
```bash
cd ~/workspace
./deploy/deploy-from-ecr.sh v1.0.1
```

**That's the difference!** 🎯


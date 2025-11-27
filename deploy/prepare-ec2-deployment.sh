#!/bin/bash

# Prepare minimal deployment package for EC2
# This creates a tarball with only the files needed for ECR deployment
# Usage: ./deploy/prepare-ec2-deployment.sh

set -e

DEPLOY_DIR="ec2-deployment-package"
VERSION=$(date +%Y%m%d-%H%M%S)

echo "📦 Preparing EC2 deployment package..."

# Create deployment directory
rm -rf "$DEPLOY_DIR"
mkdir -p "$DEPLOY_DIR/deploy"

# Copy essential files
echo "📋 Copying essential files..."
cp deploy/docker-compose.ecr.yml "$DEPLOY_DIR/"
cp deploy/deploy-from-ecr.sh "$DEPLOY_DIR/deploy/"
cp deploy/env.production.template "$DEPLOY_DIR/deploy/"
chmod +x "$DEPLOY_DIR/deploy/deploy-from-ecr.sh"

# Create README
cat > "$DEPLOY_DIR/README.md" << 'EOF'
# EC2 Deployment Package

This package contains only the files needed to deploy from ECR.

## Contents

- `docker-compose.ecr.yml` - Docker Compose configuration
- `deploy/deploy-from-ecr.sh` - Deployment script
- `deploy/env.production.template` - Environment template

## Setup on EC2

1. Extract this package:
   ```bash
   tar -xzf ec2-deployment-package.tar.gz
   mv ec2-deployment-package/* ~/workspace/
   cd ~/workspace
   ```

2. Configure environment:
   ```bash
   cp deploy/env.production.template .env
   nano .env  # Update with your settings
   ```

3. Deploy:
   ```bash
   ./deploy/deploy-from-ecr.sh v1.0.0
   ```

**Note:** You only need to extract this package ONCE. For future deployments, just run:
   ```bash
   ./deploy/deploy-from-ecr.sh v1.0.1  # New version
   ```

## What's NOT included

- Source code (not needed, images are in ECR)
- node_modules (not needed)
- dist/ (not needed, in Docker images)
- Other development files

The Docker images contain everything needed to run the application.
EOF

# Create tarball
echo "📦 Creating tarball..."
tar -czf "ec2-deployment-package-${VERSION}.tar.gz" "$DEPLOY_DIR"

echo ""
echo "✅ Deployment package created: ec2-deployment-package-${VERSION}.tar.gz"
echo ""
echo "📋 To deploy on EC2:"
echo "   1. Upload: scp ec2-deployment-package-${VERSION}.tar.gz ec2-user@ec2-ip:~/"
echo "   2. SSH: ssh ec2-user@ec2-ip"
echo "   3. Extract: tar -xzf ec2-deployment-package-${VERSION}.tar.gz"
echo "   4. Move: mv ec2-deployment-package/* ~/workspace/"
echo "   5. Configure: cp ~/workspace/deploy/env.production.template ~/workspace/.env"
echo "   6. Deploy: cd ~/workspace && ./deploy/deploy-from-ecr.sh v1.0.0"
echo ""
echo "💡 Note: You only need to run this script ONCE (or when deployment files change)."
echo "   For future deployments, just run: ./deploy/deploy-from-ecr.sh v1.0.1"


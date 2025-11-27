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

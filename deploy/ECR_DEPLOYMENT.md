# ECR Deployment Guide

Deploy HTS application using AWS ECR (Elastic Container Registry) for better version control and faster deployments.

> **New to ECR?** Read `ECR_WORKFLOW.md` first to understand how ECR deployment works (images vs source code, what files are needed on EC2, etc.).

## Benefits of ECR Deployment

- ✅ **Version Control**: Tagged images for easy rollback
- ✅ **Faster Deployments**: No build time on EC2
- ✅ **CI/CD Ready**: Integrate with GitHub Actions, GitLab CI, etc.
- ✅ **Consistent Builds**: Same image across environments
- ✅ **Cost Effective**: No need for build resources on EC2

## Prerequisites

1. **AWS Account** with ECR access
2. **AWS CLI** installed and configured
3. **Docker** installed locally (for building)
4. **EC2 Instance** with Docker and AWS CLI installed
5. **IAM Permissions**:
   - ECR: `ecr:GetAuthorizationToken`, `ecr:BatchGetImage`, `ecr:GetDownloadUrlForLayer`
   - ECR: `ecr:PutImage`, `ecr:InitiateLayerUpload`, `ecr:UploadLayerPart`, `ecr:CompleteLayerUpload`

## Setup

### 1. Configure AWS CLI

```bash
# On your local machine
aws configure
# Enter: AWS Access Key ID, Secret Access Key, Region, Output format
```

### 2. Set Environment Variables (Optional)

```bash
export AWS_REGION=us-east-1
export ECR_REPOSITORY=hts-explorer
```

Or create a `.env.ecr` file:
```env
AWS_REGION=us-east-1
ECR_REPOSITORY=hts-explorer
```

## Build and Push to ECR

### Quick Start

```bash
# Build and push with default 'latest' tag
./deploy/build-and-push-ecr.sh

# Build and push with version tag
./deploy/build-and-push-ecr.sh v1.0.0

# Build and push with custom tag
./deploy/build-and-push-ecr.sh release-2025-01-15
```

### What the Script Does

1. ✅ Checks AWS CLI and Docker
2. ✅ Gets AWS account ID
3. ✅ Creates ECR repository if it doesn't exist
4. ✅ Logs in to ECR
5. ✅ Builds API and Frontend images
6. ✅ Tags images with version, latest, and timestamp
7. ✅ Pushes all tags to ECR

### Manual Steps

If you prefer to do it manually:

```bash
# 1. Get AWS account ID
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
AWS_REGION=us-east-1
ECR_REPOSITORY=hts-explorer

# 2. Create ECR repository
aws ecr create-repository \
    --repository-name $ECR_REPOSITORY \
    --region $AWS_REGION

# 3. Login to ECR
aws ecr get-login-password --region $AWS_REGION | \
    docker login --username AWS --password-stdin \
    ${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com

# 4. Build and tag images
docker build -t ${ECR_REPOSITORY}-api:latest -f Dockerfile .
docker build -t ${ECR_REPOSITORY}-frontend:latest -f Dockerfile.frontend .

# 5. Tag for ECR
ECR_REGISTRY="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"
docker tag ${ECR_REPOSITORY}-api:latest ${ECR_REGISTRY}/${ECR_REPOSITORY}-api:latest
docker tag ${ECR_REPOSITORY}-frontend:latest ${ECR_REGISTRY}/${ECR_REPOSITORY}-frontend:latest

# 6. Push to ECR
docker push ${ECR_REGISTRY}/${ECR_REPOSITORY}-api:latest
docker push ${ECR_REGISTRY}/${ECR_REPOSITORY}-frontend:latest
```

## Deploy on EC2

### Option A: Using Deploy Script (Recommended)

```bash
# SSH into EC2
ssh -i ~/.ssh/your-key.pem ubuntu@your-ec2-ip

# Navigate to app directory
cd /opt/hts

# Deploy latest version
./deploy/deploy-from-ecr.sh

# Deploy specific version
./deploy/deploy-from-ecr.sh v1.0.0
```

### Option B: Manual Deployment

```bash
# 1. Login to ECR
aws ecr get-login-password --region us-east-1 | \
    docker login --username AWS --password-stdin \
    ${AWS_ACCOUNT_ID}.dkr.ecr.us-east-1.amazonaws.com

# 2. Pull images
docker pull ${ECR_REGISTRY}/${ECR_REPOSITORY}-api:v1.0.0
docker pull ${ECR_REGISTRY}/${ECR_REPOSITORY}-frontend:v1.0.0

# 3. Tag for docker-compose
docker tag ${ECR_REGISTRY}/${ECR_REPOSITORY}-api:v1.0.0 hts-explorer-api:latest
docker tag ${ECR_REGISTRY}/${ECR_REPOSITORY}-frontend:v1.0.0 hts-explorer-frontend:latest

# 4. Start with docker-compose
docker-compose -f docker-compose.ecr.yml up -d
```

## EC2 IAM Role Setup (Recommended)

Instead of using AWS credentials, attach an IAM role to your EC2 instance:

1. **Create IAM Role**:
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Action": [
           "ecr:GetAuthorizationToken",
           "ecr:BatchCheckLayerAvailability",
           "ecr:GetDownloadUrlForLayer",
           "ecr:BatchGetImage"
         ],
         "Resource": "*"
       }
     ]
   }
   ```

2. **Attach to EC2 Instance**:
   - Go to EC2 Console → Instances → Select instance
   - Actions → Security → Modify IAM role
   - Select the role you created

3. **No AWS credentials needed** on EC2!

## Versioning Strategy

### Recommended Tagging

```bash
# Semantic versioning
./deploy/build-and-push-ecr.sh v1.0.0
./deploy/build-and-push-ecr.sh v1.0.1
./deploy/build-and-push-ecr.sh v1.1.0

# Date-based
./deploy/build-and-push-ecr.sh 2025-01-15
./deploy/build-and-push-ecr.sh release-2025-01-15

# Git commit SHA
./deploy/build-and-push-ecr.sh $(git rev-parse --short HEAD)

# Branch-based
./deploy/build-and-push-ecr.sh dev-latest
./deploy/build-and-push-ecr.sh prod-latest
```

### Image Tags Created

Each build creates three tags:
- `{version}` - Your specified version
- `latest` - Always points to latest build
- `{timestamp}` - Timestamp for tracking (e.g., `20250115-143022`)

## CI/CD Integration

### GitHub Actions Example

```yaml
name: Build and Push to ECR

on:
  push:
    tags:
      - 'v*'

jobs:
  build-and-push:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v2
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: us-east-1
      
      - name: Build and Push to ECR
        run: |
          chmod +x deploy/build-and-push-ecr.sh
          ./deploy/build-and-push-ecr.sh ${GITHUB_REF#refs/tags/}
      
      - name: Deploy to EC2
        uses: appleboy/ssh-action@master
        with:
          host: ${{ secrets.EC2_HOST }}
          username: ubuntu
          key: ${{ secrets.EC2_SSH_KEY }}
          script: |
            cd /opt/hts
            ./deploy/deploy-from-ecr.sh ${GITHUB_REF#refs/tags/}
```

## Rollback

To rollback to a previous version:

```bash
# On EC2
cd /opt/hts
./deploy/deploy-from-ecr.sh v1.0.0  # Previous version
```

## Monitoring

### View Images in ECR

```bash
# List repositories
aws ecr describe-repositories

# List images in repository
aws ecr list-images --repository-name hts-explorer

# Get image details
aws ecr describe-images --repository-name hts-explorer --image-ids imageTag=v1.0.0
```

### Cleanup Old Images

```bash
# List all images
aws ecr list-images --repository-name hts-explorer --query 'imageIds[*]' --output json

# Delete specific image
aws ecr batch-delete-image \
    --repository-name hts-explorer \
    --image-ids imageTag=old-tag

# Keep only last 10 images (manual cleanup script)
# See deploy/cleanup-ecr.sh
```

## Troubleshooting

### Authentication Errors

```bash
# Re-login to ECR
aws ecr get-login-password --region us-east-1 | \
    docker login --username AWS --password-stdin \
    ${AWS_ACCOUNT_ID}.dkr.ecr.us-east-1.amazonaws.com
```

### Image Not Found

```bash
# Check if image exists
aws ecr describe-images --repository-name hts-explorer --image-ids imageTag=v1.0.0

# List all tags
aws ecr list-images --repository-name hts-explorer
```

### Permission Denied

Ensure IAM role/user has these permissions:
- `ecr:GetAuthorizationToken`
- `ecr:BatchGetImage`
- `ecr:GetDownloadUrlForLayer`
- `ecr:PutImage` (for pushing)
- `ecr:CreateRepository` (for first-time setup)

### Pull Errors on EC2

```bash
# Check IAM role is attached
curl http://169.254.169.254/latest/meta-data/iam/security-credentials/

# Test ECR access
aws ecr describe-repositories --region us-east-1
```

## Best Practices

1. **Use IAM Roles** instead of access keys on EC2
2. **Tag images** with semantic versions
3. **Keep `latest` tag** for convenience
4. **Clean up old images** regularly to save costs
5. **Use lifecycle policies** in ECR for automatic cleanup
6. **Test images** before deploying to production
7. **Document versions** in release notes

## Cost Optimization

- ECR storage: ~$0.10 per GB/month
- Data transfer: Free within same region
- Use lifecycle policies to delete old images automatically

## Next Steps

- Setup automated builds on git push
- Configure ECR lifecycle policies
- Add image scanning for security
- Setup multi-region deployment
- Integrate with monitoring tools


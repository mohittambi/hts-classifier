#!/bin/bash

# Deploy HTS Application from ECR on EC2
# Usage: ./deploy/deploy-from-ecr.sh [version-tag]
# Example: ./deploy/deploy-from-ecr.sh v1.0.0

set -e

# Configuration
AWS_REGION="${AWS_REGION:-ap-south-1}"
ECR_REPOSITORY="${ECR_REPOSITORY:-hts-classifier}"
VERSION_TAG="${1:-latest}"
APP_DIR="${APP_DIR:-/home/ec2-user/workspace}"
# Determine which compose profiles to use (defaults to bundled Postgres)
COMPOSE_PROFILES="${COMPOSE_PROFILES:-with-db}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}🚀 Deploying HTS Application from ECR${NC}"
echo ""

# Check if running on EC2
if [ ! -f /sys/hypervisor/uuid ] && [ ! -d /sys/class/dmi/id ]; then
    echo -e "${YELLOW}⚠️  Warning: This doesn't appear to be an EC2 instance${NC}"
fi

# Check if AWS CLI is installed
if ! command -v aws &> /dev/null; then
    echo -e "${RED}❌ AWS CLI is not installed.${NC}"
    echo "   Install: sudo apt install -y awscli"
    exit 1
fi

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker is not installed.${NC}"
    echo "   Install: curl -fsSL https://get.docker.com | sudo sh"
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}❌ Docker Compose is not installed.${NC}"
    exit 1
fi

# Get AWS account ID
echo "📋 Getting AWS account information..."
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text 2>/dev/null || echo "")

if [ -z "$AWS_ACCOUNT_ID" ]; then
    echo -e "${RED}❌ Failed to get AWS account ID. Please check your AWS credentials.${NC}"
    echo "   Run: aws configure"
    echo "   Or attach IAM role with ECR permissions to EC2 instance"
    exit 1
fi

ECR_REGISTRY="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"
API_REPOSITORY="${ECR_REPOSITORY}-api"
FRONTEND_REPOSITORY="${ECR_REPOSITORY}-frontend"
API_REPO_URI="${ECR_REGISTRY}/${API_REPOSITORY}"
FRONTEND_REPO_URI="${ECR_REGISTRY}/${FRONTEND_REPOSITORY}"

echo "✅ AWS Account ID: ${AWS_ACCOUNT_ID}"
echo "✅ ECR Registry: ${ECR_REGISTRY}"
echo "✅ API Repository: ${API_REPOSITORY}"
echo "✅ Frontend Repository: ${FRONTEND_REPOSITORY}"
echo "✅ Version Tag: ${VERSION_TAG}"
echo "✅ Docker Compose profiles: ${COMPOSE_PROFILES}"
echo ""

# Check if app directory exists
if [ ! -d "$APP_DIR" ]; then
    echo -e "${YELLOW}⚠️  App directory doesn't exist. Creating...${NC}"
    mkdir -p "$APP_DIR"
    chown -R $USER:$USER "$APP_DIR" 2>/dev/null || true
fi

cd "$APP_DIR"

# Ensure deploy directory exists (for docker-compose.ecr.yml)
if [ ! -d "deploy" ]; then
    echo -e "${YELLOW}⚠️  Deploy directory doesn't exist. Creating minimal structure...${NC}"
    mkdir -p deploy
    # Try to find docker-compose.ecr.yml in current directory
    if [ -f "docker-compose.ecr.yml" ]; then
        echo "✅ Found docker-compose.ecr.yml in current directory"
    else
        echo -e "${RED}❌ docker-compose.ecr.yml not found.${NC}"
        echo "   Please ensure docker-compose.ecr.yml is in the current directory or deploy/"
        echo "   You can download it from your repository or use the deployment package."
        exit 1
    fi
fi

# Check for .env file
if [ ! -f ".env" ]; then
    echo -e "${YELLOW}⚠️  No .env file found.${NC}"
    if [ -f "deploy/env.production.template" ]; then
        echo "   Creating from template..."
        cp deploy/env.production.template .env
        echo -e "${YELLOW}   Please edit .env with your configuration before continuing${NC}"
        echo "   Press Enter to continue or Ctrl+C to abort..."
        read
    elif [ -f "env.production.template" ]; then
        echo "   Creating from template in current directory..."
        cp env.production.template .env
        echo -e "${YELLOW}   Please edit .env with your configuration before continuing${NC}"
        echo "   Press Enter to continue or Ctrl+C to abort..."
        read
    else
        echo -e "${RED}❌ No .env file and no template found.${NC}"
        echo "   Please create .env file manually with required configuration."
        exit 1
    fi
fi

# Login to ECR
echo "🔐 Logging in to ECR..."
aws ecr get-login-password --region "${AWS_REGION}" | docker login --username AWS --password-stdin "${ECR_REGISTRY}"
echo "✅ Logged in to ECR"
echo ""

# Pull images
echo "📥 Pulling images from ECR..."
API_IMAGE="${API_REPO_URI}:${VERSION_TAG}"
FRONTEND_IMAGE="${FRONTEND_REPO_URI}:${VERSION_TAG}"

docker pull "${API_IMAGE}" || {
    echo -e "${RED}❌ Failed to pull API image. Check if image exists:${NC}"
    echo "   ${API_IMAGE}"
    exit 1
}
echo "✅ API image pulled"

docker pull "${FRONTEND_IMAGE}" || {
    echo -e "${YELLOW}⚠️  Failed to pull Frontend image (optional). Continuing...${NC}"
}
echo "✅ Frontend image pulled (if available)"
echo ""

# Tag images for docker-compose
echo "🏷️  Tagging images for local use..."
if docker image inspect "${API_IMAGE}" >/dev/null 2>&1; then
    docker tag "${API_IMAGE}" "${API_REPOSITORY}:${VERSION_TAG}" || true
    docker tag "${API_IMAGE}" "${API_REPOSITORY}:latest" || true
else
    echo "⚠️  API image not available locally; skipping tag"
fi

if docker image inspect "${FRONTEND_IMAGE}" >/dev/null 2>&1; then
    docker tag "${FRONTEND_IMAGE}" "${FRONTEND_REPOSITORY}:${VERSION_TAG}" || true
    docker tag "${FRONTEND_IMAGE}" "${FRONTEND_REPOSITORY}:latest" || true
else
    echo "⚠️  Frontend image not available locally; skipping tag"
fi
echo "✅ Images tagged"
echo ""

# Ensure docker-compose.ecr.yml exists
if [ ! -f "docker-compose.ecr.yml" ]; then
    echo "📋 Looking for docker-compose.ecr.yml..."
    if [ -f "deploy/docker-compose.ecr.yml" ]; then
        echo "   Copying from deploy directory..."
        cp deploy/docker-compose.ecr.yml .
    else
        echo -e "${RED}❌ docker-compose.ecr.yml not found.${NC}"
        echo ""
        echo "   The docker-compose.ecr.yml file is required for deployment."
        echo "   It should be in the current directory or deploy/ directory."
        echo ""
        echo "   You can:"
        echo "   1. Download it from your repository"
        echo "   2. Use the deployment package: ./deploy/prepare-ec2-deployment.sh"
        echo "   3. Create it manually based on deploy/docker-compose.ecr.yml"
        exit 1
    fi
fi

# Update docker-compose.ecr.yml with image tags
echo "📝 Updating docker-compose.ecr.yml with image tags..."
# Use local tags that we created above
sed -i.bak "s|image:.*-api:.*|image: ${API_REPOSITORY}:${VERSION_TAG}|g" docker-compose.ecr.yml
sed -i.bak "s|image:.*-frontend:.*|image: ${FRONTEND_REPOSITORY}:${VERSION_TAG}|g" docker-compose.ecr.yml
rm -f docker-compose.ecr.yml.bak
echo "✅ docker-compose.ecr.yml updated"
echo ""

# Stop existing containers
echo "🛑 Stopping existing containers..."
COMPOSE_PROFILES="$COMPOSE_PROFILES" docker-compose -f docker-compose.ecr.yml down 2>/dev/null || true
echo "✅ Containers stopped"
echo ""

# Start containers
echo "🚀 Starting containers..."
COMPOSE_PROFILES="$COMPOSE_PROFILES" docker-compose -f docker-compose.ecr.yml up -d
echo "✅ Containers started"
echo ""

# Wait for API to be healthy
echo "⏳ Waiting for API to be healthy..."
MAX_ATTEMPTS=30
ATTEMPT=0
while [ $ATTEMPT -lt $MAX_ATTEMPTS ]; do
    if curl -f http://localhost:3001/api/health &> /dev/null; then
        echo "✅ API is healthy"
        break
    fi
    ATTEMPT=$((ATTEMPT + 1))
    echo "   Attempt $ATTEMPT/$MAX_ATTEMPTS..."
    sleep 2
done

if [ $ATTEMPT -eq $MAX_ATTEMPTS ]; then
    echo -e "${YELLOW}⚠️  API health check timeout. Check logs:${NC}"
    echo "   docker-compose -f docker-compose.ecr.yml logs api"
fi

# Show status
echo ""
echo "📊 Container status:"
COMPOSE_PROFILES="$COMPOSE_PROFILES" docker-compose -f docker-compose.ecr.yml ps

echo ""
echo -e "${GREEN}✅ Deployment completed!${NC}"
echo ""
echo "📋 Useful commands (respect profiles):"
echo "   View logs:    COMPOSE_PROFILES=${COMPOSE_PROFILES} docker-compose -f docker-compose.ecr.yml logs -f"
echo "   Stop:         COMPOSE_PROFILES=${COMPOSE_PROFILES} docker-compose -f docker-compose.ecr.yml down"
echo "   Restart:      COMPOSE_PROFILES=${COMPOSE_PROFILES} docker-compose -f docker-compose.ecr.yml restart"
echo "   Status:       COMPOSE_PROFILES=${COMPOSE_PROFILES} docker-compose -f docker-compose.ecr.yml ps"
echo ""
echo "🌐 API Health: http://localhost:3001/api/health"


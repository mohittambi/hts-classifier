#!/bin/bash

# Build and Push Docker Images to AWS ECR
# Usage: ./deploy/build-and-push-ecr.sh [version-tag]
# Example: ./deploy/build-and-push-ecr.sh v1.0.0

set -e

# Configuration
AWS_REGION="${AWS_REGION:-ap-south-1}"
ECR_REPOSITORY="${ECR_REPOSITORY:-hts-classifier}"
VERSION_TAG="${1:-latest}"
TIMESTAMP=$(date +%Y%m%d-%H%M%S)

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}🚀 Building and pushing Docker images to ECR${NC}"
echo ""

# Check if AWS CLI is installed
if ! command -v aws &> /dev/null; then
    echo -e "${RED}❌ AWS CLI is not installed. Please install it first.${NC}"
    echo "   Install: https://aws.amazon.com/cli/"
    exit 1
fi

# Check if Docker is running
if ! docker info &> /dev/null; then
    echo -e "${RED}❌ Docker is not running. Please start Docker first.${NC}"
    exit 1
fi

# Get AWS account ID
echo "📋 Getting AWS account information..."
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text 2>/dev/null || echo "")

if [ -z "$AWS_ACCOUNT_ID" ]; then
    echo -e "${RED}❌ Failed to get AWS account ID. Please check your AWS credentials.${NC}"
    echo "   Run: aws configure"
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
echo ""

# Create ECR repositories if they don't exist
echo "📦 Checking ECR repositories..."

# Create API repository
if ! aws ecr describe-repositories --repository-names "${API_REPOSITORY}" --region "${AWS_REGION}" &> /dev/null; then
    echo "   Creating API repository: ${API_REPOSITORY}..."
    aws ecr create-repository \
        --repository-name "${API_REPOSITORY}" \
        --region "${AWS_REGION}" \
        --image-scanning-configuration scanOnPush=true \
        --encryption-configuration encryptionType=AES256
    echo "✅ API repository created"
else
    echo "✅ API repository exists"
fi

# Create Frontend repository
if ! aws ecr describe-repositories --repository-names "${FRONTEND_REPOSITORY}" --region "${AWS_REGION}" &> /dev/null; then
    echo "   Creating Frontend repository: ${FRONTEND_REPOSITORY}..."
    aws ecr create-repository \
        --repository-name "${FRONTEND_REPOSITORY}" \
        --region "${AWS_REGION}" \
        --image-scanning-configuration scanOnPush=true \
        --encryption-configuration encryptionType=AES256
    echo "✅ Frontend repository created"
else
    echo "✅ Frontend repository exists"
fi

# Login to ECR
echo ""
echo "🔐 Logging in to ECR..."
aws ecr get-login-password --region "${AWS_REGION}" | docker login --username AWS --password-stdin "${ECR_REGISTRY}"
echo "✅ Logged in to ECR"
echo ""

# Build and push API image
echo "🔨 Building API image..."
API_IMAGE_TAG="${API_REPO_URI}:${VERSION_TAG}"
API_IMAGE_LATEST="${API_REPO_URI}:latest"
API_IMAGE_TIMESTAMP="${API_REPO_URI}:${TIMESTAMP}"

docker build -t "${API_IMAGE_TAG}" -t "${API_IMAGE_LATEST}" -t "${API_IMAGE_TIMESTAMP}" -f Dockerfile .
echo "✅ API image built"

echo "📤 Pushing API image..."
docker push "${API_IMAGE_TAG}"
docker push "${API_IMAGE_LATEST}"
docker push "${API_IMAGE_TIMESTAMP}"
echo "✅ API image pushed: ${API_IMAGE_TAG}"
echo ""

# Build and push Frontend image
echo "🔨 Building Frontend image..."
FRONTEND_IMAGE_TAG="${FRONTEND_REPO_URI}:${VERSION_TAG}"
FRONTEND_IMAGE_LATEST="${FRONTEND_REPO_URI}:latest"
FRONTEND_IMAGE_TIMESTAMP="${FRONTEND_REPO_URI}:${TIMESTAMP}"

docker build -t "${FRONTEND_IMAGE_TAG}" -t "${FRONTEND_IMAGE_LATEST}" -t "${FRONTEND_IMAGE_TIMESTAMP}" -f Dockerfile.frontend .
echo "✅ Frontend image built"

echo "📤 Pushing Frontend image..."
docker push "${FRONTEND_IMAGE_TAG}"
docker push "${FRONTEND_IMAGE_LATEST}"
docker push "${FRONTEND_IMAGE_TIMESTAMP}"
echo "✅ Frontend image pushed: ${FRONTEND_IMAGE_TAG}"
echo ""

# Summary
echo ""
echo -e "${GREEN}✅ All images pushed successfully!${NC}"
echo ""
echo "📋 Image Tags:"
echo "   API:      ${API_IMAGE_TAG}"
echo "   API:      ${API_IMAGE_LATEST}"
echo "   Frontend: ${FRONTEND_IMAGE_TAG}"
echo "   Frontend: ${FRONTEND_IMAGE_LATEST}"
echo ""
echo "📝 To deploy on EC2, run:"
echo "   ./deploy/deploy-from-ecr.sh ${VERSION_TAG}"
echo ""
echo "📝 Or set these environment variables on EC2:"
echo "   export ECR_REGISTRY=${ECR_REGISTRY}"
echo "   export ECR_REPOSITORY=${ECR_REPOSITORY}"
echo "   export IMAGE_TAG=${VERSION_TAG}"
echo ""
echo "📋 Image URIs:"
echo "   API:      ${API_REPO_URI}:${VERSION_TAG}"
echo "   Frontend: ${FRONTEND_REPO_URI}:${VERSION_TAG}"


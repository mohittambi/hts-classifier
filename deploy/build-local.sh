#!/bin/bash

# Build and test Docker images locally (for reference/testing)
# Usage: ./deploy/build-local.sh

set -e

echo "🔨 Building Docker images locally..."

# Build API image
echo "📦 Building API image..."
docker build -t hts-classifier-api:local -f Dockerfile .
echo "✅ API image built: hts-classifier-api:local"

# Build Frontend image
echo "📦 Building Frontend image..."
docker build -t hts-classifier-frontend:local -f Dockerfile.frontend .
echo "✅ Frontend image built: hts-classifier-frontend:local"

echo ""
echo "✅ All images built successfully!"
echo ""
echo "📋 Test locally with:"
echo "   docker-compose -f docker-compose.prod.yml up"
echo ""
echo "📋 Or test individual images:"
echo "   docker run -p 3001:3001 -e DB_HOST=host.docker.internal hts-classifier-api:local"
echo "   docker run -p 3000:80 hts-classifier-frontend:local"
echo ""
echo "📋 To push to ECR after testing:"
echo "   ./deploy/build-and-push-ecr.sh v1.0.0"


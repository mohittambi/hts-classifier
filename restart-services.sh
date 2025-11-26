#!/bin/bash
# Script to restart both frontend and backend services

set -e

echo "🔄 Restarting HTS Services..."
echo ""

# Kill existing processes
echo "🛑 Stopping existing services..."
pkill -f "tsx watch src/api/server.ts" || true
pkill -f "vite" || true
pkill -f "node.*server.js" || true
sleep 2

# Build TypeScript
echo "🔨 Building TypeScript..."
npm run build

# Start backend in background
echo "🚀 Starting backend API server..."
npm run api:dev > backend.log 2>&1 &
BACKEND_PID=$!
echo "   Backend PID: $BACKEND_PID"
echo "   Logs: tail -f backend.log"

# Wait a moment for backend to start
sleep 3

# Start frontend in background
echo "🚀 Starting frontend dev server..."
npm run frontend > frontend.log 2>&1 &
FRONTEND_PID=$!
echo "   Frontend PID: $FRONTEND_PID"
echo "   Logs: tail -f frontend.log"

echo ""
echo "✅ Services started!"
echo ""
echo "📋 Service URLs:"
echo "   Backend API:  http://localhost:3001"
echo "   Frontend:     http://localhost:3000"
echo ""
echo "📝 To view logs:"
echo "   Backend:  tail -f backend.log"
echo "   Frontend: tail -f frontend.log"
echo ""
echo "🛑 To stop services:"
echo "   kill $BACKEND_PID $FRONTEND_PID"
echo "   OR: pkill -f 'tsx watch' && pkill -f 'vite'"


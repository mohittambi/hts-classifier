# Quick Start Guide

## Starting the Full Stack Application

You need to run **two servers** simultaneously:

### Terminal 1: API Server

```bash
# From the project root directory
npm run api:dev
```

This starts the Express API server on `http://localhost:3001`

**Note**: Make sure you have:
1. Created `.env` file with database credentials (see DATABASE_SETUP.md)
2. PostgreSQL is running
3. Database is populated with data (run `npm start` first if needed)

### Terminal 2: Frontend Server

```bash
# From the project root directory
npm run frontend
```

Or from the frontend directory:
```bash
cd frontend
npm run dev
```

This starts the React frontend on `http://localhost:3000`

## First Time Setup

### 1. Install Dependencies

```bash
# Main project
npm install

# Frontend
cd frontend
npm install
cd ..
```

### 2. Configure Database

```bash
# Copy example env file
cp .env.example .env

# Edit .env with your PostgreSQL credentials
# DB_HOST=localhost
# DB_PORT=5432
# DB_NAME=hts
# DB_USER=postgres
# DB_PASSWORD=your_password
```

### 3. Create and Populate Database

```bash
# Create database
createdb -U postgres hts

# Populate with HTS data
npm start
```

### 4. Start Both Servers

**Terminal 1** (API):
```bash
npm run api:dev
```

**Terminal 2** (Frontend):
```bash
npm run frontend
```

### 5. Open Browser

Navigate to: http://localhost:3000

## Troubleshooting

### Error: ECONNREFUSED on port 3001

**Problem**: API server is not running

**Solution**: 
1. Start the API server: `npm run api:dev`
2. Check it's running: `curl http://localhost:3001/api/health`

### Error: Database not configured

**Problem**: Database environment variables not set

**Solution**:
1. Create `.env` file: `cp .env.example .env`
2. Edit `.env` with your database credentials
3. Restart API server

### Error: Cannot connect to database

**Problem**: PostgreSQL not running or wrong credentials

**Solution**:
1. Check PostgreSQL is running: `pg_isready`
2. Verify credentials in `.env`
3. Test connection: `psql -U postgres -d hts`

### Frontend shows "Loading..." forever

**Problem**: API server not responding

**Solution**:
1. Check API server is running
2. Check browser console for errors
3. Verify API health: `curl http://localhost:3001/api/health`

## Development Workflow

1. **Make changes to backend**: API server auto-reloads (tsx watch)
2. **Make changes to frontend**: Vite auto-reloads
3. **Database changes**: Restart API server after schema changes

## Production Build

```bash
# Build backend
npm run build

# Build frontend
npm run frontend:build

# Start API server
npm run api
```


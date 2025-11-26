# Frontend Setup Guide

## Quick Start

1. **Install frontend dependencies**:
   ```bash
   cd frontend
   npm install
   ```

2. **Start the API server** (in the main project directory):
   ```bash
   npm run api:dev
   ```

3. **Start the frontend** (in a new terminal):
   ```bash
   npm run frontend
   ```

4. **Open your browser**:
   - Frontend: http://localhost:3000
   - API: http://localhost:3001

## Features Overview

### HTS Search Page
- Search by HTS code or description
- Filter by chapter
- View all rate information
- See FTA countries for each record
- Click rows for detailed view

### FTA Data Page
- View all records with FTA benefits
- Filter by specific FTA country
- See country statistics
- Understand which countries have FTA benefits for each product

## Configuration

The frontend is configured to proxy API requests to `http://localhost:3001` by default. To change this, set the `VITE_API_URL` environment variable in `frontend/.env`:

```env
VITE_API_URL=http://your-api-server:3001
```

## Troubleshooting

### API Connection Issues

If you see "Database not configured" errors:
1. Make sure PostgreSQL is running
2. Check your `.env` file has database credentials
3. Verify the database has data (run `npm start` to populate)

### Frontend Not Loading

1. Check that the API server is running on port 3001
2. Check browser console for errors
3. Verify CORS is enabled in the API server

### No Data Showing

1. Ensure the database has been populated with HTS data
2. Check the API health endpoint: http://localhost:3001/api/health
3. Verify database connection in API logs


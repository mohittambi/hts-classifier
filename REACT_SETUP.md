# React Frontend Setup Guide

## Overview

A complete React presentation layer has been created for searching and filtering HTS data, with special focus on FTA (Free Trade Agreement) data and country mapping.

## Features

✅ **HTS Search Page**
- Search by HTS code or description
- Filter by chapter
- View all rate information (General, Special, Column 2)
- See FTA countries for each record
- Click rows for detailed view

✅ **FTA Data Page**
- View all records with Free Trade Agreement benefits
- Filter by specific FTA country
- Country statistics sidebar
- Country code to name mapping
- Visual country badges

## Quick Start

### 1. Install Frontend Dependencies

```bash
cd frontend
npm install
```

### 2. Start the API Server

In the main project directory:

```bash
# Make sure database is configured in .env
npm run api:dev
```

The API will run on `http://localhost:3001`

### 3. Start the Frontend

In a new terminal:

```bash
npm run frontend
```

Or from the frontend directory:

```bash
cd frontend
npm run dev
```

The frontend will run on `http://localhost:3000`

## Project Structure

```
frontend/
├── src/
│   ├── components/          # Reusable components
│   │   ├── SearchBar.tsx    # Search input component
│   │   ├── HTSTable.tsx     # Data table with FTA country display
│   │   └── FilterPanel.tsx  # Chapter and country filters
│   ├── pages/               # Page components
│   │   ├── HTSSearch.tsx    # Main search page
│   │   └── FTAData.tsx      # FTA data page with statistics
│   ├── utils/
│   │   ├── api.ts           # API client
│   │   └── countryMapping.ts # Country code mapping
│   ├── types/               # TypeScript types
│   ├── App.tsx              # Main app with navigation
│   └── main.tsx             # Entry point
├── public/                  # Static assets
└── package.json
```

## API Endpoints

The frontend communicates with these API endpoints:

- `GET /api/hts/search` - Search HTS records
- `GET /api/hts/:htsCode` - Get specific record
- `GET /api/hts/chapter/:chapter` - Get records by chapter
- `GET /api/fta` - Get FTA data (with optional country filter)
- `GET /api/stats` - Get statistics
- `GET /api/health` - Health check

## Country Code Mapping

The system automatically maps USITC country codes to country names:

- **A, AU**: Australia
- **BH**: Bahrain
- **CL**: Chile
- **CO**: Colombia
- **D**: Germany
- **E**: Spain
- **IL**: Israel
- **JO**: Jordan
- **KR**: South Korea
- **MA**: Morocco
- **OM**: Oman
- **P, PE**: Peru
- **PA**: Panama
- **S, SG**: Singapore

Country codes are extracted from the "Column 1 Special" rate field, which contains FTA information like: `Free (A,AU,BH,CL,CO,D,E,IL,JO,KR,MA,OM,P,PA,PE,S,SG)`

## Usage Examples

### Search for HTS Code

1. Go to "HTS Search" tab
2. Type HTS code (e.g., "7601") in search bar
3. Results show matching records with FTA countries

### Filter by Chapter

1. Select a chapter from the sidebar filter
2. Results automatically update

### View FTA Data

1. Go to "FTA Data" tab
2. See all records with FTA benefits
3. Filter by specific country from dropdown
4. View country statistics in sidebar

### View Country Statistics

1. Go to "FTA Data" tab
2. Check the sidebar for country statistics
3. See how many records have FTA benefits for each country

## Configuration

### API URL

By default, the frontend proxies API requests to `http://localhost:3001`. To change this, create `frontend/.env`:

```env
VITE_API_URL=http://your-api-server:3001
```

## Building for Production

```bash
cd frontend
npm run build
```

The built files will be in `frontend/dist/` and can be served by any static file server.

## Troubleshooting

### "Database not configured" Error

1. Make sure PostgreSQL is running
2. Check `.env` file has database credentials:
   ```env
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=hts
   DB_USER=postgres
   DB_PASSWORD=your_password
   ```
3. Ensure database has data (run `npm start` to populate)

### Frontend Not Loading

1. Check API server is running: `http://localhost:3001/api/health`
2. Check browser console for errors
3. Verify CORS is enabled (it is by default)

### No Data Showing

1. Verify database has HTS data
2. Check API health endpoint
3. Look at API server logs for errors

## Next Steps

- Add pagination for large result sets
- Add export functionality (CSV, Excel)
- Add advanced filtering options
- Add data visualization charts
- Add bookmarking/favorites feature


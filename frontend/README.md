# HTS Frontend

React-based presentation layer for searching and filtering HTS (Harmonized Tariff Schedule) data.

## Features

- **HTS Search**: Search and filter HTS records by code, description, chapter, and heading
- **FTA Data**: View all Free Trade Agreement data with country mapping
- **Country Statistics**: See statistics for each FTA country
- **Real-time Filtering**: Filter by chapter and FTA country
- **Responsive Design**: Works on desktop and mobile devices

## Prerequisites

- Node.js 18+
- PostgreSQL database with HTS data (see main README for setup)

## Installation

```bash
cd frontend
npm install
```

## Development

Start the development server:

```bash
npm run dev
```

The frontend will run on `http://localhost:3000`

**Note**: Make sure the API server is running on `http://localhost:3001` (see main project README).

## Build

Build for production:

```bash
npm run build
```

The built files will be in the `dist/` directory.

## Project Structure

```
frontend/
├── src/
│   ├── components/      # Reusable React components
│   │   ├── SearchBar.tsx
│   │   ├── HTSTable.tsx
│   │   └── FilterPanel.tsx
│   ├── pages/          # Page components
│   │   ├── HTSSearch.tsx
│   │   └── FTAData.tsx
│   ├── utils/          # Utility functions
│   │   ├── api.ts
│   │   └── countryMapping.ts
│   ├── types/          # TypeScript types
│   │   └── index.ts
│   ├── App.tsx         # Main app component
│   ├── App.css         # Styles
│   └── main.tsx        # Entry point
├── public/             # Static assets
├── index.html
├── vite.config.ts
└── package.json
```

## Usage

### HTS Search Tab

1. Use the search bar to search by HTS code or description
2. Filter by chapter using the sidebar
3. Click on any row to see detailed information
4. View FTA countries in the "FTA Countries" column

### FTA Data Tab

1. View all records with Free Trade Agreement benefits
2. Filter by specific FTA country
3. See country statistics in the sidebar
4. View which countries have FTA benefits for each HTS code

## API Integration

The frontend communicates with the API server running on port 3001. The API endpoints are:

- `GET /api/hts/search` - Search HTS records
- `GET /api/hts/:htsCode` - Get record by HTS code
- `GET /api/hts/chapter/:chapter` - Get records by chapter
- `GET /api/fta` - Get FTA data
- `GET /api/stats` - Get statistics
- `GET /api/health` - Health check

## Country Code Mapping

The frontend includes a mapping of USITC country codes to country names:

- A, AU: Australia
- BH: Bahrain
- CL: Chile
- CO: Colombia
- D: Germany
- E: Spain
- IL: Israel
- JO: Jordan
- KR: South Korea
- MA: Morocco
- OM: Oman
- P, PE: Peru
- PA: Panama
- S, SG: Singapore

Country codes are extracted from the "Column 1 Special" rate field, which contains FTA information in the format: `Free (A,AU,BH,...)`


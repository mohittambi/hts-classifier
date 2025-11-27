# HTS Data Processor

A TypeScript application that downloads Harmonized Tariff Schedule (HTS) data from the USITC and exports it by chapter to CSV files.

## Features

- Downloads HTS data from USITC (configurable year and revision)
- **Auto-detection**: Automatically finds the latest available HTS revision
- **Flexible Configuration**: Configure via environment variables or code
- **Easy Refresh**: Simple commands to refresh data as needed
- **Database Support**: Optional PostgreSQL storage with swappable database layer
- Processes and extracts required fields:
  - HTS Code
  - Article Description
  - Heading (4-digit)
  - Unit of Quantity
  - Rate for Category
  - Column 1 General (General Rate of Duty)
  - Column 1 Special (Special Rate of Duty)
  - Column 2 (Column 2 Rate of Duty)
- Groups data by chapter (first 2 digits of HTS code)
- Exports separate CSV files for each chapter
- **Optional**: Saves to PostgreSQL database when configured
- Built-in **Tariff Calculator** to estimate duty impact using Column 1/Column 2 rates (UI + API)

## Project Structure

```
HTS/
├── src/
│   ├── config/
│   │   └── index.ts          # Configuration management
│   ├── db/
│   │   ├── interfaces.ts     # Database abstraction interfaces
│   │   ├── factory.ts        # Database factory
│   │   ├── index.ts          # Database exports
│   │   └── postgres/
│   │       ├── connection.ts # PostgreSQL connection
│   │       └── repository.ts # PostgreSQL repository
│   ├── types/
│   │   └── index.ts          # TypeScript type definitions
│   ├── utils/
│   │   ├── constants.ts     # Constants and configuration
│   │   ├── dataSource.ts    # Data source utilities (auto-detection, etc.)
│   │   ├── htsUtils.ts       # HTS code utility functions
│   │   ├── recordProcessor.ts # Record processing logic
│   │   └── csvExporter.ts    # CSV export utilities
│   ├── index.ts              # Main entry point
│   └── cli.ts                # CLI utility for data management
├── database/
│   ├── schema.sql            # Database schema SQL
│   └── README.md            # Database documentation
├── dist/                     # Compiled JavaScript output
├── chapters/                 # Generated CSV files (gitignored)
├── tsconfig.json             # TypeScript configuration
├── .env.example              # Environment variables example
├── package.json
└── README.md
```

## Prerequisites

- Node.js 18+ 
- npm or yarn

**OR**

- Docker and Docker Compose (for containerized deployment)

## Installation

```bash
npm install
```

## Usage

### Build the project

```bash
npm run build
```

### Run the application

```bash
npm start
```

Or build and run in one command:

```bash
npm run dev
```

### Refresh Data

Refresh all chapter CSV files with the latest data:

```bash
npm run refresh
```

### CLI Commands

The project includes a CLI tool for managing HTS data:

```bash
# List available revisions for a year
npm run cli list [year]

# Find the latest available revision
npm run cli latest [year]

# Refresh all chapter CSV files
npm run cli refresh

# Show help
npm run cli help
```

### Configuration

Configure the data source using environment variables:

```bash
# Specify year and revision
HTS_YEAR=2025 HTS_REVISION=22 npm start

# Use a custom CSV URL
HTS_CSV_URL=https://example.com/custom-hts-data.csv npm start

# Auto-detect latest revision
HTS_AUTO_DETECT=true npm start
```

Create a `.env` file (see `.env.example`) for persistent configuration:

```bash
cp .env.example .env
# Edit .env with your preferences
```

### Database Storage (Optional)

The application can automatically save data to PostgreSQL when configured:

1. **Set up PostgreSQL database**:
   ```bash
   createdb hts
   ```

2. **Configure database in `.env`**:
   ```env
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=hts
   DB_USER=postgres
   DB_PASSWORD=your_password
   ```

3. **Run the application**:
   ```bash
   npm start
   ```

The application will:
- Automatically create the database schema
- Insert all HTS records
- Update existing records (upsert behavior)

**Database Options**:
- `DB_CLEAR_ON_REFRESH=true` - Clear all data before inserting (default: false)
- See `database/README.md` for detailed database documentation

### Gemini Trade Data API (Experimental)

The API server can call Gemini to fetch indicative HTS and trade data for a manufacturer part number.

1. **Configure Gemini credentials in `.env`:**

   ```env
   GEMINI_API_KEY=your_google_ai_studio_api_key
   # Optional: Override the default model (gemini-2.5-flash)
   # GEMINI_MODEL_ID=gemini-2.0-flash-thinking
   ```

2. **Start the API server:**

   ```bash
   npm run api:dev
   ```

3. **Call the endpoint:**

   ```http
   POST /api/gemini/trade-data
   Content-Type: application/json

   {
     "manufacturer": "Texas Instruments",
     "mpn": "SN74HC595N"
   }
   ```

   The response includes the Gemini-generated JSON payload with the requested trade data fields. Errors are surfaced if the API key is missing, the Gemini call fails, or the response cannot be parsed.

4. **Usage logging:**

   - Every Gemini call appends a row to `logs/gemini_usage_stats.csv` containing timestamp, manufacturer, part number, token counts, duration, and status.
   - The log also captures any `sources` field that the Gemini response returns (if provided).
   - Override the log destination with `GEMINI_USAGE_LOG=/custom/path.csv` if desired.

5. **Classify by long description (new):**

   ```http
   POST /api/gemini/hts-from-description
   Content-Type: application/json

   {
     "partDescription": "Shielded twisted pair cable assembly ...",
     "mpn": "ABC-12345",
     "manufacturer": "Optional name"
   }
   ```

   `partDescription` (≥10 chars) is required; `mpn` and `manufacturer` are optional. The response always echoes `mpn` (or `NOT PROVIDED`) along with `hts_code_indicative`, `tariff_percentage_indicative`, `country_of_origin_inferred`, `reasoning_summary`, and `sources`.

### Tariff Calculator API + UI

- **Endpoint:** `POST /api/calculator/tariff`
- **Body:**
  ```json
  {
    "htsCode": "8544.42.9090",
    "declaredValue": 10000,
    "country": "CN",
    "applyReciprocal": false
  }
  ```
- **Response:** Breakdown of Column 1/Column 2 components, percentages, and dollar amounts (USD). Includes `generalRate`, `specialRate`, `column2Rate`, `breakdown[]`, `totalDutyAmount`, and explanatory notes.
- **Frontend:** The “Tariff Calculator” tab in the HTS Data Portal uses this endpoint. Enter HTS code, declared value, and optionally country/reciprocal toggle to get a duty estimate similar to Flexport’s tariff simulator.

### Type checking

```bash
npm run type-check
```

### Clean build artifacts

```bash
npm run clean
```

## Output

The application generates CSV files in the `chapters/` directory:
- `chapter_01.csv` - Chapter 1 data
- `chapter_02.csv` - Chapter 2 data
- ... and so on for all 98 chapters

Each CSV file contains the following columns:
- HTS Code
- Article Description
- Heading
- Unit of Qty
- Rate for Category
- Column 1 General (General Rate of Duty)
- Column 1 Special (Special Rate of Duty)
- Column 2 (Column 2 Rate of Duty)

## Development

The project uses TypeScript with strict type checking. Key features:

- **Type Safety**: Full TypeScript types for all data structures
- **Modular Design**: Separated concerns (types, utilities, processing, export)
- **Error Handling**: Comprehensive error handling with proper types
- **ES Modules**: Uses ES2022 modules

## Data Sources

### Primary Source: USITC

The project downloads HTS data from the United States International Trade Commission (USITC):

- **Base URL Pattern**: `https://www.usitc.gov/sites/default/files/tata/hts/hts_{YEAR}_revision_{REVISION}_csv.csv`
- **Default**: 2025 Revision 21
- **Auto-detection**: Can automatically find the latest available revision

### Configuration Options

1. **Environment Variables** (recommended):
   - `HTS_YEAR` - Year (e.g., 2025)
   - `HTS_REVISION` - Revision number (e.g., 21)
   - `HTS_CSV_URL` - Direct URL (overrides year/revision)
   - `HTS_AUTO_DETECT` - Set to 'true' to auto-detect latest

2. **Programmatic Configuration**:
   - Modify `src/config/index.ts` for custom configuration
   - Use `getDefaultConfig()` and `getDataSourceUrl()` functions

### Docker Deployment

The project includes Docker support for easy deployment:

#### Quick Start with Docker Compose

1. **Create `.env` file** (copy from `.env.example`):
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

2. **Configure database connection**:
   
   **For local PostgreSQL** (recommended):
   ```env
   DB_HOST=host.docker.internal  # Mac/Windows
   # OR
   DB_HOST=172.17.0.1  # Linux
   DB_PORT=5432
   DB_NAME=hts
   DB_USER=your_username
   DB_PASSWORD=your_password
   ```

3. **Start API service** (connects to local database):
   ```bash
   docker-compose up -d api
   ```
   
   **OR** use containerized database:
   ```bash
   docker-compose --profile with-db up -d
   ```

4. **View logs**:
   ```bash
   docker-compose logs -f api
   ```

5. **Stop services**:
   ```bash
   docker-compose down
   ```

#### Docker Compose Services

- **`postgres`**: PostgreSQL 16 database
- **`api`**: HTS API server (port 3001)

#### Environment Variables

All environment variables from `.env` are passed to containers. Key variables:
- `DB_*`: Database configuration
- `API_PORT`: API server port (default: 3001)
- `GEMINI_API_KEY`: Gemini API key (optional)
- `HTS_*`: HTS data source configuration

#### Volumes

- `postgres_data`: Persistent PostgreSQL data
- `./logs`: Gemini usage logs (mounted from host)
- `./chapters`: CSV export files (mounted from host)

#### Building Images

```bash
# Build API server image
docker build -t hts-api:latest .

# Build frontend image (optional)
docker build -f Dockerfile.frontend -t hts-frontend:latest .
```

#### Running Individual Containers

```bash
# Run API server only (requires external PostgreSQL)
docker run -d \
  --name hts-api \
  -p 3001:3001 \
  -e DB_HOST=your-postgres-host \
  -e DB_USER=postgres \
  -e DB_PASSWORD=password \
  -e DB_NAME=hts \
  -v $(pwd)/logs:/app/logs \
  -v $(pwd)/chapters:/app/chapters \
  hts-api:latest
```

### Refreshing Data

To refresh your CSV files with the latest data:

```bash
# Simple refresh (uses default or .env config)
npm run refresh

# Or using Docker
docker-compose exec api npm run refresh

# Refresh with specific year/revision
HTS_YEAR=2025 HTS_REVISION=22 npm run refresh

# Auto-detect and use latest revision
HTS_AUTO_DETECT=true npm run refresh
```

### Available APIs/Data Sources

Currently, the project uses:
- ✅ **USITC CSV Downloads** - Primary source (implemented)
- ⚠️ **USITC API** - Not publicly available (would require registration)
- ⚠️ **Third-party APIs** - Not currently integrated (see notes below)

**Note**: The USITC doesn't provide a public REST API. The project uses their CSV file downloads, which are updated regularly. For real-time data or additional features, you may need to:
- Register for USITC DataWeb API access
- Integrate third-party services like TariffsAPI or HTS Tariff Calculator API

## License

ISC


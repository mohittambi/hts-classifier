# HTS Data Sources Documentation

## Overview

This document describes all available data sources and APIs used in the HTS project, and how to refresh data as needed.

## Current Data Sources

### ✅ USITC CSV Downloads (Primary Source)

**Status**: ✅ Implemented and Active

**Description**: The project downloads HTS data from the United States International Trade Commission (USITC) in CSV format.

**URL Pattern**: 
```
https://www.usitc.gov/sites/default/files/tata/hts/hts_{YEAR}_revision_{REVISION}_csv.csv
```

**Example**:
- 2025 Revision 21: `https://www.usitc.gov/sites/default/files/tata/hts/hts_2025_revision_21_csv.csv`

**Features**:
- ✅ Direct CSV download (no API key required)
- ✅ Complete HTS data with all required fields
- ✅ Auto-detection of latest revision
- ✅ Configurable year and revision

**How to Use**:
```bash
# Default (2025 Revision 21)
npm start

# Specific year/revision
HTS_YEAR=2025 HTS_REVISION=22 npm start

# Auto-detect latest
HTS_AUTO_DETECT=true npm start

# Custom URL
HTS_CSV_URL=https://custom-url.csv npm start
```

## Potential Additional Data Sources

### ⚠️ USITC DataWeb API

**Status**: ⚠️ Not Currently Implemented

**Description**: USITC provides a DataWeb platform with API access, but it requires:
- Registration/account creation
- API key authentication
- Different data format (JSON/XML)

**Availability**: Requires registration at https://dataweb.usitc.gov/

**Integration**: Would require:
- API client implementation
- Authentication handling
- Data format conversion

### ⚠️ Third-Party APIs

**Status**: ⚠️ Not Currently Implemented

**Available Services**:
1. **TariffsAPI** (https://tariffsapi.com/)
   - Real-time U.S. tariff information
   - Requires API key
   - Commercial service

2. **HTS Tariff Calculator API** (https://calcharbor.com/api/docs)
   - Tariff calculation endpoints
   - Requires API key
   - Commercial service

**Integration**: Would require:
- API client libraries
- API key management
- Error handling for rate limits
- Cost considerations

## Data Refresh Methods

### Method 1: Simple Refresh Command

```bash
npm run refresh
```

This uses your default configuration (from `.env` or defaults).

### Method 2: CLI Tool

```bash
# List available revisions
npm run cli list 2025

# Find latest revision
npm run cli latest 2025

# Refresh with latest
npm run cli refresh
```

### Method 3: Environment Variables

```bash
# Refresh with specific revision
HTS_YEAR=2025 HTS_REVISION=22 npm run refresh

# Auto-detect and refresh
HTS_AUTO_DETECT=true npm run refresh

# Use custom URL
HTS_CSV_URL=https://example.com/data.csv npm run refresh
```

### Method 4: Programmatic Configuration

Edit `src/config/index.ts` to customize the default configuration:

```typescript
export function getDefaultConfig(): DataSourceConfig {
  return {
    usitc: {
      baseUrl: 'https://www.usitc.gov',
      revision: {
        year: 2025,
        revision: 22,
        url: getUSITCCSVUrl(2025, 22)
      },
      autoDetectLatest: false
    }
  };
}
```

## Data Refresh Frequency

### Recommended Refresh Schedule

- **Monthly**: USITC typically releases new revisions monthly
- **Quarterly**: Minimum recommended for most use cases
- **As Needed**: When you need the latest tariff information

### How to Check for Updates

```bash
# Check what's the latest available revision
npm run cli latest 2025

# List all available revisions
npm run cli list 2025
```

## Configuration File

Create a `.env` file for persistent configuration:

```bash
cp .env.example .env
```

Edit `.env`:
```env
HTS_YEAR=2025
HTS_REVISION=21
# HTS_AUTO_DETECT=true
# HTS_CSV_URL=https://custom-url.csv
```

## Summary

### Currently Available
- ✅ **USITC CSV Downloads** - Fully implemented with auto-detection

### Not Currently Available (But Possible)
- ⚠️ **USITC DataWeb API** - Requires registration
- ⚠️ **Third-party APIs** - Require API keys and may have costs

### Refresh Capabilities
- ✅ Simple `npm run refresh` command
- ✅ CLI tool for discovery and management
- ✅ Environment variable configuration
- ✅ Programmatic configuration
- ✅ Auto-detection of latest revisions

## Future Enhancements

Potential improvements:
1. Add support for USITC DataWeb API (if access is obtained)
2. Integrate third-party APIs for real-time data
3. Add caching mechanism to avoid unnecessary downloads
4. Add data validation and comparison tools
5. Add scheduled refresh capabilities (cron jobs)


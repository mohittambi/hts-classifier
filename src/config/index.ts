/**
 * Configuration management for HTS data sources
 */

/**
 * HTS Revision configuration
 */
export interface HTSRevisionConfig {
  year: number;
  revision: number;
  url?: string;
}

/**
 * Data source configuration
 */
export interface DataSourceConfig {
  usitc: {
    baseUrl: string;
    revision?: HTSRevisionConfig;
    autoDetectLatest?: boolean;
  };
}

/**
 * Get the USITC CSV URL for a specific revision
 * @param year - Year (e.g., 2025)
 * @param revision - Revision number (e.g., 21)
 * @returns The CSV download URL
 */
export function getUSITCCSVUrl(year: number, revision: number): string {
  return `https://www.usitc.gov/sites/default/files/tata/hts/hts_${year}_revision_${revision}_csv.csv`;
}

/**
 * Get default configuration
 */
export function getDefaultConfig(): DataSourceConfig {
  // Check for environment variables first
  const year = process.env.HTS_YEAR ? parseInt(process.env.HTS_YEAR, 10) : 2025;
  const revision = process.env.HTS_REVISION ? parseInt(process.env.HTS_REVISION, 10) : 21;
  const customUrl = process.env.HTS_CSV_URL;
  const autoDetect = process.env.HTS_AUTO_DETECT === 'true';

  return {
    usitc: {
      baseUrl: 'https://www.usitc.gov',
      revision: customUrl
        ? undefined
        : {
            year,
            revision,
            url: getUSITCCSVUrl(year, revision)
          },
      autoDetectLatest: autoDetect
    }
  };
}

/**
 * Get the CSV URL from configuration
 * @param config - Data source configuration
 * @returns The CSV URL to download
 */
export function getCSVUrl(config: DataSourceConfig = getDefaultConfig()): string {
  // If custom URL is provided via environment variable
  if (process.env.HTS_CSV_URL) {
    return process.env.HTS_CSV_URL;
  }

  // If revision is specified in config
  if (config.usitc.revision?.url) {
    return config.usitc.revision.url;
  }

  // Default fallback
  return getUSITCCSVUrl(2025, 21);
}


/**
 * Data source utilities for discovering and accessing HTS data
 */

import axios from "axios";
import { getUSITCCSVUrl, getCSVUrl, type DataSourceConfig } from '../config/index.js';

/**
 * Check if a URL is accessible
 * @param url - URL to check
 * @returns True if accessible, false otherwise
 */
export async function isUrlAccessible(url: string): Promise<boolean> {
  try {
    const response = await axios.head(url, {
      timeout: 10000,
      validateStatus: (status) => status < 500 // Accept redirects and 404s
    });
    return response.status === 200;
  } catch {
    return false;
  }
}

/**
 * Try to find the latest available HTS revision for a given year
 * @param year - Year to check (default: current year)
 * @param maxRevision - Maximum revision number to check (default: 50)
 * @returns The latest available revision number, or null if none found
 */
export async function findLatestRevision(
  year: number = new Date().getFullYear(),
  maxRevision: number = 50
): Promise<number | null> {
  console.log(`Searching for latest HTS revision for year ${year}...`);
  
  // Start from the highest revision and work backwards
  for (let revision = maxRevision; revision >= 1; revision--) {
    const url = getUSITCCSVUrl(year, revision);
    const accessible = await isUrlAccessible(url);
    
    if (accessible) {
      console.log(`Found latest revision: ${revision} for year ${year}`);
      return revision;
    }
  }

  // If current year doesn't work, try previous year
  if (year === new Date().getFullYear()) {
    console.log(`Trying previous year ${year - 1}...`);
    return findLatestRevision(year - 1, maxRevision);
  }

  console.warn(`No accessible HTS revision found for year ${year}`);
  return null;
}

/**
 * Get the data source URL, with optional auto-detection
 * @param config - Data source configuration
 * @returns The CSV URL to use
 */
export async function getDataSourceUrl(
  config: DataSourceConfig
): Promise<string> {
  // If auto-detect is enabled, try to find the latest revision
  if (config.usitc.autoDetectLatest) {
    const latestRevision = await findLatestRevision();
    if (latestRevision) {
      const year = config.usitc.revision?.year || new Date().getFullYear();
      return getUSITCCSVUrl(year, latestRevision);
    }
    console.warn('Auto-detection failed, falling back to configured URL');
  }

  // Use configured URL
  return getCSVUrl(config);
}

/**
 * List available HTS revisions for a given year
 * @param year - Year to check
 * @param maxRevision - Maximum revision to check
 * @returns Array of available revision numbers
 */
export async function listAvailableRevisions(
  year: number,
  maxRevision: number = 50
): Promise<number[]> {
  const available: number[] = [];
  
  console.log(`Checking available revisions for year ${year}...`);
  
  // Check revisions in parallel (batched)
  const batchSize = 5;
  for (let start = 1; start <= maxRevision; start += batchSize) {
    const end = Math.min(start + batchSize - 1, maxRevision);
    const checks = [];
    
    for (let revision = start; revision <= end; revision++) {
      const url = getUSITCCSVUrl(year, revision);
      checks.push(
        isUrlAccessible(url).then(accessible => ({ revision, accessible }))
      );
    }
    
    const results = await Promise.all(checks);
    for (const { revision, accessible } of results) {
      if (accessible) {
        available.push(revision);
        console.log(`  ✓ Revision ${revision} available`);
      }
    }
  }
  
  return available.sort((a, b) => b - a); // Sort descending
}


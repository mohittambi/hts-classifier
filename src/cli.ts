#!/usr/bin/env node

/**
 * CLI utility for HTS data management
 * Provides commands to list available revisions, refresh data, etc.
 */

import { findLatestRevision, listAvailableRevisions } from './utils/dataSource.js';
import { getUSITCCSVUrl } from './config/index.js';

/**
 * Display help information
 */
function showHelp(): void {
  console.log(`
HTS Data Manager CLI

Usage:
  npm run cli <command> [options]

Commands:
  list [year]              List available HTS revisions for a year (default: current year)
  latest [year]            Find the latest available revision for a year
  refresh                  Download and refresh all chapter CSV files
  help                     Show this help message

Environment Variables:
  HTS_YEAR                 Specify the year (e.g., 2025)
  HTS_REVISION             Specify the revision number (e.g., 21)
  HTS_CSV_URL              Direct URL to CSV file (overrides year/revision)
  HTS_AUTO_DETECT          Set to 'true' to auto-detect latest revision

Examples:
  npm run cli list 2025
  npm run cli latest
  npm run cli refresh
  HTS_YEAR=2025 HTS_REVISION=22 npm run cli refresh
`);
}

/**
 * List available revisions
 */
async function handleList(args: string[]): Promise<void> {
  const year = args[0] ? parseInt(args[0], 10) : new Date().getFullYear();
  
  if (isNaN(year)) {
    console.error('Error: Invalid year provided');
    process.exit(1);
  }

  const revisions = await listAvailableRevisions(year);
  
  if (revisions.length === 0) {
    console.log(`No available revisions found for year ${year}`);
  } else {
    console.log(`\nAvailable revisions for year ${year}:`);
    revisions.forEach(rev => {
      console.log(`  Revision ${rev}: ${getUSITCCSVUrl(year, rev)}`);
    });
    console.log(`\nLatest: Revision ${revisions[0]}`);
  }
}

/**
 * Find latest revision
 */
async function handleLatest(args: string[]): Promise<void> {
  const year = args[0] ? parseInt(args[0], 10) : new Date().getFullYear();
  
  if (isNaN(year)) {
    console.error('Error: Invalid year provided');
    process.exit(1);
  }

  const latest = await findLatestRevision(year);
  
  if (latest) {
    console.log(`\nLatest available revision for year ${year}: ${latest}`);
    console.log(`URL: ${getUSITCCSVUrl(year, latest)}`);
  } else {
    console.log(`\nNo accessible revision found for year ${year}`);
    process.exit(1);
  }
}

/**
 * Refresh data (re-run main process)
 */
async function handleRefresh(): Promise<void> {
  console.log('Refreshing HTS data...\n');
  // Import and run the main function
  const mainModule = await import('./index.js');
  await mainModule.main();
}

/**
 * Main CLI handler
 */
async function main(): Promise<void> {
  const command = process.argv[2];
  const args = process.argv.slice(3);

  switch (command) {
    case 'list':
      await handleList(args);
      break;
    case 'latest':
      await handleLatest(args);
      break;
    case 'refresh':
      await handleRefresh();
      break;
    case 'help':
    case '--help':
    case '-h':
      showHelp();
      break;
    default:
      if (command) {
        console.error(`Unknown command: ${command}`);
        console.log('Run "npm run cli help" for usage information');
        process.exit(1);
      } else {
        showHelp();
      }
  }
}

main().catch((error) => {
  console.error('Error:', error instanceof Error ? error.message : String(error));
  process.exit(1);
});


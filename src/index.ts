/**
 * Main entry point for HTS data processing
 * Downloads USITC HTS CSV data and exports it by chapter
 */

// Load environment variables from .env file
import dotenv from 'dotenv';
dotenv.config();

import axios from "axios";
import { parse } from "csv-parse/sync";
import type { USITCRecord, ChapterData } from './types/index.js';
import { REQUEST_TIMEOUT, CSV_CONFIG } from './utils/constants.js';
import { getDefaultConfig } from './config/index.js';
import { getDataSourceUrl } from './utils/dataSource.js';
import { extractChapter } from './utils/htsUtils.js';
import { processRecord } from './utils/recordProcessor.js';
import { exportAllChapters } from './utils/csvExporter.js';
import { createRepository, getDatabaseConfigFromEnv, type HTSRepository } from './db/index.js';

/**
 * Download and parse USITC HTS CSV data
 * @param csvUrl - Optional CSV URL (if not provided, uses config)
 * @returns Array of parsed records
 */
async function downloadAndParseCSV(csvUrl?: string): Promise<USITCRecord[]> {
  const config = getDefaultConfig();
  const url = csvUrl || await getDataSourceUrl(config);
  
  console.log('Downloading USITC HTS CSV data...');
  console.log(`Source: ${url}`);
  
  const response = await axios.get(url, {
    responseType: 'text',
    timeout: REQUEST_TIMEOUT
  });

  console.log('Parsing CSV data...');
  
  const records = parse(response.data, {
    columns: true,
    skip_empty_lines: true,
    relax_column_count: true
  }) as USITCRecord[];

  console.log(`Loaded ${records.length} records`);
  
  return records;
}

/**
 * Group records by chapter
 * @param records - Array of USITC records
 * @returns Chapter data grouped by chapter number
 */
function groupByChapter(records: USITCRecord[]): ChapterData {
  const chapters: ChapterData = {};

  for (const record of records) {
    const processedRecord = processRecord(record);
    
    if (!processedRecord) {
      continue;
    }

    const chapter = extractChapter(processedRecord.htsCode);
    
    if (!chapter) {
      continue;
    }

    if (!chapters[chapter]) {
      chapters[chapter] = [];
    }

    chapters[chapter].push(processedRecord);
  }

  return chapters;
}

/**
 * Main execution function
 */
export async function main(): Promise<void> {
  let repository: HTSRepository | null = null;

  try {
    // Download and parse CSV
    const records = await downloadAndParseCSV();

    // Group records by chapter
    const chapters = groupByChapter(records);

    // Export all chapters to CSV files
    const { totalRecords, totalChapters } = exportAllChapters(
      chapters,
      CSV_CONFIG.outputDir
    );

    console.log(
      `\n✅ Successfully exported ${totalRecords} records across ${totalChapters} chapters`
    );
    console.log(`📁 Chapter CSV files saved in: ${CSV_CONFIG.outputDir}/`);

    // Save to database if configured
    const dbConfig = getDatabaseConfigFromEnv();
    if (dbConfig) {
      console.log('\n💾 Saving to database...');
      repository = createRepository('postgresql', dbConfig);
      
      await repository.initializeSchema();
      
      // Option to clear existing data (controlled by env var)
      if (process.env.DB_CLEAR_ON_REFRESH === 'true') {
        await repository.clearAllData();
      }
      
      await repository.insertChapters(chapters);
      
      const dbCount = await repository.getCount();
      console.log(`✅ Database now contains ${dbCount} records`);
    } else {
      console.log('\n💡 Tip: Set database environment variables to save to PostgreSQL');
      console.log('   See .env.example for configuration options');
    }
  } catch (error) {
    console.error("Error processing HTS data:", error instanceof Error ? error.message : String(error));
    
    if (axios.isAxiosError(error) && error.response) {
      console.error("HTTP Status:", error.response.status);
      const responseData = typeof error.response.data === 'string' 
        ? error.response.data.substring(0, 500)
        : JSON.stringify(error.response.data).substring(0, 500);
      console.error("Response:", responseData);
    }
    
    process.exit(1);
  } finally {
    // Clean up database connection if it was created
    if (repository && 'getConnection' in repository) {
      const pgRepo = repository as unknown as { getConnection: () => { disconnect: () => Promise<void> } };
      try {
        await pgRepo.getConnection().disconnect();
      } catch (error) {
        // Ignore disconnect errors
      }
    }
  }
}

// Execute main function
main().catch((error) => {
  console.error("Unhandled error:", error);
  process.exit(1);
});


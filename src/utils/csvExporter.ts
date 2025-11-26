/**
 * CSV export utilities
 */

import { stringify } from "csv-stringify/sync";
import fs from "node:fs";
import type { HTSRecord, ChapterData } from '../types/index.js';
import { CSV_CONFIG } from './constants.js';

/**
 * Export chapter data to CSV file
 * @param chapter - Chapter number
 * @param chapterData - Array of HTS records for the chapter
 * @param outputDir - Output directory path
 */
export function exportChapterToCSV(
  chapter: string,
  chapterData: HTSRecord[],
  outputDir: string = CSV_CONFIG.outputDir
): void {
  const filename = `${outputDir}/chapter_${chapter.padStart(2, '0')}.csv`;
  
  const csvRows = chapterData.map(row => [
    row.htsCode || '',
    row.description || '',
    row.heading || '',
    row.unitOfQty || '',
    row.rateForCategory || '',
    row.column1General || '',
    row.column1Special || '',
    row.column2 || ''
  ]);

  const csvContent = stringify([CSV_CONFIG.headers, ...csvRows], {
    header: false,
    quoted: true,
    quoted_empty: false
  });

  fs.writeFileSync(filename, csvContent, 'utf8');
}

/**
 * Export all chapters to separate CSV files
 * @param chapters - Chapter data grouped by chapter number
 * @param outputDir - Output directory path
 * @returns Summary of export results
 */
export function exportAllChapters(
  chapters: ChapterData,
  outputDir: string = CSV_CONFIG.outputDir
): { totalRecords: number; totalChapters: number } {
  // Create output directory if it doesn't exist
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir);
  }

  const chapterNumbers = Object.keys(chapters).sort(
    (a, b) => parseInt(a, 10) - parseInt(b, 10)
  );

  let totalRecords = 0;

  for (const chapter of chapterNumbers) {
    const chapterData = chapters[chapter];
    exportChapterToCSV(chapter, chapterData, outputDir);
    totalRecords += chapterData.length;
    console.log(
      `Exported Chapter ${chapter}: ${chapterData.length} records -> ${outputDir}/chapter_${chapter.padStart(2, '0')}.csv`
    );
  }

  return {
    totalRecords,
    totalChapters: chapterNumbers.length
  };
}


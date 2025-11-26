/**
 * Type definitions for HTS (Harmonized Tariff Schedule) data processing
 */

/**
 * Raw record from USITC CSV file
 */
export interface USITCRecord {
  'HTS Number'?: string;
  HTS8?: string;
  HTS?: string;
  HTS_CODE?: string;
  Description?: string;
  BRIEF_DESCRIPTION?: string;
  'Article Description'?: string;
  'Unit of Quantity'?: string;
  UNIT_OF_QUANTITY?: string;
  'General Rate of Duty'?: string;
  MFN_TEXT_RATE?: string;
  RATE_OF_DUTY?: string;
  'Rate of Duty'?: string;
  'Special Rate of Duty'?: string;
  'Column 2 Rate of Duty'?: string;
  'Rate Provision Code'?: string;
  RATE_PROVISION_CODE?: string;
  RATE_CATEGORY?: string;
  [key: string]: string | undefined;
}

/**
 * Processed HTS record with all required fields
 */
export interface HTSRecord {
  htsCode: string;
  description: string;
  heading: string;
  unitOfQty: string;
  rateForCategory: string;
  column1General: string;  // General Rate of Duty (Column 1)
  column1Special: string;  // Special Rate of Duty (Column 1)
  column2: string;         // Column 2 Rate of Duty
}

/**
 * Chapter data structure
 */
export interface ChapterData {
  [chapter: string]: HTSRecord[];
}

/**
 * Configuration for CSV export
 */
export interface CSVExportConfig {
  outputDir: string;
  headers: readonly string[];
}

/**
 * Unit of quantity code mapping
 */
export type UnitCodeMap = Record<string, string>;


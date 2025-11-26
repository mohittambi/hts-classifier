/**
 * Functions for processing USITC records into HTS records
 */

import type { USITCRecord, HTSRecord } from '../types/index.js';
import { extractHeading } from './htsUtils.js';

/**
 * Extract HTS code from a record, trying multiple possible column names
 * @param record - The USITC record
 * @returns The HTS code or empty string
 */
function extractHTSCode(record: USITCRecord): string {
  return (
    record['HTS Number'] ||
    record.HTS8 ||
    record.HTS ||
    record.HTS_CODE ||
    ''
  ).trim();
}

/**
 * Extract description from a record
 * @param record - The USITC record
 * @returns The description or empty string
 */
function extractDescription(record: USITCRecord): string {
  return (
    record.Description ||
    record.BRIEF_DESCRIPTION ||
    record.DESCRIPTION ||
    record['Article Description'] ||
    ''
  );
}

/**
 * Extract unit of quantity from a record
 * @param record - The USITC record
 * @returns The unit of quantity or empty string
 */
function extractUnitOfQty(record: USITCRecord): string {
  return record['Unit of Quantity'] || record.UNIT_OF_QUANTITY || '';
}

/**
 * Extract Column 1 General Rate of Duty from a record
 * @param record - The USITC record
 * @returns The general rate of duty or empty string
 */
function extractColumn1General(record: USITCRecord): string {
  return (
    record['General Rate of Duty'] ||
    record.MFN_TEXT_RATE ||
    record.RATE_OF_DUTY ||
    record['Rate of Duty'] ||
    ''
  );
}

/**
 * Extract Column 1 Special Rate of Duty from a record
 * @param record - The USITC record
 * @returns The special rate of duty or empty string
 */
function extractColumn1Special(record: USITCRecord): string {
  return record['Special Rate of Duty'] || '';
}

/**
 * Extract Column 2 Rate of Duty from a record
 * @param record - The USITC record
 * @returns The column 2 rate of duty or empty string
 */
function extractColumn2(record: USITCRecord): string {
  return record['Column 2 Rate of Duty'] || '';
}

/**
 * Extract rate for category from a record
 * @param record - The USITC record
 * @returns The rate for category or empty string
 */
function extractRateForCategory(record: USITCRecord): string {
  return (
    record['Rate Provision Code'] ||
    record.RATE_PROVISION_CODE ||
    record.RATE_CATEGORY ||
    ''
  );
}

/**
 * Convert a USITC record to an HTS record
 * @param record - The USITC record to convert
 * @returns The processed HTS record
 */
export function processRecord(record: USITCRecord): HTSRecord | null {
  const htsCode = extractHTSCode(record);
  
  // Skip records without valid HTS codes
  if (!htsCode) {
    return null;
  }

  const description = extractDescription(record);
  const heading = extractHeading(htsCode);
  const unitOfQty = extractUnitOfQty(record);
  const rateForCategory = extractRateForCategory(record);
  const column1General = extractColumn1General(record);
  const column1Special = extractColumn1Special(record);
  const column2 = extractColumn2(record);

  return {
    htsCode,
    description,
    heading,
    unitOfQty,
    rateForCategory,
    column1General,
    column1Special,
    column2
  };
}


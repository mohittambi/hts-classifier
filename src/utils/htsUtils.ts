/**
 * Utility functions for HTS code processing
 */

/**
 * Extract chapter from HTS code (first 2 digits)
 * @param htsCode - The HTS code
 * @returns The chapter number (2 digits) or empty string if invalid
 */
export function extractChapter(htsCode: string): string {
  if (!htsCode || htsCode.length < 2) {
    return '';
  }
  return htsCode.substring(0, 2);
}

/**
 * Extract heading from HTS code (first 4 digits)
 * @param htsCode - The HTS code
 * @returns The heading (4 digits) or empty string if invalid
 */
export function extractHeading(htsCode: string): string {
  if (!htsCode || htsCode.length < 4) {
    return '';
  }
  return htsCode.substring(0, 4);
}

/**
 * Format unit of quantity from codes
 * @param qty1Code - First unit code
 * @param qty2Code - Second unit code (optional)
 * @param unitCodeMap - Mapping of codes to readable names
 * @returns Formatted unit string
 */
export function formatUnitOfQty(
  qty1Code: string,
  qty2Code: string,
  unitCodeMap: Record<string, string>
): string {
  const unit1 = unitCodeMap[qty1Code] || qty1Code || '';
  const unit2 = unitCodeMap[qty2Code] || qty2Code || '';
  
  if (unit1 && unit2) {
    return `${unit1}, ${unit2}`;
  }
  return unit1 || unit2 || '';
}


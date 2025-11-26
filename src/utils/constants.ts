/**
 * Constants and configuration
 * 
 * Note: For dynamic URL configuration, use the config module instead.
 * This constant is kept for backward compatibility.
 */

/**
 * USITC HTS CSV download URL (default/fallback)
 * @deprecated Use getCSVUrl() from config module instead
 */
export const USITC_CSV_URL = "https://www.usitc.gov/sites/default/files/tata/hts/hts_2025_revision_21_csv.csv";

/**
 * Unit of quantity code mapping (common codes)
 */
export const UNIT_CODE_MAP: Record<string, string> = {
  'NO': 'Number',
  'KG': 'Kilogram',
  'M2': 'Square Meter',
  'M3': 'Cubic Meter',
  'L': 'Liter',
  'DOZ': 'Dozen',
  'GR': 'Gram',
  'MT': 'Metric Ton',
  'ST': 'Short Ton',
  'LB': 'Pound',
  'OZ': 'Ounce',
  'YD2': 'Square Yard',
  'YD3': 'Cubic Yard',
  'FT2': 'Square Foot',
  'FT3': 'Cubic Foot',
  'GL': 'Gallon',
  'PR': 'Pair',
  'CT': 'Carat',
  'TU': 'Thousand Units',
  'TU2': 'Thousand Units 2',
  'TU3': 'Thousand Units 3'
};

/**
 * CSV export configuration
 */
export const CSV_CONFIG = {
  outputDir: 'chapters',
  headers: [
    'HTS Code',
    'Article Description',
    'Heading',
    'Unit of Qty',
    'Rate for Category',
    'Column 1 General',
    'Column 1 Special',
    'Column 2'
  ] as const
} as const;

/**
 * HTTP request timeout (milliseconds)
 */
export const REQUEST_TIMEOUT = 60000;


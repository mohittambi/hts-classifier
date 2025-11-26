/**
 * Country code to country name mapping
 * Based on USITC country codes used in FTA data
 */

export interface CountryInfo {
  code: string;
  name: string;
  flag?: string;
}

/**
 * USITC Country Code to Country Name mapping
 */
export const COUNTRY_MAP: Record<string, string> = {
  'A': 'Australia',
  'AU': 'Australia',
  'A+': 'Australia (Plus)',
  'BH': 'Bahrain',
  'CA': 'Canada',
  'CL': 'Chile',
  'CO': 'Colombia',
  'D': 'Germany',
  'E': 'Spain',
  'IL': 'Israel',
  'JO': 'Jordan',
  'KR': 'South Korea',
  'MA': 'Morocco',
  'MX': 'Mexico',
  'OM': 'Oman',
  'P': 'Peru',
  'PA': 'Panama',
  'PE': 'Peru',
  'S': 'Singapore',
  'SG': 'Singapore',
  'US': 'United States',
};

/**
 * Parse country codes from special rate string
 * Format: "Free (A,AU,BH,CL,CO,D,E,IL,JO,KR,MA,OM,P,PA,PE,S,SG)"
 */
export function parseCountryCodes(specialRate: string): string[] {
  if (!specialRate) {
    return [];
  }

  // Extract text within parentheses
  const match = specialRate.match(/\(([^)]+)\)/);
  if (!match) {
    return [];
  }

  // Split by comma and clean up
  return match[1]
    .split(',')
    .map(code => code.trim().toUpperCase())
    .filter(code => code.length > 0);
}

/**
 * Get country information from codes
 */
export function getCountryInfo(codes: string[]): CountryInfo[] {
  return codes.map(code => ({
    code,
    name: COUNTRY_MAP[code] || code,
  }));
}

/**
 * Extract all unique country codes from a special rate string
 */
export function extractCountries(specialRate: string): CountryInfo[] {
  const codes = parseCountryCodes(specialRate);
  return getCountryInfo(codes);
}

/**
 * Get all available countries
 */
export function getAllCountries(): CountryInfo[] {
  const uniqueCodes = new Set<string>();
  
  Object.keys(COUNTRY_MAP).forEach(code => {
    uniqueCodes.add(code);
  });

  return Array.from(uniqueCodes)
    .map(code => ({
      code,
      name: COUNTRY_MAP[code],
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}


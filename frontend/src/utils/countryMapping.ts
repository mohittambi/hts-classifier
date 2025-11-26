/**
 * Country code mapping for frontend
 */

export interface CountryInfo {
  code: string;
  name: string;
}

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
 */
export function parseCountryCodes(specialRate: string): string[] {
  if (!specialRate) {
    return [];
  }

  const match = specialRate.match(/\(([^)]+)\)/);
  if (!match) {
    return [];
  }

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
 * Extract countries from special rate
 */
export function extractCountries(specialRate: string | null | undefined): CountryInfo[] {
  if (!specialRate) return [];
  const codes = parseCountryCodes(specialRate);
  return getCountryInfo(codes);
}

/**
 * Extract country codes from Column 2 rate string
 * Column 2 may have similar patterns or different formats
 */
export function extractColumn2Countries(column2String: string | null | undefined): CountryInfo[] {
  if (!column2String) return [];

  const countries: CountryInfo[] = [];
  
  // Try to match patterns like "Free (A,AU,BH,...)" or similar FTA patterns
  const match = column2String.match(/\(([^)]+)\)/);
  if (match) {
    const codes = match[1].split(',').map(c => c.trim().toUpperCase());
    codes.forEach(code => {
      if (code && COUNTRY_MAP[code]) {
        countries.push({
          code,
          name: COUNTRY_MAP[code]
        });
      }
    });
  }
  
  // Also check for country codes that might appear directly in the text
  // Look for known country codes in the string
  Object.keys(COUNTRY_MAP).forEach(code => {
    const regex = new RegExp(`\\b${code}\\b`, 'i');
    if (regex.test(column2String) && !countries.find(c => c.code === code.toUpperCase())) {
      countries.push({
        code: code.toUpperCase(),
        name: COUNTRY_MAP[code]
      });
    }
  });
  
  return countries;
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


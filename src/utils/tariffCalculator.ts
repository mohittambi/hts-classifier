import type { HTSRecord } from '../types/index.js';

const RECIPROCAL_COUNTRY_CODES = new Set([
  'CUBA',
  'CU',
  'CUB',
  'CUBAN',
  'NORTH KOREA',
  'KP',
  'PRK',
  'PR KOREA',
]);

export interface TariffRateInfo {
  raw: string;
  percentage: number | null;
  formatted: string | null;
}

export interface TariffCalculationOptions {
  country?: string;
  applyReciprocal?: boolean;
}

export interface TariffCalculationResult {
  htsCode: string;
  description: string;
  country?: string;
  generalRate: TariffRateInfo;
  specialRate: TariffRateInfo;
  column2Rate: TariffRateInfo;
  totalPercentage: number | null;
  components: Array<{
    label: string;
    percentage: number | null;
  }>;
  explanation: string[];
  reciprocalApplied: boolean;
}

function normalizeCountryInput(value?: string): string | undefined {
  if (!value) {
    return undefined;
  }
  return value.trim().toUpperCase();
}

function isReciprocalCountry(country?: string): boolean {
  if (!country) {
    return false;
  }
  return RECIPROCAL_COUNTRY_CODES.has(country.trim().toUpperCase());
}

export function parseTariffPercentage(rate: string | null | undefined): number | null {
  if (!rate) {
    return null;
  }

  const normalized = rate.trim();
  if (!normalized) {
    return null;
  }

  if (/free/i.test(normalized)) {
    return 0;
  }

  const percentMatch = normalized.match(/(-?\d+(\.\d+)?)\s*%/);
  if (percentMatch && percentMatch[1]) {
    return Number.parseFloat(percentMatch[1]);
  }

  return null;
}

function formatPercentage(value: number | null): string | null {
  if (value === null || Number.isNaN(value)) {
    return null;
  }
  return `${value}%`;
}

function buildRateInfo(raw?: string | null): TariffRateInfo {
  const percentage = parseTariffPercentage(raw ?? '');
  return {
    raw: raw ?? '',
    percentage,
    formatted: formatPercentage(percentage),
  };
}

export function calculateTariffWithReciprocal(
  record: HTSRecord,
  options?: TariffCalculationOptions
): TariffCalculationResult {
  const normalizedCountry = normalizeCountryInput(options?.country);
  const shouldApplyReciprocal =
    Boolean(options?.applyReciprocal) || isReciprocalCountry(normalizedCountry);

  const generalRate = buildRateInfo(record.column1General);
  const specialRate = buildRateInfo(record.column1Special);
  const column2Rate = buildRateInfo(record.column2);

  const components: Array<{ label: string; percentage: number | null }> = [];
  const explanation: string[] = [];

  if (generalRate.percentage !== null) {
    components.push({ label: 'Column 1 General', percentage: generalRate.percentage });
  } else if (record.column1General) {
    explanation.push('Unable to parse Column 1 General rate as percentage.');
  }

  let reciprocalApplied = false;

  if (shouldApplyReciprocal) {
    if (column2Rate.percentage !== null) {
      reciprocalApplied = true;
      components.push({ label: 'Reciprocal/Column 2', percentage: column2Rate.percentage });
      explanation.push(
        normalizedCountry
          ? `Applied Column 2 (reciprocal) rate because ${normalizedCountry} is subject to reciprocal tariffs.`
          : 'Applied Column 2 (reciprocal) rate as requested.'
      );
    } else if (record.column2) {
      explanation.push('Column 2 rate present but could not parse percentage value.');
    } else {
      explanation.push('No Column 2 rate available for this HTS code.');
    }
  } else if (normalizedCountry) {
    explanation.push(
      `${normalizedCountry} is not in the predefined reciprocal tariff list; only Column 1 General applied.`
    );
  }

  const totalPercentage =
    components.length > 0
      ? components.reduce((sum, item) => sum + (item.percentage ?? 0), 0)
      : null;

  if (totalPercentage === null && components.length === 0) {
    explanation.push('No percentage-based components were detected for this HTS code.');
  }

  if (!reciprocalApplied) {
    explanation.push('Reciprocal tariff was not applied.');
  }

  return {
    htsCode: record.htsCode,
    description: record.description,
    country: normalizedCountry,
    generalRate,
    specialRate,
    column2Rate,
    totalPercentage,
    components,
    explanation,
    reciprocalApplied,
  };
}


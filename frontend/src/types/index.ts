/**
 * Type definitions for frontend
 */

export interface HTSRecord {
  htsCode: string;
  description: string;
  heading: string;
  unitOfQty: string;
  rateForCategory: string;
  column1General: string;
  column1Special: string;
  column2: string;
}

export interface SearchResponse {
  records: HTSRecord[];
  total: number;
}

export interface StatsResponse {
  totalRecords: number;
  ftaRecords: number;
  chapters: number;
  chapterList: string[];
}

export interface CountryInfo {
  code: string;
  name: string;
}

export interface TechnicalSummary {
  material_construction: string;
  function_type: string;
  key_parameter: string;
}

export interface Chapter99TariffInfo {
  type: string;
  hts_99_subheading: string;
  additional_duty_rate: string;
  status_note: string;
}

export interface HTSAlternative {
  code: string;
  reason: string;
}

export interface GeminiTradeResponse {
  mpn: string;
  manufacturer: string;
  long_description_exact: string;
  technical_summary?: TechnicalSummary;
  hts_code_primary: string;
  hts_long_description?: string;
  hts_alternatives?: HTSAlternative[];
  duty_mfn: string;
  duty_additional: string;
  chapter_99_tariffs_applied?: Chapter99TariffInfo[];
  country_of_origin_inferred: string;
  fta_applicability: string;
  reciprocal_tariff_notes: string;
  classification_confidence: string;
  reasoning_summary: string;
  sources?: string[];
  hts_code_indicative?: string;
  tariff_percentage_indicative?: string;
}

export interface GeminiDescriptionResponse {
  mpn: string;
  hts_code_primary: string;
  hts_long_description: string;
  hts_alternatives?: HTSAlternative[];
  duty_mfn: string;
  duty_additional: string;
  chapter_99_tariffs_applied?: Chapter99TariffInfo[];
  country_of_origin_inferred: string;
  fta_applicability: string;
  reciprocal_tariff_notes: string;
  classification_confidence: string;
  reasoning_summary: string;
  sources?: string[];
}


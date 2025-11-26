/**
 * Gemini API Types and Interfaces
 */

export interface GeminiTradeRequest {
  manufacturer: string;
  mpn: string;
}

export interface TechnicalSummary {
  material_construction: string;
  function_type: string;
  key_parameter: string;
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
  // Legacy fields for backward compatibility
  hts_code_indicative?: string;
  tariff_percentage_indicative?: string;
}

export interface GeminiDescriptionRequest {
  partDescription: string;
  mpn?: string;
  manufacturer?: string;
}

export interface HTSAlternative {
  code: string;
  reason: string;
}

export interface Chapter99TariffInfo {
  type: string;
  hts_99_subheading: string;
  additional_duty_rate: string;
  status_note: string;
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
  // Legacy fields for backward compatibility
  hts_code_indicative?: string;
  tariff_percentage_indicative?: string;
}

export interface GeminiUsageLogEntry {
  timestamp: string;
  manufacturer: string;
  mpn: string;
  model: string;
  promptTokens?: number;
  responseTokens?: number;
  totalTokens?: number;
  cachedTokens?: number;
  durationMs: number;
  success: boolean;
  errorMessage?: string;
  sources?: string;
}

export interface GeminiUsageMetadata {
  promptTokenCount?: number;
  responseTokenCount?: number;
  totalTokenCount?: number;
  cachedContentTokenCount?: number;
  prompt_token_count?: number;
  candidatesTokenCount?: number;
  total_token_count?: number;
  cached_content_token_count?: number;
}

/**
 * Gemini trade cache record stored in the database
 */
export interface GeminiTradeCacheRecord {
  id: number;
  manufacturer: string;
  manufacturerNormalized: string;
  mpn: string;
  mpnNormalized: string;
  requestPayload: GeminiTradeRequest;
  responsePayload: GeminiTradeResponse;
  sources: string[] | null;
  createdAt: string;
  updatedAt: string;
  lastUsedAt: string;
}

export interface GeminiTradeCacheSavePayload {
  manufacturer: string;
  mpn: string;
  requestPayload: GeminiTradeRequest;
  responsePayload: GeminiTradeResponse;
  sources?: string[] | null;
}

/**
 * Gemini description cache record stored in the database
 */
export interface GeminiDescriptionCacheRecord {
  id: number;
  requestHash: string;
  descriptionKey: string;
  partDescription: string;
  manufacturer?: string | null;
  mpn?: string | null;
  requestPayload: GeminiDescriptionRequest;
  responsePayload: GeminiDescriptionResponse;
  sources: string[] | null;
  createdAt: string;
  updatedAt: string;
  lastUsedAt: string;
  similarityScore?: number;
}

export interface GeminiDescriptionCacheSavePayload {
  requestHash: string;
  descriptionKey: string;
  partDescription: string;
  manufacturer?: string;
  mpn?: string;
  requestPayload: GeminiDescriptionRequest;
  responsePayload: GeminiDescriptionResponse;
  sources?: string[] | null;
}

export interface GeminiDescriptionCacheSearchOptions {
  descriptionKey: string;
  manufacturer?: string | null;
  minimumSimilarity?: number;
}


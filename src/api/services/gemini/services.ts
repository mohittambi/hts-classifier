/**
 * Gemini Service Functions
 */

import { getGeminiClient } from './client.js';
import { GEMINI_CONFIG } from './config.js';
import { logGeminiUsage } from './logging.js';
import { buildGeminiPrompt, buildDescriptionPrompt } from './prompts.js';
import {
  sanitizeJsonOutput,
  serializeSources,
  extractUsageMetadata,
  normalizeUsageMetadata,
} from './utils.js';
import type {
  GeminiTradeRequest,
  GeminiTradeResponse,
  GeminiDescriptionRequest,
  GeminiDescriptionResponse,
} from './types.js';

/**
 * Fetch trade data for a manufacturer/part using Gemini
 */
export async function fetchGeminiTradeData(
  request: GeminiTradeRequest
): Promise<GeminiTradeResponse> {
  const start = Date.now();
  const logBase = {
    timestamp: new Date().toISOString(),
    manufacturer: request.manufacturer,
    mpn: request.mpn,
    model: GEMINI_CONFIG.DEFAULT_MODEL,
  };

  try {
    const client = getGeminiClient();
    const prompt = buildGeminiPrompt(request);

    const geminiResponse = await client.models.generateContent({
      model: GEMINI_CONFIG.DEFAULT_MODEL,
      contents: prompt,
    });

    const usage = extractUsageMetadata(geminiResponse);
    const normalizedUsage = normalizeUsageMetadata(usage);

    const jsonText = geminiResponse.text ?? '';
    if (!jsonText) {
      throw new Error('Gemini response was empty');
    }

    const cleaned = sanitizeJsonOutput(jsonText);
    const parsed = JSON.parse(cleaned);

    const durationMs = Date.now() - start;
    logGeminiUsage({
      ...logBase,
      promptTokens: normalizedUsage.promptTokens,
      responseTokens: normalizedUsage.responseTokens,
      totalTokens: normalizedUsage.totalTokens,
      cachedTokens: normalizedUsage.cachedTokens,
      durationMs,
      success: true,
      sources: serializeSources(
        parsed.sources ?? parsed.source ?? parsed.references
      ),
    });

    const technicalSummary =
      parsed.technical_summary && typeof parsed.technical_summary === 'object'
        ? {
            material_construction:
              parsed.technical_summary.material_construction ||
              'NOT FOUND (Manufacturer Source)',
            function_type:
              parsed.technical_summary.function_type ||
              'NOT FOUND (Manufacturer Source)',
            key_parameter:
              parsed.technical_summary.key_parameter ||
              'NOT FOUND (Manufacturer Source)',
          }
        : undefined;

    const result: GeminiTradeResponse = {
      mpn: parsed.mpn || request.mpn,
      manufacturer: parsed.manufacturer || request.manufacturer,
      long_description_exact:
        parsed.long_description_exact || 'NOT FOUND (Manufacturer Source)',
      technical_summary: technicalSummary,
      hts_code_primary:
        parsed.hts_code_primary ||
        parsed.hts_code_indicative ||
        'UNKNOWN/UNSPECIFIED',
      hts_long_description:
        parsed.hts_long_description ||
        parsed.long_description_exact ||
        'Not provided by Gemini',
      hts_alternatives: Array.isArray(parsed.hts_alternatives)
        ? parsed.hts_alternatives
        : undefined,
      duty_mfn:
        parsed.duty_mfn ||
        parsed.tariff_percentage_indicative ||
        'UNKNOWN/UNSPECIFIED',
      duty_additional: parsed.duty_additional || 'None',
      chapter_99_tariffs_applied: Array.isArray(
        parsed.chapter_99_tariffs_applied
      )
        ? parsed.chapter_99_tariffs_applied
        : undefined,
      country_of_origin_inferred:
        parsed.country_of_origin_inferred || 'UNKNOWN/UNSPECIFIED',
      fta_applicability: parsed.fta_applicability || 'Not evaluated',
      reciprocal_tariff_notes:
        parsed.reciprocal_tariff_notes || 'Not evaluated',
      classification_confidence:
        parsed.classification_confidence || 'Medium',
      reasoning_summary: parsed.reasoning_summary || 'Not provided by Gemini',
      sources: Array.isArray(parsed.sources)
        ? parsed.sources
        : parsed.sources
        ? [parsed.sources]
        : parsed.source
        ? [parsed.source]
        : parsed.references
        ? [parsed.references]
        : ['NOT FOUND (Manufacturer Source)'],
      // Legacy fields
      hts_code_indicative:
        parsed.hts_code_primary ||
        parsed.hts_code_indicative ||
        'UNKNOWN/UNSPECIFIED',
      tariff_percentage_indicative:
        parsed.duty_mfn ||
        parsed.tariff_percentage_indicative ||
        'UNKNOWN/UNSPECIFIED',
    };

    return result;
  } catch (error) {
    const durationMs = Date.now() - start;
    logGeminiUsage({
      ...logBase,
      durationMs,
      success: false,
      errorMessage:
        error instanceof Error ? error.message : 'Unknown Gemini error',
    });
    throw error;
  }
}

/**
 * Fetch HTS/COO/rate based on a free-form part description
 */
export async function fetchGeminiPartData(
  request: GeminiDescriptionRequest
): Promise<GeminiDescriptionResponse> {
  const start = Date.now();
  const logBase = {
    timestamp: new Date().toISOString(),
    manufacturer: request.manufacturer ?? 'UNKNOWN',
    mpn: request.mpn ?? 'NOT PROVIDED',
    model: GEMINI_CONFIG.DEFAULT_MODEL,
  };

  try {
    const client = getGeminiClient();
    const prompt = buildDescriptionPrompt(request);
    const geminiResponse = await client.models.generateContent({
      model: GEMINI_CONFIG.DEFAULT_MODEL,
      contents: prompt,
    });

    const usage = extractUsageMetadata(geminiResponse);
    const normalizedUsage = normalizeUsageMetadata(usage);

    const jsonText = geminiResponse.text ?? '';
    if (!jsonText) {
      throw new Error('Gemini response was empty');
    }

    const cleaned = sanitizeJsonOutput(jsonText);
    const parsed = JSON.parse(cleaned);

    const durationMs = Date.now() - start;
    logGeminiUsage({
      ...logBase,
      promptTokens: normalizedUsage.promptTokens,
      responseTokens: normalizedUsage.responseTokens,
      totalTokens: normalizedUsage.totalTokens,
      cachedTokens: normalizedUsage.cachedTokens,
      durationMs,
      success: true,
      sources: serializeSources(
        parsed.sources ?? parsed.source ?? parsed.references
      ),
    });

    // Support both new and legacy response formats
    const result: GeminiDescriptionResponse = {
      mpn: parsed.mpn || request.mpn || 'NOT PROVIDED',
      hts_code_primary:
        parsed.hts_code_primary ||
        parsed.hts_code_indicative ||
        'UNKNOWN/UNSPECIFIED',
      hts_long_description:
        parsed.hts_long_description || 'Not provided by Gemini',
      hts_alternatives: Array.isArray(parsed.hts_alternatives)
        ? parsed.hts_alternatives
        : undefined,
      duty_mfn: parsed.duty_mfn || parsed.tariff_percentage_indicative || 'UNKNOWN/UNSPECIFIED',
      duty_additional: parsed.duty_additional || 'None',
      chapter_99_tariffs_applied: Array.isArray(parsed.chapter_99_tariffs_applied)
        ? parsed.chapter_99_tariffs_applied
        : undefined,
      country_of_origin_inferred:
        parsed.country_of_origin_inferred || 'UNKNOWN/UNSPECIFIED',
      fta_applicability:
        parsed.fta_applicability || 'Not evaluated',
      reciprocal_tariff_notes:
        parsed.reciprocal_tariff_notes || 'Not evaluated',
      classification_confidence:
        parsed.classification_confidence || 'Medium',
      reasoning_summary: parsed.reasoning_summary || 'Not provided by Gemini',
      sources: Array.isArray(parsed.sources)
        ? parsed.sources
        : parsed.sources
        ? [parsed.sources]
        : parsed.source
        ? [parsed.source]
        : parsed.references
        ? [parsed.references]
        : ['NOT AVAILABLE'],
      // Legacy fields for backward compatibility
      hts_code_indicative:
        parsed.hts_code_primary ||
        parsed.hts_code_indicative ||
        'UNKNOWN/UNSPECIFIED',
      tariff_percentage_indicative:
        parsed.duty_mfn || parsed.tariff_percentage_indicative || 'UNKNOWN/UNSPECIFIED',
    };

    return result;
  } catch (error) {
    const durationMs = Date.now() - start;
    logGeminiUsage({
      ...logBase,
      durationMs,
      success: false,
      errorMessage:
        error instanceof Error ? error.message : 'Unknown Gemini error',
    });
    throw error;
  }
}


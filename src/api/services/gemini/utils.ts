/**
 * Gemini Service Utility Functions
 */

import type { GeminiUsageMetadata } from './types.js';

/**
 * Sanitize JSON output from Gemini response
 */
export function sanitizeJsonOutput(rawText: string): string {
  return rawText.replace(/```json|```/g, '').trim();
}

/**
 * Serialize sources array/object to string for logging
 */
export function serializeSources(sources: unknown): string | undefined {
  if (!sources) {
    return undefined;
  }

  if (Array.isArray(sources)) {
    return sources.map((item) => String(item)).join('; ');
  }

  if (typeof sources === 'object') {
    try {
      return JSON.stringify(sources);
    } catch {
      return String(sources);
    }
  }

  return String(sources);
}

/**
 * Extract usage metadata from Gemini response
 */
export function extractUsageMetadata(
  response: unknown
): GeminiUsageMetadata | undefined {
  const usage =
    (response as { usageMetadata?: GeminiUsageMetadata }).usageMetadata ??
    (response as { response?: { usageMetadata?: GeminiUsageMetadata } })
      .response?.usageMetadata;

  return usage;
}

/**
 * Normalize usage metadata to consistent format
 */
export function normalizeUsageMetadata(
  usage: GeminiUsageMetadata | undefined
): {
  promptTokens?: number;
  responseTokens?: number;
  totalTokens?: number;
  cachedTokens?: number;
} {
  if (!usage) {
    return {};
  }

  return {
    promptTokens:
      usage.promptTokenCount ?? usage.prompt_token_count,
    responseTokens:
      usage.responseTokenCount ?? usage.candidatesTokenCount,
    totalTokens:
      usage.totalTokenCount ?? usage.total_token_count,
    cachedTokens:
      usage.cachedContentTokenCount ?? usage.cached_content_token_count,
  };
}


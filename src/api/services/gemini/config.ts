/**
 * Gemini Service Configuration
 */

export const GEMINI_CONFIG = {
  DEFAULT_MODEL: process.env.GEMINI_MODEL_ID || 'gemini-2.5-flash',
  USAGE_LOG_PATH: process.env.GEMINI_USAGE_LOG || 'logs/gemini_usage_stats.csv',
  USAGE_LOG_HEADER: [
    'timestamp',
    'manufacturer',
    'mpn',
    'model',
    'prompt_tokens',
    'response_tokens',
    'total_tokens',
    'cached_tokens',
    'duration_ms',
    'success',
    'error_message',
    'sources',
  ].join(','),
} as const;


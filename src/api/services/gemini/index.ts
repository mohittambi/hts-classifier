/**
 * Gemini Service - Main Exports
 * 
 * This module provides a structured interface for interacting with the Gemini API
 * for trade compliance and HTS classification tasks.
 */

// Types
export type {
  GeminiTradeRequest,
  GeminiTradeResponse,
  GeminiDescriptionRequest,
  GeminiDescriptionResponse,
  GeminiUsageLogEntry,
  GeminiUsageMetadata,
} from './types.js';

// Services
export {
  fetchGeminiTradeData,
  fetchGeminiPartData,
} from './services.js';

// Configuration
export { GEMINI_CONFIG } from './config.js';

// Utilities (for advanced usage)
export {
  getGeminiClient,
} from './client.js';

export {
  buildGeminiPrompt,
  buildDescriptionPrompt,
} from './prompts.js';

export {
  sanitizeJsonOutput,
  serializeSources,
  extractUsageMetadata,
  normalizeUsageMetadata,
} from './utils.js';

export {
  logGeminiUsage,
  ensureLogFile,
} from './logging.js';


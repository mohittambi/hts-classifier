/**
 * Gemini Usage Logging
 */

import fs from 'node:fs';
import path from 'node:path';
import { GEMINI_CONFIG } from './config.js';
import type { GeminiUsageLogEntry } from './types.js';

/**
 * Ensure log file exists and has correct header
 */
export function ensureLogFile(): void {
  const dir = path.dirname(GEMINI_CONFIG.USAGE_LOG_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(GEMINI_CONFIG.USAGE_LOG_PATH)) {
    fs.writeFileSync(
      `${GEMINI_CONFIG.USAGE_LOG_PATH}`,
      `${GEMINI_CONFIG.USAGE_LOG_HEADER}\n`,
      'utf8'
    );
    return;
  }

  const fileContents = fs.readFileSync(
    GEMINI_CONFIG.USAGE_LOG_PATH,
    'utf8'
  );
  const [firstLine, ...rest] = fileContents.split(/\r?\n/);
  if (!firstLine || firstLine.includes('sources')) {
    return;
  }

  const updatedLines = [
    GEMINI_CONFIG.USAGE_LOG_HEADER,
    ...rest.map((line) => (line.length > 0 ? `${line},` : line)),
  ];

  const normalized = `${updatedLines.join('\n')}\n`;
  fs.writeFileSync(GEMINI_CONFIG.USAGE_LOG_PATH, normalized, 'utf8');
}

/**
 * Escape CSV value
 */
function csvValue(value: string | number | boolean | undefined): string {
  if (value === undefined) {
    return '';
  }
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Log Gemini API usage to CSV file
 */
export function logGeminiUsage(entry: GeminiUsageLogEntry): void {
  try {
    ensureLogFile();
    const line = [
      csvValue(entry.timestamp),
      csvValue(entry.manufacturer),
      csvValue(entry.mpn),
      csvValue(entry.model),
      csvValue(entry.promptTokens),
      csvValue(entry.responseTokens),
      csvValue(entry.totalTokens),
      csvValue(entry.cachedTokens),
      csvValue(entry.durationMs),
      csvValue(entry.success),
      csvValue(entry.errorMessage ?? ''),
      csvValue(entry.sources ?? ''),
    ].join(',');

    fs.appendFileSync(
      GEMINI_CONFIG.USAGE_LOG_PATH,
      `${line}\n`,
      'utf8'
    );
  } catch (logError) {
    console.error('Failed to log Gemini usage stats:', logError);
  }
}


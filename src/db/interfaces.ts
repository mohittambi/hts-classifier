/**
 * Database abstraction interfaces
 * These interfaces allow for easy swapping of database implementations
 */

import type { HTSRecord, ChapterData } from '../types/index.js';
import type {
  GeminiTradeCacheRecord,
  GeminiTradeCacheSavePayload,
  GeminiDescriptionCacheRecord,
  GeminiDescriptionCacheSavePayload,
  GeminiDescriptionCacheSearchOptions,
} from '../api/services/gemini/types.js';

/**
 * Database connection configuration
 */
export interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  ssl?: boolean;
  connectionTimeout?: number;
}

/**
 * Database connection interface
 */
export interface DatabaseConnection {
  /**
   * Connect to the database
   */
  connect(): Promise<void>;

  /**
   * Disconnect from the database
   */
  disconnect(): Promise<void>;

  /**
   * Check if connected
   */
  isConnected(): boolean;

  /**
   * Execute a query
   */
  query<T = unknown>(sql: string, params?: unknown[]): Promise<T[]>;

  /**
   * Begin a transaction
   */
  beginTransaction(): Promise<void>;

  /**
   * Commit a transaction
   */
  commit(): Promise<void>;

  /**
   * Rollback a transaction
   */
  rollback(): Promise<void>;
}

/**
 * HTS Repository interface
 * Defines operations for HTS data persistence
 */
export interface HTSRepository {
  /**
   * Initialize database schema (create tables if they don't exist)
   */
  initializeSchema(): Promise<void>;

  /**
   * Clear all HTS data from the database
   */
  clearAllData(): Promise<void>;

  /**
   * Insert a single HTS record
   */
  insertRecord(record: HTSRecord): Promise<void>;

  /**
   * Insert multiple HTS records in a batch
   */
  insertRecords(records: HTSRecord[]): Promise<void>;

  /**
   * Insert all chapter data
   */
  insertChapters(chapters: ChapterData): Promise<{ totalRecords: number; totalChapters: number }>;

  /**
   * Get record by HTS code
   */
  getByHTSCode(htsCode: string): Promise<HTSRecord | null>;

  /**
   * Get all records for a chapter
   */
  getByChapter(chapter: string): Promise<HTSRecord[]>;

  /**
   * Get total record count
   */
  getCount(): Promise<number>;

  /**
   * Gemini trade cache helpers
   */
  getGeminiTradeCache(
    manufacturer: string,
    mpn: string
  ): Promise<GeminiTradeCacheRecord | null>;

  saveGeminiTradeCache(
    payload: GeminiTradeCacheSavePayload
  ): Promise<GeminiTradeCacheRecord>;

  /**
   * Gemini description cache helpers
   */
  getGeminiDescriptionCache(
    requestHash: string
  ): Promise<GeminiDescriptionCacheRecord | null>;

  findSimilarGeminiDescriptionCache(
    options: GeminiDescriptionCacheSearchOptions
  ): Promise<GeminiDescriptionCacheRecord | null>;

  saveGeminiDescriptionCache(
    payload: GeminiDescriptionCacheSavePayload
  ): Promise<GeminiDescriptionCacheRecord>;
}


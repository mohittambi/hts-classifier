/**
 * PostgreSQL implementation of HTS Repository
 */

import type { HTSRepository, DatabaseConfig } from '../interfaces.js';
import type { HTSRecord, ChapterData } from '../../types/index.js';
import type {
  GeminiTradeCacheRecord,
  GeminiTradeCacheSavePayload,
  GeminiDescriptionCacheRecord,
  GeminiDescriptionCacheSavePayload,
  GeminiDescriptionCacheSearchOptions,
} from '../../api/services/gemini/types.js';
import { PostgreSQLConnection } from './connection.js';

/**
 * PostgreSQL HTS Repository implementation
 */
export class PostgreSQLHTSRepository implements HTSRepository {
  private readonly connection: PostgreSQLConnection;

  constructor(config: DatabaseConfig) {
    this.connection = new PostgreSQLConnection(config);
  }

  async initializeSchema(): Promise<void> {
    await this.connection.connect();

    const createTableSQL = `
      CREATE EXTENSION IF NOT EXISTS pg_trgm;

      CREATE TABLE IF NOT EXISTS hts_records (
        id SERIAL PRIMARY KEY,
        hts_code VARCHAR(50) NOT NULL UNIQUE,
        description TEXT,
        heading VARCHAR(10),
        unit_of_qty VARCHAR(50),
        rate_for_category VARCHAR(50),
        column1_general TEXT,
        column1_special TEXT,
        column2 TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT unique_hts_code UNIQUE (hts_code)
      );

      CREATE INDEX IF NOT EXISTS idx_hts_code ON hts_records(hts_code);
      CREATE INDEX IF NOT EXISTS idx_heading ON hts_records(heading);
      CREATE INDEX IF NOT EXISTS idx_created_at ON hts_records(created_at);

      CREATE TABLE IF NOT EXISTS gemini_trade_cache (
        id SERIAL PRIMARY KEY,
        manufacturer TEXT NOT NULL,
        mpn TEXT NOT NULL,
        manufacturer_normalized TEXT NOT NULL,
        mpn_normalized TEXT NOT NULL,
        request_payload JSONB NOT NULL,
        response_payload JSONB NOT NULL,
        sources TEXT[],
        usage_metadata JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        last_used_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT gemini_trade_cache_unique UNIQUE (manufacturer_normalized, mpn_normalized)
      );

      CREATE INDEX IF NOT EXISTS idx_gemini_trade_cache_mpn
        ON gemini_trade_cache(mpn_normalized);

      CREATE TABLE IF NOT EXISTS gemini_description_cache (
        id SERIAL PRIMARY KEY,
        request_hash VARCHAR(64) NOT NULL UNIQUE,
        description_key TEXT NOT NULL,
        part_description TEXT NOT NULL,
        manufacturer TEXT,
        mpn TEXT,
        request_payload JSONB NOT NULL,
        response_payload JSONB NOT NULL,
        sources TEXT[],
        usage_metadata JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        last_used_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_gemini_description_cache_created_at
        ON gemini_description_cache(created_at);
    `;

    await this.connection.query(createTableSQL);

    // Ensure description_key column exists for existing deployments
    await this.connection.query(`
      ALTER TABLE gemini_description_cache
      ADD COLUMN IF NOT EXISTS description_key TEXT;
    `);

    // Backfill description_key for legacy rows
    await this.connection.query(`
      UPDATE gemini_description_cache
      SET description_key = LEFT(
        REGEXP_REPLACE(LOWER(COALESCE(part_description, '')), '[^a-z0-9]+', ' ', 'g'),
        512
      )
      WHERE description_key IS NULL OR description_key = '';
    `);

    await this.connection.query(`
      CREATE INDEX IF NOT EXISTS idx_gemini_description_cache_description
        ON gemini_description_cache
        USING GIN (description_key gin_trgm_ops);
    `);
    console.log('✅ Database schema initialized');
  }

  async clearAllData(): Promise<void> {
    await this.connection.connect();
    await this.connection.query('TRUNCATE TABLE hts_records RESTART IDENTITY CASCADE');
    console.log('✅ All HTS data cleared from database');
  }

  async insertRecord(record: HTSRecord): Promise<void> {
    await this.connection.connect();

    const sql = `
      INSERT INTO hts_records (
        hts_code, description, heading, unit_of_qty, 
        rate_for_category, column1_general, column1_special, column2
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      ON CONFLICT (hts_code) 
      DO UPDATE SET
        description = EXCLUDED.description,
        heading = EXCLUDED.heading,
        unit_of_qty = EXCLUDED.unit_of_qty,
        rate_for_category = EXCLUDED.rate_for_category,
        column1_general = EXCLUDED.column1_general,
        column1_special = EXCLUDED.column1_special,
        column2 = EXCLUDED.column2,
        updated_at = CURRENT_TIMESTAMP
    `;

    await this.connection.query(sql, [
      record.htsCode,
      record.description || null,
      record.heading || null,
      record.unitOfQty || null,
      record.rateForCategory || null,
      record.column1General || null,
      record.column1Special || null,
      record.column2 || null,
    ]);
  }

  async insertRecords(records: HTSRecord[]): Promise<void> {
    if (records.length === 0) {
      return;
    }

    await this.connection.connect();

    try {
      await this.connection.beginTransaction();

      const sql = `
        INSERT INTO hts_records (
          hts_code, description, heading, unit_of_qty, 
          rate_for_category, column1_general, column1_special, column2
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (hts_code) 
        DO UPDATE SET
          description = EXCLUDED.description,
          heading = EXCLUDED.heading,
          unit_of_qty = EXCLUDED.unit_of_qty,
          rate_for_category = EXCLUDED.rate_for_category,
          column1_general = EXCLUDED.column1_general,
          column1_special = EXCLUDED.column1_special,
          column2 = EXCLUDED.column2,
          updated_at = CURRENT_TIMESTAMP
      `;

      const client = this.connection.getClient();
      if (!client) {
        throw new Error('Transaction client not available');
      }

      // Use batch insert for better performance
      for (const record of records) {
        await client.query(sql, [
          record.htsCode,
          record.description || null,
          record.heading || null,
          record.unitOfQty || null,
          record.rateForCategory || null,
          record.column1General || null,
          record.column1Special || null,
          record.column2 || null,
        ]);
      }

      await this.connection.commit();
    } catch (error) {
      await this.connection.rollback();
      throw error;
    }
  }

  async insertChapters(chapters: ChapterData): Promise<{ totalRecords: number; totalChapters: number }> {
    await this.connection.connect();

    const chapterNumbers = Object.keys(chapters).sort(
      (a, b) => Number.parseInt(a, 10) - Number.parseInt(b, 10)
    );

    let totalRecords = 0;

    try {
      await this.connection.beginTransaction();

      const sql = `
        INSERT INTO hts_records (
          hts_code, description, heading, unit_of_qty, 
          rate_for_category, column1_general, column1_special, column2
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (hts_code) 
        DO UPDATE SET
          description = EXCLUDED.description,
          heading = EXCLUDED.heading,
          unit_of_qty = EXCLUDED.unit_of_qty,
          rate_for_category = EXCLUDED.rate_for_category,
          column1_general = EXCLUDED.column1_general,
          column1_special = EXCLUDED.column1_special,
          column2 = EXCLUDED.column2,
          updated_at = CURRENT_TIMESTAMP
      `;

      const client = this.connection.getClient();
      if (!client) {
        throw new Error('Transaction client not available');
      }

      for (const chapter of chapterNumbers) {
        const chapterData = chapters[chapter];
        
        for (const record of chapterData) {
          await client.query(sql, [
            record.htsCode,
            record.description || null,
            record.heading || null,
            record.unitOfQty || null,
            record.rateForCategory || null,
            record.column1General || null,
            record.column1Special || null,
            record.column2 || null,
          ]);
        }

        totalRecords += chapterData.length;
        console.log(`  Inserted Chapter ${chapter}: ${chapterData.length} records`);
      }

      await this.connection.commit();
      console.log(`✅ Successfully inserted ${totalRecords} records across ${chapterNumbers.length} chapters into database`);

      return {
        totalRecords,
        totalChapters: chapterNumbers.length
      };
    } catch (error) {
      await this.connection.rollback();
      throw error;
    }
  }

  private normalizeHTSCode(input: string): string {
    return input.replace(/[^0-9a-z]/gi, '').toUpperCase();
  }

  async getByHTSCode(htsCode: string): Promise<HTSRecord | null> {
    await this.connection.connect();

    const normalized = this.normalizeHTSCode(htsCode);
    if (!normalized) {
      return null;
    }

    const sql = `
      SELECT *
      FROM hts_records
      WHERE REGEXP_REPLACE(UPPER(hts_code), '[^0-9A-Z]', '', 'g') = $1
      LIMIT 1
    `;
    const results = await this.connection.query<HTSRecord>(sql, [normalized]);

    if (results.length === 0) {
      return null;
    }

    const row = results[0] as unknown as {
      hts_code: string;
      description: string;
      heading: string;
      unit_of_qty: string;
      rate_for_category: string;
      column1_general: string;
      column1_special: string;
      column2: string;
    };

    return {
      htsCode: row.hts_code,
      description: row.description || '',
      heading: row.heading || '',
      unitOfQty: row.unit_of_qty || '',
      rateForCategory: row.rate_for_category || '',
      column1General: row.column1_general || '',
      column1Special: row.column1_special || '',
      column2: row.column2 || '',
    };
  }

  async getByChapter(chapter: string): Promise<HTSRecord[]> {
    await this.connection.connect();

    const sql = 'SELECT * FROM hts_records WHERE heading LIKE $1 ORDER BY hts_code';
    const results = await this.connection.query<HTSRecord>(sql, [`${chapter}%`]);

    return results.map((row: unknown) => {
      const r = row as {
        hts_code: string;
        description: string;
        heading: string;
        unit_of_qty: string;
        rate_for_category: string;
        column1_general: string;
        column1_special: string;
        column2: string;
      };

      return {
        htsCode: r.hts_code,
        description: r.description || '',
        heading: r.heading || '',
        unitOfQty: r.unit_of_qty || '',
        rateForCategory: r.rate_for_category || '',
        column1General: r.column1_general || '',
        column1Special: r.column1_special || '',
        column2: r.column2 || '',
      };
    });
  }

  async getCount(): Promise<number> {
    await this.connection.connect();

    const sql = 'SELECT COUNT(*) as count FROM hts_records';
    const results = await this.connection.query<{ count: string }>(sql);

    return Number.parseInt(results[0]?.count || '0', 10);
  }

  async getGeminiTradeCache(
    manufacturer: string,
    mpn: string
  ): Promise<GeminiTradeCacheRecord | null> {
    await this.connection.connect();

    const sql = `
      SELECT id, manufacturer, mpn, manufacturer_normalized, mpn_normalized,
             request_payload, response_payload, sources,
             created_at, updated_at, last_used_at
      FROM gemini_trade_cache
      WHERE manufacturer_normalized = $1 AND mpn_normalized = $2
      LIMIT 1
    `;

    const normalizedManufacturer = this.normalizeValue(manufacturer);
    const normalizedMpn = this.normalizeValue(mpn);

    const results = await this.connection.query(sql, [
      normalizedManufacturer,
      normalizedMpn,
    ]);

    if (results.length === 0) {
      return null;
    }

    const row = results[0];
    await this.connection.query(
      'UPDATE gemini_trade_cache SET last_used_at = CURRENT_TIMESTAMP WHERE id = $1',
      [(row as { id: number }).id]
    );

    return this.mapGeminiTradeCacheRow(row);
  }

  async saveGeminiTradeCache(
    payload: GeminiTradeCacheSavePayload
  ): Promise<GeminiTradeCacheRecord> {
    await this.connection.connect();

    const sql = `
      INSERT INTO gemini_trade_cache (
        manufacturer,
        mpn,
        manufacturer_normalized,
        mpn_normalized,
        request_payload,
        response_payload,
        sources,
        usage_metadata,
        created_at,
        updated_at,
        last_used_at
      )
      VALUES (
        $1,
        $2,
        $3,
        $4,
        $5::jsonb,
        $6::jsonb,
        $7,
        NULL,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
      )
      ON CONFLICT (manufacturer_normalized, mpn_normalized)
      DO UPDATE SET
        manufacturer = EXCLUDED.manufacturer,
        mpn = EXCLUDED.mpn,
        request_payload = EXCLUDED.request_payload,
        response_payload = EXCLUDED.response_payload,
        sources = EXCLUDED.sources,
        updated_at = CURRENT_TIMESTAMP,
        last_used_at = CURRENT_TIMESTAMP
      RETURNING id, manufacturer, mpn, manufacturer_normalized, mpn_normalized,
        request_payload, response_payload, sources, created_at, updated_at, last_used_at;
    `;

    const normalizedManufacturer = this.normalizeValue(payload.manufacturer);
    const normalizedMpn = this.normalizeValue(payload.mpn);

    const results = await this.connection.query(sql, [
      payload.manufacturer,
      payload.mpn,
      normalizedManufacturer,
      normalizedMpn,
      JSON.stringify(payload.requestPayload),
      JSON.stringify(payload.responsePayload),
      payload.sources ?? null,
    ]);

    return this.mapGeminiTradeCacheRow(results[0]);
  }

  async getGeminiDescriptionCache(
    requestHash: string
  ): Promise<GeminiDescriptionCacheRecord | null> {
    await this.connection.connect();

    const sql = `
      SELECT id, request_hash, description_key, part_description, manufacturer, mpn,
             request_payload, response_payload, sources,
             created_at, updated_at, last_used_at
      FROM gemini_description_cache
      WHERE request_hash = $1
      LIMIT 1
    `;

    const results = await this.connection.query(sql, [requestHash]);

    if (results.length === 0) {
      return null;
    }

    const row = results[0];
    await this.connection.query(
      'UPDATE gemini_description_cache SET last_used_at = CURRENT_TIMESTAMP WHERE id = $1',
      [(row as { id: number }).id]
    );

    return this.mapGeminiDescriptionCacheRow(row);
  }

  async saveGeminiDescriptionCache(
    payload: GeminiDescriptionCacheSavePayload
  ): Promise<GeminiDescriptionCacheRecord> {
    await this.connection.connect();

    const sql = `
      INSERT INTO gemini_description_cache (
        request_hash,
        description_key,
        part_description,
        manufacturer,
        mpn,
        request_payload,
        response_payload,
        sources,
        usage_metadata,
        created_at,
        updated_at,
        last_used_at
      )
      VALUES (
        $1,
        $2,
        $3,
        $4,
        $5,
        $6::jsonb,
        $7::jsonb,
        $8,
        NULL,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
      )
      ON CONFLICT (request_hash)
      DO UPDATE SET
        description_key = EXCLUDED.description_key,
        part_description = EXCLUDED.part_description,
        manufacturer = EXCLUDED.manufacturer,
        mpn = EXCLUDED.mpn,
        request_payload = EXCLUDED.request_payload,
        response_payload = EXCLUDED.response_payload,
        sources = EXCLUDED.sources,
        updated_at = CURRENT_TIMESTAMP,
        last_used_at = CURRENT_TIMESTAMP
      RETURNING id, request_hash, description_key, part_description, manufacturer, mpn,
        request_payload, response_payload, sources, created_at, updated_at, last_used_at;
    `;

    const results = await this.connection.query(sql, [
      payload.requestHash,
      payload.descriptionKey,
      payload.partDescription,
      payload.manufacturer ?? null,
      payload.mpn ?? null,
      JSON.stringify(payload.requestPayload),
      JSON.stringify(payload.responsePayload),
      payload.sources ?? null,
    ]);

    return this.mapGeminiDescriptionCacheRow(results[0]);
  }

  async findSimilarGeminiDescriptionCache(
    options: GeminiDescriptionCacheSearchOptions
  ): Promise<GeminiDescriptionCacheRecord | null> {
    await this.connection.connect();

    const {
      descriptionKey,
      manufacturer,
      minimumSimilarity = 0.82,
    } = options;

    const normalizedManufacturer = this.normalizeValue(manufacturer ?? '');

    const sql = `
      SELECT id, request_hash, description_key, part_description, manufacturer, mpn,
             request_payload, response_payload, sources,
             created_at, updated_at, last_used_at,
             similarity(description_key, $1) AS similarity_score
      FROM gemini_description_cache
      WHERE similarity(description_key, $1) >= $3
      ORDER BY
        (CASE WHEN $2 <> '' AND LOWER(COALESCE(manufacturer, '')) = $2 THEN 1 ELSE 0 END) DESC,
        similarity(description_key, $1) DESC,
        updated_at DESC
      LIMIT 1
    `;

    const results = await this.connection.query(sql, [
      descriptionKey,
      normalizedManufacturer,
      minimumSimilarity,
    ]);

    if (results.length === 0) {
      return null;
    }

    const row = results[0];
    await this.connection.query(
      'UPDATE gemini_description_cache SET last_used_at = CURRENT_TIMESTAMP WHERE id = $1',
      [(row as { id: number }).id]
    );

    return this.mapGeminiDescriptionCacheRow(row);
  }

  /**
   * Get the underlying connection (for advanced operations)
   */
  getConnection(): PostgreSQLConnection {
    return this.connection;
  }

  private normalizeValue(value: string): string {
    return value?.trim().toLowerCase();
  }

  private mapGeminiTradeCacheRow(row: any): GeminiTradeCacheRecord {
    return {
      id: Number(row.id),
      manufacturer: row.manufacturer,
      manufacturerNormalized: row.manufacturer_normalized,
      mpn: row.mpn,
      mpnNormalized: row.mpn_normalized,
      requestPayload: row.request_payload,
      responsePayload: row.response_payload,
      sources: row.sources ?? null,
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
      updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : row.updated_at,
      lastUsedAt:
        row.last_used_at instanceof Date ? row.last_used_at.toISOString() : row.last_used_at,
    };
  }

  private mapGeminiDescriptionCacheRow(row: any): GeminiDescriptionCacheRecord {
    return {
      id: Number(row.id),
      requestHash: row.request_hash,
      descriptionKey: row.description_key,
      partDescription: row.part_description,
      manufacturer: row.manufacturer,
      mpn: row.mpn,
      requestPayload: row.request_payload,
      responsePayload: row.response_payload,
      sources: row.sources ?? null,
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
      updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : row.updated_at,
      lastUsedAt:
        row.last_used_at instanceof Date ? row.last_used_at.toISOString() : row.last_used_at,
      similarityScore:
        typeof row.similarity_score === 'number'
          ? Number(row.similarity_score)
          : undefined,
    };
  }
}


/**
 * Express API server for HTS data
 */

// Load environment variables from .env file
import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
// import { createHash } from 'node:crypto';
import { createRepository, getDatabaseConfigFromEnv } from '../db/index.js';
import type { HTSRepository } from '../db/interfaces.js';
import type { HTSRecord } from '../types/index.js';
import {
  fetchGeminiTradeData,
  fetchGeminiPartData,
  type GeminiTradeRequest,
  type GeminiDescriptionRequest,
} from './services/gemini/index.js';
import { calculateTariffWithReciprocal } from '../utils/tariffCalculator.js';
import type { TariffCalculationResult } from '../utils/tariffCalculator.js';

const app = express();
const PORT = process.env.API_PORT ? Number.parseInt(process.env.API_PORT, 10) : 3001;
// const DESCRIPTION_CACHE_MIN_SIMILARITY =
//   process.env.GEMINI_DESCRIPTION_CACHE_MIN_SIMILARITY
//     ? Number.parseFloat(process.env.GEMINI_DESCRIPTION_CACHE_MIN_SIMILARITY)
//     : 0.87;

// Middleware
app.use(cors());
app.use(express.json());

let repository: HTSRepository | null = null;

// function normalizeCacheValue(value?: string | null): string {
//   return (value ?? '').trim().toLowerCase();
// }

function normalizeDescriptionKey(value: string): string {
  return value
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()
    .slice(0, 512);
}

// function buildDescriptionCacheHash(payload: GeminiDescriptionRequest): string {
//   const canonical = JSON.stringify({
//     descriptionKey: normalizeDescriptionKey(payload.partDescription),
//     manufacturer: normalizeCacheValue(payload.manufacturer),
//     mpn: normalizeCacheValue(payload.mpn),
//   });

//   return createHash('sha256').update(canonical).digest('hex');
// }

function coerceQueryParam(value: unknown): string {
  if (value === undefined || value === null) {
    return '';
  }
  if (Array.isArray(value)) {
    return value.join(',');
  }
  if (typeof value === 'object') {
    return JSON.stringify(value);
  }
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value === 'number' || typeof value === 'bigint') {
    return value.toString();
  }
  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }
  if (typeof value === 'symbol') {
    return value.toString();
  }
  if (typeof value === 'function') {
    return value.name || '[function]';
  }
  return '';
}

/**
 * Initialize database connection
 */
async function initDatabase(): Promise<void> {
  const dbConfig = getDatabaseConfigFromEnv();
  if (!dbConfig) {
    console.warn('⚠️  Database not configured. API will not be able to serve data.');
    return;
  }

  try {
    repository = createRepository('postgresql', dbConfig);
    const pgRepo = repository as any;
    if (pgRepo.getConnection) {
      await pgRepo.getConnection().connect();
    }
    console.log('✅ Database connected for API');
    
    // Initialize schema (create tables if they don't exist)
    await repository.initializeSchema();
  } catch (error) {
    console.error('❌ Failed to connect to database:', error);
    throw error;
  }
}

/**
 * Search HTS records
 */
app.get('/api/hts/search', async (req, res): Promise<void> => {
  try {
    if (!repository) {
      res.status(503).json({ error: 'Database not configured' });
      return;
    }

    const { q, chapter, heading, limit = '100', offset = '0' } = req.query;

    let sql = 'SELECT * FROM hts_records WHERE 1=1';
    const params: unknown[] = [];
    let paramIndex = 1;

    if (q) {
      const searchTerm = coerceQueryParam(q);
      sql += ` AND (hts_code ILIKE $${paramIndex} OR description ILIKE $${paramIndex}`;
      params.push(`%${searchTerm}%`);
      const normalizedSearch = searchTerm.replace(/[^0-9A-Za-z]/g, '');
      if (normalizedSearch) {
        sql += ` OR REGEXP_REPLACE(hts_code, '[^0-9A-Za-z]', '', 'g') ILIKE $${paramIndex + 1})`;
        params.push(`%${normalizedSearch}%`);
        paramIndex += 2;
      } else {
        sql += ')';
        paramIndex += 1;
      }
    }

    if (chapter) {
      sql += ` AND LEFT(hts_code, 2) = $${paramIndex}`;
      params.push(chapter);
      paramIndex++;
    }

    if (heading) {
      sql += ` AND heading = $${paramIndex}`;
      params.push(heading);
      paramIndex++;
    }

    sql += ` ORDER BY hts_code LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(
      Number.parseInt(limit as string, 10),
      Number.parseInt(offset as string, 10)
    );

    const pgRepo = repository as any;
    const connection = pgRepo.getConnection();
    
    // Ensure connection is established
    if (!connection.isConnected()) {
      await connection.connect();
    }
    
    const results = await connection.query(sql, params);

    const records = results.map((row: any) => ({
      htsCode: row.hts_code,
      description: row.description || '',
      heading: row.heading || '',
      unitOfQty: row.unit_of_qty || '',
      rateForCategory: row.rate_for_category || '',
      column1General: row.column1_general || '',
      column1Special: row.column1_special || '',
      column2: row.column2 || '',
    }));

    res.json({ records, total: records.length });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * Get record by HTS code
 */
app.get('/api/hts/:htsCode', async (req, res): Promise<void> => {
  try {
    if (!repository) {
      res.status(503).json({ error: 'Database not configured' });
      return;
    }

    const record = await repository.getByHTSCode(req.params.htsCode);
    if (!record) {
      res.status(404).json({ error: 'Record not found' });
      return;
    }

    res.json(record);
  } catch (error) {
    console.error('Get record error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * Get records by chapter
 */
app.get('/api/hts/chapter/:chapter', async (req, res): Promise<void> => {
  try {
    if (!repository) {
      res.status(503).json({ error: 'Database not configured' });
      return;
    }

    const records = await repository.getByChapter(req.params.chapter);
    res.json({ records, total: records.length });
  } catch (error) {
    console.error('Get chapter error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * Get FTA data (records with special rates)
 */
app.get('/api/fta', async (req, res): Promise<void> => {
  try {
    if (!repository) {
      res.status(503).json({ error: 'Database not configured' });
      return;
    }

    const { country, limit = '1000', offset = '0' } = req.query;

    let sql = `SELECT * FROM hts_records 
               WHERE column1_special IS NOT NULL 
               AND column1_special != '' 
               AND column1_special ILIKE '%Free%'`;
    const params: unknown[] = [];
    let paramIndex = 1;

    if (country) {
      sql += ` AND column1_special ILIKE $${paramIndex}`;
      const countryFilter = coerceQueryParam(country);
      params.push(`%${countryFilter}%`);
      paramIndex++;
    }

    sql += ` ORDER BY hts_code LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(
      Number.parseInt(limit as string, 10),
      Number.parseInt(offset as string, 10)
    );

    const pgRepo = repository as any;
    const connection = pgRepo.getConnection();
    
    // Ensure connection is established
    if (!connection.isConnected()) {
      await connection.connect();
    }
    
    const results = await connection.query(sql, params);

    const records = results.map((row: any) => ({
      htsCode: row.hts_code,
      description: row.description || '',
      heading: row.heading || '',
      unitOfQty: row.unit_of_qty || '',
      rateForCategory: row.rate_for_category || '',
      column1General: row.column1_general || '',
      column1Special: row.column1_special || '',
      column2: row.column2 || '',
    }));

    res.json({ records, total: records.length });
  } catch (error) {
    console.error('FTA query error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

interface AdditionalComponentPayload {
  label?: string;
  percentage?: number | string;
}

interface FeeOptionsPayload {
  applyHMF?: boolean;
  hmfRate?: number | string;
  applyMPF?: boolean;
  mpfRate?: number | string;
  mpfMin?: number | string;
  mpfMax?: number | string;
}

interface TariffCalculatorRequestBody {
  htsCode?: string;
  declaredValue?: number | string;
  country?: string;
  applyReciprocal?: boolean;
  additionalComponents?: AdditionalComponentPayload[];
  fees?: FeeOptionsPayload;
}

type BreakdownType = 'duty' | 'fee';

interface TariffBreakdownItem {
  label: string;
  percentage: number | null;
  amount: number | null;
  type: BreakdownType;
}

const DEFAULT_HMF_RATE = 0.125; // percent
const DEFAULT_MPF_RATE = 0.3464; // percent
const DEFAULT_MPF_MIN = 32; // approximate FY25 min
const DEFAULT_MPF_MAX = 624; // approximate FY25 max

function toNumber(value: number | string | undefined): number | null {
  if (value === undefined) {
    return null;
  }
  const num = typeof value === 'number' ? value : Number.parseFloat(value);
  return Number.isFinite(num) ? num : null;
}

function sanitizeAdditionalComponents(
  payload?: AdditionalComponentPayload[]
): Array<{ label: string; percentage: number }> {
  if (!Array.isArray(payload)) {
    return [];
  }

  return payload
    .map((item) => {
      const label = (item.label || '').trim();
      const percentage = toNumber(item.percentage);
      if (!label || percentage === null) {
        return null;
      }
      return { label, percentage };
    })
    .filter((item): item is { label: string; percentage: number } => Boolean(item));
}

function sanitizeFeeOptions(payload?: FeeOptionsPayload) {
  const applyHMF = Boolean(payload?.applyHMF);
  const hmfRate =
    toNumber(payload?.hmfRate) ?? DEFAULT_HMF_RATE;

  const applyMPF = Boolean(payload?.applyMPF);
  const mpfRate =
    toNumber(payload?.mpfRate) ?? DEFAULT_MPF_RATE;
  const mpfMin = toNumber(payload?.mpfMin) ?? DEFAULT_MPF_MIN;
  const mpfMax = toNumber(payload?.mpfMax) ?? DEFAULT_MPF_MAX;

  return {
    applyHMF,
    hmfRate,
    applyMPF,
    mpfRate,
    mpfMin,
    mpfMax,
  };
}

function buildTariffBreakdown(
  calculation: TariffCalculationResult,
  declaredValue: number,
  additionalComponents: Array<{ label: string; percentage: number }>,
  feeOptions: ReturnType<typeof sanitizeFeeOptions>
): {
  breakdown: TariffBreakdownItem[];
  totalDutyAmount: number;
  totalDutyPercentage: number;
  feesAmount: number;
} {
  const breakdown: TariffBreakdownItem[] = [];

  calculation.components.forEach((component) => {
    const amount =
      component.percentage !== null
        ? Number(((declaredValue * component.percentage) / 100).toFixed(2))
        : null;
    breakdown.push({
      label: component.label,
      percentage: component.percentage,
      amount,
      type: 'duty',
    });
  });

  additionalComponents.forEach((component) => {
    const amount = Number(((declaredValue * component.percentage) / 100).toFixed(2));
    breakdown.push({
      label: component.label,
      percentage: component.percentage,
      amount,
      type: 'duty',
    });
  });

  const dutyAmount = breakdown
    .filter((item) => item.type === 'duty')
    .reduce((sum, item) => sum + (item.amount ?? 0), 0);

  const baseDutyPercentage = calculation.totalPercentage ?? 0;
  const extraPercentage = additionalComponents.reduce(
    (sum, component) => sum + component.percentage,
    0
  );
  const totalDutyPercentage = baseDutyPercentage + extraPercentage;

  let feesAmount = 0;

  if (feeOptions.applyHMF && feeOptions.hmfRate) {
    const amount = Number(((declaredValue * feeOptions.hmfRate) / 100).toFixed(2));
    breakdown.push({
      label: 'Harbor Maintenance Fee (HMF)',
      percentage: feeOptions.hmfRate,
      amount,
      type: 'fee',
    });
    feesAmount += amount;
  }

  if (feeOptions.applyMPF && feeOptions.mpfRate) {
    let amount = (declaredValue * feeOptions.mpfRate) / 100;
    amount = Math.max(amount, feeOptions.mpfMin ?? amount);
    amount = Math.min(amount, feeOptions.mpfMax ?? amount);
    amount = Number(amount.toFixed(2));

    breakdown.push({
      label: 'Merchandise Processing Fee (MPF)',
      percentage: feeOptions.mpfRate,
      amount,
      type: 'fee',
    });
    feesAmount += amount;
  }

  return {
    breakdown,
    totalDutyAmount: Number(dutyAmount.toFixed(2)),
    totalDutyPercentage,
    feesAmount: Number(feesAmount.toFixed(2)),
  };
}

/**
 * Tariff calculator endpoint
 */
app.post('/api/calculator/tariff', async (req, res): Promise<void> => {
  try {
    if (!repository) {
      res.status(503).json({ error: 'Database not configured' });
      return;
    }

    const {
      htsCode,
      declaredValue,
      country,
      applyReciprocal,
      additionalComponents: additionalComponentsPayload,
      fees: feePayload,
    } =
      (req.body as TariffCalculatorRequestBody) ?? {};

    if (!htsCode || typeof htsCode !== 'string') {
      res.status(400).json({ error: 'htsCode is required' });
      return;
    }

    const value =
      typeof declaredValue === 'string'
        ? Number.parseFloat(declaredValue)
        : typeof declaredValue === 'number'
        ? declaredValue
        : NaN;

    if (!Number.isFinite(value) || value < 0) {
      res
        .status(400)
        .json({ error: 'declaredValue must be a positive number (USD)' });
      return;
    }

    const record = await repository.getByHTSCode(htsCode.trim());
    if (!record) {
      res.status(404).json({ error: `HTS code ${htsCode} not found` });
      return;
    }

    const calculation = calculateTariffWithReciprocal(record, {
      country,
      applyReciprocal,
    });

    const additionalComponents = sanitizeAdditionalComponents(additionalComponentsPayload);
    const feeOptions = sanitizeFeeOptions(feePayload);
    const { breakdown, totalDutyAmount, totalDutyPercentage, feesAmount } =
      buildTariffBreakdown(calculation, value, additionalComponents, feeOptions);

    res.json({
      data: {
        ...calculation,
        totalDutyPercentage,
        declaredValue: value,
        currency: 'USD',
        breakdown,
        totalDutyAmount,
        feesAmount,
        landedCost: Number((value + totalDutyAmount + feesAmount).toFixed(2)),
      },
    });
  } catch (error) {
    console.error('Tariff calculator error:', error);
    res.status(500).json({ error: 'Failed to calculate tariff' });
  }
});

/**
 * Fetch trade data for a manufacturer/part using Gemini
 */
app.post('/api/gemini/trade-data', async (req, res): Promise<void> => {
  try {
    const { manufacturer, mpn } = req.body as Partial<GeminiTradeRequest>;

    if (!manufacturer || !mpn) {
      res.status(400).json({
        error: 'manufacturer and mpn are required in the request body',
      });
      return;
    }

    // if (repository) {
    //   const cached = await repository.getGeminiTradeCache(manufacturer, mpn);
    //   if (cached) {
    //     res.json({ data: cached.responsePayload, meta: { cache: 'hit' } });
    //     return;
    //   }
    // }

    const requestPayload: GeminiTradeRequest = { manufacturer, mpn };
    const data = await fetchGeminiTradeData(requestPayload);

    if (repository) {
      await repository.saveGeminiTradeCache({
        manufacturer,
        mpn,
        requestPayload,
        responsePayload: data,
        sources: data.sources ?? null,
      });
    }

    res.json({ data });
  } catch (error) {
    console.error('Gemini trade data error:', error);

    if (
      error instanceof Error &&
      error.message.includes('GEMINI_API_KEY not configured')
    ) {
      res.status(503).json({ error: error.message });
      return;
    }

    res.status(500).json({
      error:
        error instanceof Error
          ? error.message
          : 'Failed to fetch trade data from Gemini',
    });
  }
});

/**
 * Fetch HTS/COO/rate based on a free-form part description
 */
app.post('/api/gemini/hts-from-description', async (req, res): Promise<void> => {
  try {
    const { partDescription, manufacturer, mpn } =
      req.body as Partial<GeminiDescriptionRequest>;

    if (!partDescription || partDescription.trim().length < 10) {
      res.status(400).json({
        error:
          'partDescription is required (minimum 10 characters) to run classification',
      });
      return;
    }

    const requestPayload: GeminiDescriptionRequest = {
      partDescription,
      mpn,
      manufacturer,
    };

    const descriptionKey = normalizeDescriptionKey(partDescription);
    let requestHash: string | null = null;

    // if (repository) {
    //   requestHash = buildDescriptionCacheHash(requestPayload);
    //   const cached = await repository.getGeminiDescriptionCache(requestHash);
    //   if (cached) {
    //     res.json({ data: cached.responsePayload, meta: { cache: 'hit' } });
    //     return;
    //   }

    //   const fuzzyMatch = await repository.findSimilarGeminiDescriptionCache({
    //     descriptionKey,
    //     manufacturer,
    //     minimumSimilarity: DESCRIPTION_CACHE_MIN_SIMILARITY,
    //   });

    //   if (fuzzyMatch) {
    //     res.json({
    //       data: fuzzyMatch.responsePayload,
    //       meta: {
    //         cache: 'fuzzy-hit',
    //         similarity: fuzzyMatch.similarityScore,
    //         matchedDescription: fuzzyMatch.partDescription,
    //       },
    //     });
    //     return;
    //   }
    // }

    const data = await fetchGeminiPartData(requestPayload);

    if (repository && requestHash) {
      await repository.saveGeminiDescriptionCache({
        requestHash,
        descriptionKey,
        partDescription,
        manufacturer,
        mpn,
        requestPayload,
        responsePayload: data,
        sources: data.sources ?? null,
      });
    }

    res.json({ data });
  } catch (error) {
    console.error('Gemini description classification error:', error);

    if (
      error instanceof Error &&
      error.message.includes('GEMINI_API_KEY not configured')
    ) {
      res.status(503).json({ error: error.message });
      return;
    }

    res.status(500).json({
      error:
        error instanceof Error
          ? error.message
          : 'Failed to classify description via Gemini',
    });
  }
});

/**
 * Get statistics
 */
app.get('/api/stats', async (_req, res): Promise<void> => {
  try {
    if (!repository) {
      res.status(503).json({ error: 'Database not configured' });
      return;
    }

    const connection = (repository as any).getConnection();
    
    // Ensure connection is established
    if (!connection.isConnected()) {
      await connection.connect();
    }
    
    const totalCount = await repository.getCount();
    
    const ftaCountResult = await connection.query(
      `SELECT COUNT(*) as count FROM hts_records 
       WHERE column1_special IS NOT NULL 
       AND column1_special != '' 
       AND column1_special ILIKE '%Free%'`
    );
    const ftaCount = Number.parseInt(ftaCountResult[0]?.count || '0', 10);

    const chaptersResult = await connection.query(
      `SELECT DISTINCT SUBSTRING(hts_code, 1, 2) as chapter 
       FROM hts_records 
       WHERE hts_code IS NOT NULL 
       AND LENGTH(hts_code) >= 2
       ORDER BY chapter`
    );
    const chapters = chaptersResult.map((r: any) => String(r.chapter || '').trim()).filter((c: string) => c.length > 0);

    res.json({
      totalRecords: totalCount,
      ftaRecords: ftaCount,
      chapters: chapters.length,
      chapterList: chapters,
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

interface ReciprocalTariffRequest {
  htsCode: string;
  country?: string;
  applyReciprocal?: boolean;
  // Optional: Provide tariff rates directly if HTS code not in database
  column1General?: string;
  column1Special?: string;
  column2?: string;
  description?: string;
}

app.post('/api/tariffs/reciprocal', async (req, res): Promise<void> => {
  try {
    const { htsCode, country, applyReciprocal, column1General, column1Special, column2, description } =
      req.body as Partial<ReciprocalTariffRequest>;

    if (!htsCode || typeof htsCode !== 'string') {
      res.status(400).json({ error: 'htsCode is required' });
      return;
    }

    let record: HTSRecord | null = null;

    // Try to get from database first
    if (repository) {
      record = await repository.getByHTSCode(htsCode);
    }

    // If not in database, use provided rates or create a minimal record
    if (!record) {
      // If rates are provided in request, use them
      if (column1General || column1Special || column2) {
        record = {
          htsCode,
          description: description || `HTS Code ${htsCode} (not in database)`,
          heading: htsCode.substring(0, 4) || '',
          unitOfQty: '',
          rateForCategory: '',
          column1General: column1General || '',
          column1Special: column1Special || '',
          column2: column2 || '',
        };
      } else {
        // If no rates provided and not in DB, return helpful error
        res.status(404).json({
          error: `HTS code ${htsCode} not found in database`,
          message: 'This HTS code is not in the imported HTS data. You can provide tariff rates directly in the request body using: column1General, column1Special, and/or column2 fields.',
          suggestion: 'Try importing the latest HTS data, or provide the tariff rates in the request body.',
        });
        return;
      }
    }

    const result = calculateTariffWithReciprocal(record, {
      country,
      applyReciprocal,
    });

    res.json({
      data: result,
      meta: {
        source: record.description.includes('not in database') ? 'request-body' : 'database',
      },
    });
  } catch (error) {
    console.error('Reciprocal tariff calculation error:', error);
    res.status(500).json({
      error:
        error instanceof Error
          ? error.message
          : 'Failed to calculate reciprocal tariff',
    });
  }
});

/**
 * Health check
 */
app.get('/api/health', (_req, res) => {
  res.json({ 
    status: 'ok', 
    database: repository ? 'connected' : 'not configured' 
  });
});

/**
 * Start server
 */
export async function startServer(): Promise<void> {
  await initDatabase();
  
  app.listen(PORT, () => {
    console.log(`🚀 API server running on http://localhost:${PORT}`);
    console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
  });
}

// Start server if run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  await startServer();
}


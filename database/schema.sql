-- HTS Database Schema for PostgreSQL
-- This schema can be used to manually create the database structure

-- Required extensions
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Create the main HTS records table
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

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_hts_code ON hts_records(hts_code);
CREATE INDEX IF NOT EXISTS idx_heading ON hts_records(heading);
CREATE INDEX IF NOT EXISTS idx_created_at ON hts_records(created_at);

-- Gemini trade cache table (stores responses for manufacturer + MPN lookups)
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

-- Gemini description cache table (stores responses for free-form description lookups)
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

CREATE INDEX IF NOT EXISTS idx_gemini_description_cache_description
    ON gemini_description_cache
    USING GIN (description_key gin_trgm_ops);

-- Optional: Create a view for chapter-based queries
CREATE OR REPLACE VIEW hts_by_chapter AS
SELECT 
    LEFT(hts_code, 2) AS chapter,
    COUNT(*) AS record_count,
    MIN(created_at) AS first_created,
    MAX(updated_at) AS last_updated
FROM hts_records
GROUP BY LEFT(hts_code, 2)
ORDER BY chapter;

-- Optional: Create a function to get chapter statistics
CREATE OR REPLACE FUNCTION get_chapter_stats(chapter_num VARCHAR(2))
RETURNS TABLE (
    chapter VARCHAR(2),
    total_records BIGINT,
    last_updated TIMESTAMP
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        LEFT(hts_code, 2)::VARCHAR(2) AS chapter,
        COUNT(*)::BIGINT AS total_records,
        MAX(updated_at) AS last_updated
    FROM hts_records
    WHERE LEFT(hts_code, 2) = chapter_num
    GROUP BY LEFT(hts_code, 2);
END;
$$ LANGUAGE plpgsql;


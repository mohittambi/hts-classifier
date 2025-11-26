/**
 * Database factory for creating repository instances
 * This allows easy swapping of database implementations
 */

import type { DatabaseConfig, HTSRepository } from './interfaces.js';
import { PostgreSQLHTSRepository } from './postgres/repository.js';

/**
 * Database type enum
 */
export type DatabaseType = 'postgresql' | 'postgres';

/**
 * Create a database repository instance
 * @param type - Database type
 * @param config - Database configuration
 * @returns Repository instance
 */
export function createRepository(
  type: DatabaseType,
  config: DatabaseConfig
): HTSRepository {
  switch (type) {
    case 'postgresql':
    case 'postgres':
      return new PostgreSQLHTSRepository(config);
    default:
      throw new Error(`Unsupported database type: ${type}`);
  }
}

/**
 * Get database configuration from environment variables
 */
export function getDatabaseConfigFromEnv(): DatabaseConfig | null {
  const host = process.env.DB_HOST;
  const port = process.env.DB_PORT;
  const database = process.env.DB_NAME || process.env.DB_DATABASE;
  const user = process.env.DB_USER;
  const password = process.env.DB_PASSWORD;

  // Check required fields (password can be empty for local development)
  if (!host || !database || !user) {
    return null;
  }
  
  // If password is not set, use empty string (for local peer authentication)
  const dbPassword = password || '';

  return {
    host,
    port: port ? parseInt(port, 10) : 5432,
    database,
    user,
    password: dbPassword,
    ssl: process.env.DB_SSL === 'true',
    connectionTimeout: process.env.DB_CONNECTION_TIMEOUT
      ? parseInt(process.env.DB_CONNECTION_TIMEOUT, 10)
      : 10000,
  };
}


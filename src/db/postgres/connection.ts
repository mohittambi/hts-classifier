/**
 * PostgreSQL database connection implementation
 */

import { Pool, Client } from 'pg';
import type { DatabaseConnection, DatabaseConfig } from '../interfaces.js';

/**
 * PostgreSQL connection implementation
 */
export class PostgreSQLConnection implements DatabaseConnection {
  private pool: Pool | null = null;
  private client: Client | null = null;
  private config: DatabaseConfig;
  private inTransaction = false;

  constructor(config: DatabaseConfig) {
    this.config = config;
  }

  async connect(): Promise<void> {
    if (this.pool) {
      return; // Already connected
    }

    this.pool = new Pool({
      host: this.config.host,
      port: this.config.port,
      database: this.config.database,
      user: this.config.user,
      password: this.config.password,
      ssl: this.config.ssl ? { rejectUnauthorized: false } : false,
      connectionTimeoutMillis: this.config.connectionTimeout || 10000,
      max: 20, // Maximum pool size
      idleTimeoutMillis: 30000,
    });

    // Test connection
    try {
      await this.pool.query('SELECT NOW()');
      console.log('✅ Connected to PostgreSQL database');
    } catch (error) {
      console.error('❌ Failed to connect to PostgreSQL:', error instanceof Error ? error.message : String(error));
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.end();
      this.client = null;
    }
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
      console.log('Disconnected from PostgreSQL database');
    }
  }

  isConnected(): boolean {
    return this.pool !== null;
  }

  async query<T = unknown>(sql: string, params?: unknown[]): Promise<T[]> {
    if (!this.pool) {
      throw new Error('Database not connected. Call connect() first.');
    }

    try {
      const result = await this.pool.query(sql, params);
      return result.rows as T[];
    } catch (error) {
      console.error('Database query error:', error instanceof Error ? error.message : String(error));
      console.error('SQL:', sql);
      throw error;
    }
  }

  async beginTransaction(): Promise<void> {
    if (this.inTransaction) {
      throw new Error('Transaction already in progress');
    }

    if (!this.pool) {
      await this.connect();
    }

    // For transactions, we need a dedicated client
    this.client = new Client({
      host: this.config.host,
      port: this.config.port,
      database: this.config.database,
      user: this.config.user,
      password: this.config.password,
      ssl: this.config.ssl ? { rejectUnauthorized: false } : false,
    });

    await this.client.connect();
    await this.client.query('BEGIN');
    this.inTransaction = true;
  }

  async commit(): Promise<void> {
    if (!this.client || !this.inTransaction) {
      throw new Error('No active transaction');
    }

    await this.client.query('COMMIT');
    await this.client.end();
    this.client = null;
    this.inTransaction = false;
  }

  async rollback(): Promise<void> {
    if (!this.client || !this.inTransaction) {
      throw new Error('No active transaction');
    }

    await this.client.query('ROLLBACK');
    await this.client.end();
    this.client = null;
    this.inTransaction = false;
  }

  /**
   * Get the pool for direct access (used by repository)
   */
  getPool(): Pool {
    if (!this.pool) {
      throw new Error('Database not connected');
    }
    return this.pool;
  }

  /**
   * Get the client for transaction operations
   */
  getClient(): Client | null {
    return this.client;
  }
}


/**
 * API client for HTS data
 */

import axios from 'axios';
import type {
  HTSRecord,
  SearchResponse,
  StatsResponse,
  GeminiTradeResponse,
  GeminiDescriptionResponse,
  TariffCalculatorResponse,
} from '../types/index.js';

const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface SearchParams {
  q?: string;
  chapter?: string;
  heading?: string;
  limit?: number;
  offset?: number;
}

export const htsApi = {
  /**
   * Search HTS records
   */
  async search(params: SearchParams): Promise<SearchResponse> {
    const response = await api.get<SearchResponse>('/hts/search', { params });
    return response.data;
  },

  /**
   * Get record by HTS code
   */
  async getByCode(htsCode: string): Promise<HTSRecord> {
    const response = await api.get<HTSRecord>(`/hts/${htsCode}`);
    return response.data;
  },

  /**
   * Get records by chapter
   */
  async getByChapter(chapter: string): Promise<SearchResponse> {
    const response = await api.get<SearchResponse>(`/hts/chapter/${chapter}`);
    return response.data;
  },

  /**
   * Get FTA data
   */
  async getFTA(country?: string, limit?: number, offset?: number): Promise<SearchResponse> {
    const response = await api.get<SearchResponse>('/fta', {
      params: { country, limit, offset },
    });
    return response.data;
  },

  /**
   * Get statistics
   */
  async getStats(): Promise<StatsResponse> {
    const response = await api.get<StatsResponse>('/stats');
    return response.data;
  },

  /**
   * Health check
   */
  async healthCheck(): Promise<{ status: string; database: string }> {
    const response = await api.get<{ status: string; database: string }>('/health');
    return response.data;
  },

  /**
   * Gemini trade data lookup
   */
  async getGeminiTradeData(payload: { manufacturer: string; mpn: string }): Promise<GeminiTradeResponse> {
    const response = await api.post<{ data: GeminiTradeResponse }>('/gemini/trade-data', payload);
    return response.data.data;
  },

  /**
   * Gemini HTS classification from description
   */
  async getGeminiDescriptionData(payload: { partDescription: string; manufacturer?: string; mpn?: string }): Promise<GeminiDescriptionResponse> {
    const response = await api.post<{ data: GeminiDescriptionResponse }>('/gemini/hts-from-description', payload);
    return response.data.data;
  },

  /**
   * Tariff calculator
   */
  async calculateTariff(payload: {
    htsCode: string;
    declaredValue: number;
    country?: string;
    applyReciprocal?: boolean;
  }): Promise<TariffCalculatorResponse> {
    const response = await api.post<{ data: TariffCalculatorResponse }>('/calculator/tariff', payload);
    return response.data.data;
  },
};


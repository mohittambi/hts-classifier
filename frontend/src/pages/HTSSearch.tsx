import React, { useState, useEffect } from 'react';
import { SearchBar } from '../components/SearchBar.js';
import { HTSTable } from '../components/HTSTable.js';
import { FilterPanel } from '../components/FilterPanel.js';
import { LoadingSpinner } from '../components/LoadingSpinner.js';
import { Modal } from '../components/Modal.js';
import { htsApi } from '../utils/api.js';
import { getAllCountries } from '../utils/countryMapping.js';
import type { HTSRecord, StatsResponse } from '../types/index.js';

export const HTSSearch: React.FC = () => {
  const [records, setRecords] = useState<HTSRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChapter, setSelectedChapter] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('');
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<HTSRecord | null>(null);

  const countries = getAllCountries();

  useEffect(() => {
    loadStats();
  }, []);

  useEffect(() => {
    performSearch();
  }, [searchQuery, selectedChapter, selectedCountry]);

  const loadStats = async () => {
    try {
      const statsData = await htsApi.getStats();
      setStats(statsData);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const performSearch = async () => {
    setLoading(true);
    try {
      if (selectedCountry) {
        // Search FTA data
        const response = await htsApi.getFTA(selectedCountry, 500);
        let filtered = response.records;

        if (searchQuery) {
          filtered = filtered.filter(
            (r) =>
              r.htsCode.includes(searchQuery) ||
              r.description.toLowerCase().includes(searchQuery.toLowerCase())
          );
        }

        if (selectedChapter) {
          filtered = filtered.filter((r) => r.htsCode.startsWith(selectedChapter));
        }

        setRecords(filtered);
      } else {
        // Regular search
        const response = await htsApi.search({
          q: searchQuery || undefined,
          chapter: selectedChapter || undefined,
          limit: 500,
        });
        setRecords(response.records);
      }
    } catch (error) {
      console.error('Search error:', error);
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };

  const handleRowClick = (record: HTSRecord) => {
    setSelectedRecord(record);
  };

  const handleCountryClick = (countryCode: string) => {
    setSelectedCountry(countryCode);
    // Scroll to top to show filtered results
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="hts-search-page">
      <header className="page-header">
        <h1>HTS Data Search</h1>
        {stats && (
          <div className="stats">
            <span>Total Records: {stats.totalRecords.toLocaleString()}</span>
            <span>FTA Records: {stats.ftaRecords.toLocaleString()}</span>
            <span>Chapters: {stats.chapters}</span>
          </div>
        )}
      </header>

      <div className="search-controls">
        <div className="search-bar-panel">
          <SearchBar onSearch={handleSearch} />
        </div>
        <FilterPanel
          chapters={stats?.chapterList || []}
          selectedChapter={selectedChapter}
          selectedCountry={selectedCountry}
          onChapterChange={setSelectedChapter}
          onCountryChange={setSelectedCountry}
          countries={countries}
          className="inline-filter-panel"
        />
      </div>

      {loading && <LoadingSpinner />}

      {!loading && (
        <div className="content-area">
          <div className="results-header">
            <h2>Results ({records.length.toLocaleString()})</h2>
            {searchQuery && (
              <div className="info-text">
                Searching for: "{searchQuery}"
              </div>
            )}
          </div>
          <HTSTable 
            records={records} 
            onRowClick={handleRowClick}
            onCountryClick={handleCountryClick}
          />
        </div>
      )}

      <Modal
        isOpen={!!selectedRecord}
        onClose={() => setSelectedRecord(null)}
        title="Record Details"
      >
        {selectedRecord && (
          <div className="detail-content">
            <div className="detail-item">
              <strong>HTS Code:</strong>
              <span>{selectedRecord.htsCode}</span>
            </div>
            <div className="detail-item">
              <strong>Description:</strong>
              <span>{selectedRecord.description || 'N/A'}</span>
            </div>
            <div className="detail-item">
              <strong>Heading:</strong>
              <span>{selectedRecord.heading || 'N/A'}</span>
            </div>
            <div className="detail-item">
              <strong>Unit of Quantity:</strong>
              <span>{selectedRecord.unitOfQty || 'N/A'}</span>
            </div>
            <div className="detail-item">
              <strong>Rate for Category:</strong>
              <span>{selectedRecord.rateForCategory || 'N/A'}</span>
            </div>
            <div className="detail-item">
              <strong>Column 1 General:</strong>
              <span>{selectedRecord.column1General || 'N/A'}</span>
            </div>
            <div className="detail-item">
              <strong>Column 1 Special:</strong>
              <span>{selectedRecord.column1Special || 'N/A'}</span>
            </div>
            <div className="detail-item">
              <strong>Column 2:</strong>
              <span>{selectedRecord.column2 || 'N/A'}</span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};


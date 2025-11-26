import React, { useEffect, useMemo, useState } from 'react';
import { HTSTable } from '../components/HTSTable.js';
import { LoadingSpinner } from '../components/LoadingSpinner.js';
import { SearchBar } from '../components/SearchBar.js';
import { htsApi } from '../utils/api.js';
import { extractCountries, getAllCountries } from '../utils/countryMapping.js';
import type { HTSRecord, StatsResponse } from '../types/index.js';

export const FTAData: React.FC = () => {
  const [allRecords, setAllRecords] = useState<HTSRecord[]>([]);
  const [records, setRecords] = useState<HTSRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [countryStats, setCountryStats] = useState<Record<string, number>>({});

  const countries = useMemo(() => getAllCountries(), []);

  useEffect(() => {
    loadStats();
    loadFTAData();
  }, []);

  useEffect(() => {
    loadFTAData();
  }, [selectedCountry]);

  useEffect(() => {
    if (!searchQuery) {
      setRecords(allRecords);
      return;
    }

    const normalized = searchQuery.toLowerCase();
    setRecords(
      allRecords.filter(
        (record) =>
          record.htsCode.toLowerCase().includes(normalized) ||
          record.description.toLowerCase().includes(normalized) ||
          record.heading.toLowerCase().includes(normalized)
      )
    );
  }, [searchQuery, allRecords]);

  const loadStats = async () => {
    try {
      const statsData = await htsApi.getStats();
      setStats(statsData);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const loadFTAData = async () => {
    setLoading(true);
    try {
      const response = await htsApi.getFTA(selectedCountry || undefined, 5000);
      setAllRecords(response.records);
      setRecords(response.records);

      const counts: Record<string, number> = {};
      response.records.forEach((record) => {
        extractCountries(record.column1Special).forEach((country) => {
          counts[country.code] = (counts[country.code] || 0) + 1;
        });
      });
      setCountryStats(counts);
    } catch (error) {
      console.error('Failed to load FTA data:', error);
      setAllRecords([]);
      setRecords([]);
      setCountryStats({});
    } finally {
      setLoading(false);
    }
  };

  const formattedCountryStats = useMemo(() => {
    return Object.entries(countryStats)
      .map(([code, count]) => {
        const country = countries.find((c) => c.code === code);
        return {
          code,
          name: country?.name || code,
          count,
        };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [countryStats, countries]);

  return (
    <div className="fta-data-page">
      <header className="page-header">
        <div>
          <h1>Free Trade Agreement Insights</h1>
          <p className="muted">
            Discover tariff lines that reference preferential trade programs. Filter by FTA partner,
            search by HS code or description, and review which countries have the widest coverage.
          </p>
        </div>
        {stats && (
          <div className="stats">
            <span>FTA-Eligible Lines: {stats.ftaRecords.toLocaleString()}</span>
            <span>Chapters Covered: {stats.chapterList.length}</span>
          </div>
        )}
      </header>

      <div className="search-controls">
        <div className="search-bar-panel">
          <SearchBar
            onSearch={setSearchQuery}
            placeholder="Search by HTS code, commodity description, or heading…"
          />
        </div>
        <div className="inline-filter-panel fta-inline-filters">
          <div className="filter-group">
            <label htmlFor="fta-country">FTA country</label>
            <select
              id="fta-country"
              value={selectedCountry}
              onChange={(event) => setSelectedCountry(event.target.value)}
            >
              <option value="">All partners</option>
              {countries.map((country) => (
                <option key={country.code} value={country.code}>
                  {country.name}
                </option>
              ))}
            </select>
          </div>
          <div className="metric-pills">
            <div className="metric-pill">
              <span className="label">Visible results</span>
              <span className="value">{records.length.toLocaleString()}</span>
            </div>
            <div className="metric-pill secondary">
              <span className="label">Filter</span>
              <span className="value">
                {selectedCountry
                  ? countries.find((c) => c.code === selectedCountry)?.name || selectedCountry
                  : 'All partners'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <section className="card fta-country-card">
        <div className="section-header">
          <div>
            <h2>Partner program spotlight</h2>
            <p className="muted">
              Top eight partners ranked by the number of tariff lines that reference their
              agreements in Column&nbsp;1 Special rates.
            </p>
          </div>
        </div>
        {formattedCountryStats.length === 0 ? (
          <p className="muted">
            No partner-specific references were detected for the current selection.
          </p>
        ) : (
          <div className="country-stats-grid">
            {formattedCountryStats.map((entry) => (
              <div key={entry.code} className="country-insight-card">
                <div className="country-tag">{entry.code}</div>
                <div className="country-name">{entry.name}</div>
                <div className="country-count">
                  <strong>{entry.count.toLocaleString()}</strong>
                  <span>referenced lines</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        {loading ? (
          <LoadingSpinner />
        ) : (
          <>
            <div className="results-header">
              <h2>FTA Records ({records.length.toLocaleString()})</h2>
              <div className="info-text">
                {selectedCountry
                  ? `Filtered by ${countries.find((c) => c.code === selectedCountry)?.name || selectedCountry}`
                  : 'Showing all tariff lines with at least one FTA/special rate reference.'}
              </div>
            </div>
            <HTSTable
              records={records}
              onCountryClick={(countryCode) => {
                setSelectedCountry(countryCode);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </>
        )}
      </section>
    </div>
  );
};


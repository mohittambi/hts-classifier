import React, { useState } from 'react';
import { htsApi } from '../utils/api.js';
import type { GeminiTradeResponse, Chapter99TariffInfo } from '../types/index.js';
import { LoadingSpinner } from '../components/LoadingSpinner.js';

export const GeminiTrade: React.FC = () => {
  const [manufacturer, setManufacturer] = useState('');
  const [mpn, setMpn] = useState('');
  const [result, setResult] = useState<GeminiTradeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setResult(null);

    if (!manufacturer.trim() || !mpn.trim()) {
      setError('Manufacturer and MPN are required.');
      return;
    }

    try {
      setLoading(true);
      const data = await htsApi.getGeminiTradeData({
        manufacturer: manufacturer.trim(),
        mpn: mpn.trim(),
      });
      setResult(data);
    } catch (err: any) {
      setError(
        err?.response?.data?.error ||
          err?.message ||
          'Unable to fetch Gemini trade data.'
      );
    } finally {
      setLoading(false);
    }
  };

  const renderChapter99 = (entries?: Chapter99TariffInfo[]) => {
    if (!entries || entries.length === 0) {
      return <p className="muted">No Chapter 99 duties were reported.</p>;
    }

    return (
      <div className="card-grid">
        {entries.map((entry, index) => (
          <div className="info-card" key={`${entry.type}-${index}`}>
            <h4>{entry.type}</h4>
            <p>
              <strong>HTS 99 Code:</strong> {entry.hts_99_subheading}
            </p>
            <p>
              <strong>Additional Duty:</strong> {entry.additional_duty_rate}
            </p>
            <p className="muted">{entry.status_note}</p>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="gemini-trade-page">
      <header className="page-header">
        <div>
          <h1>Trade Data Calculator</h1>
          <p className="muted">
            Provide a manufacturer and MPN to retrieve enriched classification,
            duty, and compliance insights using.
          </p>
        </div>
      </header>

      <section className="card">
        <form className="trade-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="manufacturer">Manufacturer</label>
            <input
              id="manufacturer"
              type="text"
              value={manufacturer}
              onChange={(e) => setManufacturer(e.target.value)}
              placeholder="e.g., YAGEO"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="mpn">MPN</label>
            <input
              id="mpn"
              type="text"
              value={mpn}
              onChange={(e) => setMpn(e.target.value)}
              placeholder="e.g., RC0805FR-071K69L"
              required
            />
          </div>
          <button type="submit" className="primary-button" disabled={loading}>
            {loading ? 'Fetching...' : 'Calculate'}
          </button>
        </form>
        {error && <p className="error-text">{error}</p>}
      </section>

      {loading && (
        <div className="card">
          <LoadingSpinner label="Gathering trade data..." />
        </div>
      )}

      {result && !loading && (
        <section className="card result-card">
          <div className="result-header">
            <div>
              <h2>{result.mpn}</h2>
              <p className="muted">{result.manufacturer}</p>
            </div>
            <div className="badge">
              Confidence: {result.classification_confidence || 'N/A'}
            </div>
          </div>

          <div className="card-grid">
            <div className="info-card">
              <h3>Primary HTS</h3>
              <p className="hts-code">{result.hts_code_primary}</p>
              <p>{result.hts_long_description || 'Description unavailable'}</p>
            </div>

            <div className="info-card">
              <h3>Duty Overview</h3>
              <p>
                <strong>MFN Duty:</strong> {result.duty_mfn}
              </p>
              <p>
                <strong>Additional Duties:</strong> {result.duty_additional}
              </p>
              <p>
                <strong>Reciprocity:</strong> {result.reciprocal_tariff_notes}
              </p>
            </div>

            <div className="info-card">
              <h3>FTA Applicability</h3>
              <p>{result.fta_applicability}</p>
              <p>
                <strong>COO Inferred:</strong>{' '}
                {result.country_of_origin_inferred}
              </p>
            </div>
          </div>

          {result.technical_summary && (
            <div className="info-card">
              <h3>Technical Summary</h3>
              <ul className="key-list">
                <li>
                  <strong>Material / Construction:</strong>{' '}
                  {result.technical_summary.material_construction}
                </li>
                <li>
                  <strong>Function / Type:</strong>{' '}
                  {result.technical_summary.function_type}
                </li>
                <li>
                  <strong>Key Parameter:</strong>{' '}
                  {result.technical_summary.key_parameter}
                </li>
              </ul>
            </div>
          )}

          {result.hts_alternatives && result.hts_alternatives.length > 0 && (
            <div className="info-card">
              <h3>HTS Alternatives</h3>
              <ul className="key-list">
                {result.hts_alternatives.map((alt, index) => (
                  <li key={`${alt.code}-${index}`}>
                    <strong>{alt.code}:</strong> {alt.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="info-card">
            <h3>Chapter 99 Duties</h3>
            {renderChapter99(result.chapter_99_tariffs_applied)}
          </div>

          <div className="info-card">
            <h3>Reasoning</h3>
            <p>{result.reasoning_summary}</p>
          </div>

          <div className="info-card">
            <h3>Sources</h3>
            {result.sources && result.sources.length > 0 ? (
              <ul className="key-list">
                {result.sources.map((source, index) => (
                  <li key={`${source}-${index}`}>
                    <a href={source} target="_blank" rel="noreferrer">
                      {source}
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">No sources provided.</p>
            )}
          </div>
        </section>
      )}
    </div>
  );
};


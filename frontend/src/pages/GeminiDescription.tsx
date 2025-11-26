import React, { useState } from 'react';
import { htsApi } from '../utils/api.js';
import type {
  GeminiDescriptionResponse,
  Chapter99TariffInfo,
  HTSAlternative,
} from '../types/index.js';
import { LoadingSpinner } from '../components/LoadingSpinner.js';

export const GeminiDescription: React.FC = () => {
  const [partDescription, setPartDescription] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [mpn, setMpn] = useState('');
  const [result, setResult] = useState<GeminiDescriptionResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setResult(null);

    if (!partDescription.trim() || partDescription.trim().length < 10) {
      setError('Part description must be at least 10 characters long.');
      return;
    }

    try {
      setLoading(true);
      const data = await htsApi.getGeminiDescriptionData({
        partDescription: partDescription.trim(),
        manufacturer: manufacturer.trim() || undefined,
        mpn: mpn.trim() || undefined,
      });
      setResult(data);
    } catch (err: any) {
      setError(
        err?.response?.data?.error ||
          err?.message ||
          'Unable to fetch Gemini classification.'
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

  const renderAlternatives = (alts?: HTSAlternative[]) => {
    if (!alts || alts.length === 0) {
      return <p className="muted">No alternative HTS codes suggested.</p>;
    }

    return (
      <ul className="key-list">
        {alts.map((alt, index) => (
          <li key={`${alt.code}-${index}`}>
            <strong>{alt.code}:</strong> {alt.reason}
          </li>
        ))}
      </ul>
    );
  };

  return (
    <div className="gemini-trade-page">
      <header className="page-header">
        <div>
          <h1>HTS Details From Description</h1>
          <p className="muted">
            Paste a part description (manufacturer and MPN optional) to infer classification, duties, and compliance details.
          </p>
        </div>
      </header>

      <section className="card">
        <form className="trade-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="partDescription">Part Description</label>
            <textarea
              id="partDescription"
              value={partDescription}
              onChange={(e) => setPartDescription(e.target.value)}
              placeholder="Shielded twisted pair cable assembly with molded RJ45 connectors, CAT6A, 1 m"
              rows={3}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="manufacturer">Manufacturer (optional)</label>
            <input
              id="manufacturer"
              type="text"
              value={manufacturer}
              onChange={(e) => setManufacturer(e.target.value)}
              placeholder="e.g., YAGEO"
            />
          </div>
          <div className="form-group">
            <label htmlFor="mpn">MPN (optional)</label>
            <input
              id="mpn"
              type="text"
              value={mpn}
              onChange={(e) => setMpn(e.target.value)}
              placeholder="e.g., RC0805FR-071K69L"
            />
          </div>
          <button type="submit" className="primary-button" disabled={loading}>
            {loading ? 'Classifying...' : 'Classify'}
          </button>
        </form>
        {error && <p className="error-text">{error}</p>}
      </section>

      {loading && (
        <div className="card">
          <LoadingSpinner label="Running Gemini classification..." />
        </div>
      )}

      {result && !loading && (
        <section className="card result-card">
          <div className="result-header">
            <div>
              <h2>{result.hts_code_primary}</h2>
              <p className="muted">{result.hts_long_description}</p>
            </div>
            <div className="badge">
              Confidence: {result.classification_confidence || 'N/A'}
            </div>
          </div>

          <div className="card-grid">
            <div className="info-card">
              <h3>Country & FTA</h3>
              <p>
                <strong>COO Inferred:</strong> {result.country_of_origin_inferred}
              </p>
              <p>
                <strong>FTA Applicability:</strong> {result.fta_applicability}
              </p>
              <p>
                <strong>Reciprocity:</strong> {result.reciprocal_tariff_notes}
              </p>
            </div>

            <div className="info-card">
              <h3>Duties</h3>
              <p>
                <strong>MFN Duty:</strong> {result.duty_mfn}
              </p>
              <p>
                <strong>Additional Duties:</strong> {result.duty_additional}
              </p>
            </div>
          </div>

          {result.hts_alternatives && (
            <div className="info-card">
              <h3>HTS Alternatives</h3>
              {renderAlternatives(result.hts_alternatives)}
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


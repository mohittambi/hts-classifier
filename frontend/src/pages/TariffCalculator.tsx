import React, { useMemo, useState } from 'react';
import { htsApi } from '../utils/api.js';
import type { TariffCalculatorResponse } from '../types/index.js';
import { LoadingSpinner } from '../components/LoadingSpinner.js';

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

const formatCurrency = (value: number | null | undefined): string => {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'N/A';
  }
  return currencyFormatter.format(value);
};

interface Adjustment {
  id: string;
  label: string;
  percentage: string;
  enabled: boolean;
  preset?: boolean;
}

const PRESET_ADJUSTMENTS: Adjustment[] = [
  { id: 'section301', label: 'Section 301 List 3', percentage: '25', enabled: false, preset: true },
  { id: 'ieepa-china', label: 'IEEPA China / Hong Kong', percentage: '25', enabled: false, preset: true },
  { id: 'ieepa-reciprocal', label: 'IEEPA Reciprocal All Country', percentage: '10', enabled: false, preset: true },
  {
    id: 'section232-aluminum',
    label: 'Section 232 Aluminum New Derivative Products',
    percentage: '10',
    enabled: false,
    preset: true,
  },
  {
    id: 'section232-non-copper',
    label: 'Section 232 Non-Copper Content',
    percentage: '10',
    enabled: false,
    preset: true,
  },
];

const uuid = (): string => Math.random().toString(36).slice(2, 9);

export const TariffCalculator: React.FC = () => {
  const [htsCode, setHtsCode] = useState('');
  const [country, setCountry] = useState('');
  const [declaredValue, setDeclaredValue] = useState('10000');
  const [applyReciprocal, setApplyReciprocal] = useState(false);
  const [adjustments, setAdjustments] = useState<Adjustment[]>(PRESET_ADJUSTMENTS);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [hmfEnabled, setHmfEnabled] = useState(true);
  const [hmfRate, setHmfRate] = useState('0.125');
  const [mpfEnabled, setMpfEnabled] = useState(true);
  const [mpfRate, setMpfRate] = useState('0.3464');
  const [mpfMin, setMpfMin] = useState('32');
  const [mpfMax, setMpfMax] = useState('614');
  const [result, setResult] = useState<TariffCalculatorResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setResult(null);

    if (!htsCode.trim()) {
      setError('HTS code is required.');
      return;
    }

    const value = Number.parseFloat(declaredValue);
    if (!Number.isFinite(value) || value <= 0) {
      setError('Declared value must be a positive number.');
      return;
    }

    try {
      setLoading(true);
      const payload = {
        htsCode: htsCode.trim(),
        declaredValue: value,
        country: country.trim() || undefined,
        applyReciprocal,
        additionalComponents: adjustments
          .filter((entry) => entry.enabled)
          .map((entry) => ({
            label: entry.label,
            percentage: Number.parseFloat(entry.percentage),
          })),
        fees: {
          applyHMF: hmfEnabled,
          hmfRate: Number.parseFloat(hmfRate),
          applyMPF: mpfEnabled,
          mpfRate: Number.parseFloat(mpfRate),
          mpfMin: Number.parseFloat(mpfMin),
          mpfMax: Number.parseFloat(mpfMax),
        },
      };
      const data = await htsApi.calculateTariff(payload as any);
      setResult(data);
    } catch (err: any) {
      setError(
        err?.response?.data?.error ||
          err?.message ||
          'Unable to calculate tariff. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const addCustomAdjustment = () => {
    setAdjustments((prev) => [
      ...prev,
      { id: uuid(), label: 'Custom Component', percentage: '5', enabled: true },
    ]);
  };

  const updateAdjustment = (id: string, updates: Partial<Adjustment>) => {
    setAdjustments((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const removeAdjustment = (id: string) => {
    setAdjustments((prev) => prev.filter((item) => item.id !== id));
  };

  const dutiesTotal = useMemo(() => {
    if (!result) return null;
    return result.breakdown
      .filter((entry) => entry.type === 'duty')
      .reduce((sum, entry) => sum + (entry.amount ?? 0), 0);
  }, [result]);

  const feesTotal = useMemo(() => {
    if (!result) return null;
    return result.breakdown
      .filter((entry) => entry.type === 'fee')
      .reduce((sum, entry) => sum + (entry.amount ?? 0), 0);
  }, [result]);

  return (
    <div className="gemini-trade-page">
      <header className="page-header">
        <div>
          <h1>Tariff Calculator</h1>
          <p className="muted">
            Estimate duty impact for a shipment by entering the HTS code, value, and country of origin.
          </p>
        </div>
      </header>

      <section className="card">
        <form className="trade-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="htsCode">HTS Code</label>
            <input
              id="htsCode"
              type="text"
              value={htsCode}
              onChange={(e) => setHtsCode(e.target.value)}
              placeholder="e.g., 8544.42.9090"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="declaredValue">Declared Value (USD)</label>
            <input
              id="declaredValue"
              type="number"
              min="0"
              step="0.01"
              value={declaredValue}
              onChange={(e) => setDeclaredValue(e.target.value)}
              placeholder="e.g., 10000"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="country">Country of Origin (optional)</label>
            <input
              id="country"
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="e.g., CN, Mexico, etc."
            />
          </div>

          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={applyReciprocal}
              onChange={(e) => setApplyReciprocal(e.target.checked)}
            />
            Force Column 2 / reciprocal tariff
          </label>

          <button type="submit" className="primary-button" disabled={loading}>
            {loading ? 'Calculating...' : 'Calculate'}
          </button>
        </form>
        <button
          type="button"
          className="link-button"
          onClick={() => setAdvancedOpen((prev) => !prev)}
        >
          {advancedOpen ? 'Hide advanced options' : 'Show advanced options'}
        </button>
        {error && <p className="error-text">{error}</p>}
      </section>

      {advancedOpen && (
        <section className="card">
          <h3>Advanced Adjustments</h3>

          <div className="advanced-section">
            <h4>Additional Tariff Components</h4>
            <div className="adjustments-list">
              {adjustments.map((adj) => (
                <div className="adjustment-row" key={adj.id}>
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={adj.enabled}
                      onChange={(e) => updateAdjustment(adj.id, { enabled: e.target.checked })}
                    />
                  </label>
                  <input
                    type="text"
                    value={adj.label}
                    onChange={(e) => updateAdjustment(adj.id, { label: e.target.value })}
                    className="small-input"
                  />
                  <input
                    type="number"
                    className="small-input"
                    value={adj.percentage}
                    onChange={(e) => updateAdjustment(adj.id, { percentage: e.target.value })}
                    step="0.01"
                  />
                  <span className="unit-label">%</span>
                  {!adj.preset && (
                    <button
                      type="button"
                      className="link-button danger"
                      onClick={() => removeAdjustment(adj.id)}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button type="button" className="secondary-button" onClick={addCustomAdjustment}>
              + Add custom component
            </button>
          </div>

          <div className="advanced-section two-column">
            <div>
              <h4>Harbor Maintenance Fee (HMF)</h4>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={hmfEnabled}
                  onChange={(e) => setHmfEnabled(e.target.checked)}
                />
                Apply HMF (default 0.125%)
              </label>
              {hmfEnabled && (
                <input
                  type="number"
                  className="small-input"
                  value={hmfRate}
                  step="0.001"
                  onChange={(e) => setHmfRate(e.target.value)}
                />
              )}
            </div>

            <div>
              <h4>Merchandise Processing Fee (MPF)</h4>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={mpfEnabled}
                  onChange={(e) => setMpfEnabled(e.target.checked)}
                />
                Apply MPF (default 0.3464% with min/max)
              </label>
              {mpfEnabled && (
                <div className="mpf-inputs">
                  <label>
                    Rate %
                    <input
                      type="number"
                      className="small-input"
                      value={mpfRate}
                      step="0.001"
                      onChange={(e) => setMpfRate(e.target.value)}
                    />
                  </label>
                  <label>
                    Min $
                    <input
                      type="number"
                      className="small-input"
                      value={mpfMin}
                      step="0.01"
                      onChange={(e) => setMpfMin(e.target.value)}
                    />
                  </label>
                  <label>
                    Max $
                    <input
                      type="number"
                      className="small-input"
                      value={mpfMax}
                      step="0.01"
                      onChange={(e) => setMpfMax(e.target.value)}
                    />
                  </label>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {loading && (
        <div className="card">
          <LoadingSpinner label="Calculating tariff impact..." />
        </div>
      )}

      {result && !loading && (
        <section className="card result-card">
          <div className="result-header">
            <div>
              <h2>{result.htsCode}</h2>
              <p className="muted">{result.description}</p>
            </div>
            <div className="badge">
              Total Duty:{' '}
              {result.totalDutyAmount !== null
                ? formatCurrency(result.totalDutyAmount)
                : 'N/A'}
            </div>
          </div>

          <div className="card-grid">
            <div className="info-card">
              <h3>Input Summary</h3>
              <p>
                <strong>Declared Value:</strong>{' '}
                {formatCurrency(result.declaredValue)}
              </p>
              <p>
                <strong>Country:</strong>{' '}
                {result.country || 'Not specified'}
              </p>
              <p>
                <strong>Reciprocal applied:</strong>{' '}
                {result.reciprocalApplied ? 'Yes' : 'No'}
              </p>
            </div>

            <div className="info-card">
              <h3>Cost Overview</h3>
              <p>
                <strong>Total Duties:</strong> {formatCurrency(result.totalDutyAmount)}
              </p>
              <p>
                <strong>Total Fees:</strong> {formatCurrency(result.feesAmount)}
              </p>
              <p>
                <strong>Landed Cost:</strong>{' '}
                {formatCurrency(
                  result.landedCost ??
                    (result.declaredValue +
                      (result.totalDutyAmount ?? 0) +
                      (result.feesAmount ?? 0))
                )}
              </p>
            </div>
          </div>

          <div className="info-card">
            <h3>Detailed Breakdown</h3>
            <table className="breakdown-table">
              <thead>
                <tr>
                  <th>Component</th>
                  <th>Type</th>
                  <th>Rate</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {result.breakdown.map((item) => (
                  <tr key={`${item.label}-${item.type}`}>
                    <td>{item.label}</td>
                    <td style={{ textTransform: 'capitalize' }}>{item.type}</td>
                    <td>
                      {item.percentage !== null
                        ? `${item.percentage}%`
                        : 'N/A'}
                    </td>
                    <td>{formatCurrency(item.amount)}</td>
                  </tr>
                ))}
                <tr className="breakdown-total">
                  <td>Total Duties</td>
                  <td colSpan={2}>
                    {result.totalDutyPercentage !== null
                      ? `${result.totalDutyPercentage}%`
                      : 'N/A'}
                  </td>
                  <td>{formatCurrency(result.totalDutyAmount)}</td>
                </tr>
                <tr className="breakdown-total">
                  <td>Total Fees</td>
                  <td colSpan={2}>—</td>
                  <td>{formatCurrency(feesTotal)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {result.explanation.length > 0 && (
            <div className="info-card">
              <h3>Notes</h3>
              <ul className="key-list">
                {result.explanation.map((note, index) => (
                  <li key={`note-${index}`}>{note}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
};


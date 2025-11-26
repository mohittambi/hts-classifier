import React, { useState, useMemo } from 'react';
import type { HTSRecord } from '../types/index.js';
import { extractCountries, extractColumn2Countries } from '../utils/countryMapping.js';

interface HTSTableProps {
  records: HTSRecord[];
  onRowClick?: (record: HTSRecord) => void;
  onCountryClick?: (countryCode: string) => void;
}

type SortField = 'htsCode' | 'description' | 'heading' | 'unitOfQty' | 'column1General' | 'column1Special' | 'column2';
type SortDirection = 'asc' | 'desc' | null;

export const HTSTable: React.FC<HTSTableProps> = ({ records, onRowClick, onCountryClick }) => {
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      if (sortDirection === 'asc') {
        setSortDirection('desc');
      } else if (sortDirection === 'desc') {
        setSortField(null);
        setSortDirection(null);
      } else {
        setSortDirection('asc');
      }
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const handleFilterChange = (field: string, value: string) => {
    setFilters(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleFtaCountryFilter = (countryCode: string) => {
    // Filter by FTA country in column1Special field
    setFilters(prev => ({
      ...prev,
      column1Special: countryCode
    }));
    // Also trigger the parent's country filter if available
    onCountryClick?.(countryCode);
  };

  const clearFilter = (field: string) => {
    setFilters(prev => {
      const newFilters = { ...prev };
      delete newFilters[field];
      return newFilters;
    });
  };

  const sortedAndFilteredRecords = useMemo(() => {
    let filtered = [...records];

    // Apply filters
    Object.entries(filters).forEach(([field, value]) => {
      if (value.trim()) {
        filtered = filtered.filter(record => {
          if (field === 'column1Special') {
            // Special handling for FTA country filter - check if country code exists in column1Special
            const specialValue = String(record.column1Special || '').toUpperCase();
            const filterValue = value.toUpperCase();
            // Check if the country code appears in the FTA list
            return specialValue.includes(filterValue) || 
                   specialValue.includes(`(${filterValue},`) ||
                   specialValue.includes(`,${filterValue},`) ||
                   specialValue.includes(`,${filterValue})`);
          } else {
            const fieldValue = String(record[field as keyof HTSRecord] || '').toLowerCase();
            return fieldValue.includes(value.toLowerCase());
          }
        });
      }
    });

    // Apply sorting
    if (sortField && sortDirection) {
      filtered.sort((a, b) => {
        const aValue = String(a[sortField] || '').toLowerCase();
        const bValue = String(b[sortField] || '').toLowerCase();
        
        let comparison = 0;
        if (aValue < bValue) comparison = -1;
        if (aValue > bValue) comparison = 1;

        return sortDirection === 'asc' ? comparison : -comparison;
      });
    }

    return filtered;
  }, [records, sortField, sortDirection, filters]);

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return '⇅';
    }
    return sortDirection === 'asc' ? '↑' : '↓';
  };

  if (records.length === 0) {
    return (
      <div className="no-results">
        <div>No records found</div>
        <p>Try adjusting your search or filters</p>
      </div>
    );
  }

  return (
    <div className="table-wrapper">
      <div className="table-container">
        <table className="hts-table">
          <thead>
            <tr>
              <th>
                <div className="table-header-cell">
                  <button 
                    className="sort-button" 
                    onClick={() => handleSort('htsCode')}
                    title="Sort by HTS Code"
                  >
                    HTS Code {getSortIcon('htsCode')}
                  </button>
                  <input
                    type="text"
                    className="column-filter"
                    placeholder="Filter..."
                    value={filters.htsCode || ''}
                    onChange={(e) => handleFilterChange('htsCode', e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
              </th>
              <th>
                <div className="table-header-cell">
                  <button 
                    className="sort-button" 
                    onClick={() => handleSort('description')}
                    title="Sort by Description"
                  >
                    Description {getSortIcon('description')}
                  </button>
                  <input
                    type="text"
                    className="column-filter"
                    placeholder="Filter..."
                    value={filters.description || ''}
                    onChange={(e) => handleFilterChange('description', e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
              </th>
              <th>
                <div className="table-header-cell">
                  <button 
                    className="sort-button" 
                    onClick={() => handleSort('heading')}
                    title="Sort by Heading"
                  >
                    Heading {getSortIcon('heading')}
                  </button>
                  <input
                    type="text"
                    className="column-filter"
                    placeholder="Filter..."
                    value={filters.heading || ''}
                    onChange={(e) => handleFilterChange('heading', e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
              </th>
              <th>
                <div className="table-header-cell">
                  <button 
                    className="sort-button" 
                    onClick={() => handleSort('unitOfQty')}
                    title="Sort by Unit"
                  >
                    Unit {getSortIcon('unitOfQty')}
                  </button>
                  <input
                    type="text"
                    className="column-filter"
                    placeholder="Filter..."
                    value={filters.unitOfQty || ''}
                    onChange={(e) => handleFilterChange('unitOfQty', e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
              </th>
              <th>
                <div className="table-header-cell">
                  <button 
                    className="sort-button" 
                    onClick={() => handleSort('column1General')}
                    title="Sort by General Rate"
                  >
                    General Rate {getSortIcon('column1General')}
                  </button>
                  <input
                    type="text"
                    className="column-filter"
                    placeholder="Filter..."
                    value={filters.column1General || ''}
                    onChange={(e) => handleFilterChange('column1General', e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
              </th>
              <th>
                <div className="table-header-cell">
                  <button 
                    className="sort-button" 
                    onClick={() => handleSort('column1Special')}
                    title="Sort by Special Rate"
                  >
                    Special Rate {getSortIcon('column1Special')}
                  </button>
                  <input
                    type="text"
                    className="column-filter"
                    placeholder="Filter..."
                    value={filters.column1Special || ''}
                    onChange={(e) => handleFilterChange('column1Special', e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
              </th>
              <th>
                <div className="table-header-cell">
                  <span>FTA Countries</span>
                  <input
                    type="text"
                    className="column-filter"
                    placeholder="Filter by country code..."
                    value={filters.column1Special || ''}
                    onChange={(e) => handleFilterChange('column1Special', e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                    title="Filter by FTA country code (e.g., A, AU, KR). Click country badges to filter."
                  />
                </div>
              </th>
              <th>
                <div className="table-header-cell">
                  <button 
                    className="sort-button" 
                    onClick={() => handleSort('column2')}
                    title="Sort by Column 2"
                  >
                    Column 2 {getSortIcon('column2')}
                  </button>
                  <input
                    type="text"
                    className="column-filter"
                    placeholder="Filter..."
                    value={filters.column2 || ''}
                    onChange={(e) => handleFilterChange('column2', e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedAndFilteredRecords.map((record) => {
              const countries = extractCountries(record.column1Special);
              const column2Countries = extractColumn2Countries(record.column2);
              return (
                <tr
                  key={record.htsCode}
                  onClick={() => onRowClick?.(record)}
                  className={onRowClick ? 'clickable-row' : ''}
                >
                  <td className="hts-code">{record.htsCode}</td>
                  <td className="description" title={record.description || ''}>
                    {record.description || '-'}
                  </td>
                  <td>{record.heading || '-'}</td>
                  <td>{record.unitOfQty || '-'}</td>
                  <td>{record.column1General || '-'}</td>
                  <td className="special-rate-cell" title={record.column1Special || ''}>
                    {record.column1Special || '-'}
                  </td>
                  <td>
                    {countries.length > 0 ? (
                      <div className="countries-list">
                        {countries.map((country, idx) => (
                          <span 
                            key={idx} 
                            className="country-badge clickable-country" 
                            title={`Click to filter by ${country.name}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleFtaCountryFilter(country.code);
                            }}
                          >
                            {country.code}
                          </span>
                        ))}
                      </div>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td>
                    {column2Countries.length > 0 ? (
                      <div className="column2-content">
                        <div className="countries-list">
                          {column2Countries.map((country: { code: string; name: string }, idx: number) => (
                            <span 
                              key={idx} 
                              className="country-badge column2-country" 
                              title={country.name}
                            >
                              {country.code}
                            </span>
                          ))}
                        </div>
                        {record.column2 && record.column2.length > 50 && (
                          <div className="column2-full-text" title={record.column2}>
                            {record.column2.substring(0, 50)}...
                          </div>
                        )}
                        {(!record.column2 || record.column2.length <= 50) && record.column2 && (
                          <div className="column2-full-text">{record.column2}</div>
                        )}
                      </div>
                    ) : (
                      record.column2 || '-'
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {Object.keys(filters).filter(key => filters[key]?.trim()).length > 0 && (
        <div className="active-filters">
          <span>Active filters:</span>
          {Object.entries(filters).map(([field, value]) => (
            value?.trim() && (
              <span key={field} className="filter-tag">
                {field === 'column1Special' && value.length <= 3 ? `FTA: ${value}` : `${field}: ${value.length > 20 ? value.substring(0, 20) + '...' : value}`}
                <button onClick={() => clearFilter(field)} aria-label={`Remove ${field} filter`}>×</button>
              </span>
            )
          ))}
          <button className="clear-all-filters" onClick={() => setFilters({})}>
            Clear all filters
          </button>
        </div>
      )}
      <div className="table-info">
        Showing <strong>{sortedAndFilteredRecords.length.toLocaleString()}</strong> of <strong>{records.length.toLocaleString()}</strong> records
        {sortedAndFilteredRecords.length !== records.length && (
          <span> (filtered)</span>
        )}
      </div>
    </div>
  );
};

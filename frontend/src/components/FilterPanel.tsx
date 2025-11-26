import React from 'react';

interface FilterPanelProps {
  chapters: string[];
  selectedChapter: string;
  selectedCountry: string;
  onChapterChange: (chapter: string) => void;
  onCountryChange: (country: string) => void;
  countries: Array<{ code: string; name: string }>;
  className?: string;
}

export const FilterPanel: React.FC<FilterPanelProps> = ({
  chapters,
  selectedChapter,
  selectedCountry,
  onChapterChange,
  onCountryChange,
  countries,
  className,
}) => {
  return (
    <div className={`filter-panel ${className ?? ''}`.trim()}>
      <h3>Filters</h3>
      
      <div className="filter-group">
        <label htmlFor="chapter-filter">Chapter:</label>
        <select
          id="chapter-filter"
          value={selectedChapter}
          onChange={(e) => onChapterChange(e.target.value)}
          className="filter-select"
        >
          <option value="">All Chapters</option>
          {chapters.map((chapter) => (
            <option key={chapter} value={chapter}>
              Chapter {chapter}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <label htmlFor="country-filter">FTA Country:</label>
        <select
          id="country-filter"
          value={selectedCountry}
          onChange={(e) => onCountryChange(e.target.value)}
          className="filter-select"
        >
          <option value="">All Countries</option>
          {countries.map((country) => (
            <option key={country.code} value={country.code}>
              {country.name} ({country.code})
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};


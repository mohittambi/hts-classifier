import React, { useState } from 'react';
import { HTSSearch } from './pages/HTSSearch.js';
import { FTAData } from './pages/FTAData.js';
import { GeminiTrade } from './pages/GeminiTrade.js';
import { GeminiDescription } from './pages/GeminiDescription.js';
import { TariffCalculator } from './pages/TariffCalculator.js';
import './App.css';

type Tab = 'search' | 'fta' | 'trade' | 'description' | 'calculator';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('search');

  return (
    <div className="app">
      <nav className="main-nav">
        <div className="nav-brand">
          <h1>HTS Data Portal</h1>
        </div>
        <div className="nav-tabs">
          <button
            className={activeTab === 'search' ? 'active' : ''}
            onClick={() => setActiveTab('search')}
          >
            HTS Search
          </button>
          <button
            className={activeTab === 'fta' ? 'active' : ''}
            onClick={() => setActiveTab('fta')}
          >
            FTA Data
          </button>
          <button
            className={activeTab === 'trade' ? 'active' : ''}
            onClick={() => setActiveTab('trade')}
          >
            Gemini Trade
          </button>
          <button
            className={activeTab === 'description' ? 'active' : ''}
            onClick={() => setActiveTab('description')}
          >
            Gemini Description
          </button>
          <button
            className={activeTab === 'calculator' ? 'active' : ''}
            onClick={() => setActiveTab('calculator')}
          >
            Tariff Calculator
          </button>
        </div>
      </nav>

      <div className="app-content">
        {activeTab === 'search' && <HTSSearch />}
        {activeTab === 'fta' && <FTAData />}
        {activeTab === 'trade' && <GeminiTrade />}
        {activeTab === 'description' && <GeminiDescription />}
        {activeTab === 'calculator' && <TariffCalculator />}
      </div>
    </div>
  );
};


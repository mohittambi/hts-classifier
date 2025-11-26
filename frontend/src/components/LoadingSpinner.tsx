import React from 'react';

interface LoadingSpinnerProps {
  label?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ label }) => {
  return (
    <div className="loading-spinner">
      <div className="spinner"></div>
      <p>{label || 'Loading data...'}</p>
    </div>
  );
};


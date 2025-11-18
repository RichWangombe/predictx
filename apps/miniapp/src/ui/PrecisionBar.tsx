import React from 'react';

interface PrecisionBarProps {
  value: number; // 0 to 1
  className?: string;
  height?: number;
}

export const PrecisionBar: React.FC<PrecisionBarProps> = ({ 
  value, 
  className = '',
  height = 8 
}) => {
  const pct = Math.max(0, Math.min(1, value));
  
  return (
    <div 
      className={className}
      style={{
        height: `${height}px`,
        background: '#0c0d10',
        borderRadius: '6px',
        border: '1px solid var(--stroke-1)',
        overflow: 'hidden',
      }}
    >
      <div 
        style={{
          width: `${pct * 100}%`,
          height: '100%',
          background: 'linear-gradient(90deg, #2a3fee, var(--accent))',
          transition: 'width var(--t-med) var(--ease)',
          willChange: 'width',
        }}
      />
    </div>
  );
};

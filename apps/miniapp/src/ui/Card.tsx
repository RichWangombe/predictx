import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
}

export const Card: React.FC<CardProps> = ({ 
  children, 
  style, 
  className = '',
  ...props 
}) => (
  <div
    style={{
      background: 'var(--glass-1)',
      border: '1px solid var(--stroke-1)',
      borderRadius: 'var(--radius)',
      backdropFilter: 'blur(18px)',
      padding: 16,
      ...style
    }}
    className={className}
    {...props}
  >
    {children}
  </div>
);

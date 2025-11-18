import React from 'react';

type ButtonTone = 'primary' | 'neutral' | 'ghost';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  tone?: ButtonTone;
  full?: boolean;
  disabled?: boolean;
  className?: string;
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  onClick, 
  tone = 'primary', 
  full = false, 
  disabled = false,
  className = '',
  ...props 
}) => {
  const base: React.CSSProperties = {
    borderRadius: '10px',
    padding: '14px 16px',
    fontWeight: 500,
    letterSpacing: '-0.2px',
    transition: 'transform var(--t-fast) var(--ease), opacity var(--t-fast) var(--ease)',
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.6 : 1,
    width: full ? '100%' : undefined,
    border: '1px solid transparent',
    fontFamily: 'inherit',
    fontSize: '14px',
    lineHeight: 1,
  };

  const tones: Record<ButtonTone, React.CSSProperties> = {
    primary: { 
      background: 'linear-gradient(180deg, var(--accent), #314EEE)', 
      color: 'white', 
      boxShadow: 'var(--shadow-acc)' 
    },
    neutral: { 
      background: '#1b1d22', 
      color: 'var(--text-1)', 
      borderColor: 'var(--stroke-1)' 
    },
    ghost: { 
      background: 'transparent', 
      color: 'var(--text-1)', 
      borderColor: 'var(--stroke-1)' 
    },
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!disabled && onClick) {
      onClick(e);
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!disabled) {
      e.currentTarget.style.transform = 'scale(0.98)';
    }
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.style.transform = 'scale(1)';
  };

  return (
    <button
      onClick={handleClick}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      style={{ ...base, ...tones[tone] }}
      className={className}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
};

import React, { useEffect, useRef, useState } from 'react';

interface StatProps {
  label: string;
  value: number;
  formatter?: (n: number) => React.ReactNode;
  className?: string;
}

export const Stat: React.FC<StatProps> = ({ 
  label, 
  value, 
  formatter, 
  className = '' 
}) => {
  const [display, setDisplay] = useState(value);
  const fromRef = useRef(value);
  const rafRef = useRef<number>();

  useEffect(() => {
    const from = fromRef.current;
    const to = value;
    const start = performance.now();
    const dur = 380;

    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - k, 3);
      setDisplay(from + (to - from) * eased);
      
      if (k < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        fromRef.current = to;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [value]);

  const displayValue: React.ReactNode = formatter ? formatter(display) : display.toFixed(2);

  return (
    <div className={className} style={{ display: 'grid', gap: 4 }}>
      <div style={{ fontSize: 12, color: 'var(--text-2)' }}>{label}</div>
      <div style={{ fontSize: 18, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
        {displayValue}
      </div>
    </div>
  );
};

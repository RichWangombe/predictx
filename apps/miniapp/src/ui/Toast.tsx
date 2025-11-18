import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

type ToastTone = 'neutral' | 'success' | 'error';

type ToastItem = {
  id: string;
  text: string;
  tone: ToastTone;
  ttlMs: number;
};

type ToastContextValue = {
  show: (text: string, tone?: ToastTone, ttlMs?: number) => void;
  showSuccess: (text: string, ttlMs?: number) => void;
  showError: (text: string, ttlMs?: number) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export const useToast = (): ToastContextValue => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<ToastItem[]>([]);

  const remove = useCallback((id: string) => {
    setItems(prev => prev.filter(t => t.id !== id));
  }, []);

  const show = useCallback((text: string, tone: ToastTone = 'neutral', ttlMs = 2400) => {
    const id = Math.random().toString(36).slice(2);
    const item: ToastItem = { id, text, tone, ttlMs };
    setItems(prev => [...prev, item]);
    setTimeout(() => remove(id), ttlMs);
  }, [remove]);

  const value = useMemo<ToastContextValue>(() => ({
    show,
    showSuccess: (txt, ttl) => show(txt, 'success', ttl),
    showError: (txt, ttl) => show(txt, 'error', ttl),
  }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div style={{ position: 'fixed', bottom: 16, right: 16, display: 'grid', gap: 8, zIndex: 1000 }}>
        {items.map(t => (
          <div key={t.id} style={{
            background: 'var(--bg-1)',
            border: '1px solid var(--stroke-1)',
            color: t.tone === 'error' ? '#FFB3B5' : t.tone === 'success' ? '#B7F0C1' : 'var(--text-1)',
            boxShadow: '0 6px 16px rgba(0,0,0,0.35)',
            borderRadius: 8,
            padding: '10px 12px',
            fontSize: 13,
            maxWidth: 300,
            backdropFilter: 'blur(8px)'
          }}>
            {t.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

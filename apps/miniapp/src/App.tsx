import React, { useEffect, useMemo, useState } from 'react';
import Home, { type Market } from './screens/Home';
import MarketDetail from './screens/MarketDetail';
import Portfolio from './screens/Portfolio';
import ShareModal from './screens/ShareModal';
import { initTelegram, getInitData, getUserData } from './lib/telegram';
import { API as DEFAULT_API } from './lib/api';

const API = DEFAULT_API;

type View = 'home' | 'market' | 'portfolio';

export default function App() {
  const [view, setView] = useState<View>('home');
  const [selectedMarket, setSelectedMarket] = useState<Market | null>(null);
  const [token, setToken] = useState<string>('');
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    initTelegram();
  }, []);

  // Authenticate with backend via Telegram initData, fallback to cached token
  useEffect(() => {
    let mounted = true;
    const run = async () => {
      try {
        const cached = localStorage.getItem('jwt');
        if (cached) {
          if (mounted) setToken(cached);
          return;
        }
        const initData = getInitData() || '';
        const refFromUrl = new URLSearchParams(location.search).get('ref') || undefined;

        if (!initData) {
          // Dev fallback: obtain a token from the backend without Telegram
          const res = await fetch(`${API}/auth/dev-login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({}),
          });
          const data = await res.json();
          if (data?.token) {
            localStorage.setItem('jwt', data.token);
            if (mounted) setToken(data.token);
          }
          return;
        }

        const res = await fetch(`${API}/auth/telegram`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ initData, ref: refFromUrl }),
        });
        const data = await res.json();
        if (data?.token) {
          localStorage.setItem('jwt', data.token);
          if (mounted) setToken(data.token);
        }
      } catch (e) {
        console.error('Auth error', e);
      }
    };
    run();
    return () => { mounted = false; };
  }, []);

  const openMarket = (m: Market) => {
    setSelectedMarket(m);
    setView('market');
  };

  const openPortfolio = () => setView('portfolio');

  const shareUrl = useMemo(() => {
    const base = location.origin + location.pathname;
    const marketPart = selectedMarket ? `?market=${encodeURIComponent(selectedMarket.id)}` : '';
    return base + marketPart;
  }, [selectedMarket]);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-0)', color: 'var(--text-1)', position: 'relative' }}>
      {view === 'home' && (
        <Home onOpenMarket={openMarket} onOpenPortfolio={openPortfolio} />
      )}

      {view === 'market' && selectedMarket && (
        <MarketDetail
          market={selectedMarket}
          token={token}
          api={API}
          onBack={() => setView('home')}
        />
      )}

      {view === 'portfolio' && (
        <Portfolio token={token} api={API} onBack={() => setView('home')} />
      )}

      {view === 'market' && selectedMarket && (
        <button
          onClick={() => setShareOpen(true)}
          style={{
            position: 'fixed',
            right: 16,
            bottom: 16,
            background: 'rgba(255,255,255,0.08)',
            border: '1px solid var(--stroke-1)',
            color: 'var(--text-1)',
            borderRadius: 999,
            padding: '10px 14px',
            cursor: 'pointer',
            boxShadow: '0 6px 16px rgba(0,0,0,0.25)'
          }}
        >
          Share
        </button>
      )}

      <ShareModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        title={selectedMarket?.title || 'PredictX'}
        url={shareUrl}
      />
    </div>
  );
}

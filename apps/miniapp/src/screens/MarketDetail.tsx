import React, { useState, useEffect, useCallback } from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Stat } from '../ui/Stat';
import { PrecisionBar } from '../ui/PrecisionBar';
import { useHaptics } from '../lib/useHaptics';
import { RouteSelector, type RouteOption } from '../ui/RouteSelector';
import { DarkMicroChart } from '../ui/DarkMicroChart';
import { postTrade, resolvePreview } from '../lib/api';
import { connectWS } from '../lib/socket';
import { useToast } from '../ui/Toast';

type Market = {
  id: string;
  title: string;
  slug: string;
  status: string;
  description?: string;
  endTime?: string;
  resolutionSource?: string;
};

export default function MarketDetail({ 
  market, 
  token, 
  api,
  onBack
}: { 
  market: Market; 
  token: string; 
  api: string;
  onBack: () => void;
}) {
  const [price, setPrice] = useState(83612.42);
  const [conf, setConf] = useState(0.63); // predicted YES confidence 0..1
  const [verdict, setVerdict] = useState<string>('Balanced');
  const [amount, setAmount] = useState('1');
  const [side, setSide] = useState<'YES' | 'NO'>('YES');
  const [isLoading, setIsLoading] = useState(false);
  const [series, setSeries] = useState<number[]>(() => 
    Array.from({length: 40}, (_, i) => 83600 + Math.sin(i/4) * 40)
  );
  const [selectedRouteId, setSelectedRouteId] = useState<string>('azuro');
  
  const { impact } = useHaptics();
  const { showSuccess, showError } = useToast();

  // Available routing options
  const routes: RouteOption[] = [
    { id: 'azuro', name: 'Azuro', expectedFillPct: 1.0, feeBps: 25 },
    { id: 'seedify', name: 'Seedify', expectedFillPct: 0.92, feeBps: 25 },
    { id: 'mock', name: 'Mock', expectedFillPct: 0.85, feeBps: 25 },
  ];

  // WebSocket: live market updates (price/confidence)
  useEffect(() => {
    const ws = connectWS(api, (msg) => {
      if (msg?.type === 'market_update' && msg.marketId === market.id) {
        const nextPrice = Number(msg.price);
        const nextConf = typeof msg.confidence === 'number' ? msg.confidence : conf;
        setSeries((prev) => {
          const sliced = prev.length >= 60 ? prev.slice(1) : prev.slice();
          return [...sliced, isFinite(nextPrice) ? nextPrice : prev[prev.length - 1]];
        });
        if (!Number.isNaN(nextConf)) setConf(Math.max(0, Math.min(1, nextConf)));
      }
    });
    return () => ws.close();
  }, [api, market.id]);

  // Fallback pulse via oracle preview (in case WS is unavailable)
  useEffect(() => {
    let mounted = true;
    const interval = setInterval(async () => {
      try {
        const { confidence, price: p, verdict: v } = await resolvePreview(market.id);
        if (!mounted) return;
        if (typeof confidence === 'number') setConf(Math.max(0, Math.min(1, confidence)));
        if (typeof v === 'string') setVerdict(v);
        if (typeof p === 'number') {
          setSeries((prev) => {
            const sliced = prev.length >= 60 ? prev.slice(1) : prev.slice();
            return [...sliced, p];
          });
        }
      } catch {}
    }, 4000);
    return () => { mounted = false; clearInterval(interval); };
  }, [market.id]);

  // Handle trade submission
  const handleTrade = useCallback(async () => {
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      showError('Enter a valid amount');
      return;
    }

    setIsLoading(true);
    impact('medium');

    try {
      const response = await postTrade(token, {
        marketId: market.id,
        side,
        amount,
        protocolKey: selectedRouteId,
      });

      if (response?.ok) {
        impact('success');
        const h: string | undefined = (response as any)?.txHash;
        const short = h ? `${h.slice(0, 8)}…${h.slice(-4)}` : '';
        showSuccess(short ? `Position placed · Tx: ${short}` : 'Position placed');
      } else {
        throw new Error((response as any)?.error || 'Failed to execute trade');
      }
    } catch (error: any) {
      console.error('Trade error:', error);
      impact('error');
      showError(error?.response?.data?.message || error.message || 'Failed to execute trade');
    } finally {
      setIsLoading(false);
    }
  }, [amount, impact, market.id, selectedRouteId, side, token]);

  // Format confidence as percentage
  const confidencePct = Math.round(conf * 100);
  const currentPrice = series[series.length - 1] || price;
  const priceChange = ((currentPrice - price) / price) * 100;
  const derivedVerdict = conf > 0.75 ? 'YES likely' : (conf >= 0.55 ? 'Balanced' : 'Low conviction');

  return (
    <div style={{ padding: '16px', maxWidth: '600px', margin: '0 auto' }}>
      {/* Header with back button */}
      <div style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button 
          onClick={onBack}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--accent)',
            cursor: 'pointer',
            fontSize: '16px',
            padding: '8px',
            borderRadius: '50%',
            width: '36px',
            height: '36px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'background-color 0.2s',
          }}
          onMouseOver={(e) => (e.currentTarget.style.backgroundColor = 'rgba(79, 118, 255, 0.1)')}
          onMouseOut={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
        >
          ←
        </button>
        <h1 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>{market.title}</h1>
      </div>

      {/* Market chart */}
      <Card style={{ marginBottom: '16px', padding: '16px' }}>
        <div style={{ marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '24px', fontWeight: 600 }}>${currentPrice.toFixed(2)}</div>
            <div style={{ 
              color: priceChange >= 0 ? 'var(--success)' : '#FF4D4F',
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}>
              {priceChange >= 0 ? '↑' : '↓'} {Math.abs(priceChange).toFixed(2)}%
            </div>
          </div>
          <div style={{ 
            background: 'rgba(0, 200, 83, 0.1)',
            color: 'var(--success)',
            padding: '4px 8px',
            borderRadius: '4px',
            fontSize: '14px',
            fontWeight: 500
          }}>
            LIVE
          </div>
        </div>
        <div style={{ height: '200px' }}>
          <DarkMicroChart data={series} width="100%" height="100%" />
        </div>
      </Card>

      {/* Market stats */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
        <Card>
          <Stat 
            label="24h Volume" 
            value={1245000} 
            formatter={(val) => `$${(val / 1000000).toFixed(1)}M`} 
          />
        </Card>
        <Card>
          <Stat 
            label="Market Cap" 
            value={24500000} 
            formatter={(val) => `$${(val / 1000000).toFixed(1)}M`} 
          />
        </Card>
      </div>

      {/* Confidence meter */}
      <Card style={{ marginBottom: '16px' }}>
        <div style={{ marginBottom: '12px', fontSize: '14px', color: 'var(--text-2)' }}>
          Market Sentiment
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
          <span style={{ fontWeight: 600 }}>NO</span>
          <span style={{ fontWeight: 600 }}>YES</span>
        </div>
        <PrecisionBar value={conf} />
        <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'space-between', fontSize: '14px', color: 'var(--text-2)' }}>
          <span>Verdict: <span style={{ color: 'var(--text-1)', fontWeight: 600 }}>{derivedVerdict}</span></span>
          <span>Confidence: <span style={{ color: 'var(--text-1)', fontWeight: 600 }}>{confidencePct}%</span></span>
        </div>
      </Card>

      {/* Route selector */}
      <RouteSelector 
        routes={routes}
        selectedRouteId={selectedRouteId}
        onSelect={(id) => {
          setSelectedRouteId(id);
          impact('light');
        }}
        style={{ marginBottom: '16px' }}
      />

      {/* Trade box */}
      <Card>
        <div style={{ marginBottom: '16px' }}>
          <div style={{ marginBottom: '8px', fontSize: '14px', color: 'var(--text-2)' }}>Amount</div>
          <div style={{ 
            display: 'flex', 
            border: '1px solid var(--stroke-1)', 
            borderRadius: '8px',
            overflow: 'hidden'
          }}>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.0"
              style={{
                flex: 1,
                padding: '12px 16px',
                border: 'none',
                background: 'transparent',
                color: 'var(--text-1)',
                fontSize: '16px',
                outline: 'none'
              }}
            />
            <div style={{ 
              padding: '0 12px', 
              display: 'flex', 
              alignItems: 'center',
              background: 'rgba(255, 255, 255, 0.05)',
              fontSize: '14px',
              color: 'var(--text-2)'
            }}>
              USDC
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '12px', color: 'var(--text-2)' }}>
            <span>Balance: 1,234.56 USDC</span>
            <button 
              onClick={() => setAmount('100')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--accent)',
                cursor: 'pointer',
                padding: '2px 4px',
                fontSize: '12px'
              }}
            >
              MAX
            </button>
          </div>
        </div>

        <div style={{ marginBottom: '16px' }}>
          <div style={{ marginBottom: '8px', fontSize: '14px', color: 'var(--text-2)' }}>Side</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <Button 
              tone={side === 'YES' ? 'primary' : 'neutral'}
              onClick={() => {
                setSide('YES');
                impact('light');
              }}
              style={{ width: '100%' }}
            >
              Buy YES
            </Button>
            <Button 
              tone={side === 'NO' ? 'primary' : 'neutral'}
              onClick={() => {
                setSide('NO');
                impact('light');
              }}
              style={{ width: '100%' }}
            >
              Buy NO
            </Button>
          </div>
        </div>

        <Button 
          onClick={handleTrade}
          disabled={isLoading}
          style={{ width: '100%' }}
        >
          {isLoading ? 'Processing...' : 'Place Trade'}
        </Button>

        <div style={{ marginTop: '16px', fontSize: '12px', color: 'var(--text-2)', textAlign: 'center' }}>
          Expected execution: {routes.find(r => r.id === selectedRouteId)?.expectedFillPct === 1 ? 'Instant' : '1-3 minutes'}
        </div>
      </Card>

      {/* Market details */}
      <Card style={{ marginTop: '16px' }}>
        <h3 style={{ marginBottom: '12px', fontSize: '16px' }}>Market Details</h3>
        <div style={{ display: 'grid', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--text-2)' }}>Market ID</span>
            <span>{market.id.slice(0, 8)}...{market.id.slice(-4)}</span>
          </div>
          {market.description && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-2)' }}>Description</span>
              <span style={{ textAlign: 'right' }}>{market.description}</span>
            </div>
          )}
          {market.endTime && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-2)' }}>Settlement</span>
              <span>{new Date(market.endTime).toLocaleDateString()}</span>
            </div>
          )}
          {market.resolutionSource && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-2)' }}>Source</span>
              <a 
                href={market.resolutionSource} 
                target="_blank" 
                rel="noopener noreferrer"
                style={{ color: 'var(--accent)', textDecoration: 'none' }}
              >
                View
              </a>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}

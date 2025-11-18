import React, { useEffect, useState, useCallback } from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Stat } from '../ui/Stat';
import { SkeletonList } from '../ui/LoadingSkeleton';
import { getMarkets } from '../lib/api';
import { DarkMicroChart } from '../ui/DarkMicroChart';

export type Market = {
  id: string;
  title: string;
  slug?: string;
  status?: string;
  description?: string;
};

interface HomeProps {
  onOpenMarket: (market: Market) => void;
  onOpenPortfolio: () => void;
}

export default function Home({ onOpenMarket, onOpenPortfolio }: HomeProps) {
  const [markets, setMarkets] = useState<Market[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getMarkets();
      setMarkets(data || []);
    } catch (e) {
      console.error('Failed to load markets', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) {
    return (
      <div style={{ padding: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h1 style={{ fontSize: 20, margin: 0 }}>Trending Markets</h1>
          <Button tone="neutral" onClick={onOpenPortfolio}>Portfolio</Button>
        </div>
        <SkeletonList count={4} />
      </div>
    );
  }

  return (
    <div style={{ padding: 16, display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ fontSize: 20, margin: 0 }}>Trending Markets</h1>
        <Button tone="neutral" onClick={onOpenPortfolio}>Portfolio</Button>
      </div>

      {markets.length === 0 && (
        <Card style={{ padding: 24, textAlign: 'center', color: 'var(--text-2)' }}>
          No markets available
        </Card>
      )}

      {markets.map((m) => (
        <Card key={m.id} style={{ padding: 16, cursor: 'pointer' }} onClick={() => onOpenMarket(m)}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 14, color: 'var(--text-2)' }}>/{m.slug || 'market'}</div>
              <div style={{ fontSize: 16, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 260 }}>{m.title}</div>
              <div style={{ marginTop: 6, display: 'flex', gap: 16 }}>
                <Stat label="24h Vol" value={Math.random()*1_000_000} formatter={(v)=>`$${(Number(v)/1_000_000).toFixed(2)}M`} />
                <Stat label="OI" value={Math.random()*5_000_000} formatter={(v)=>`$${(Number(v)/1_000_000).toFixed(2)}M`} />
              </div>
            </div>
            <div style={{ width: 140, height: 64 }}>
              <DarkMicroChart data={Array.from({length:30},(_,i)=>83600+Math.sin(i/3)*60+Math.random()*20)} height={64} />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

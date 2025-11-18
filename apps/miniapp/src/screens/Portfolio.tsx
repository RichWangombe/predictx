import React, { useState, useEffect, useCallback } from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Stat } from '../ui/Stat';
import { useHaptics } from '../lib/useHaptics';
import { getPositions as apiGetPositions, closePosition as apiClosePosition } from '../lib/api';
import { SkeletonList } from '../ui/LoadingSkeleton';
import { useToast } from '../ui/Toast';

type Position = {
  id: string;
  marketId: string;
  txHash?: string;
  market?: {
    id: string;
    title: string;
    slug: string;
    status: string;
    currentPrice?: number;
    priceChange24h?: number;
  };
  side: 'YES' | 'NO';
  amount: string;
  entryPrice: number;
  pnl: number;
  pnlPercentage: number;
  status: 'open' | 'closed' | 'liquidated';
  createdAt: string;
  updatedAt: string;
};

export default function Portfolio({ token, api, onBack }: { token: string; api: string; onBack: () => void }) {
  const [positions, setPositions] = useState<Position[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'open' | 'history'>('open');
  const { impact } = useHaptics();
  const { showSuccess, showError } = useToast();

  // Calculate portfolio metrics
  const totalValue = positions.reduce((sum, pos) => {
    const marketValue = pos.market?.currentPrice || 0;
    const positionValue = parseFloat(pos.amount) * marketValue;
    return sum + (pos.side === 'YES' ? positionValue : -positionValue);
  }, 0);

  const totalPnl = positions.reduce((sum, pos) => sum + pos.pnl, 0);
  const totalPnlPercentage = positions.length > 0 
    ? (totalPnl / positions.filter(p => p.status === 'open').length) * 100 
    : 0;

  const referralTraders = positions.length * 3;
  const referralVolume = referralTraders * 50;
  const referralRewards = referralVolume * 0.01;

  // Fetch positions from API
  const fetchPositions = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    try {
      const data = await apiGetPositions(token);
      const enhanced = (data || []).map((pos: any) => {
        // Derive status from txHash prefix for demo close flow
        const derivedStatus = (pos?.txHash?.startsWith('CLOSED:')) ? 'closed' : (pos.status || 'open');

        // Stubbed pricing and P&L data for demo purposes
        const currentPrice = 83612.42 + (Math.random() * 1000 - 500);
        const entryPrice = currentPrice + (Math.random() * 400 - 200);
        const pnl = parseFloat((Math.random() * 1000 - 200).toFixed(2));
        const pnlPercentage = parseFloat((Math.random() * 50 - 10).toFixed(2));

        return {
          ...pos,
          status: derivedStatus,
          market: {
            ...pos.market,
            currentPrice,
            priceChange24h: (Math.random() * 10 - 5),
          },
          entryPrice,
          pnl,
          pnlPercentage,
        } as Position;
      });
      setPositions(enhanced);
    } catch (error) {
      console.error('Error fetching positions:', error);
      showError('Failed to load positions');
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchPositions();
    const interval = setInterval(fetchPositions, 30000);
    return () => clearInterval(interval);
  }, [fetchPositions]);

  // Filter positions based on active tab
  const filteredPositions = positions.filter(pos => 
    activeTab === 'open' ? pos.status === 'open' : pos.status !== 'open'
  );

  // Handle closing a position
  const handleClosePosition = async (positionId: string) => {
    try {
      impact('medium');
      await apiClosePosition(token, positionId);
      // Soft close in UI and then refetch
      setPositions(prev => prev.map(p => p.id === positionId ? { ...p, status: 'closed' as const } : p));
      await fetchPositions();
      impact('success');
      showSuccess('Position closed');
    } catch (error) {
      console.error('Error closing position:', error);
      impact('error');
      showError('Failed to close position');
    }
  };

  if (isLoading) {
    return (
      <div style={{ padding: '16px' }}>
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
            }}
          >
            ←
          </button>
          <h1 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>Portfolio</h1>
        </div>
        <SkeletonList count={3} />
      </div>
    );
  }

  return (
    <div style={{ padding: '16px', maxWidth: '600px', margin: '0 auto' }}>
      {/* Header */}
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
          }}
        >
          ←
        </button>
        <h1 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>Portfolio</h1>
      </div>

      {/* Portfolio Summary */}
      <Card style={{ marginBottom: '16px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
          <Stat 
            label="Total Value" 
            value={totalValue} 
            formatter={(val) => `$${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} 
          />
          <Stat 
            label="24h P&L" 
            value={totalPnl} 
            formatter={(val) => (
              <span style={{ color: val >= 0 ? 'var(--success)' : '#FF4D4F' }}>
                {val >= 0 ? '+' : ''}{val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            )} 
          />
          <Stat 
            label="24h %" 
            value={totalPnlPercentage} 
            formatter={(val) => (
              <span style={{ color: val >= 0 ? 'var(--success)' : '#FF4D4F' }}>
                {val >= 0 ? '+' : ''}{val.toFixed(2)}%
              </span>
            )} 
          />
          <Stat 
            label="Positions" 
            value={positions.filter(p => p.status === 'open').length} 
            formatter={(val) => val.toString()} 
          />
        </div>
        <div style={{ 
          borderTop: '1px solid var(--stroke-1)',
          paddingTop: '12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '12px', color: 'var(--text-2)' }}>Referral Volume (stub)</div>
              <div style={{ fontSize: '16px', fontWeight: 600 }}>
                ${referralVolume.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-2)' }}>Referral Rewards</div>
              <div style={{ fontSize: '14px', color: 'var(--accent)', fontWeight: 500 }}>
                +{referralRewards.toFixed(2)} USDC
              </div>
            </div>
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-2)' }}>
            Based on your referred traders · demo data
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: '1fr 1fr', 
        gap: '8px',
        marginBottom: '16px',
        background: 'var(--bg-1)',
        padding: '4px',
        borderRadius: '8px',
        border: '1px solid var(--stroke-1)'
      }}>
        {[
          { id: 'open', label: 'Open Positions' },
          { id: 'history', label: 'Trade History' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveTab(tab.id as 'open' | 'history');
              impact('light');
            }}
            style={{
              padding: '10px 16px',
              borderRadius: '6px',
              border: 'none',
              background: activeTab === tab.id ? 'var(--accent)' : 'transparent',
              color: activeTab === tab.id ? 'white' : 'var(--text-1)',
              fontWeight: 500,
              cursor: 'pointer',
              transition: 'all 0.2s',
              textAlign: 'center',
              fontSize: '14px'
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Positions List */}
      <div style={{ marginBottom: '16px' }}>
        {filteredPositions.length === 0 ? (
          <Card style={{ textAlign: 'center', padding: '32px 16px' }}>
            <div style={{ fontSize: '16px', color: 'var(--text-2)', marginBottom: '8px' }}>
              No {activeTab === 'open' ? 'open positions' : 'trade history'}
            </div>
            <Button 
              onClick={() => {
                onBack();
                impact('medium');
              }}
              style={{ marginTop: '12px' }}
            >
              Explore Markets
            </Button>
          </Card>
        ) : (
          <div style={{ display: 'grid', gap: '12px' }}>
            {filteredPositions.map((position) => (
              <Card key={position.id} style={{ position: 'relative', overflow: 'hidden' }}>
                {position.status === 'liquidated' && (
                  <div style={{
                    position: 'absolute',
                    top: '8px',
                    right: '8px',
                    background: '#FF4D4F',
                    color: 'white',
                    fontSize: '10px',
                    fontWeight: 600,
                    padding: '2px 6px',
                    borderRadius: '4px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>
                    Liquidated
                  </div>
                )}
                
                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: '1fr auto',
                  gap: '12px',
                  alignItems: 'flex-start',
                  marginBottom: '12px'
                }}>
                  <div>
                    <div style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '8px',
                      marginBottom: '4px'
                    }}>
                      <div style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        background: position.side === 'YES' ? 'var(--success)' : '#FF4D4F'
                      }} />
                      <h3 style={{ 
                        fontSize: '16px', 
                        fontWeight: 600,
                        margin: 0,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        maxWidth: '200px'
                      }}>
                        {position.market?.title || `Market ${position.marketId.slice(0, 6)}...`}
                      </h3>
                    </div>
                    {position.txHash && (
                      <div style={{ fontSize: '11px', color: 'var(--text-2)', marginBottom: '6px' }}>
                        Tx: {position.txHash.slice(0, 8)}…{position.txHash.slice(-4)}
                      </div>
                    )}
                    <div style={{ 
                      fontSize: '12px', 
                      color: 'var(--text-2)',
                      marginBottom: '8px'
                    }}>
                      {new Date(position.createdAt).toLocaleDateString()}
                    </div>
                    
                    <div style={{ 
                      display: 'flex', 
                      gap: '12px',
                      fontSize: '12px'
                    }}>
                      <div>
                        <div style={{ color: 'var(--text-2)' }}>Size</div>
                        <div>{parseFloat(position.amount).toFixed(2)} USDC</div>
                      </div>
                      <div>
                        <div style={{ color: 'var(--text-2)' }}>Entry</div>
                        <div>${position.entryPrice.toFixed(2)}</div>
                      </div>
                      <div>
                        <div style={{ color: 'var(--text-2)' }}>Mark</div>
                        <div>${position.market?.currentPrice?.toFixed(2) || '--'}</div>
                      </div>
                    </div>
                  </div>
                  
                  <div style={{ textAlign: 'right' }}>
                    <div style={{
                      fontSize: '16px',
                      fontWeight: 600,
                      color: position.pnl >= 0 ? 'var(--success)' : '#FF4D4F',
                      marginBottom: '4px'
                    }}>
                      {position.pnl >= 0 ? '+' : ''}{position.pnl.toFixed(2)} USDC
                    </div>
                    <div style={{
                      fontSize: '12px',
                      color: position.pnlPercentage >= 0 ? 'var(--success)' : '#FF4D4F',
                      marginBottom: '8px'
                    }}>
                      {position.pnlPercentage >= 0 ? '+' : ''}{position.pnlPercentage.toFixed(2)}%
                    </div>
                    
                    {position.status === 'open' && (
                      <Button 
                        onClick={() => handleClosePosition(position.id)}
                        tone="neutral"
                        style={{
                          padding: '6px 12px',
                          fontSize: '12px',
                          lineHeight: 1,
                          height: 'auto'
                        }}
                      >
                        Close
                      </Button>
                    )}
                  </div>
                </div>
                
                {position.status === 'closed' && (
                  <div style={{
                    fontSize: '12px',
                    color: 'var(--text-2)',
                    borderTop: '1px solid var(--stroke-1)',
                    paddingTop: '8px',
                    marginTop: '8px',
                    display: 'flex',
                    justifyContent: 'space-between'
                  }}>
                    <span>Closed {new Date(position.updatedAt).toLocaleDateString()}</span>
                    <span>P&L: <span style={{ 
                      color: position.pnl >= 0 ? 'var(--success)' : '#FF4D4F',
                      fontWeight: 500
                    }}>
                      {position.pnl >= 0 ? '+' : ''}{position.pnl.toFixed(2)} USDC
                    </span></span>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
      
      {/* Action Buttons */}
      <div style={{ display: 'grid', gap: '12px' }}>
        <Button 
          onClick={() => {
            onBack();
            impact('medium');
          }}
          full
        >
          Trade Markets
        </Button>
        
        <Button 
          onClick={() => {
            // Handle deposit/withdraw
            impact('medium');
          }}
          tone="neutral"
          full
        >
          Deposit / Withdraw
        </Button>
      </div>
    </div>
  );
}

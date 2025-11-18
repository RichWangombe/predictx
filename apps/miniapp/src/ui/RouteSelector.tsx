import React, { useState, useEffect } from 'react';
import { Card } from './Card';
import { useHaptics } from '../lib/useHaptics';

export type RouteOption = {
  id: string;
  name: string;
  logo?: string;
  expectedFillPct: number; // 0-1
  feeBps: number; // basis points (e.g., 25 = 0.25%)
  disabled?: boolean;
  latencyMs?: number;
  maxAmount?: number;
};

interface RouteSelectorProps {
  routes: RouteOption[];
  selectedRouteId?: string;
  onSelect: (routeId: string) => void;
  showDetails?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export const RouteSelector: React.FC<RouteSelectorProps> = ({
  routes,
  selectedRouteId,
  onSelect,
  showDetails = true,
  className = '',
  style,
}) => {
  const { impact } = useHaptics();
  const [expandedRoute, setExpandedRoute] = useState<string | null>(null);
  
  // Auto-select the first route if none is selected
  useEffect(() => {
    if (!selectedRouteId && routes.length > 0) {
      const bestRoute = findBestRoute(routes);
      if (bestRoute) {
        onSelect(bestRoute.id);
      }
    }
  }, [routes, selectedRouteId, onSelect]);

  // Find the best route based on expected fill percentage and fees
  const findBestRoute = (availableRoutes: RouteOption[]): RouteOption | null => {
    if (availableRoutes.length === 0) return null;
    
    return availableRoutes
      .filter(route => !route.disabled)
      .sort((a, b) => {
        // Sort by expected fill percentage (descending), then by fee (ascending)
        if (a.expectedFillPct !== b.expectedFillPct) {
          return b.expectedFillPct - a.expectedFillPct;
        }
        return a.feeBps - b.feeBps;
      })[0] || null;
  };

  const bestRoute = findBestRoute(routes);
  const selectedRoute = routes.find(r => r.id === selectedRouteId) || bestRoute;

  const handleRouteSelect = (routeId: string) => {
    impact('light');
    onSelect(routeId);
  };

  const toggleExpand = (routeId: string) => {
    impact('light');
    setExpandedRoute(expandedRoute === routeId ? null : routeId);
  };

  if (routes.length === 0) {
    return (
      <Card className={className} style={style}>
        <div style={{ padding: '16px', textAlign: 'center', color: 'var(--text-2)' }}>
          No routing options available
        </div>
      </Card>
    );
  }

  return (
    <Card className={className} style={style}>
      <div style={{ padding: '16px' }}>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          marginBottom: '16px'
        }}>
          <div>
            <div style={{ 
              fontSize: '16px', 
              fontWeight: 600,
              marginBottom: '4px'
            }}>
              Liquidity Routing
            </div>
            <div style={{ 
              fontSize: '12px', 
              color: 'var(--text-2)'
            }}>
              {selectedRoute ? `${selectedRoute.name} selected` : 'Select a route'}
            </div>
          </div>
          
          {bestRoute && selectedRouteId !== bestRoute.id && (
            <button
              onClick={() => handleRouteSelect(bestRoute.id)}
              style={{
                background: 'rgba(79, 118, 255, 0.1)',
                border: '1px solid var(--accent)',
                color: 'var(--accent)',
                borderRadius: '6px',
                padding: '4px 8px',
                fontSize: '12px',
                fontWeight: 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                transition: 'all 0.2s',
              }}
              onMouseOver={(e) => (e.currentTarget.style.opacity = '0.8')}
              onMouseOut={(e) => (e.currentTarget.style.opacity = '1')}
            >
              <span>Best Route</span>
              <span>→</span>
            </button>
          )}
        </div>

        <div style={{ display: 'grid', gap: '8px' }}>
          {routes.map((route) => {
            const isSelected = route.id === selectedRouteId;
            const isExpanded = expandedRoute === route.id;
            const isBest = bestRoute?.id === route.id;
            
            return (
              <div 
                key={route.id}
                style={{
                  border: `1px solid ${isSelected ? 'var(--accent)' : 'var(--stroke-1)'}`,
                  borderRadius: '12px',
                  overflow: 'hidden',
                  transition: 'all 0.2s',
                  opacity: route.disabled ? 0.6 : 1,
                  cursor: route.disabled ? 'not-allowed' : 'pointer',
                  background: isSelected 
                    ? 'rgba(79, 118, 255, 0.1)' 
                    : 'var(--bg-1)'
                }}
                onClick={() => !route.disabled && handleRouteSelect(route.id)}
              >
                <div style={{ 
                  padding: '12px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  position: 'relative'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    {route.logo ? (
                      <img 
                        src={route.logo} 
                        alt={route.name}
                        style={{ 
                          width: '24px', 
                          height: '24px',
                          borderRadius: '50%',
                          objectFit: 'cover'
                        }}
                      />
                    ) : (
                      <div style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        background: 'var(--glass-1)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--text-1)',
                        fontWeight: 600,
                        fontSize: '12px'
                      }}>
                        {route.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    
                    <div>
                      <div style={{ 
                        display: 'flex', 
                        alignItems: 'center',
                        gap: '6px'
                      }}>
                        <span style={{ 
                          fontWeight: 600,
                          fontSize: '14px'
                        }}>
                          {route.name}
                        </span>
                        
                        {isBest && (
                          <span style={{
                            background: 'rgba(0, 200, 83, 0.1)',
                            color: 'var(--success)',
                            fontSize: '10px',
                            fontWeight: 600,
                            padding: '2px 6px',
                            borderRadius: '4px',
                            lineHeight: 1
                          }}>
                            BEST
                          </span>
                        )}
                        
                        {route.disabled && (
                          <span style={{
                            background: 'rgba(255, 77, 79, 0.1)',
                            color: '#FF4D4F',
                            fontSize: '10px',
                            fontWeight: 600,
                            padding: '2px 6px',
                            borderRadius: '4px',
                            lineHeight: 1
                          }}>
                            UNAVAILABLE
                          </span>
                        )}
                      </div>
                      
                      <div style={{ 
                        display: 'flex', 
                        gap: '12px',
                        fontSize: '12px',
                        color: 'var(--text-2)',
                        marginTop: '2px'
                      }}>
                        <span>{(route.expectedFillPct * 100).toFixed(0)}% fill</span>
                        <span>•</span>
                        <span>{(route.feeBps / 100).toFixed(2)}% fee</span>
                        {route.latencyMs && (
                          <>
                            <span>•</span>
                            <span>{route.latencyMs}ms</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    <div style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      border: `2px solid ${isSelected ? 'var(--accent)' : 'var(--stroke-1)'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      background: isSelected ? 'var(--accent)' : 'transparent',
                      position: 'relative'
                    }}>
                      {isSelected && (
                        <div style={{
                          width: '10px',
                          height: '10px',
                          borderRadius: '50%',
                          background: 'white'
                        }} />
                      )}
                    </div>
                    
                    {showDetails && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleExpand(route.id);
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--text-2)',
                          cursor: 'pointer',
                          padding: '4px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'transform 0.2s',
                          transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)'
                        }}
                      >
                        ▼
                      </button>
                    )}
                  </div>
                </div>
                
                {showDetails && isExpanded && (
                  <div style={{
                    padding: '0 16px 16px 52px',
                    borderTop: '1px solid var(--stroke-1)',
                    fontSize: '13px',
                    color: 'var(--text-2)'
                  }}>
                    <div style={{ 
                      display: 'grid', 
                      gridTemplateColumns: '1fr 1fr',
                      gap: '12px',
                      marginBottom: '12px'
                    }}>
                      <div>
                        <div style={{ marginBottom: '4px' }}>Expected Fill</div>
                        <div style={{ 
                          fontWeight: 600, 
                          color: 'var(--text-1)' 
                        }}>
                          {(route.expectedFillPct * 100).toFixed(0)}%
                        </div>
                      </div>
                      <div>
                        <div style={{ marginBottom: '4px' }}>Fee</div>
                        <div style={{ 
                          fontWeight: 600, 
                          color: 'var(--text-1)' 
                        }}>
                          {(route.feeBps / 100).toFixed(2)}%
                        </div>
                      </div>
                      {route.latencyMs && (
                        <div>
                          <div style={{ marginBottom: '4px' }}>Latency</div>
                          <div style={{ 
                            fontWeight: 600, 
                            color: 'var(--text-1)' 
                          }}>
                            {route.latencyMs}ms
                          </div>
                        </div>
                      )}
                      {route.maxAmount && (
                        <div>
                          <div style={{ marginBottom: '4px' }}>Max Amount</div>
                          <div style={{ 
                            fontWeight: 600, 
                            color: 'var(--text-1)' 
                          }}>
                            ${route.maxAmount.toLocaleString()}
                          </div>
                        </div>
                      )}
                    </div>
                    
                    {route.disabled && (
                      <div style={{
                        background: 'rgba(255, 77, 79, 0.1)',
                        borderLeft: '3px solid #FF4D4F',
                        padding: '8px 12px',
                        borderRadius: '0 4px 4px 0',
                        fontSize: '12px',
                        marginTop: '8px'
                      }}>
                        This route is currently unavailable. Please select another option.
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        
        {showDetails && (
          <div style={{
            fontSize: '11px',
            color: 'var(--text-2)',
            marginTop: '12px',
            lineHeight: 1.4,
            textAlign: 'center'
          }}>
            Routes are optimized for best execution. Fees may vary based on market conditions.
          </div>
        )}
      </div>
    </Card>
  );
};

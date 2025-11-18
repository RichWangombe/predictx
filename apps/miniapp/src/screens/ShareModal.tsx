import React, { useState, useEffect } from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { useHaptics } from '../lib/useHaptics';
import { getUserData } from '../lib/telegram';

type SharePlatform = 'telegram' | 'twitter' | 'copy' | 'more';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  url: string;
  message?: string;
}

const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  title,
  url,
  message = 'Check out this market on PredictX',
}) => {
  const { impact } = useHaptics();
  const [isCopied, setIsCopied] = useState(false);
  const [isTelegramApp, setIsTelegramApp] = useState(false);
  const displayUrl = (() => {
    try {
      const u = new URL(url, window.location.origin);
      const tgUser = getUserData();
      const refId = tgUser?.id?.toString();
      if (refId && !u.searchParams.get('ref')) u.searchParams.set('ref', refId);
      return u.toString();
    } catch {
      return url;
    }
  })();

  useEffect(() => {
    // Check if running in Telegram WebApp
    const tg = (window as any).Telegram?.WebApp;
    setIsTelegramApp(!!tg);

    // Close on escape key
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  const handleShare = async (platform: SharePlatform) => {
    impact('medium');
    // Build final URL with ?ref=<telegram_user_id>
    const shareUrl = new URL(url, window.location.origin);
    try {
      const tgUser = getUserData();
      const refId = tgUser?.id?.toString();
      if (refId && !shareUrl.searchParams.get('ref')) {
        shareUrl.searchParams.set('ref', refId);
      }
    } catch {}
    const shareText = `${message}\n\n${title}`;
    const shareData = {
      title: 'PredictX',
      text: shareText,
      url: shareUrl.toString(),
    };

    try {
      switch (platform) {
        case 'telegram':
          window.open(`https://t.me/share/url?url=${encodeURIComponent(shareUrl.toString())}&text=${encodeURIComponent(shareText)}`, '_blank');
          break;
          
        case 'twitter':
          window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl.toString())}`, '_blank');
          break;
          
        case 'copy':
          await navigator.clipboard.writeText(shareUrl.toString());
          setIsCopied(true);
          setTimeout(() => setIsCopied(false), 2000);
          break;
          
        case 'more':
          if (navigator.share) {
            await navigator.share(shareData);
          } else {
            // Fallback for browsers that don't support Web Share API
            await navigator.clipboard.writeText(shareUrl.toString());
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000);
          }
          break;
      }
      
      // Track share event (you can implement analytics here)
      // trackShare(platform, title);
      
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.75)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '16px',
      backdropFilter: 'blur(4px)',
      animation: 'fadeIn 0.2s ease-out'
    }}>
      <div 
        style={{
          width: '100%',
          maxWidth: '400px',
          maxHeight: '90vh',
          overflowY: 'auto',
          borderRadius: '16px',
          background: 'var(--bg-1)', // Use theme variable
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ padding: '20px' }}>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center',
            marginBottom: '20px'
          }}>
            <h2 style={{ 
              fontSize: '20px', 
              fontWeight: 600,
              margin: 0
            }}>
              Share Market
            </h2>
            <button 
              onClick={onClose}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-2)',
                fontSize: '24px',
                cursor: 'pointer',
                padding: '8px',
                margin: '-8px -8px -8px 0',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '36px',
                height: '36px',
                transition: 'background-color 0.2s',
              }}
              onMouseOver={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)')}
              onMouseOut={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              ×
            </button>
          </div>
          
          <div style={{ marginBottom: '24px' }}>
            <div style={{ 
              fontSize: '14px', 
              color: 'var(--text-2)',
              marginBottom: '8px'
            }}>
              Share this market with others
            </div>
            <div style={{
              padding: '12px 16px',
              background: 'rgba(255, 255, 255, 0.05)',
              borderRadius: '8px',
              border: '1px solid var(--stroke-1)',
              fontSize: '14px',
              color: 'var(--text-1)',
              wordBreak: 'break-all',
              marginBottom: '16px',
              position: 'relative',
              paddingRight: '80px'
            }}>
              <div style={{ 
                position: 'absolute', 
                right: '8px', 
                top: '8px'
              }}>
                <button
                  onClick={() => handleShare('copy')}
                  style={{
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: 'none',
                    borderRadius: '4px',
                    color: 'var(--accent)',
                    padding: '4px 8px',
                    fontSize: '12px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    transition: 'background-color 0.2s',
                  }}
                  onMouseOver={(e) => (e.currentTarget.style.backgroundColor = 'rgba(79, 118, 255, 0.2)')}
                  onMouseOut={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)')}
                >
                  {isCopied ? 'Copied!' : 'Copy'}
                </button>
              </div>
              {displayUrl}
            </div>
          </div>
          
          <div style={{ marginBottom: '24px' }}>
            <div style={{ 
              fontSize: '14px', 
              color: 'var(--text-2)',
              marginBottom: '12px'
            }}>
              Share via
            </div>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: '12px',
              marginBottom: '12px'
            }}>
              {[
                { 
                  platform: 'telegram', 
                  label: 'Telegram', 
                  icon: '✈️',
                  color: '#0088cc'
                },
                { 
                  platform: 'twitter', 
                  label: 'Twitter', 
                  icon: '𝕏',
                  color: '#000000'
                },
                { 
                  platform: 'copy', 
                  label: 'Copy Link', 
                  icon: '🔗',
                  color: 'var(--text-1)'
                },
                { 
                  platform: 'more', 
                  label: 'More', 
                  icon: '⋯',
                  color: 'var(--text-1)'
                },
              ].map((item) => (
                <button
                  key={item.platform}
                  onClick={() => handleShare(item.platform as SharePlatform)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid var(--stroke-1)',
                    borderRadius: '12px',
                    padding: '16px 8px',
                    cursor: 'pointer',
                    transition: 'transform 0.2s, background-color 0.2s',
                  }}
                  onMouseDown={(e) => (e.currentTarget.style.transform = 'scale(0.95)')}
                  onMouseUp={(e) => (e.currentTarget.style.transform = 'scale(1)')}
                  onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
                  onMouseOver={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.08)')}
                  onMouseOut={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)')}
                >
                  <div style={{ 
                    fontSize: '24px', 
                    marginBottom: '8px',
                    color: item.color
                  }}>
                    {item.icon}
                  </div>
                  <div style={{ 
                    fontSize: '12px', 
                    color: 'var(--text-1)',
                    fontWeight: 500
                  }}>
                    {item.label}
                  </div>
                </button>
              ))}
            </div>
          </div>
          
          {isTelegramApp && (
            <div style={{
              background: 'rgba(0, 136, 204, 0.1)',
              border: '1px solid rgba(0, 136, 204, 0.2)',
              borderRadius: '8px',
              padding: '12px 16px',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '12px'
            }}>
              <div style={{ 
                fontSize: '18px',
                color: '#0088cc',
                lineHeight: 1
              }}>
                ⚡
              </div>
              <div>
                <div style={{ 
                  fontSize: '14px', 
                  fontWeight: 500,
                  marginBottom: '4px',
                  color: 'var(--text-1)'
                }}>
                  Share to Telegram
                </div>
                <div style={{ 
                  fontSize: '12px', 
                  color: 'var(--text-2)',
                  lineHeight: 1.4
                }}>
                  Share directly to a chat or channel with a preview of the market.
                </div>
              </div>
            </div>
          )}
          
          <Button 
            onClick={onClose}
            tone="neutral"
            style={{ width: '100%' }}
          >
            Close
          </Button>
        </div>
      </div>
      
      <style jsx global>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default ShareModal;

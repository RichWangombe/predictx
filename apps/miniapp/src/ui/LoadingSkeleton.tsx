import React from 'react';

interface SkeletonProps {
  /** 
   * Type of skeleton to render
   * @default 'text'
   */
  variant?: 'text' | 'rect' | 'circle' | 'card' | 'list' | 'market' | 'chart';
  
  /** 
   * Width of the skeleton 
   * @default '100%' for text, '100px' for others
   */
  width?: number | string;
  
  /** 
   * Height of the skeleton
   * @default '1em' for text, '100px' for others
   */
  height?: number | string;
  
  /** 
   * Border radius
   * @default '4px' for most variants, '50%' for circle
   */
  borderRadius?: string;
  
  /** 
   * Animation effect
   * @default 'pulse'
   */
  animation?: 'pulse' | 'wave' | 'none';
  
  /** 
   * Additional class name
   */
  className?: string;
  
  /** 
   * Additional inline styles
   */
  style?: React.CSSProperties;

  /** 
   * Number of skeleton items to render (for list variant)
   * @default 3
   */
  count?: number;

  /** 
   * Gap between items (for list variant)
   * @default '12px'
   */
  gap?: string;

  /** 
   * Custom color for the skeleton
   * @default 'rgba(255, 255, 255, 0.1)'
   */
  baseColor?: string;

  /** 
   * Highlight color for the skeleton (used in wave animation)
   * @default 'rgba(255, 255, 255, 0.15)'
   */
  highlightColor?: string;
}

const defaultProps: Partial<SkeletonProps> = {
  variant: 'text',
  animation: 'pulse',
  count: 3,
  gap: '12px',
  baseColor: 'rgba(255, 255, 255, 0.1)',
  highlightColor: 'rgba(255, 255, 255, 0.15)',
};

/**
 * A flexible loading skeleton component that can be used to indicate content is loading.
 * Supports multiple variants and animations.
 */
export const Skeleton: React.FC<SkeletonProps> = (props) => {
  const {
    variant = 'text',
    width,
    height,
    borderRadius,
    animation = 'pulse',
    className = '',
    style,
    count = 1,
    gap = '12px',
    baseColor = 'rgba(255, 255, 255, 0.1)',
    highlightColor = 'rgba(255, 255, 255, 0.15)',
  } = { ...defaultProps, ...props };

  // Set default dimensions based on variant
  const getDefaultDimensions = () => {
    switch (variant) {
      case 'text':
        return { width: width || '100%', height: height || '1em' };
      case 'circle':
        const size = width || height || '40px';
        return { width: size, height: size, borderRadius: '50%' };
      case 'card':
        return { width: width || '100%', height: height || '200px' };
      case 'market':
        return { width: width || '100%', height: height || '120px' };
      case 'chart':
        return { width: width || '100%', height: height || '200px' };
      case 'list':
        return { width: width || '100%', height: height || '60px' };
      default: // rect
        return { 
          width: width || '100px', 
          height: height || '100px',
          borderRadius: borderRadius || '4px'
        };
    }
  };

  const dimensions = getDefaultDimensions();
  
  // Generate keyframes for wave animation
  const waveKeyframes = `
    @keyframes wave {
      0% { transform: translateX(-100%); }
      50% { transform: translateX(100%); }
      100% { transform: translateX(100%); }
    }
  `;

  // Generate keyframes for pulse animation
  const pulseKeyframes = `
    @keyframes pulse {
      0% { opacity: 1; }
      50% { opacity: 0.5; }
      100% { opacity: 1; }
    }
  `;

  // Base styles for the skeleton
  const baseStyle: React.CSSProperties = {
    backgroundColor: baseColor,
    borderRadius: borderRadius || dimensions.borderRadius || '4px',
    display: 'inline-block',
    position: 'relative',
    overflow: 'hidden',
    width: dimensions.width,
    height: dimensions.height,
    ...style,
  };

  // Animation styles
  const animationStyles: Record<string, React.CSSProperties> = {
    pulse: {
      animation: `pulse 1.5s ease-in-out 0.5s infinite`,
    },
    wave: {
      position: 'relative',
      overflow: 'hidden',
      '::after': {
        content: '""',
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: `linear-gradient(90deg, transparent, ${highlightColor}, transparent)`,
        transform: 'translateX(-100%)',
        animation: 'wave 1.6s linear 0.5s infinite',
      },
    },
    none: {},
  };

  // Render different variants
  const renderVariant = () => {
    switch (variant) {
      case 'card':
        return (
          <div style={{
            ...baseStyle,
            borderRadius: borderRadius || '12px',
            ...animationStyles[animation],
          }} />
        );
        
      case 'market':
        return (
          <div style={{
            ...baseStyle,
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            padding: '16px',
            borderRadius: borderRadius || '12px',
          }}>
            <div style={{
              ...baseStyle,
              width: '60%',
              height: '20px',
              ...animationStyles[animation],
            }} />
            <div style={{
              ...baseStyle,
              width: '40%',
              height: '16px',
              ...animationStyles[animation],
            }} />
            <div style={{
              ...baseStyle,
              width: '100%',
              height: '40px',
              borderRadius: '8px',
              ...animationStyles[animation],
            }} />
          </div>
        );
        
      case 'list':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap }}>
            {Array.from({ length: count }).map((_, index) => (
              <div 
                key={index}
                style={{
                  ...baseStyle,
                  borderRadius: borderRadius || '8px',
                  ...animationStyles[animation],
                  animationDelay: `${index * 0.1}s`,
                }}
              />
            ))}
          </div>
        );
        
      case 'chart':
        // Generate a simple chart-like skeleton with a wavy line
        return (
          <div style={{
            ...baseStyle,
            position: 'relative',
            overflow: 'hidden',
            borderRadius: borderRadius || '12px',
          }}>
            <div style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: '80%',
              background: `repeating-linear-gradient(
                45deg,
                ${baseColor},
                ${baseColor} 10px,
                ${highlightColor} 10px,
                ${highlightColor} 20px
              )`,
              opacity: 0.5,
            }} />
            <div style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: '60%',
              background: 'var(--bg-0)',
              ...(animation === 'wave' ? {
                '::after': {
                  content: '""',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background: `linear-gradient(90deg, transparent, ${highlightColor}, transparent)`,
                  transform: 'translateX(-100%)',
                  animation: 'wave 1.6s linear 0.5s infinite',
                },
              } : {}),
              ...(animation === 'pulse' ? {
                animation: 'pulse 1.5s ease-in-out 0.5s infinite',
              } : {}),
            }} />
          </div>
        );
        
      default:
        return (
          <div 
            style={{
              ...baseStyle,
              ...animationStyles[animation],
            }}
            className={`skeleton ${className}`.trim()}
          />
        );
    }
  };

  return (
    <>
      <style>
        {waveKeyframes}
        {pulseKeyframes}
      </style>
      {renderVariant()}
    </>
  );
};

// Predefined skeleton components for common use cases
export const SkeletonText: React.FC<Omit<SkeletonProps, 'variant'>> = (props) => (
  <Skeleton variant="text" {...props} />
);

export const SkeletonCircle: React.FC<Omit<SkeletonProps, 'variant'>> = (props) => (
  <Skeleton variant="circle" {...props} />
);

export const SkeletonRect: React.FC<Omit<SkeletonProps, 'variant'>> = (props) => (
  <Skeleton variant="rect" {...props} />
);

export const SkeletonCard: React.FC<Omit<SkeletonProps, 'variant'>> = (props) => (
  <Skeleton variant="card" {...props} />
);

export const SkeletonMarket: React.FC<Omit<SkeletonProps, 'variant'>> = (props) => (
  <Skeleton variant="market" {...props} />
);

export const SkeletonList: React.FC<Omit<SkeletonProps, 'variant'>> = ({
  count = 3,
  gap = '12px',
  ...props
}) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap }}>
    {Array.from({ length: count }).map((_, index) => (
      <Skeleton 
        key={index} 
        variant="rect" 
        height="60px"
        style={{ 
          animationDelay: `${index * 0.1}s`,
          ...props.style 
        }}
        {...props}
      />
    ))}
  </div>
);

export const SkeletonChart: React.FC<Omit<SkeletonProps, 'variant'>> = (props) => (
  <Skeleton variant="chart" {...props} />
);

export default Skeleton;

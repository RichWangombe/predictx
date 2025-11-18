import React, { useRef, useEffect, useMemo, useCallback } from 'react';

interface DarkMicroChartProps {
  /**
   * Array of numerical data points to plot
   */
  data: number[];
  
  /**
   * Width of the chart in pixels or percentage
   * @default '100%'
   */
  width?: number | string;
  
  /**
   * Height of the chart in pixels
   * @default 100
   */
  height?: number;
  
  /**
   * Line color
   * @default '#4F76FF' (accent color)
   */
  lineColor?: string;
  
  /**
   * Area fill color below the line
   * @default 'rgba(79, 118, 255, 0.1)'
   */
  areaColor?: string;
  
  /**
   * Color for the minimum value marker
   * @default '#FF4D4F' (red)
   */
  minMarkerColor?: string;
  
  /**
   * Color for the maximum value marker
   * @default '#00C853' (green)
   */
  maxMarkerColor?: string;
  
  /**
   * Color for the last price indicator line
   * @default 'rgba(255, 255, 255, 0.3)'
   */
  indicatorLineColor?: string;
  
  /**
   * Show min/max markers
   * @default true
   */
  showMarkers?: boolean;
  
  /**
   * Show last price indicator line
   * @default true
   */
  showIndicatorLine?: boolean;
  
  /**
   * Show last price label
   * @default true
   */
  showPriceLabel?: boolean;
  
  /**
   * Animation duration in milliseconds
   * @default 1000
   */
  animationDuration?: number;
  
  /**
   * Animation easing function
   * @default 'easeOutQuart'
   */
  animationEasing?: string;
  
  /**
   * Additional CSS class name
   */
  className?: string;
  
  /**
   * Additional styles
   */
  style?: React.CSSProperties;
  
  /**
   * Callback when chart is clicked
   */
  onClick?: (event: React.MouseEvent<HTMLDivElement>, data: number[]) => void;
}

// Easing functions
const easingFunctions = {
  linear: (t: number) => t,
  easeInQuad: (t: number) => t * t,
  easeOutQuad: (t: number) => t * (2 - t),
  easeInOutQuad: (t: number) => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,
  easeInCubic: (t: number) => t * t * t,
  easeOutCubic: (t: number) => (--t) * t * t + 1,
  easeInOutCubic: (t: number) => t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1,
  easeInQuart: (t: number) => t * t * t * t,
  easeOutQuart: (t: number) => 1 - (--t) * t * t * t,
  easeInOutQuart: (t: number) => t < 0.5 ? 8 * t * t * t * t : 1 - 8 * (--t) * t * t * t,
  easeInQuint: (t: number) => t * t * t * t * t,
  easeOutQuint: (t: number) => 1 + (--t) * t * t * t * t,
  easeInOutQuint: (t: number) => t < 0.5 ? 16 * t * t * t * t * t : 1 + 16 * (--t) * t * t * t * t,
};

const DarkMicroChart: React.FC<DarkMicroChartProps> = ({
  data,
  width = '100%',
  height = 100,
  lineColor,
  areaColor,
  minMarkerColor = '#FF4D4F',
  maxMarkerColor = '#00C853',
  indicatorLineColor = 'rgba(255, 255, 255, 0.3)',
  showMarkers = true,
  showIndicatorLine = true,
  showPriceLabel = true,
  animationDuration = 1000,
  animationEasing = 'easeOutQuart',
  className = '',
  style,
  onClick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const theme = useTheme();
  
  // Use theme colors if not explicitly provided
  const resolvedLineColor = lineColor || theme.accent;
  const resolvedAreaColor = areaColor || `${resolvedLineColor}1A`; // 10% opacity
  
  // Calculate min, max, last and their indices
  const { min, max, last, minIdx, maxIdx } = useMemo(() => {
    if (!data || data.length === 0) return { min: 0, max: 0, last: 0 };
    
    let minVal = Infinity;
    let maxVal = -Infinity;
    let minIdx = 0;
    let maxIdx = 0;
    
    data.forEach((val, idx) => {
      if (val < minVal) {
        minVal = val;
        minIdx = idx;
      }
      if (val > maxVal) {
        maxVal = val;
        maxIdx = idx;
      }
    });
    
    // Add a small padding to min/max for better visualization
    const range = maxVal - minVal || 1; // Avoid division by zero
    const padding = range * 0.1;
    
    return {
      min: minVal - padding,
      max: maxVal + padding,
      last: data[data.length - 1],
      minIdx,
      maxIdx,
      minVal,
      maxVal,
    };
  }, [data]);
  
  // Calculate the Y position of a value
  const getY = useCallback((val: number, chartHeight: number) => {
    const range = max - min || 1; // Avoid division by zero
    return chartHeight - ((val - min) / range) * chartHeight;
  }, [min, max]);
  
  // Draw the chart
  const drawChart = useCallback((progress: number = 1) => {
    const canvas = canvasRef.current;
    if (!canvas || data.length === 0) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const dpr = window.devicePixelRatio || 1;
    const canvasWidth = canvas.clientWidth;
    const canvasHeight = height;
    
    // Set canvas dimensions
    canvas.width = canvasWidth * dpr;
    canvas.height = canvasHeight * dpr;
    ctx.scale(dpr, dpr);
    
    // Clear canvas
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    
    // Calculate points for the line
    const points = data.map((value, index) => {
      const x = (index / (data.length - 1)) * canvasWidth;
      const y = getY(value, canvasHeight);
      return { x, y, value };
    });
    
    // Draw area
    if (areaColor) {
      ctx.beginPath();
      ctx.moveTo(0, canvasHeight);
      
      // Only draw up to the current progress
      const progressIndex = Math.ceil(points.length * progress);
      const visiblePoints = points.slice(0, progressIndex);
      
      visiblePoints.forEach((point, index) => {
        if (index === 0) {
          ctx.lineTo(point.x, point.y);
        } else {
          const prevPoint = visiblePoints[index - 1];
          const cpx = (prevPoint.x + point.x) / 2;
          ctx.quadraticCurveTo(cpx, prevPoint.y, point.x, point.y);
        }
      });
      
      // Complete the area path
      const lastVisiblePoint = visiblePoints[visiblePoints.length - 1] || points[0];
      ctx.lineTo(lastVisiblePoint.x, canvasHeight);
      ctx.closePath();
      
      // Create gradient for area
      const areaGradient = ctx.createLinearGradient(0, 0, 0, canvasHeight);
      areaGradient.addColorStop(0, `${resolvedAreaColor}80`);
      areaGradient.addColorStop(1, `${resolvedAreaColor}00`);
      
      ctx.fillStyle = areaGradient;
      ctx.fill();
    }
    
    // Draw line
    if (points.length > 0) {
      ctx.beginPath();
      ctx.lineWidth = 2 * dpr;
      ctx.strokeStyle = resolvedLineColor;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      
      // Only draw up to the current progress
      const progressIndex = Math.ceil(points.length * progress);
      const visiblePoints = points.slice(0, progressIndex);
      
      visiblePoints.forEach((point, index) => {
        if (index === 0) {
          ctx.moveTo(point.x, point.y);
        } else {
          const prevPoint = visiblePoints[index - 1];
          const cpx = (prevPoint.x + point.x) / 2;
          ctx.quadraticCurveTo(cpx, prevPoint.y, point.x, point.y);
        }
      });
      
      ctx.stroke();
    }
    
    // Draw min/max markers
    if (showMarkers && points.length > 1) {
      const minPoint = points.find((_, i) => i === minIdx);
      const maxPoint = points.find((_, i) => i === maxIdx);
      
      // Draw min marker
      if (minPoint && minIdx > 0 && minIdx < points.length - 1) {
        const markerSize = 6 * dpr;
        const centerX = minPoint.x;
        const centerY = minPoint.y;
        if (Number.isFinite(centerX) && Number.isFinite(centerY) && Number.isFinite(markerSize)) {
          ctx.beginPath();
          ctx.arc(centerX, centerY, markerSize, 0, Math.PI * 2);
          ctx.fillStyle = minMarkerColor;
          ctx.fill();

          const gradient = ctx.createRadialGradient(
            centerX, centerY, 0,
            centerX, centerY, markerSize * 2
          );
          gradient.addColorStop(0, `${minMarkerColor}80`);
          gradient.addColorStop(1, `${minMarkerColor}00`);

          ctx.beginPath();
          ctx.arc(centerX, centerY, markerSize * 2, 0, Math.PI * 2);
          ctx.fillStyle = gradient;
          ctx.fill();
        }
      }
      
      // Draw max marker
      if (maxPoint && maxIdx > 0 && maxIdx < points.length - 1) {
        const markerSize = 6 * dpr;
        const centerX = maxPoint.x;
        const centerY = maxPoint.y;
        if (Number.isFinite(centerX) && Number.isFinite(centerY) && Number.isFinite(markerSize)) {
          ctx.beginPath();
          ctx.arc(centerX, centerY, markerSize, 0, Math.PI * 2);
          ctx.fillStyle = maxMarkerColor;
          ctx.fill();

          const gradient = ctx.createRadialGradient(
            centerX, centerY, 0,
            centerX, centerY, markerSize * 2
          );
          gradient.addColorStop(0, `${maxMarkerColor}80`);
          gradient.addColorStop(1, `${maxMarkerColor}00`);

          ctx.beginPath();
          ctx.arc(centerX, centerY, markerSize * 2, 0, Math.PI * 2);
          ctx.fillStyle = gradient;
          ctx.fill();
        }
      }
    }
    
    // Draw last price indicator line
    if (showIndicatorLine && points.length > 0) {
      const lastPoint = points[points.length - 1];
      
      // Draw horizontal line at last price
      ctx.beginPath();
      ctx.strokeStyle = indicatorLineColor;
      ctx.setLineDash([2 * dpr, 2 * dpr]);
      ctx.lineWidth = 1 * dpr;
      ctx.moveTo(0, lastPoint.y);
      ctx.lineTo(canvasWidth, lastPoint.y);
      ctx.stroke();
      ctx.setLineDash([]);
      
      // Draw last price label
      if (showPriceLabel) {
        const labelX = canvasWidth - 4 * dpr;
        const labelY = lastPoint.y - 4 * dpr;

        if (!Number.isFinite(labelX) || !Number.isFinite(labelY) || !Number.isFinite(last)) {
          // Skip drawing the label if geometry is invalid
          return;
        }

        const labelText = last.toLocaleString(undefined, {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        });
        
        // Measure text
        ctx.font = `bold ${10 * dpr}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`;
        const textMetrics = ctx.measureText(labelText);
        const textWidth = textMetrics.width / dpr;
        const textHeight = 12 * dpr;
        
        // Draw background
        const paddingX = 6 * dpr;
        const paddingY = 2 * dpr;
        const borderRadius = 4 * dpr;
        
        ctx.beginPath();
        ctx.moveTo(labelX - textWidth - paddingX * 2 + borderRadius, labelY - textHeight / 2);
        ctx.lineTo(labelX - paddingX, labelY - textHeight / 2);
        ctx.lineTo(labelX - paddingX, labelY - borderRadius);
        ctx.arcTo(labelX - paddingX, labelY, labelX - paddingX + borderRadius, labelY, borderRadius);
        ctx.lineTo(labelX, labelY);
        ctx.lineTo(labelX - paddingX, labelY + textHeight / 2);
        ctx.lineTo(labelX - textWidth - paddingX * 2 + borderRadius, labelY + textHeight / 2);
        ctx.arcTo(labelX - textWidth - paddingX * 2, labelY + textHeight / 2, labelX - textWidth - paddingX * 2, labelY, borderRadius);
        ctx.arcTo(labelX - textWidth - paddingX * 2, labelY - textHeight / 2, labelX - textWidth - paddingX * 2 + borderRadius, labelY - textHeight / 2, borderRadius);
        ctx.closePath();
        
        const labelBgGradient = ctx.createLinearGradient(0, labelY - textHeight / 2, 0, labelY + textHeight / 2);
        labelBgGradient.addColorStop(0, 'rgba(30, 30, 40, 0.9)');
        labelBgGradient.addColorStop(1, 'rgba(20, 20, 30, 0.9)');
        
        ctx.fillStyle = labelBgGradient;
        ctx.fill();
        
        // Draw border
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1 * dpr;
        ctx.stroke();
        
        // Draw text
        ctx.fillStyle = 'white';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(labelText, labelX - paddingX, labelY);
      }
    }
  }, [
    data, 
    height, 
    resolvedLineColor, 
    resolvedAreaColor, 
    minMarkerColor, 
    maxMarkerColor, 
    indicatorLineColor, 
    showMarkers, 
    showIndicatorLine, 
    showPriceLabel, 
    getY,
    minIdx,
    maxIdx,
    last
  ]);
  
  // Animate the chart
  useEffect(() => {
    if (animationDuration <= 0) {
      drawChart(1);
      return;
    }
    
    let startTime: number;
    let animationFrameId: number;
    
    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / animationDuration, 1);
      
      // Apply easing
      const easingFunc = easingFunctions[animationEasing as keyof typeof easingFunctions] || easingFunctions.easeOutQuart;
      const easedProgress = easingFunc(progress);
      
      drawChart(easedProgress);
      
      if (progress < 1) {
        animationFrameId = requestAnimationFrame(animate);
      }
    };
    
    animationFrameId = requestAnimationFrame(animate);
    
    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [drawChart, animationDuration, animationEasing]);
  
  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      drawChart(1);
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [drawChart]);
  
  // Handle click
  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (onClick) {
      onClick(e, data);
    }
  };
  
  return (
    <div 
      className={`dark-micro-chart ${className}`}
      style={{
        position: 'relative',
        width,
        height,
        ...style,
      }}
      onClick={handleClick}
    >
      <canvas
        ref={canvasRef}
        style={{
          display: 'block',
          width: '100%',
          height: '100%',
        }}
      />
    </div>
  );
};

// Theme context provider
const ThemeContext = React.createContext({
  accent: '#4F76FF',
  textPrimary: '#FFFFFF',
  textSecondary: 'rgba(255, 255, 255, 0.7)',
  background: '#121212',
  surface: '#1E1E1E',
});

const ThemeProvider: React.FC<{ children: React.ReactNode; theme?: any }> = ({ 
  children, 
  theme: customTheme 
}) => {
  const defaultTheme = {
    accent: '#4F76FF',
    textPrimary: '#FFFFFF',
    textSecondary: 'rgba(255, 255, 255, 0.7)',
    background: '#121212',
    surface: '#1E1E1E',
  };
  
  const theme = { ...defaultTheme, ...customTheme };
  
  return (
    <ThemeContext.Provider value={theme}>
      {children}
    </ThemeContext.Provider>
  );
};

const useTheme = () => React.useContext(ThemeContext);

export { DarkMicroChart, ThemeProvider, useTheme };
export default DarkMicroChart;

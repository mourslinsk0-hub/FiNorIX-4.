import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Candle,
  ChartOverlays,
  DemoTrade,
  IndicatorSnapshot,
  PredictedCandle,
  SignalRecord,
} from '../types/trading';
import { formatClock, formatCountdown, formatPrice } from '../data/pairs';

interface QuotexChartProps {
  symbol: string;
  decimals: number;
  candles: Candle[];
  indicators: IndicatorSnapshot;
  predictedCandles: PredictedCandle[];
  intervalSec: number;
  remainingSec: number;
  overlays: ChartOverlays;
  signalHistory: SignalRecord[];
  openTrades: DemoTrade[];
  loading: boolean;
  liveFollowKey: number;
  resetKey: number;
  isLiveFeed: boolean;
}

const DEFAULT_VISIBLE = 20; // Fewer candles = BIG, bold, Quotex-style zoomed candlesticks!

export const QuotexChart: React.FC<QuotexChartProps> = ({
  symbol,
  decimals,
  candles,
  indicators,
  predictedCandles,
  intervalSec,
  remainingSec,
  overlays,
  signalHistory,
  openTrades,
  loading,
  liveFollowKey,
  resetKey,
  isLiveFeed,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [size, setSize] = useState({ width: 460, height: 360 });
  const [visibleCount, setVisibleCount] = useState(DEFAULT_VISIBLE);
  const [panOffset, setPanOffset] = useState(0);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const dragRef = useRef<{ active: boolean; startX: number; startOffset: number }>({
    active: false,
    startX: 0,
    startOffset: 0,
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.floor(entry.contentRect.width);
        const h = Math.floor(entry.contentRect.height);
        if (w > 100 && h > 140) {
          setSize({ width: w, height: h });
        }
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    setPanOffset(0);
  }, [symbol, intervalSec, liveFollowKey]);

  useEffect(() => {
    setPanOffset(0);
    setVisibleCount(DEFAULT_VISIBLE);
  }, [resetKey]);

  const signalsByTime = useMemo(() => {
    const map = new Map<number, SignalRecord>();
    for (const s of signalHistory) {
      if (s.symbol === symbol) {
        map.set(s.targetCandleTime, s);
      }
    }
    return map;
  }, [signalHistory, symbol]);

  const activeCandle = useMemo(() => {
    if (hoverIdx != null && hoverIdx >= 0 && hoverIdx < candles.length) {
      return candles[hoverIdx];
    }
    return candles[candles.length - 1] ?? null;
  }, [candles, hoverIdx]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || candles.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { width, height } = size;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const padLeft = 8;
    const padRight = width < 480 ? 68 : 82;
    const padTop = 48;
    const padBottom = 32;
    const plotW = Math.max(120, width - padLeft - padRight);
    const plotH = Math.max(140, height - padTop - padBottom);

    // Midnight navy canvas matching the reference screenshot
    ctx.fillStyle = '#070D14';
    ctx.fillRect(0, 0, width, height);

    // Reserve 4.3 future slots when showing 3 predicted candles (+1, +2, +3)
    const futureSlots = overlays.ghostCandle ? Math.max(3, predictedCandles.length) + 1.3 : 1.6;
    const clampedOffset = Math.max(0, Math.min(Math.max(0, candles.length - 8), panOffset));
    const endIdx = candles.length - clampedOffset;
    const startIdx = Math.max(0, endIdx - visibleCount);
    const visibleCandles = candles.slice(startIdx, endIdx);

    const totalSlots = visibleCount + futureSlots;
    const stepX = plotW / totalSlots;
    // Bold, thick Quotex-style candle bodies
    const bodyW = Math.max(7, Math.min(30, stepX * 0.68));

    let minP = Infinity;
    let maxP = -Infinity;
    for (const c of visibleCandles) {
      if (c.low < minP) minP = c.low;
      if (c.high > maxP) maxP = c.high;
    }
    if (overlays.bollinger) {
      for (let i = startIdx; i < endIdx; i++) {
        const u = indicators.bbUpperSeries[i];
        const l = indicators.bbLowerSeries[i];
        if (u != null && u > maxP) maxP = u;
        if (l != null && l < minP) minP = l;
      }
    }
    if (overlays.ghostCandle && clampedOffset === 0) {
      for (const p of predictedCandles) {
        if (p.high > maxP) maxP = p.high;
        if (p.low < minP) minP = p.low;
      }
    }
    if (!Number.isFinite(minP) || !Number.isFinite(maxP) || maxP <= minP) {
      minP = (candles[candles.length - 1]?.close ?? 1) * 0.999;
      maxP = (candles[candles.length - 1]?.close ?? 1) * 1.001;
    }

    // Tight vertical padding so every candlestick stands tall and prominent
    const pricePadding = (maxP - minP) * 0.1;
    minP -= pricePadding;
    maxP += pricePadding;
    const priceRange = Math.max(maxP - minP, 1e-9);

    const yForPrice = (p: number) => padTop + ((maxP - p) / priceRange) * plotH;
    const xForVisibleIdx = (vIdx: number) => {
      const slot = visibleCount - visibleCandles.length + vIdx;
      return padLeft + (slot + 0.5) * stepX;
    };

    // Subtle dark horizontal grid
    const gridRows = 5;
    ctx.lineWidth = 1;
    ctx.font = '500 10.5px "JetBrains Mono", monospace';
    ctx.textBaseline = 'middle';

    for (let i = 0; i <= gridRows; i++) {
      const ratio = i / gridRows;
      const y = padTop + ratio * plotH;
      const pVal = maxP - ratio * priceRange;

      ctx.strokeStyle = 'rgba(28, 43, 62, 0.45)';
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(padLeft + plotW, y);
      ctx.stroke();

      ctx.fillStyle = '#627996';
      ctx.textAlign = 'left';
      ctx.fillText(formatPrice(pVal, decimals), padLeft + plotW + 6, y);
    }

    // Historical time labels along bottom
    const labelEvery = Math.max(4, Math.floor(visibleCount / (width < 460 ? 3.5 : 5)));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let i = 0; i < visibleCandles.length; i++) {
      const globalIdx = startIdx + i;
      if (globalIdx % labelEvery !== 0) continue;
      const x = xForVisibleIdx(i);
      ctx.fillStyle = '#7D92AC';
      ctx.fillText(formatClock(visibleCandles[i].time), x, padTop + plotH + 9);
    }

    // Support & Resistance dashed lines
    if (overlays.sr) {
      const drawSR = (level: number, color: string, label: string) => {
        const y = yForPrice(level);
        if (y < padTop || y > padTop + plotH) return;
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(padLeft, y);
        ctx.lineTo(padLeft + plotW, y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = color;
        ctx.font = '600 9.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`${label} ${formatPrice(level, decimals)}`, padLeft + 6, y - 3);
        ctx.restore();
      };
      drawSR(indicators.resistance, 'rgba(255, 59, 105, 0.52)', 'R');
      drawSR(indicators.support, 'rgba(0, 230, 118, 0.52)', 'S');
    }

    // Bollinger Bands channel
    if (overlays.bollinger && visibleCandles.length > 2) {
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i < visibleCandles.length; i++) {
        const x = xForVisibleIdx(i);
        const y = yForPrice(indicators.bbUpperSeries[startIdx + i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let i = visibleCandles.length - 1; i >= 0; i--) {
        const x = xForVisibleIdx(i);
        const y = yForPrice(indicators.bbLowerSeries[startIdx + i]);
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(99, 102, 241, 0.08)';
      ctx.fill();

      const drawLine = (series: number[], color: string) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        for (let i = 0; i < visibleCandles.length; i++) {
          const x = xForVisibleIdx(i);
          const y = yForPrice(series[startIdx + i]);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      };
      drawLine(indicators.bbUpperSeries, 'rgba(129, 140, 248, 0.5)');
      drawLine(indicators.bbLowerSeries, 'rgba(129, 140, 248, 0.5)');
      ctx.restore();
    }

    // BIG, BOLD Candlesticks
    for (let i = 0; i < visibleCandles.length; i++) {
      const c = visibleCandles[i];
      const x = xForVisibleIdx(i);
      const isBull = c.close >= c.open;
      const color = isBull ? '#00E676' : '#EF4444';

      const yHigh = yForPrice(c.high);
      const yLow = yForPrice(c.low);
      const yOpen = yForPrice(c.open);
      const yClose = yForPrice(c.close);

      // Thick crisp wick
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1.8, Math.min(2.6, bodyW * 0.14));
      ctx.beginPath();
      ctx.moveTo(x, yHigh);
      ctx.lineTo(x, yLow);
      ctx.stroke();

      // Solid bold body with subtle crisp corner radius
      const bodyTop = Math.min(yOpen, yClose);
      const bodyHeight = Math.max(3, Math.abs(yClose - yOpen));
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x - bodyW / 2, bodyTop, bodyW, bodyHeight, Math.min(2.5, bodyW * 0.14));
      ctx.fill();

      // Optional highlight outline on the currently active live candle
      if (i === visibleCandles.length - 1 && clampedOffset === 0) {
        ctx.strokeStyle = isBull ? 'rgba(167, 243, 208, 0.7)' : 'rgba(254, 202, 202, 0.7)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      if (overlays.signalMarkers) {
        const sig = signalsByTime.get(c.time);
        if (sig && sig.status !== 'PENDING') {
          const isWin = sig.status === 'WIN';
          const isCall = sig.direction === 'CALL';
          const markerY = isCall
            ? Math.min(padTop + plotH - 8, yLow + 13)
            : Math.max(padTop + 8, yHigh - 13);
          ctx.save();
          ctx.fillStyle = isWin ? '#00E676' : sig.status === 'LOSS' ? '#EF4444' : '#94A3B8';
          ctx.beginPath();
          if (isCall) {
            ctx.moveTo(x, markerY - 5);
            ctx.lineTo(x - 5, markerY + 4);
            ctx.lineTo(x + 5, markerY + 4);
          } else {
            ctx.moveTo(x, markerY + 5);
            ctx.lineTo(x - 5, markerY - 4);
            ctx.lineTo(x + 5, markerY - 4);
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    }

    // Optional EMA 9 & 21 lines
    if (overlays.ema9 && visibleCandles.length > 2) {
      ctx.strokeStyle = '#6366F1';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      for (let i = 0; i < visibleCandles.length; i++) {
        const x = xForVisibleIdx(i);
        const y = yForPrice(indicators.ema9Series[startIdx + i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    if (overlays.ema21 && visibleCandles.length > 2) {
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < visibleCandles.length; i++) {
        const x = xForVisibleIdx(i);
        const y = yForPrice(indicators.ema21Series[startIdx + i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Open demo trade lines
    for (const tr of openTrades) {
      if (tr.symbol !== symbol) continue;
      const y = yForPrice(tr.entryPrice);
      if (y < padTop || y > padTop + plotH) continue;
      const tColor = tr.direction === 'CALL' ? '#00E676' : '#EF4444';
      ctx.save();
      ctx.strokeStyle = tColor;
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(padLeft + plotW, y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = tColor;
      ctx.font = '700 9.5px "JetBrains Mono", monospace';
      ctx.beginPath();
      ctx.roundRect(padLeft + 6, y - 9, 58, 18, 3);
      ctx.fill();
      ctx.fillStyle = '#070D14';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${tr.direction === 'CALL' ? '▲' : '▼'} $${tr.amount}`, padLeft + 35, y);
      ctx.restore();
    }

    // Live Candle Countdown Line + 3 GHOST PREDICTED CANDLES (+1, +2, +3)
    const lastCandle = candles[candles.length - 1];
    if (lastCandle && clampedOffset === 0) {
      const liveX = xForVisibleIdx(visibleCandles.length - 1);
      const liveY = yForPrice(lastCandle.close);
      const expiryX = liveX + stepX * 0.56;

      // Soft shaded forecast zone covering +1, +2, +3 candles ahead
      if (overlays.ghostCandle && predictedCandles.length > 0) {
        ctx.save();
        const zoneRight = padLeft + plotW;
        const zoneGrad = ctx.createLinearGradient(expiryX, 0, zoneRight, 0);
        zoneGrad.addColorStop(0, 'rgba(99, 102, 241, 0.12)');
        zoneGrad.addColorStop(1, 'rgba(0, 230, 118, 0.04)');
        ctx.fillStyle = zoneGrad;
        ctx.fillRect(expiryX, padTop, Math.max(0, zoneRight - expiryX), plotH);

        // Forecast zone header label
        ctx.fillStyle = '#93C5FD';
        ctx.font = '600 10px "Noto Sans Bengali", "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        const zoneCenterX = expiryX + (zoneRight - expiryX) / 2;
        if (zoneRight - expiryX > 88) {
          ctx.fillText('পরবর্তী ৩ ক্যান্ডেল পূর্বাভাস', zoneCenterX, padTop - 4);
        }
        ctx.restore();
      }

      // Vertical M1 next-candle separator line
      ctx.save();
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(expiryX, padTop);
      ctx.lineTo(expiryX, padTop + plotH);
      ctx.stroke();
      ctx.setLineDash([]);

      // Countdown chip pinned on top of expiry line
      const timerLabel = formatCountdown(remainingSec);
      ctx.font = '700 10.5px "JetBrains Mono", monospace';
      const tw = ctx.measureText(timerLabel).width + 12;
      ctx.fillStyle = remainingSec <= 10 ? '#EF4444' : '#111C2C';
      ctx.strokeStyle = remainingSec <= 10 ? '#EF4444' : '#6366F1';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(expiryX - tw / 2, padTop + 3, tw, 18, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(timerLabel, expiryX, padTop + 12);
      ctx.restore();

      // Render ALL 3 sequential ghost candles (+1, +2, +3)!
      if (overlays.ghostCandle && predictedCandles.length > 0) {
        let prevAnchorX = liveX;
        let prevAnchorY = liveY;

        predictedCandles.forEach((pc, idx) => {
          const stepNum = pc.step ?? idx + 1;
          const gx = liveX + stepX * (stepNum + 0.25);
          if (gx > padLeft + plotW - 4) return;

          const gColor =
            pc.direction === 'CALL'
              ? '#00E676'
              : pc.direction === 'PUT'
                ? '#EF4444'
                : '#F59E0B';
          const gFill =
            pc.direction === 'CALL'
              ? stepNum === 1
                ? 'rgba(0, 230, 118, 0.34)'
                : stepNum === 2
                  ? 'rgba(0, 230, 118, 0.24)'
                  : 'rgba(0, 230, 118, 0.16)'
              : pc.direction === 'PUT'
                ? stepNum === 1
                  ? 'rgba(239, 68, 68, 0.34)'
                  : stepNum === 2
                    ? 'rgba(239, 68, 68, 0.24)'
                    : 'rgba(239, 68, 68, 0.16)'
                : 'rgba(245, 158, 11, 0.22)';

          const gHigh = yForPrice(pc.high);
          const gLow = yForPrice(pc.low);
          const gOpen = yForPrice(pc.open);
          const gClose = yForPrice(pc.close);
          const gTop = Math.min(gOpen, gClose);
          const gBodyH = Math.max(10, Math.abs(gClose - gOpen));
          const gWidth = Math.max(7, bodyW * 0.96);

          ctx.save();
          // Connecting trajectory dotted path
          ctx.strokeStyle = gColor;
          ctx.globalAlpha = 0.65;
          ctx.lineWidth = 1.3;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(prevAnchorX, prevAnchorY);
          ctx.lineTo(gx, gClose);
          ctx.stroke();
          ctx.globalAlpha = 1;

          // Ghost wick
          ctx.strokeStyle = gColor;
          ctx.lineWidth = 1.8;
          ctx.setLineDash([3, 2]);
          ctx.beginPath();
          ctx.moveTo(gx, gHigh);
          ctx.lineTo(gx, gLow);
          ctx.stroke();

          // Ghost bold body
          ctx.fillStyle = gFill;
          ctx.beginPath();
          ctx.roundRect(gx - gWidth / 2, gTop, gWidth, gBodyH, 2.5);
          ctx.fill();
          ctx.strokeStyle = gColor;
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.setLineDash([]);

          // Stagger label slightly above/below to avoid collisions between +1/+2/+3
          const arrowChar = pc.direction === 'CALL' ? '↑' : pc.direction === 'PUT' ? '↓' : '•';
          const shortTag = `+${stepNum} ${arrowChar}${pc.confidence}%`;
          ctx.font = '700 9px "JetBrains Mono", monospace';
          const tagW = ctx.measureText(shortTag).width + 8;
          const clampedX = Math.min(padLeft + plotW - tagW / 2 - 1, Math.max(padLeft + tagW / 2, gx));
          const placeBelow = stepNum % 2 === 0;
          const tagY = placeBelow
            ? Math.min(padTop + plotH - 11, gLow + 13)
            : Math.max(padTop + 28, gHigh - 12);

          ctx.fillStyle = '#070D14';
          ctx.strokeStyle = gColor;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(clampedX - tagW / 2, tagY - 8, tagW, 16, 3);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = gColor;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(shortTag, clampedX, tagY);

          // Upcoming M1 timestamp on bottom axis
          ctx.fillStyle = gColor;
          ctx.font = '600 9.5px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(formatClock(pc.time), gx, padTop + plotH + 9);
          ctx.restore();

          prevAnchorX = gx;
          prevAnchorY = gClose;
        });
      }

      // Live current price horizontal line & bright green price pill
      const priceColor = '#00E676';
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 230, 118, 0.5)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(padLeft, liveY);
      ctx.lineTo(padLeft + plotW, liveY);
      ctx.stroke();

      const axisBoxW = padRight - 6;
      ctx.fillStyle = priceColor;
      ctx.beginPath();
      ctx.roundRect(padLeft + plotW + 2, liveY - 11, axisBoxW, 22, 4);
      ctx.fill();
      ctx.fillStyle = '#04120B';
      ctx.font = '700 10.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(formatPrice(lastCandle.close, decimals), padLeft + plotW + 2 + axisBoxW / 2, liveY);
      ctx.restore();
    }

    // Hover crosshair
    if (
      cursor &&
      cursor.x >= padLeft &&
      cursor.x <= padLeft + plotW &&
      cursor.y >= padTop &&
      cursor.y <= padTop + plotH
    ) {
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(cursor.x, padTop);
      ctx.lineTo(cursor.x, padTop + plotH);
      ctx.moveTo(padLeft, cursor.y);
      ctx.lineTo(padLeft + plotW, cursor.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }, [
    candles,
    cursor,
    decimals,
    indicators,
    openTrades,
    overlays,
    panOffset,
    predictedCandles,
    remainingSec,
    signalsByTime,
    size,
    symbol,
    visibleCount,
  ]);

  const handlePointerMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setCursor({ x, y });

    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.startX;
      const deltaCandles = Math.round(dx / 16);
      setPanOffset(Math.max(0, Math.min(Math.max(0, candles.length - 8), dragRef.current.startOffset + deltaCandles)));
      return;
    }

    const padLeft = 8;
    const padRight = size.width < 480 ? 68 : 82;
    const plotW = Math.max(120, size.width - padLeft - padRight);
    const futureSlots = overlays.ghostCandle ? Math.max(3, predictedCandles.length) + 1.3 : 1.6;
    const stepX = plotW / (visibleCount + futureSlots);
    const clampedOffset = Math.max(0, Math.min(Math.max(0, candles.length - 8), panOffset));
    const endIdx = candles.length - clampedOffset;
    const startIdx = Math.max(0, endIdx - visibleCount);
    const visLen = endIdx - startIdx;
    const slot = Math.floor((x - padLeft) / stepX);
    const vIdx = slot - (visibleCount - visLen);
    if (vIdx >= 0 && vIdx < visLen) setHoverIdx(startIdx + vIdx);
    else setHoverIdx(null);
  };

  return (
    <div
      ref={containerRef}
      className="relative flex-1 w-full min-h-[340px] sm:min-h-[390px] lg:min-h-[430px] bg-[#070D14] rounded-xl border border-[#162233] select-none overflow-hidden"
    >
      {/* Top bar inside chart matching reference screenshot */}
      <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 z-10 flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#0C1622]/95 border border-[#1D2D42] text-[10px] font-semibold tracking-wide text-[#E2E8F0]">
          <span className={`h-2 w-2 rounded-full ${isLiveFeed ? 'bg-[#00E676]' : 'bg-[#00E676]/85'}`} />
          <span>RUNNING CANDLE · M{Math.round(intervalSec / 60)}</span>
        </div>

        <div className="px-2 py-1 rounded bg-[#0C1622]/90 border border-[#1D2D42] text-[10px] text-[#8FA0BA] whitespace-nowrap">
          {hoverIdx != null && activeCandle
            ? `C ${formatPrice(activeCandle.close, decimals)}`
            : 'Drag to move · wheel to zoom'}
        </div>
      </div>

      {/* Subtle zoom buttons for quick bigger/smaller candle sizing */}
      <div className="absolute bottom-9 left-2.5 z-10 flex items-center gap-1">
        <button
          type="button"
          onClick={() => setVisibleCount((v) => Math.max(10, v - 4))}
          aria-label="ক্যান্ডেল বড় করুন"
          className="h-7 w-7 rounded bg-[#0C1622]/95 border border-[#1D2D42] text-xs font-mono font-bold text-[#E2E8F0] hover:border-[#00E676]/60 cursor-pointer"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => setVisibleCount((v) => Math.min(50, v + 4))}
          aria-label="ক্যান্ডেল ছোট করুন"
          className="h-7 w-7 rounded bg-[#0C1622]/95 border border-[#1D2D42] text-xs font-mono font-bold text-[#E2E8F0] hover:border-[#00E676]/60 cursor-pointer"
        >
          −
        </button>
      </div>

      {loading && candles.length === 0 ? (
        <div className="absolute inset-0 flex items-center justify-center text-xs text-[#8FA0BA]">
          লাইভ ক্যান্ডেল লোড হচ্ছে...
        </div>
      ) : (
        <canvas
          ref={canvasRef}
          className="block w-full h-full cursor-crosshair touch-none"
          onMouseDown={(e) => {
            dragRef.current = { active: true, startX: e.clientX, startOffset: panOffset };
          }}
          onMouseMove={handlePointerMove}
          onMouseUp={() => {
            dragRef.current.active = false;
          }}
          onMouseLeave={() => {
            dragRef.current.active = false;
            setCursor(null);
            setHoverIdx(null);
          }}
          onWheel={(e) => {
            e.preventDefault();
            setVisibleCount((prev) => Math.max(10, Math.min(50, prev + (e.deltaY > 0 ? 3 : -3))));
          }}
        />
      )}
    </div>
  );
};

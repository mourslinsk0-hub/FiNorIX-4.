import React, { useEffect, useRef, useState } from 'react';
import { Candle } from '../types/trading';

interface MiniLiveCandlesProps {
  candles: Candle[];
  decimals: number;
}

export const MiniLiveCandles: React.FC<MiniLiveCandlesProps> = ({ candles, decimals }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [size, setSize] = useState({ width: 380, height: 220 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.floor(entry.contentRect.width);
        const h = Math.floor(entry.contentRect.height);
        if (w > 80 && h > 80) setSize({ width: w, height: h });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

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

    // Dark Quotex-like backdrop matching Screenshot 6
    ctx.fillStyle = '#0F1722';
    ctx.fillRect(0, 0, width, height);

    const visible = candles.slice(-46);
    const padLeft = 8;
    const padRight = 64;
    const padTop = 18;
    const padBottom = 18;
    const plotW = Math.max(40, width - padLeft - padRight);
    const plotH = Math.max(40, height - padTop - padBottom);

    let minP = Infinity;
    let maxP = -Infinity;
    for (const c of visible) {
      if (c.low < minP) minP = c.low;
      if (c.high > maxP) maxP = c.high;
    }
    const range = Math.max(maxP - minP, minP * 0.0005 || 0.0005);
    const paddedMin = minP - range * 0.12;
    const paddedMax = maxP + range * 0.12;
    const yOf = (price: number) => padTop + (1 - (price - paddedMin) / (paddedMax - paddedMin)) * plotH;

    // Horizontal & vertical subtle grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1;
    const rows = 5;
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(203, 213, 225, 0.65)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    for (let i = 0; i <= rows; i++) {
      const y = padTop + (plotH / rows) * i;
      const val = paddedMax - ((paddedMax - paddedMin) / rows) * i;
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(width - padRight, y);
      ctx.stroke();
      ctx.fillText(val.toFixed(decimals), width - padRight + 8, y);
    }

    const stepX = plotW / visible.length;
    const bodyW = Math.max(2.5, Math.min(8, stepX * 0.62));

    visible.forEach((c, idx) => {
      const cx = padLeft + idx * stepX + stepX / 2;
      const isUp = c.close >= c.open;
      const color = isUp ? '#26A69A' : '#EF5350';
      const openY = yOf(c.open);
      const closeY = yOf(c.close);
      const highY = yOf(c.high);
      const lowY = yOf(c.low);

      ctx.strokeStyle = color;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(cx, highY);
      ctx.lineTo(cx, lowY);
      ctx.stroke();

      const bodyTop = Math.min(openY, closeY);
      const bodyH = Math.max(2, Math.abs(closeY - openY));
      ctx.fillStyle = color;
      ctx.fillRect(cx - bodyW / 2, bodyTop, bodyW, bodyH);
    });

    // Latest price dashed horizontal guide line
    const last = visible[visible.length - 1];
    if (last) {
      const ly = yOf(last.close);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = last.close >= last.open ? 'rgba(38,166,154,0.75)' : 'rgba(239,83,80,0.75)';
      ctx.beginPath();
      ctx.moveTo(padLeft, ly);
      ctx.lineTo(width - padRight, ly);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = last.close >= last.open ? '#26A69A' : '#EF5350';
      ctx.fillRect(width - padRight + 2, ly - 8, padRight - 6, 16);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 10px "JetBrains Mono", monospace';
      ctx.fillText(last.close.toFixed(decimals), width - padRight + 6, ly);
    }
  }, [candles, decimals, size]);

  return (
    <div ref={containerRef} className="w-full h-[220px] sm:h-[260px] bg-[#0F1722] relative overflow-hidden">
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
};

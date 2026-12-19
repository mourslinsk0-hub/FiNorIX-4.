import { useEffect, useRef, useState } from 'react';
import { Candle, FeedSource, TimeframeKey, TradingPair } from '../types/trading';

interface UseMarketStreamArgs {
  pair: TradingPair;
  timeframe: TimeframeKey;
  intervalSec: number;
  onCandleRollover?: (closedCandle: Candle, newBucketTime: number) => void;
}

interface MarketStreamState {
  candles: Candle[];
  source: FeedSource;
  loading: boolean;
  error: string | null;
  remainingSec: number;
  clockSec: number;
  lastTickAt: number;
}

function roundTo(val: number, decimals: number): number {
  const f = Math.pow(10, decimals);
  return Math.round(val * f) / f;
}

export function useMarketStream({
  pair,
  timeframe,
  intervalSec,
  onCandleRollover,
}: UseMarketStreamArgs): MarketStreamState {
  const [candles, setCandles] = useState<Candle[]>([]);
  const [source, setSource] = useState<FeedSource>('otc-synced');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [clockSec, setClockSec] = useState(() => Math.floor(Date.now() / 1000));
  const [lastTickAt, setLastTickAt] = useState(() => Date.now());

  const rolloverRef = useRef(onCandleRollover);
  rolloverRef.current = onCandleRollover;
  const lastBucketRef = useRef<number>(0);
  const lastTickAtRef = useRef<number>(Date.now());

  // Synced UTC second clock for countdown timer (Quotex-style)
  useEffect(() => {
    const id = window.setInterval(() => {
      setClockSec(Math.floor(Date.now() / 1000));
    }, 250);
    return () => window.clearInterval(id);
  }, []);

  // Load historical candles and keep live feed synchronized
  useEffect(() => {
    let cancelled = false;
    let ws: WebSocket | null = null;
    let pollTimer: number | null = null;
    let tickTimer: number | null = null;

    setLoading(true);
    setError(null);
    lastBucketRef.current = 0;

    const loadSnapshot = async (isInitial: boolean) => {
      try {
        const res = await fetch(
          `/api/market/klines?symbol=${encodeURIComponent(pair.id)}&interval=${timeframe}&limit=80`
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as {
          source: FeedSource;
          candles: Candle[];
        };
        if (cancelled || !Array.isArray(data.candles) || data.candles.length === 0) return;

        setSource((prev) => (prev === 'binance-ws' && data.source === 'binance' ? prev : data.source));
        setCandles((prev) => {
          if (isInitial || prev.length === 0) {
            lastBucketRef.current = data.candles[data.candles.length - 1].time;
            return data.candles;
          }
          // Merge latest candle price cleanly without losing intra-candle rollover callbacks
          const latestIncoming = data.candles[data.candles.length - 1];
          const prevLast = prev[prev.length - 1];
          if (latestIncoming.time > prevLast.time) {
            if (lastBucketRef.current && latestIncoming.time > lastBucketRef.current) {
              const closed = prev[prev.length - 1];
              lastBucketRef.current = latestIncoming.time;
              rolloverRef.current?.(closed, latestIncoming.time);
            }
            return data.candles;
          }
          const copy = [...prev];
          copy[copy.length - 1] = {
            ...prevLast,
            high: Math.max(prevLast.high, latestIncoming.high),
            low: Math.min(prevLast.low, latestIncoming.low),
            close: latestIncoming.close,
            volume: latestIncoming.volume,
          };
          return copy;
        });
        const nowTs = Date.now();
        lastTickAtRef.current = nowTs;
        setLastTickAt(nowTs);
        if (isInitial) setLoading(false);
      } catch {
        if (!cancelled && isInitial) {
          setError('মার্কেট ডেটা লোড করতে সমস্যা হয়েছে, পুনরায় চেষ্টা করা হচ্ছে...');
          setLoading(false);
        }
      }
    };

    void loadSnapshot(true);

    // Connect live Binance WebSocket for Crypto pairs
    if (pair.market === 'crypto' && pair.binanceSymbol && timeframe !== '2m') {
      const streamUrl = `wss://stream.binance.com:9443/ws/${pair.binanceSymbol.toLowerCase()}@kline_${timeframe}`;
      try {
        ws = new WebSocket(streamUrl);
        ws.onopen = () => {
          if (!cancelled) setSource('binance-ws');
        };
        ws.onmessage = (evt) => {
          if (cancelled) return;
          try {
            const msg = JSON.parse(String(evt.data)) as {
              k?: { t: number; o: string; h: string; l: string; c: string; v: string; x: boolean };
            };
            const k = msg.k;
            if (!k) return;
            const candle: Candle = {
              time: Math.floor(k.t / 1000),
              open: Number(k.o),
              high: Number(k.h),
              low: Number(k.l),
              close: Number(k.c),
              volume: Number(k.v),
            };
            setSource('binance-ws');
            const nowTs = Date.now();
            lastTickAtRef.current = nowTs;
            setLastTickAt(nowTs);
            setCandles((prev) => {
              if (prev.length === 0) return [candle];
              const last = prev[prev.length - 1];
              if (candle.time === last.time) {
                const next = [...prev];
                next[next.length - 1] = candle;
                return next;
              }
              if (candle.time > last.time) {
                if (lastBucketRef.current && candle.time > lastBucketRef.current) {
                  lastBucketRef.current = candle.time;
                  rolloverRef.current?.(last, candle.time);
                }
                const next = [...prev, candle];
                return next.length > 100 ? next.slice(-100) : next;
              }
              return prev;
            });
          } catch {
            // ignore malformed tick
          }
        };
        ws.onerror = () => {
          // Graceful fallback to REST polling already running below
        };
      } catch {
        // Fallback handled by REST poll & micro-tick
      }
    }

    // Periodic server resync to keep Yahoo Forex & fallback streams accurate
    pollTimer = window.setInterval(() => {
      void loadSnapshot(false);
    }, pair.market === 'forex' ? 6000 : 12000);

    // Smooth real-time live tick engine synced strictly to UTC candle boundary
    tickTimer = window.setInterval(() => {
      if (cancelled) return;
      const nowSec = Math.floor(Date.now() / 1000);
      const currentBucket = Math.floor(nowSec / intervalSec) * intervalSec;

      setCandles((prev) => {
        if (prev.length === 0) return prev;
        const last = prev[prev.length - 1];

        // If UTC clock moved into the next candle bucket, lock & open new candle!
        if (currentBucket > last.time) {
          const closed = { ...last };
          if (lastBucketRef.current < currentBucket) {
            lastBucketRef.current = currentBucket;
            // Schedule callback outside state updater microtask
            queueMicrotask(() => rolloverRef.current?.(closed, currentBucket));
          }
          const newCandle: Candle = {
            time: currentBucket,
            open: last.close,
            high: last.close,
            low: last.close,
            close: last.close,
            volume: 10,
          };
          const next = [...prev, newCandle];
          return next.length > 100 ? next.slice(-100) : next;
        }

        // Only apply micro-tick when not receiving direct live WS frames
        if (Date.now() - lastTickAtRef.current < 1500 && ws?.readyState === WebSocket.OPEN) {
          return prev;
        }

        const drift = (Math.random() - 0.498) * pair.volatility * 0.24 * last.close;
        const nextClose = roundTo(Math.max(last.close * 0.9, last.close + drift), pair.decimals);
        const updated: Candle = {
          ...last,
          close: nextClose,
          high: Math.max(last.high, nextClose),
          low: Math.min(last.low, nextClose),
          volume: last.volume + Math.round(Math.random() * 8),
        };
        const next = [...prev];
        next[next.length - 1] = updated;
        lastTickAtRef.current = Date.now();
        return next;
      });
      setLastTickAt(lastTickAtRef.current);
    }, 850);

    return () => {
      cancelled = true;
      if (ws) ws.close();
      if (pollTimer != null) window.clearInterval(pollTimer);
      if (tickTimer != null) window.clearInterval(tickTimer);
    };
  }, [pair.id, pair.market, pair.binanceSymbol, pair.volatility, pair.decimals, timeframe, intervalSec]);

  const currentBucket = Math.floor(clockSec / intervalSec) * intervalSec;
  const remainingSec = Math.max(0, currentBucket + intervalSec - clockSec);

  return {
    candles,
    source,
    loading,
    error,
    remainingSec,
    clockSec,
    lastTickAt,
  };
}

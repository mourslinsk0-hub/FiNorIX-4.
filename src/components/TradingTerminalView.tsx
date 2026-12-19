import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  Headphones,
  Plus,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  Candle,
  ChartOverlays,
  DemoTrade,
  GeminiAnalysisResult,
  SignalRecord,
  TimeframeKey,
} from '../types/trading';
import { TradingPlatform } from '../types/hub';
import { TIMEFRAMES, TRADING_PAIRS, formatClockWithSec, formatPrice } from '../data/pairs';
import { computeIndicators, predictNextCandles } from '../lib/indicators';
import { useMarketStream } from '../hooks/useMarketStream';
import { QuotexChart } from './QuotexChart';
import { SignalPanel } from './SignalPanel';
import { BottomTabs } from './BottomTabs';
import { FinorixLogo, PairEmblem } from './FinorixLogo';

const STORAGE_SIGNALS_KEY = 'finorix_signals_v1';
const STORAGE_TRADES_KEY = 'finorix_trades_v1';
const STORAGE_BALANCE_KEY = 'finorix_demo_balance_v1';

type ModeTab = 'activated' | 'real-chart' | 'live';

interface TradingTerminalViewProps {
  platform: TradingPlatform;
  onBackHub: () => void;
  onOpenSupport: () => void;
  onOpenNotice: () => void;
}

export const TradingTerminalView: React.FC<TradingTerminalViewProps> = ({
  platform,
  onBackHub,
  onOpenSupport,
  onOpenNotice,
}) => {
  const [selectedPairId, setSelectedPairId] = useState<string>(platform.defaultPairId);
  const [timeframe, setTimeframe] = useState<TimeframeKey>('1m');
  const [modeTab, setModeTab] = useState<ModeTab>('activated');
  const [searchQuery, setSearchQuery] = useState('');
  const [marketSheetOpen, setMarketSheetOpen] = useState(false);
  const [liveFollowKey, setLiveFollowKey] = useState(0);
  const [resetKey, setResetKey] = useState(0);
  const [liveActive, setLiveActive] = useState(true);

  useEffect(() => {
    setSelectedPairId(platform.defaultPairId);
  }, [platform.defaultPairId]);

  const [overlays, setOverlays] = useState<ChartOverlays>({
    ema9: false,
    ema21: false,
    bollinger: false,
    sr: true,
    ghostCandle: true,
    signalMarkers: true,
  });

  const [signalHistory, setSignalHistory] = useState<SignalRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SIGNALS_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [demoTrades, setDemoTrades] = useState<DemoTrade[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_TRADES_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [demoBalance, setDemoBalance] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(STORAGE_BALANCE_KEY));
      return Number.isFinite(saved) && saved >= 0 ? saved : 10000;
    } catch {
      return 10000;
    }
  });

  const [tradeAmount, setTradeAmount] = useState<number>(25);
  const [aiAnalysis, setAiAnalysis] = useState<GeminiAnalysisResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; tone: 'bull' | 'bear' | 'neutral' } | null>(null);

  const pair = useMemo(
    () => TRADING_PAIRS.find((p) => p.id === selectedPairId) ?? TRADING_PAIRS[0],
    [selectedPairId]
  );
  const tfMeta = useMemo(
    () => TIMEFRAMES.find((t) => t.key === timeframe) ?? TIMEFRAMES[0],
    [timeframe]
  );

  const demoTradesRef = useRef<DemoTrade[]>(demoTrades);
  demoTradesRef.current = demoTrades;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SIGNALS_KEY, JSON.stringify(signalHistory.slice(0, 60)));
    } catch {
      // ignore
    }
  }, [signalHistory]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_TRADES_KEY, JSON.stringify(demoTrades.slice(0, 60)));
    } catch {
      // ignore
    }
  }, [demoTrades]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_BALANCE_KEY, String(Number(demoBalance.toFixed(2))));
    } catch {
      // ignore
    }
  }, [demoBalance]);

  const showToast = useCallback((text: string, tone: 'bull' | 'bear' | 'neutral' = 'neutral') => {
    setToast({ text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3000);
  }, []);

  const latestPredictedRef = useRef<{
    symbol: string;
    timeframe: TimeframeKey;
    direction: 'CALL' | 'PUT' | 'WAIT';
    confidence: number;
    entryPrice: number;
    patternBn: string;
    targetCandleTime: number;
  } | null>(null);

  const handleCandleRollover = useCallback(
    (closedCandle: Candle, newBucketTime: number) => {
      setSignalHistory((prev) => {
        let updated = prev.map((sig) => {
          if (sig.status === 'PENDING' && sig.symbol === pair.id && sig.targetCandleTime <= closedCandle.time) {
            let status: 'WIN' | 'LOSS' | 'DRAW' = 'DRAW';
            if (sig.direction === 'CALL') {
              status = closedCandle.close > sig.entryPrice ? 'WIN' : closedCandle.close < sig.entryPrice ? 'LOSS' : 'DRAW';
            } else if (sig.direction === 'PUT') {
              status = closedCandle.close < sig.entryPrice ? 'WIN' : closedCandle.close > sig.entryPrice ? 'LOSS' : 'DRAW';
            }
            return { ...sig, closePrice: closedCandle.close, status };
          }
          return sig;
        });

        const snap = latestPredictedRef.current;
        if (snap && snap.direction !== 'WAIT' && snap.symbol === pair.id) {
          const exists = updated.some(
            (s) => s.symbol === snap.symbol && s.timeframe === snap.timeframe && s.targetCandleTime === newBucketTime
          );
          if (!exists) {
            const newSig: SignalRecord = {
              id: `${snap.symbol}-${newBucketTime}-${Math.random().toString(36).slice(2, 6)}`,
              symbol: snap.symbol,
              timeframe: snap.timeframe,
              targetCandleTime: newBucketTime,
              createdAt: Date.now(),
              direction: snap.direction,
              confidence: snap.confidence,
              entryPrice: closedCandle.close,
              status: 'PENDING',
              patternBn: snap.patternBn,
            };
            updated = [newSig, ...updated].slice(0, 60);
          }
        }
        return updated;
      });

      const currentTrades = demoTradesRef.current;
      let balanceDelta = 0;
      const notes: Array<{ text: string; tone: 'bull' | 'bear' | 'neutral' }> = [];
      let changed = false;

      const nextTrades = currentTrades.map((tr) => {
        if (tr.status === 'OPEN' && tr.symbol === pair.id && tr.targetCandleTime <= closedCandle.time) {
          changed = true;
          let status: 'WIN' | 'LOSS' | 'DRAW' = 'DRAW';
          if (tr.direction === 'CALL') {
            status = closedCandle.close > tr.entryPrice ? 'WIN' : closedCandle.close < tr.entryPrice ? 'LOSS' : 'DRAW';
          } else {
            status = closedCandle.close < tr.entryPrice ? 'WIN' : closedCandle.close > tr.entryPrice ? 'LOSS' : 'DRAW';
          }
          const pnl =
            status === 'WIN'
              ? Number(((tr.amount * tr.payoutPct) / 100).toFixed(2))
              : status === 'LOSS'
                ? -tr.amount
                : 0;
          if (status === 'WIN') balanceDelta += tr.amount + pnl;
          else if (status === 'DRAW') balanceDelta += tr.amount;

          notes.push({
            text:
              status === 'WIN'
                ? `ট্রেড WIN! +$${pnl.toFixed(2)} (${tr.symbol})`
                : status === 'LOSS'
                  ? `ট্রেড LOSS: -$${tr.amount.toFixed(2)} (${tr.symbol})`
                  : 'ট্রেড DRAW — পরিমাণ ফেরত',
            tone: status === 'WIN' ? 'bull' : status === 'LOSS' ? 'bear' : 'neutral',
          });
          return { ...tr, status, closePrice: closedCandle.close, pnl };
        }
        return tr;
      });

      if (changed) {
        demoTradesRef.current = nextTrades;
        setDemoTrades(nextTrades);
        if (balanceDelta > 0) setDemoBalance((b) => Number((b + balanceDelta).toFixed(2)));
        if (notes[0]) showToast(notes[0].text, notes[0].tone);
      }
    },
    [pair.id, showToast]
  );

  const { candles, source, loading, error, remainingSec, clockSec } = useMarketStream({
    pair,
    timeframe,
    intervalSec: tfMeta.seconds,
    onCandleRollover: handleCandleRollover,
  });

  const indicators = useMemo(
    () => computeIndicators(candles, pair.decimals),
    [candles, pair.decimals]
  );

  const predictedCandles = useMemo(
    () =>
      candles.length > 0
        ? predictNextCandles(candles, indicators, tfMeta.seconds, pair.decimals, 3)
        : [1, 2, 3].map((step) => ({
            step,
            time: Math.floor(Date.now() / 1000) + tfMeta.seconds * step,
            open: pair.anchorPrice,
            high: pair.anchorPrice,
            low: pair.anchorPrice,
            close: pair.anchorPrice,
            direction: 'WAIT' as const,
            confidence: 50,
            bullScore: 50,
            bearScore: 50,
            pattern: { name: 'Loading', nameBn: 'লোড হচ্ছে', bias: 'WAIT' as const, strength: 0 },
            reasonsBn: ['লাইভ ক্যান্ডেল বিশ্লেষণ শুরু হচ্ছে...'],
            strengthLabelBn: 'অপেক্ষা',
          })),
    [candles, indicators, tfMeta.seconds, pair.decimals, pair.anchorPrice]
  );

  const predicted = predictedCandles[0];

  useEffect(() => {
    if (candles.length === 0) return;
    const last = candles[candles.length - 1];
    latestPredictedRef.current = {
      symbol: pair.id,
      timeframe,
      direction: predicted.direction,
      confidence: predicted.confidence,
      entryPrice: last.close,
      patternBn: predicted.pattern.nameBn,
      targetCandleTime: predicted.time,
    };
  }, [candles, pair.id, predicted, timeframe]);

  useEffect(() => {
    setAiAnalysis(null);
    setAiError(null);
  }, [selectedPairId, timeframe]);

  const currentPrice = candles[candles.length - 1]?.close ?? pair.anchorPrice;
  const openTrades = useMemo(() => demoTrades.filter((t) => t.status === 'OPEN'), [demoTrades]);

  const resolvedSignals = useMemo(
    () => signalHistory.filter((s) => s.status === 'WIN' || s.status === 'LOSS'),
    [signalHistory]
  );
  const winRate = useMemo(() => {
    if (resolvedSignals.length === 0) return 0;
    const wins = resolvedSignals.filter((s) => s.status === 'WIN').length;
    return Math.round((wins / resolvedSignals.length) * 100);
  }, [resolvedSignals]);

  const filteredPairs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return TRADING_PAIRS;
    return TRADING_PAIRS.filter(
      (p) =>
        p.label.toLowerCase().includes(q) ||
        p.shortLabel.toLowerCase().includes(q) ||
        p.descriptionBn.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const isLiveFeed = source === 'binance-ws' || source === 'binance' || source === 'yahoo';
  const apiBadgeLabel = isLiveFeed ? 'LIVE API' : 'OTC SYNC';

  const shortDate = useMemo(() => {
    const d = new Date(clockSec * 1000);
    return d
      .toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
      .toUpperCase();
  }, [clockSec]);

  const cycleTimeframe = () => {
    const idx = TIMEFRAMES.findIndex((t) => t.key === timeframe);
    const next = TIMEFRAMES[(idx + 1) % TIMEFRAMES.length];
    setTimeframe(next.key);
    showToast(`টাইমফ্রেম: ${next.label} (${next.labelBn})`, 'neutral');
  };

  const handlePlaceDemoTrade = (direction: 'CALL' | 'PUT') => {
    if (candles.length === 0) return;
    if (tradeAmount > demoBalance) {
      showToast('ডেমো ব্যালেন্স পর্যাপ্ত নয় — রিসেট করুন', 'bear');
      return;
    }
    const last = candles[candles.length - 1];
    const trade: DemoTrade = {
      id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      symbol: pair.id,
      timeframe,
      direction,
      amount: tradeAmount,
      payoutPct: pair.payout,
      entryPrice: last.close,
      targetCandleTime: last.time + tfMeta.seconds,
      openedAt: Date.now(),
      status: 'OPEN',
    };
    setDemoBalance((b) => Number((b - tradeAmount).toFixed(2)));
    setDemoTrades((prev) => [trade, ...prev].slice(0, 60));
    showToast(
      `${direction === 'CALL' ? 'UP / CALL' : 'DOWN / PUT'} অর্ডার ($${tradeAmount})`,
      direction === 'CALL' ? 'bull' : 'bear'
    );
  };

  const handleRunAiAnalysis = async () => {
    if (candles.length < 10) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symbol: pair.id,
          interval: timeframe,
          price: currentPrice,
          indicators: {
            rsi: indicators.rsi,
            ema9: indicators.ema9,
            ema21: indicators.ema21,
            macdHist: indicators.macdHist,
            bbUpper: indicators.bbUpper,
            bbMid: indicators.bbMid,
            bbLower: indicators.bbLower,
            momentum: indicators.momentum,
            trend: indicators.trend,
          },
          pattern: predicted.pattern,
          forecast: {
            direction: predicted.direction,
            confidence: predicted.confidence,
          },
          recentCandles: candles.slice(-12),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI বিশ্লেষণ সম্পন্ন হয়নি');
      setAiAnalysis(data.analysis);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI সার্ভার থেকে উত্তর পাওয়া যায়নি।');
    } finally {
      setAiLoading(false);
    }
  };

  const toggleOverlay = (key: keyof ChartOverlays) => {
    setOverlays((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="min-h-screen bg-[#050910] text-[#E8EEF7] flex flex-col">
      {/* Compact return navigation bar back to Trading Hub */}
      <div className="sticky top-0 z-30 bg-[#080F18]/95 backdrop-blur-md border-b border-[#182436] px-3 sm:px-5 h-13 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBackHub}
            className="h-8.5 px-3 rounded-full bg-[#131F30] hover:bg-[#1C2D45] border border-[#243752] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#FF7B31]" />
            <span>Hub</span>
          </button>
          <span
            className="h-2.5 w-2.5 rounded-full shrink-0"
            style={{ backgroundColor: platform.brandColor }}
          />
          <span className="font-display text-sm font-bold text-white truncate">
            {platform.name} Terminal
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenNotice}
            className="h-8.5 px-3 rounded-full bg-[#1B1914] hover:bg-[#272219] border border-[#44351C] text-[#FBBF24] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Notice</span>
          </button>
          <button
            type="button"
            onClick={onOpenSupport}
            className="h-8.5 px-3 rounded-full bg-[#0E241C] hover:bg-[#133327] border border-[#1E533E] text-[#00E676] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Headphones className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Support</span>
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-start p-2.5 sm:p-4 lg:p-5">
        <div className="w-full max-w-[1260px] flex flex-col lg:flex-row items-stretch gap-4">
          {/* MAIN FINORIX TERMINAL FRAME */}
          <section className="flex-1 min-w-0 flex flex-col rounded-[24px] border-2 border-[#00E676] bg-[#080F18] shadow-[0_0_28px_rgba(0,230,118,0.16)] overflow-hidden">
            {/* Subtle Top Window Strip */}
            <div className="px-4 pt-2.5 pb-1 flex items-center justify-between">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F56]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#27C93F]" />
              </div>
              <button
                type="button"
                onClick={() => setMarketSheetOpen(true)}
                aria-label="নতুন পেয়ার নির্বাচন"
                className="text-[#8FA0BA] hover:text-[#00E676] transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            {/* Brand Row */}
            <div className="px-4 py-2 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <FinorixLogo className="h-10 w-10" />
                <div className="min-w-0">
                  <h2 className="font-display text-base font-bold text-white leading-tight truncate">
                    Finorix Pro AI · {platform.shortName}
                  </h2>
                  <div className="text-[10.5px] text-[#8FA0BA] font-mono-tabular truncate">
                    {formatClockWithSec(clockSec)} · M{tfMeta.seconds / 60} (২–৩ ক্যান্ডেল আগে)
                  </div>
                </div>
              </div>

              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0C1622] border border-[#1E3148] text-[11px] font-bold tracking-wide text-[#E2E8F0] shrink-0">
                <span className="h-2.5 w-2.5 rounded-full bg-[#00E676] shadow-[0_0_8px_#00E676]" />
                <span>{apiBadgeLabel}</span>
              </div>
            </div>

            {/* Search Bar + Timeframe Selector */}
            <div className="px-4 py-1.5 flex items-center gap-2 border-b border-[#142030]">
              <div className="flex-1 flex items-center gap-2 bg-[#0B141F] border border-[#1A293C] rounded-lg px-3 h-9">
                <Search className="h-3.5 w-3.5 text-[#64748B] shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (!marketSheetOpen && e.target.value.trim().length > 0) {
                      setMarketSheetOpen(true);
                    }
                  }}
                  placeholder={pair.label}
                  className="w-full bg-transparent text-xs font-medium text-[#E8EEF7] placeholder:text-[#CBD5E1] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-[#64748B] hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={cycleTimeframe}
                title="টাইমফ্রেম পরিবর্তন করুন"
                className="h-9 px-3 rounded-lg bg-[#0B141F] border border-[#1A293C] hover:border-[#00E676]/60 text-xs font-mono font-bold text-[#00E676] whitespace-nowrap shrink-0 cursor-pointer"
              >
                M{tfMeta.seconds / 60}
              </button>
            </div>

            {/* 3 Tabs */}
            <div className="px-4 flex items-center gap-5 border-b border-[#142030] text-xs font-semibold">
              {[
                { key: 'activated' as ModeTab, label: 'Activated' },
                { key: 'real-chart' as ModeTab, label: 'Real chart' },
                { key: 'live' as ModeTab, label: 'Live' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setModeTab(tab.key)}
                  className={`py-2.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    modeTab === tab.key
                      ? 'border-[#7C3AED] text-white'
                      : 'border-transparent text-[#8FA0BA] hover:text-[#CBD5E1]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Body */}
            <div className="p-3.5 flex-1 flex flex-col gap-3">
              {/* Active Asset Card */}
              <div className="rounded-xl bg-[#0D1623] border border-[#1C2C40] p-3 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setMarketSheetOpen(true)}
                  className="flex items-center gap-3 min-w-0 text-left flex-1 cursor-pointer group"
                >
                  <PairEmblem pairId={pair.id} className="h-11 w-11" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-white truncate">{pair.label}</span>
                      <ChevronDown className="h-3.5 w-3.5 text-[#8FA0BA] group-hover:text-white shrink-0" />
                    </div>
                    <div className="text-[11px] font-mono text-[#8FA0BA] truncate">
                      {pair.shortLabel} · M{tfMeta.seconds / 60} · {pair.payout}%
                    </div>
                    <div
                      className={`text-[10.5px] font-semibold mt-0.5 truncate ${
                        predicted.direction === 'CALL'
                          ? 'text-[#00E676]'
                          : predicted.direction === 'PUT'
                            ? 'text-[#EF4444]'
                            : 'text-[#F59E0B]'
                      }`}
                    >
                      ●{' '}
                      {overlays.ghostCandle
                        ? predictedCandles
                            .map((p, i) => `+${p.step ?? i + 1}${p.direction === 'CALL' ? '↑' : p.direction === 'PUT' ? '↓' : '•'}`)
                            .join(' ') + ` (${predicted.confidence}%)`
                        : 'পূর্বাভাস বন্ধ'}
                    </div>
                  </div>
                </button>

                <div className="shrink-0 flex items-center gap-2.5 bg-[#08101A] border border-[#1A2A3D] rounded-lg px-2.5 py-2">
                  <div className="hidden sm:block text-right">
                    <div className="text-[10px] font-mono font-bold text-[#E2E8F0] leading-tight">
                      {shortDate}
                    </div>
                    <div className="text-[9.5px] text-[#00E676] font-mono leading-tight mt-0.5">
                      {overlays.ghostCandle ? 'AI চালু' : 'AI বন্ধ'}
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={overlays.ghostCandle}
                    aria-label="পরবর্তী ক্যান্ডেল পূর্বাভাস চালু বা বন্ধ করুন"
                    onClick={() => {
                      toggleOverlay('ghostCandle');
                      showToast(
                        overlays.ghostCandle ? '+1 পূর্বাভাস বন্ধ করা হয়েছে' : '+1 পূর্বাভাস চালু হয়েছে',
                        overlays.ghostCandle ? 'neutral' : 'bull'
                      );
                    }}
                    className={`relative h-6 w-11 rounded-full transition-colors cursor-pointer ${
                      overlays.ghostCandle
                        ? 'bg-[#00E676] shadow-[0_0_12px_rgba(0,230,118,0.5)]'
                        : 'bg-[#1E293B]'
                    }`}
                  >
                    <span
                      className={`absolute top-1 left-1 h-4 w-4 rounded-full bg-white transition-transform ${
                        overlays.ghostCandle ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {error && (
                <div className="px-3 py-1.5 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/30 text-[11px] text-[#FCA5A5]">
                  {error}
                </div>
              )}

              {modeTab === 'real-chart' && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {[
                    { key: 'ema9' as const, label: 'EMA 9' },
                    { key: 'ema21' as const, label: 'EMA 21' },
                    { key: 'bollinger' as const, label: 'Bollinger' },
                    { key: 'sr' as const, label: 'S / R' },
                    { key: 'signalMarkers' as const, label: 'WIN/LOSS' },
                  ].map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => toggleOverlay(item.key)}
                      className={`px-2.5 py-1 rounded-md text-[10.5px] font-semibold whitespace-nowrap border cursor-pointer transition-colors ${
                        overlays[item.key]
                          ? 'bg-[#4F46E5]/20 border-[#6366F1] text-white'
                          : 'bg-[#0B141F] border-[#1A293C] text-[#8FA0BA]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}

              {modeTab === 'live' ? (
                <div className="flex-1 min-h-[280px] rounded-xl overflow-hidden border border-[#162233] bg-[#0B141F]">
                  <BottomTabs
                    symbol={pair.id}
                    decimals={pair.decimals}
                    indicators={indicators}
                    predicted={predicted}
                    signalHistory={signalHistory}
                    demoTrades={demoTrades}
                    onClearHistory={() => setSignalHistory([])}
                    onResetDemo={() => {
                      setDemoBalance(10000);
                      setDemoTrades([]);
                      showToast('ডেমো ব্যালেন্স $10,000.00-এ রিসেট হয়েছে', 'neutral');
                    }}
                  />
                </div>
              ) : (
                <QuotexChart
                  symbol={pair.id}
                  decimals={pair.decimals}
                  candles={candles}
                  indicators={indicators}
                  predictedCandles={predictedCandles}
                  intervalSec={tfMeta.seconds}
                  remainingSec={remainingSec}
                  overlays={overlays}
                  signalHistory={signalHistory}
                  openTrades={openTrades}
                  loading={loading}
                  liveFollowKey={liveFollowKey}
                  resetKey={resetKey}
                  isLiveFeed={isLiveFeed}
                />
              )}

              <div className="grid grid-cols-3 gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setModeTab('activated');
                    setLiveActive(true);
                    setLiveFollowKey((k) => k + 1);
                    showToast('লাইভ ক্যান্ডেলে সিঙ্ক হয়েছে', 'bull');
                  }}
                  className={`h-11 rounded-xl text-xs font-bold tracking-wider uppercase transition-all cursor-pointer ${
                    liveActive && modeTab !== 'live'
                      ? 'bg-gradient-to-r from-[#4F46E5] to-[#6366F1] text-white shadow-[0_0_16px_rgba(99,102,241,0.35)]'
                      : 'bg-[#101A28] border border-[#1F3147] text-[#CBD5E1] hover:bg-[#172437]'
                  }`}
                >
                  LIVE
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setResetKey((k) => k + 1);
                    setOverlays({
                      ema9: false,
                      ema21: false,
                      bollinger: false,
                      sr: true,
                      ghostCandle: true,
                      signalMarkers: true,
                    });
                    showToast('চার্ট রিসেট করা হয়েছে', 'neutral');
                  }}
                  className="h-11 rounded-xl bg-[#101A28] hover:bg-[#172437] border border-[#1F3147] text-xs font-bold tracking-wider uppercase text-[#CBD5E1] transition-colors cursor-pointer"
                >
                  RESET
                </button>

                <button
                  type="button"
                  onClick={() => setMarketSheetOpen(true)}
                  className="h-11 rounded-xl bg-[#101A28] hover:bg-[#172437] border border-[#1F3147] text-xs font-bold tracking-wider uppercase text-[#CBD5E1] transition-colors cursor-pointer"
                >
                  MARKET
                </button>
              </div>
            </div>
          </section>

          {/* Companion Signal Panel */}
          <div className="w-full lg:w-[340px] shrink-0 rounded-[24px] overflow-hidden border border-[#1E2E42] bg-[#0D1623]">
            <SignalPanel
              pair={pair}
              timeframe={timeframe}
              currentPrice={currentPrice}
              remainingSec={remainingSec}
              intervalSec={tfMeta.seconds}
              predicted={predicted}
              predictedCandles={predictedCandles}
              indicators={indicators}
              winRate={winRate}
              totalResolved={resolvedSignals.length}
              demoBalance={demoBalance}
              tradeAmount={tradeAmount}
              onChangeTradeAmount={setTradeAmount}
              onPlaceTrade={handlePlaceDemoTrade}
              openTradeCount={openTrades.length}
              aiAnalysis={aiAnalysis}
              aiLoading={aiLoading}
              aiError={aiError}
              onRunAiAnalysis={handleRunAiAnalysis}
            />
          </div>
        </div>
      </div>

      {/* Market Selector Modal */}
      {marketSheetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-[#0D1623] border border-[#00E676]/50 shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
            <div className="px-4 py-3 border-b border-[#1A2A3D] flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-white">মার্কেট পেয়ার নির্বাচন</h2>
                <p className="text-[11px] text-[#8FA0BA]">ফরেক্স (OTC) ও লাইভ ক্রিপ্টো</p>
              </div>
              <button
                type="button"
                onClick={() => setMarketSheetOpen(false)}
                className="h-8 w-8 rounded-lg bg-[#132032] text-[#CBD5E1] hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-3 border-b border-[#1A2A3D]">
              <div className="flex items-center gap-2 bg-[#070D14] border border-[#1E2E42] rounded-lg px-3 h-9">
                <Search className="h-3.5 w-3.5 text-[#64748B]" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="পেয়ার খুঁজুন (যেমন: USD/CAD, BTC)"
                  className="w-full bg-transparent text-xs text-white placeholder:text-[#64748B] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {filteredPairs.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelectedPairId(p.id);
                    setSearchQuery('');
                    setMarketSheetOpen(false);
                    showToast(`${p.label} চালু করা হয়েছে`, 'bull');
                  }}
                  className={`w-full p-2.5 rounded-xl flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    p.id === pair.id
                      ? 'bg-[#00E676]/12 border border-[#00E676]/50'
                      : 'hover:bg-[#132032] border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PairEmblem pairId={p.id} className="h-9 w-9" />
                    <div className="text-left min-w-0">
                      <div className="text-xs font-bold text-white truncate">{p.label}</div>
                      <div className="text-[10.5px] text-[#8FA0BA] truncate">{p.descriptionBn}</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-mono-tabular font-bold text-[#00E676]">{p.payout}%</div>
                    <div className="text-[10px] font-mono-tabular text-[#64748B]">
                      {formatPrice(p.anchorPrice, p.decimals)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          className={`fixed bottom-4 left-4 z-50 px-4 py-2.5 rounded-xl border text-xs font-semibold shadow-2xl ${
            toast.tone === 'bull'
              ? 'bg-[#071A12] border-[#00E676]/60 text-[#00E676]'
              : toast.tone === 'bear'
                ? 'bg-[#200E13] border-[#EF4444]/60 text-[#FCA5A5]'
                : 'bg-[#0D1623] border-[#6366F1]/60 text-[#E2E8F0]'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
};

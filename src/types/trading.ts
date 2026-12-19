export type MarketType = 'forex' | 'crypto';
export type TimeframeKey = '1m' | '2m' | '5m' | '15m';
export type SignalDirection = 'CALL' | 'PUT' | 'WAIT';
export type FeedSource = 'binance-ws' | 'binance' | 'yahoo' | 'otc-synced';

export interface TradingPair {
  id: string;
  label: string;
  shortLabel: string;
  market: MarketType;
  payout: number;
  decimals: number;
  binanceSymbol?: string;
  anchorPrice: number;
  volatility: number;
  descriptionBn: string;
}

export interface Candle {
  time: number; // UTC unix seconds (start of candle)
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface IndicatorSnapshot {
  rsi: number;
  ema9: number;
  ema21: number;
  ema50: number;
  macdLine: number;
  macdSignal: number;
  macdHist: number;
  prevMacdHist: number;
  bbUpper: number;
  bbMid: number;
  bbLower: number;
  atr: number;
  momentum: number; // % over 5 candles
  trend: 'BULLISH' | 'BEARISH' | 'SIDEWAYS';
  support: number;
  resistance: number;
  ema9Series: number[];
  ema21Series: number[];
  bbUpperSeries: number[];
  bbMidSeries: number[];
  bbLowerSeries: number[];
}

export interface PatternMatch {
  name: string;
  nameBn: string;
  bias: SignalDirection;
  strength: number; // 0 to 1
}

export interface PredictedCandle {
  step?: number; // 1, 2, or 3 candles ahead
  time: number; // future candle start time (unix seconds)
  open: number;
  high: number;
  low: number;
  close: number;
  direction: SignalDirection;
  confidence: number; // 50 - 91
  bullScore: number;
  bearScore: number;
  pattern: PatternMatch;
  reasonsBn: string[];
  strengthLabelBn: string;
}

export interface SignalRecord {
  id: string;
  symbol: string;
  timeframe: TimeframeKey;
  targetCandleTime: number; // unix sec of the predicted candle
  createdAt: number;
  direction: SignalDirection;
  confidence: number;
  entryPrice: number;
  closePrice?: number;
  status: 'PENDING' | 'WIN' | 'LOSS' | 'DRAW';
  patternBn: string;
}

export interface DemoTrade {
  id: string;
  symbol: string;
  timeframe: TimeframeKey;
  direction: 'CALL' | 'PUT';
  amount: number;
  payoutPct: number;
  entryPrice: number;
  closePrice?: number;
  targetCandleTime: number;
  openedAt: number;
  status: 'OPEN' | 'WIN' | 'LOSS' | 'DRAW';
  pnl?: number;
}

export interface GeminiAnalysisResult {
  bias: 'CALL' | 'PUT' | 'WAIT';
  confidence: number;
  summaryBn: string;
  keyReasonsBn: string[];
  supportLevel: string;
  resistanceLevel: string;
  riskNoteBn: string;
}

export interface ChartOverlays {
  ema9: boolean;
  ema21: boolean;
  bollinger: boolean;
  sr: boolean;
  ghostCandle: boolean;
  signalMarkers: boolean;
}

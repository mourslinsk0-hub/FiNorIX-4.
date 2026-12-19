import { TimeframeKey, TradingPair } from '../types/trading';

export const TRADING_PAIRS: TradingPair[] = [
  {
    id: 'USD/CAD (OTC)',
    label: 'USD/CAD (OTC)',
    shortLabel: 'USDCAD_otc',
    market: 'forex',
    payout: 91,
    decimals: 5,
    anchorPrice: 1.4028,
    volatility: 0.00036,
    descriptionBn: 'মার্কিন ডলার / কানাডিয়ান ডলার (OTC)',
  },
  {
    id: 'EUR/GBP (OTC)',
    label: 'EUR/GBP (OTC)',
    shortLabel: 'EURGBP_otc',
    market: 'forex',
    payout: 88,
    decimals: 5,
    anchorPrice: 0.8316,
    volatility: 0.0003,
    descriptionBn: 'ইউরো / ব্রিটিশ পাউন্ড (OTC)',
  },
  {
    id: 'USD/BDT (OTC)',
    label: 'USD/BDT (OTC)',
    shortLabel: 'USDBDT_otc',
    market: 'forex',
    payout: 86,
    decimals: 3,
    anchorPrice: 119.5,
    volatility: 0.00028,
    descriptionBn: 'মার্কিন ডলার / বাংলাদেশি টাকা (OTC)',
  },
  {
    id: 'EUR/USD',
    label: 'EUR/USD',
    shortLabel: 'EUR/USD',
    market: 'forex',
    payout: 87,
    decimals: 5,
    anchorPrice: 1.0542,
    volatility: 0.00032,
    descriptionBn: 'ইউরো / মার্কিন ডলার',
  },
  {
    id: 'GBP/USD',
    label: 'GBP/USD',
    shortLabel: 'GBP/USD',
    market: 'forex',
    payout: 85,
    decimals: 5,
    anchorPrice: 1.2684,
    volatility: 0.00038,
    descriptionBn: 'ব্রিটিশ পাউন্ড / মার্কিন ডলার',
  },
  {
    id: 'USD/JPY',
    label: 'USD/JPY',
    shortLabel: 'USD/JPY',
    market: 'forex',
    payout: 84,
    decimals: 3,
    anchorPrice: 153.62,
    volatility: 0.00042,
    descriptionBn: 'মার্কিন ডলার / জাপানি ইয়েন',
  },
  {
    id: 'AUD/USD',
    label: 'AUD/USD',
    shortLabel: 'AUD/USD',
    market: 'forex',
    payout: 82,
    decimals: 5,
    anchorPrice: 0.6358,
    volatility: 0.00035,
    descriptionBn: 'অস্ট্রেলিয়ান ডলার / মার্কিন ডলার',
  },
  {
    id: 'EUR/JPY',
    label: 'EUR/JPY',
    shortLabel: 'EUR/JPY',
    market: 'forex',
    payout: 86,
    decimals: 3,
    anchorPrice: 161.94,
    volatility: 0.00045,
    descriptionBn: 'ইউরো / জাপানি ইয়েন',
  },
  {
    id: 'USD/CHF',
    label: 'USD/CHF',
    shortLabel: 'USD/CHF',
    market: 'forex',
    payout: 80,
    decimals: 5,
    anchorPrice: 0.8924,
    volatility: 0.00033,
    descriptionBn: 'মার্কিন ডলার / সুইস ফ্র্যাঙ্ক',
  },
  {
    id: 'BTC/USDT',
    label: 'BTC/USDT',
    shortLabel: 'BTC/USDT',
    market: 'crypto',
    payout: 88,
    decimals: 2,
    binanceSymbol: 'BTCUSDT',
    anchorPrice: 97420,
    volatility: 0.0014,
    descriptionBn: 'বিটকয়েন / টিদার (লাইভ)',
  },
  {
    id: 'ETH/USDT',
    label: 'ETH/USDT',
    shortLabel: 'ETH/USDT',
    market: 'crypto',
    payout: 86,
    decimals: 2,
    binanceSymbol: 'ETHUSDT',
    anchorPrice: 3640,
    volatility: 0.0018,
    descriptionBn: 'ইথেরিয়াম / টিদার (লাইভ)',
  },
  {
    id: 'SOL/USDT',
    label: 'SOL/USDT',
    shortLabel: 'SOL/USDT',
    market: 'crypto',
    payout: 83,
    decimals: 2,
    binanceSymbol: 'SOLUSDT',
    anchorPrice: 218.5,
    volatility: 0.0024,
    descriptionBn: 'সোলানা / টিদার (লাইভ)',
  },
  {
    id: 'BNB/USDT',
    label: 'BNB/USDT',
    shortLabel: 'BNB/USDT',
    market: 'crypto',
    payout: 81,
    decimals: 2,
    binanceSymbol: 'BNBUSDT',
    anchorPrice: 688.4,
    volatility: 0.0015,
    descriptionBn: 'বিএনবি / টিদার (লাইভ)',
  },
];

export const TIMEFRAMES: Array<{ key: TimeframeKey; label: string; labelBn: string; seconds: number }> = [
  { key: '1m', label: '1M', labelBn: '১ মিনিট', seconds: 60 },
  { key: '2m', label: '2M', labelBn: '২ মিনিট', seconds: 120 },
  { key: '5m', label: '5M', labelBn: '৫ মিনিট', seconds: 300 },
  { key: '15m', label: '15M', labelBn: '১৫ মিনিট', seconds: 900 },
];

export function formatPrice(value: number, decimals: number): string {
  if (!Number.isFinite(value)) return '—';
  return value.toFixed(decimals);
}

export function formatClock(unixSeconds: number): string {
  const d = new Date(unixSeconds * 1000);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatClockWithSec(unixSeconds: number): string {
  const d = new Date(unixSeconds * 1000);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function formatCountdown(remainingSeconds: number): string {
  const safe = Math.max(0, Math.floor(remainingSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

import React from 'react';
import { ArrowDown, ArrowUp, Clock, Sparkles, Loader2, ShieldAlert, Minus } from 'lucide-react';
import {
  GeminiAnalysisResult,
  IndicatorSnapshot,
  PredictedCandle,
  TimeframeKey,
  TradingPair,
} from '../types/trading';
import { formatClock, formatCountdown, formatPrice } from '../data/pairs';

interface SignalPanelProps {
  pair: TradingPair;
  timeframe: TimeframeKey;
  currentPrice: number;
  remainingSec: number;
  intervalSec: number;
  predicted: PredictedCandle;
  predictedCandles: PredictedCandle[];
  indicators: IndicatorSnapshot;
  winRate: number;
  totalResolved: number;
  demoBalance: number;
  tradeAmount: number;
  onChangeTradeAmount: (amount: number) => void;
  onPlaceTrade: (direction: 'CALL' | 'PUT') => void;
  openTradeCount: number;
  aiAnalysis: GeminiAnalysisResult | null;
  aiLoading: boolean;
  aiError: string | null;
  onRunAiAnalysis: () => void;
}

const PRESET_AMOUNTS = [10, 25, 50, 100, 250];

export const SignalPanel: React.FC<SignalPanelProps> = ({
  pair,
  timeframe,
  currentPrice,
  remainingSec,
  intervalSec,
  predicted,
  predictedCandles,
  indicators,
  winRate,
  totalResolved,
  demoBalance,
  tradeAmount,
  onChangeTradeAmount,
  onPlaceTrade,
  openTradeCount,
  aiAnalysis,
  aiLoading,
  aiError,
  onRunAiAnalysis,
}) => {
  const isCall = predicted.direction === 'CALL';
  const isPut = predicted.direction === 'PUT';
  const progressPct = Math.min(100, Math.max(0, ((intervalSec - remainingSec) / intervalSec) * 100));
  const estProfit = ((tradeAmount * pair.payout) / 100).toFixed(2);

  const dirColorClass = isCall
    ? 'text-[#00D97E]'
    : isPut
      ? 'text-[#FF3B69]'
      : 'text-[#F59E0B]';

  const dirBgClass = isCall
    ? 'bg-[#00D97E]/10 border-[#00D97E]/30'
    : isPut
      ? 'bg-[#FF3B69]/10 border-[#FF3B69]/30'
      : 'bg-[#F59E0B]/10 border-[#F59E0B]/30';

  return (
    <aside className="w-full h-full bg-[#0D1623] flex flex-col">
      {/* Section 1: 1-Candle-Ahead Live Signal */}
      <div className="p-4 border-b border-[#232D42]">
        <div className="flex items-center justify-between text-xs text-[#8FA0BA] mb-3">
          <span className="font-medium text-[#CBD5E1]">পরবর্তী ৩ ক্যান্ডেল পূর্বাভাস (+1 থেকে +3)</span>
          <span className="font-mono-tabular text-[#8FA0BA]">
            {formatClock(predicted.time)} · M{Math.round(intervalSec / 60)}
          </span>
        </div>

        {/* Main Direction Display */}
        <div className={`rounded-lg border p-3.5 ${dirBgClass}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div
                className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 ${
                  isCall
                    ? 'bg-[#00D97E]/20 text-[#00D97E]'
                    : isPut
                      ? 'bg-[#FF3B69]/20 text-[#FF3B69]'
                      : 'bg-[#F59E0B]/20 text-[#F59E0B]'
                }`}
              >
                {isCall ? <ArrowUp className="h-5 w-5 stroke-[2.5]" /> : isPut ? <ArrowDown className="h-5 w-5 stroke-[2.5]" /> : <Minus className="h-5 w-5 stroke-[2.5]" />}
              </div>
              <div>
                <div className={`text-lg font-bold leading-tight font-display ${dirColorClass}`}>
                  {isCall ? 'CALL · উপরে' : isPut ? 'PUT · নিচে' : 'WAIT · অপেক্ষা'}
                </div>
                <div className="text-[11px] text-[#A8B7CC] mt-0.5">
                  {predicted.strengthLabelBn}
                </div>
              </div>
            </div>

            <div className="text-right font-mono-tabular">
              <div className={`text-xl font-bold leading-none ${dirColorClass}`}>
                {predicted.confidence}%
              </div>
              <div className="text-[10px] text-[#8FA0BA] mt-1">সম্ভাবনা</div>
            </div>
          </div>

          {/* Confluence Progress Bar */}
          <div className="mt-3">
            <div className="h-1.5 w-full rounded-full bg-[#0E131E] overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  isCall ? 'bg-[#00D97E]' : isPut ? 'bg-[#FF3B69]' : 'bg-[#F59E0B]'
                }`}
                style={{ width: `${predicted.confidence}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] font-mono-tabular text-[#8FA0BA]">
              <span>এন্ট্রি: {formatPrice(predicted.open, pair.decimals)}</span>
              <span>লক্ষ্য: {formatPrice(predicted.close, pair.decimals)}</span>
            </div>
          </div>
        </div>

        {/* 3-Candle Ahead M1 Forecast Roadmap (+1, +2, +3) */}
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          {predictedCandles.map((pc, i) => {
            const stepNum = pc.step ?? i + 1;
            const cCall = pc.direction === 'CALL';
            const cPut = pc.direction === 'PUT';
            return (
              <div
                key={stepNum}
                className={`rounded-lg border px-2 py-2 text-center ${
                  cCall
                    ? 'bg-[#00E676]/10 border-[#00E676]/35'
                    : cPut
                      ? 'bg-[#EF4444]/10 border-[#EF4444]/35'
                      : 'bg-[#F59E0B]/10 border-[#F59E0B]/35'
                }`}
              >
                <div className="text-[10px] font-mono text-[#94A3B8]">
                  +{stepNum} · {formatClock(pc.time)}
                </div>
                <div
                  className={`text-xs font-bold mt-0.5 ${
                    cCall ? 'text-[#00E676]' : cPut ? 'text-[#EF4444]' : 'text-[#F59E0B]'
                  }`}
                >
                  {cCall ? '↑ CALL' : cPut ? '↓ PUT' : '• WAIT'}
                </div>
                <div className="text-[10.5px] font-mono-tabular text-[#CBD5E1] mt-0.5">
                  {pc.confidence}%
                </div>
              </div>
            );
          })}
        </div>

        {/* Countdown Timer Synced to UTC */}
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="flex items-center gap-1.5 text-[#8FA0BA]">
              <Clock className="h-3.5 w-3.5" />
              ক্যান্ডেল শেষ হতে বাকি
            </span>
            <span
              className={`font-mono-tabular font-semibold ${
                remainingSec <= 10 ? 'text-[#FF3B69]' : 'text-[#E8EEF7]'
              }`}
            >
              {formatCountdown(remainingSec)}
            </span>
          </div>
          <div className="h-1 w-full rounded-full bg-[#0E131E] overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                remainingSec <= 10 ? 'bg-[#FF3B69]' : 'bg-[#3B82F6]'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Key Signal Reasons (unboxed concise lines) */}
        <div className="mt-3 space-y-1 text-[11.5px] text-[#B4C2D6]">
          {predicted.reasonsBn.map((r, i) => (
            <div key={i} className="leading-snug flex gap-1.5">
              <span className={dirColorClass}>•</span>
              <span>{r}</span>
            </div>
          ))}
        </div>

        {/* Live Session Accuracy Summary */}
        <div className="mt-3 pt-2.5 border-t border-[#232D42] flex items-center justify-between text-xs">
          <span className="text-[#8FA0BA]">যাচাইকৃত নির্ভুলতা</span>
          <span className="font-mono-tabular font-semibold text-[#E8EEF7]">
            {totalResolved > 0 ? `${winRate}% (${totalResolved} সিগন্যাল)` : 'প্রথম ক্লোজ অপেক্ষমাণ'}
          </span>
        </div>
      </div>

      {/* Section 2: Quotex-Style Demo Trade Simulator */}
      <div className="p-4 border-b border-[#232D42]">
        <div className="flex items-center justify-between text-xs mb-2.5">
          <span className="text-[#8FA0BA]">ডেমো অনুশীলন ব্যালেন্স</span>
          <span className="font-mono-tabular font-semibold text-[#00D97E]">
            ${demoBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>

        <div className="flex items-center justify-between text-[11px] text-[#8FA0BA] mb-1.5">
          <span>ট্রেড পরিমাণ ($)</span>
          <span className="font-mono-tabular">পেআউট: +{pair.payout}% (+${estProfit})</span>
        </div>

        <div className="flex items-center gap-1.5 mb-2">
          <button
            type="button"
            onClick={() => onChangeTradeAmount(Math.max(5, tradeAmount - 10))}
            className="h-9 w-9 rounded-md bg-[#1C2438] border border-[#2A354F] text-sm font-mono hover:bg-[#242E47] cursor-pointer"
          >
            −
          </button>
          <input
            type="number"
            min={1}
            max={10000}
            value={tradeAmount}
            onChange={(e) => {
              const v = Math.max(1, Math.min(10000, Number(e.target.value) || 10));
              onChangeTradeAmount(v);
            }}
            className="h-9 flex-1 min-w-0 rounded-md bg-[#0E131E] border border-[#232D42] px-3 text-center font-mono-tabular text-sm font-semibold text-[#E8EEF7] focus:outline-none focus:border-[#3B82F6]"
          />
          <button
            type="button"
            onClick={() => onChangeTradeAmount(Math.min(10000, tradeAmount + 10))}
            className="h-9 w-9 rounded-md bg-[#1C2438] border border-[#2A354F] text-sm font-mono hover:bg-[#242E47] cursor-pointer"
          >
            +
          </button>
        </div>

        <div className="grid grid-cols-5 gap-1 mb-3">
          {PRESET_AMOUNTS.map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => onChangeTradeAmount(amt)}
              className={`h-7 rounded text-[11px] font-mono-tabular cursor-pointer transition-colors ${
                tradeAmount === amt
                  ? 'bg-[#3B82F6] text-white font-semibold'
                  : 'bg-[#1C2438] text-[#94A3B8] hover:text-white'
              }`}
            >
              ${amt}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onPlaceTrade('CALL')}
            className="h-12 rounded-lg bg-[#00D97E] hover:bg-[#00C472] active:scale-[0.98] text-[#05140D] font-bold text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <ArrowUp className="h-4 w-4 stroke-[2.75]" />
            <span>UP / CALL</span>
          </button>
          <button
            type="button"
            onClick={() => onPlaceTrade('PUT')}
            className="h-12 rounded-lg bg-[#FF3B69] hover:bg-[#EB2F5C] active:scale-[0.98] text-white font-bold text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <ArrowDown className="h-4 w-4 stroke-[2.75]" />
            <span>DOWN / PUT</span>
          </button>
        </div>

        <div className="mt-2 flex items-center justify-between text-[11px] text-[#8FA0BA]">
          <span>লাইভ প্রাইস: <strong className="font-mono-tabular text-[#CBD5E1]">{formatPrice(currentPrice, pair.decimals)}</strong></span>
          <span>চলমান: {openTradeCount}টি</span>
        </div>
      </div>

      {/* Section 3: On-Demand Gemini Deep Bengali Analysis */}
      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-medium text-[#CBD5E1]">গভীর AI বিশ্লেষণ</span>
          <span className="text-[11px] text-[#64748B]">RSI {indicators.rsi}</span>
        </div>

        <button
          type="button"
          onClick={onRunAiAnalysis}
          disabled={aiLoading}
          className="h-10 w-full rounded-lg bg-[#1C2438] hover:bg-[#25304A] border border-[#2F3C5C] text-xs font-semibold text-[#E8EEF7] flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
        >
          {aiLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-[#3B82F6]" />
              <span>বিশ্লেষণ করা হচ্ছে...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 text-[#3B82F6]" />
              <span>বর্তমান ক্যান্ডেল AI বিশ্লেষণ করুন</span>
            </>
          )}
        </button>

        {aiError && (
          <p className="mt-2.5 text-[11.5px] text-[#FF3B69] leading-snug">
            {aiError}
          </p>
        )}

        {aiAnalysis && (
          <div className="mt-3 pt-3 border-t border-[#232D42] space-y-2 text-[12px]">
            <div className="flex items-center justify-between">
              <span
                className={`font-bold font-mono ${
                  aiAnalysis.bias === 'CALL'
                    ? 'text-[#00D97E]'
                    : aiAnalysis.bias === 'PUT'
                      ? 'text-[#FF3B69]'
                      : 'text-[#F59E0B]'
                }`}
              >
                AI মতামত: {aiAnalysis.bias}
              </span>
              <span className="font-mono-tabular text-[#CBD5E1]">{aiAnalysis.confidence}%</span>
            </div>
            <p className="text-[#CBD5E1] leading-relaxed">{aiAnalysis.summaryBn}</p>
            <div className="space-y-1 text-[11px] text-[#94A3B8]">
              {aiAnalysis.keyReasonsBn?.map((line, i) => (
                <div key={i}>• {line}</div>
              ))}
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono-tabular pt-1 text-[#8FA0BA]">
              <span>সাপোর্ট: {aiAnalysis.supportLevel}</span>
              <span>রেজিস্ট্যান্স: {aiAnalysis.resistanceLevel}</span>
            </div>
            <p className="text-[10.5px] text-[#F59E0B]/90 flex items-start gap-1 pt-1">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span>{aiAnalysis.riskNoteBn}</span>
            </p>
          </div>
        )}

        {!aiAnalysis && !aiError && (
          <p className="mt-3 text-[11px] leading-relaxed text-[#64748B]">
            চার্টে সবুজ/লাল ড্যাশড ক্যান্ডেলটি রিয়েল-টাইম ইন্ডিকেটর বিশ্লেষণের মাধ্যমে পরবর্তী ১ ক্যান্ডেলের সম্ভাব্য দিক দেখায়। বিস্তারিত বাংলা ব্যাখ্যার জন্য উপরের বোতামে ক্লিক করুন।
          </p>
        )}
      </div>
    </aside>
  );
};

import React, { useState } from 'react';
import {
  DemoTrade,
  IndicatorSnapshot,
  PredictedCandle,
  SignalRecord,
} from '../types/trading';
import { formatClockWithSec, formatPrice } from '../data/pairs';
import { RotateCcw, ShieldAlert } from 'lucide-react';

interface BottomTabsProps {
  symbol: string;
  decimals: number;
  indicators: IndicatorSnapshot;
  predicted: PredictedCandle;
  signalHistory: SignalRecord[];
  demoTrades: DemoTrade[];
  onClearHistory: () => void;
  onResetDemo: () => void;
}

type TabKey = 'indicators' | 'signals' | 'trades' | 'disclaimer';

export const BottomTabs: React.FC<BottomTabsProps> = ({
  symbol,
  decimals,
  indicators,
  predicted,
  signalHistory,
  demoTrades,
  onClearHistory,
  onResetDemo,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>('indicators');

  const resolved = signalHistory.filter((s) => s.status === 'WIN' || s.status === 'LOSS');
  const wins = resolved.filter((s) => s.status === 'WIN').length;
  const losses = resolved.filter((s) => s.status === 'LOSS').length;
  const winRate = resolved.length > 0 ? Math.round((wins / resolved.length) * 100) : 0;

  return (
    <section className="border-t border-[#232D42] bg-[#151B2B]">
      {/* Tab bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 border-b border-[#232D42]">
        <div className="flex items-center gap-1 overflow-x-auto">
          {[
            { key: 'indicators' as TabKey, label: 'ইন্ডিকেটর বিশ্লেষণ' },
            { key: 'signals' as TabKey, label: `সিগন্যাল ইতিহাস (${signalHistory.length})` },
            { key: 'trades' as TabKey, label: `ডেমো ট্রেড লগ (${demoTrades.length})` },
            { key: 'disclaimer' as TabKey, label: 'ঝুঁকি সতর্কবার্তা' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-3 py-2.5 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                activeTab === tab.key
                  ? 'border-[#3B82F6] text-[#E8EEF7]'
                  : 'border-transparent text-[#8FA0BA] hover:text-[#CBD5E1]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 py-1.5 text-[11px] font-mono-tabular">
          {resolved.length > 0 && (
            <span className="text-[#8FA0BA]">
              জয়: <strong className="text-[#00D97E]">{wins}</strong> · পরাজয়:{' '}
              <strong className="text-[#FF3B69]">{losses}</strong> · সঠিকতা:{' '}
              <strong className="text-[#E8EEF7]">{winRate}%</strong>
            </span>
          )}
          {activeTab === 'signals' && signalHistory.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="text-[#8FA0BA] hover:text-[#E8EEF7] flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>মুছুন</span>
            </button>
          )}
          {activeTab === 'trades' && (
            <button
              type="button"
              onClick={onResetDemo}
              className="text-[#8FA0BA] hover:text-[#E8EEF7] flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>ডেমো রিসেট ($10k)</span>
            </button>
          )}
        </div>
      </div>

      {/* Tab Body */}
      <div className="px-4 py-3 max-h-[250px] overflow-y-auto">
        {activeTab === 'indicators' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-x-6 gap-y-3">
            <div>
              <div className="text-[11px] text-[#8FA0BA]">RSI (14)</div>
              <div
                className={`text-sm font-mono-tabular font-semibold ${
                  indicators.rsi >= 68
                    ? 'text-[#FF3B69]'
                    : indicators.rsi <= 32
                      ? 'text-[#00D97E]'
                      : 'text-[#E8EEF7]'
                }`}
              >
                {indicators.rsi}
              </div>
              <div className="text-[10.5px] text-[#64748B]">
                {indicators.rsi >= 68 ? 'ওভারবট' : indicators.rsi <= 32 ? 'ওভারসোল্ড' : 'নিউট্রাল জোন'}
              </div>
            </div>

            <div>
              <div className="text-[11px] text-[#8FA0BA]">EMA 9 / EMA 21</div>
              <div className="text-sm font-mono-tabular font-semibold text-[#E8EEF7]">
                {formatPrice(indicators.ema9, decimals)}
              </div>
              <div
                className={`text-[10.5px] ${
                  indicators.trend === 'BULLISH'
                    ? 'text-[#00D97E]'
                    : indicators.trend === 'BEARISH'
                      ? 'text-[#FF3B69]'
                      : 'text-[#F59E0B]'
                }`}
              >
                {indicators.trend === 'BULLISH'
                  ? 'আপট্রেন্ড ক্রস'
                  : indicators.trend === 'BEARISH'
                    ? 'ডাউনট্রেন্ড ক্রস'
                    : 'সাইডওয়েজ'}
              </div>
            </div>

            <div>
              <div className="text-[11px] text-[#8FA0BA]">MACD হিস্টোগ্রাম</div>
              <div
                className={`text-sm font-mono-tabular font-semibold ${
                  indicators.macdHist >= 0 ? 'text-[#00D97E]' : 'text-[#FF3B69]'
                }`}
              >
                {indicators.macdHist >= 0 ? `+${indicators.macdHist}` : indicators.macdHist}
              </div>
              <div className="text-[10.5px] text-[#64748B]">
                {indicators.macdHist >= indicators.prevMacdHist ? 'বাই মোমেন্টাম বাড়ছে' : 'সেল চাপ বাড়ছে'}
              </div>
            </div>

            <div>
              <div className="text-[11px] text-[#8FA0BA]">বলিঙ্গার আপার / লোয়ার</div>
              <div className="text-sm font-mono-tabular font-semibold text-[#E8EEF7]">
                {formatPrice(indicators.bbUpper, decimals)}
              </div>
              <div className="text-[10.5px] font-mono-tabular text-[#64748B]">
                লো: {formatPrice(indicators.bbLower, decimals)}
              </div>
            </div>

            <div>
              <div className="text-[11px] text-[#8FA0BA]">সাপোর্ট / রেজিস্ট্যান্স</div>
              <div className="text-sm font-mono-tabular font-semibold text-[#00D97E]">
                S {formatPrice(indicators.support, decimals)}
              </div>
              <div className="text-[10.5px] font-mono-tabular text-[#FF3B69]">
                R {formatPrice(indicators.resistance, decimals)}
              </div>
            </div>

            <div>
              <div className="text-[11px] text-[#8FA0BA]">শনাক্তকৃত প্যাটার্ন</div>
              <div className="text-sm font-semibold text-[#E8EEF7] truncate">
                {predicted.pattern.nameBn}
              </div>
              <div className="text-[10.5px] font-mono-tabular text-[#64748B]">
                স্কোর: ↑{predicted.bullScore} / ↓{predicted.bearScore}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'signals' && (
          <>
            {signalHistory.length === 0 ? (
              <p className="text-xs text-[#8FA0BA] py-4 text-center">
                বর্তমান ক্যান্ডেলটি শেষ হলেই স্বয়ংক্রিয়ভাবে ১-ক্যান্ডেল-আগের পূর্বাভাস ও বাস্তব WIN/LOSS ফলাফল এখানে যুক্ত হবে।
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="text-[#8FA0BA] border-b border-[#232D42]">
                    <tr className="h-8">
                      <th className="font-medium pr-3">সময়</th>
                      <th className="font-medium pr-3">পেয়ার</th>
                      <th className="font-medium pr-3">সিগন্যাল</th>
                      <th className="font-medium pr-3">কনফিডেন্স</th>
                      <th className="font-medium pr-3 text-right">এন্ট্রি → ক্লোজ</th>
                      <th className="font-medium pl-3 text-right">ফলাফল</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E273B]">
                    {signalHistory.slice(0, 30).map((s) => (
                      <tr key={s.id} className="h-9 hover:bg-[#1C2438]/60">
                        <td className="font-mono-tabular text-[#94A3B8] pr-3 whitespace-nowrap">
                          {formatClockWithSec(s.targetCandleTime)}
                        </td>
                        <td className="font-medium text-[#E8EEF7] pr-3 whitespace-nowrap">
                          {s.symbol} · {s.timeframe.toUpperCase()}
                        </td>
                        <td
                          className={`font-semibold pr-3 whitespace-nowrap ${
                            s.direction === 'CALL'
                              ? 'text-[#00D97E]'
                              : s.direction === 'PUT'
                                ? 'text-[#FF3B69]'
                                : 'text-[#F59E0B]'
                          }`}
                        >
                          {s.direction === 'CALL' ? '↑ CALL' : s.direction === 'PUT' ? '↓ PUT' : '• WAIT'}
                        </td>
                        <td className="font-mono-tabular text-[#CBD5E1] pr-3">{s.confidence}%</td>
                        <td className="font-mono-tabular text-[#94A3B8] pr-3 text-right whitespace-nowrap">
                          {formatPrice(s.entryPrice, decimals)} →{' '}
                          {s.closePrice != null ? formatPrice(s.closePrice, decimals) : 'চলমান'}
                        </td>
                        <td className="pl-3 text-right font-semibold whitespace-nowrap">
                          <span
                            className={
                              s.status === 'WIN'
                                ? 'text-[#00D97E]'
                                : s.status === 'LOSS'
                                  ? 'text-[#FF3B69]'
                                  : 'text-[#8FA0BA]'
                            }
                          >
                            {s.status === 'PENDING' ? 'যাচাই চলছে' : s.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {activeTab === 'trades' && (
          <>
            {demoTrades.length === 0 ? (
              <p className="text-xs text-[#8FA0BA] py-4 text-center">
                ডান পাশের UP / CALL বা DOWN / PUT বোতামে ক্লিক করে ডেমো ব্যালেন্সে অনুশীলন ট্রেড ওপেন করুন।
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="text-[#8FA0BA] border-b border-[#232D42]">
                    <tr className="h-8">
                      <th className="font-medium pr-3">সময়</th>
                      <th className="font-medium pr-3">পেয়ার</th>
                      <th className="font-medium pr-3">দিক</th>
                      <th className="font-medium pr-3 text-right">পরিমাণ</th>
                      <th className="font-medium pr-3 text-right">এন্ট্রি / ক্লোজ</th>
                      <th className="font-medium pl-3 text-right">লাভ/ক্ষতি</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E273B]">
                    {demoTrades.slice(0, 30).map((t) => (
                      <tr key={t.id} className="h-9 hover:bg-[#1C2438]/60">
                        <td className="font-mono-tabular text-[#94A3B8] pr-3 whitespace-nowrap">
                          {formatClockWithSec(t.targetCandleTime)}
                        </td>
                        <td className="font-medium text-[#E8EEF7] pr-3 whitespace-nowrap">
                          {t.symbol} · {t.timeframe.toUpperCase()}
                        </td>
                        <td
                          className={`font-semibold pr-3 whitespace-nowrap ${
                            t.direction === 'CALL' ? 'text-[#00D97E]' : 'text-[#FF3B69]'
                          }`}
                        >
                          {t.direction === 'CALL' ? '↑ CALL' : '↓ PUT'}
                        </td>
                        <td className="font-mono-tabular text-[#CBD5E1] pr-3 text-right">
                          ${t.amount.toFixed(2)}
                        </td>
                        <td className="font-mono-tabular text-[#94A3B8] pr-3 text-right whitespace-nowrap">
                          {formatPrice(t.entryPrice, decimals)} /{' '}
                          {t.closePrice != null ? formatPrice(t.closePrice, decimals) : '—'}
                        </td>
                        <td
                          className={`pl-3 text-right font-mono-tabular font-semibold whitespace-nowrap ${
                            t.status === 'WIN'
                              ? 'text-[#00D97E]'
                              : t.status === 'LOSS'
                                ? 'text-[#FF3B69]'
                                : 'text-[#94A3B8]'
                          }`}
                        >
                          {t.status === 'OPEN'
                            ? 'ওপেন'
                            : t.pnl != null
                              ? `${t.pnl >= 0 ? '+' : ''}$${t.pnl.toFixed(2)} (${t.status})`
                              : t.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {activeTab === 'disclaimer' && (
          <div className="flex items-start gap-2.5 text-xs text-[#A8B7CC] leading-relaxed max-w-3xl py-1">
            <ShieldAlert className="h-4 w-4 text-[#F59E0B] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-[#E8EEF7] font-medium">স্বচ্ছতা ও আর্থিক ঝুঁকি সতর্কবার্তা</p>
              <p>
                Finorix Pro AI একটি রিয়েল-টাইম টেকনিক্যাল অ্যানালাইসিস ও ডেমো অনুশীলন টার্মিনাল। কোনো সফটওয়্যার বা AI ১০০% নিশ্চিতভাবে ভবিষ্যতের Quotex বা ফরেক্স ক্যান্ডেল বলতে পারে না। "+১ পরবর্তী ক্যান্ডেল" পূর্বাভাসটি RSI, EMA, MACD, বলিঙ্গার ব্যান্ড ও প্রাইস অ্যাকশন প্যাটার্নের ওপর ভিত্তি করে সম্ভাব্য দিক প্রদর্শন করে।
              </p>
              <p className="text-[#8FA0BA]">
                বাইনারি অপশনস ট্রেডিংয়ে মূলধন হারানোর উচ্চ ঝুঁকি থাকে। নিজস্ব ঝুঁকি ব্যবস্থাপনা ছাড়া রিয়েল মার্কেটে ট্রেড করবেন না। এই অ্যাপে দেওয়া {symbol} ডেমো ব্যালেন্স সম্পূর্ণ ভার্চুয়াল।
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

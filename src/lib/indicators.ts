import {
  Candle,
  IndicatorSnapshot,
  PatternMatch,
  PredictedCandle,
  SignalDirection,
} from '../types/trading';

function calcEMASeries(values: number[], period: number): number[] {
  if (values.length === 0) return [];
  const k = 2 / (period + 1);
  const ema: number[] = new Array(values.length);
  ema[0] = values[0];
  for (let i = 1; i < values.length; i++) {
    ema[i] = values[i] * k + ema[i - 1] * (1 - k);
  }
  return ema;
}

function calcRSI(closes: number[], period = 14): number {
  if (closes.length <= period) return 50;
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }
  let avgGain = gains / period;
  let avgLoss = losses / period;

  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    avgGain = (avgGain * (period - 1) + (diff > 0 ? diff : 0)) / period;
    avgLoss = (avgLoss * (period - 1) + (diff < 0 ? -diff : 0)) / period;
  }
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

function calcBollingerSeries(closes: number[], period = 20, mult = 2) {
  const upper: number[] = new Array(closes.length);
  const mid: number[] = new Array(closes.length);
  const lower: number[] = new Array(closes.length);

  for (let i = 0; i < closes.length; i++) {
    const start = Math.max(0, i - period + 1);
    const slice = closes.slice(start, i + 1);
    const mean = slice.reduce((a, b) => a + b, 0) / slice.length;
    const variance =
      slice.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / slice.length;
    const sd = Math.sqrt(variance);
    mid[i] = mean;
    upper[i] = mean + mult * sd;
    lower[i] = mean - mult * sd;
  }
  return { upper, mid, lower };
}

function calcATR(candles: Candle[], period = 14): number {
  if (candles.length < 2) return 0;
  const trs: number[] = [];
  for (let i = 1; i < candles.length; i++) {
    const c = candles[i];
    const prevC = candles[i - 1].close;
    const tr = Math.max(
      c.high - c.low,
      Math.abs(c.high - prevC),
      Math.abs(c.low - prevC)
    );
    trs.push(tr);
  }
  const slice = trs.slice(-period);
  return slice.reduce((a, b) => a + b, 0) / Math.max(1, slice.length);
}

function roundTo(v: number, decimals: number): number {
  const f = Math.pow(10, decimals);
  return Math.round(v * f) / f;
}

export function computeIndicators(candles: Candle[], decimals: number): IndicatorSnapshot {
  const closes = candles.map((c) => c.close);
  const lastIdx = closes.length - 1;
  const currentClose = closes[lastIdx] ?? 0;

  const ema9Series = calcEMASeries(closes, 9);
  const ema21Series = calcEMASeries(closes, 21);
  const ema50Series = calcEMASeries(closes, 50);
  const ema12 = calcEMASeries(closes, 12);
  const ema26 = calcEMASeries(closes, 26);

  const macdLineSeries = ema12.map((v, i) => v - ema26[i]);
  const macdSignalSeries = calcEMASeries(macdLineSeries, 9);
  const macdHistSeries = macdLineSeries.map((v, i) => v - macdSignalSeries[i]);

  const bb = calcBollingerSeries(closes, 20, 2);
  const rsi = calcRSI(closes, 14);
  const atr = calcATR(candles, 14);

  const refIdx = Math.max(0, lastIdx - 5);
  const refClose = closes[refIdx] || currentClose || 1;
  const momentum = ((currentClose - refClose) / refClose) * 100;

  const ema9 = ema9Series[lastIdx] ?? currentClose;
  const ema21 = ema21Series[lastIdx] ?? currentClose;
  const ema50 = ema50Series[lastIdx] ?? currentClose;

  let trend: 'BULLISH' | 'BEARISH' | 'SIDEWAYS' = 'SIDEWAYS';
  const spreadRatio = currentClose > 0 ? Math.abs(ema9 - ema21) / currentClose : 0;
  if (spreadRatio > 0.00004) {
    trend = ema9 > ema21 ? 'BULLISH' : 'BEARISH';
  }

  // Recent swing support & resistance over last 30 candles
  const windowCandles = candles.slice(-30);
  const support = Math.min(...windowCandles.map((c) => c.low));
  const resistance = Math.max(...windowCandles.map((c) => c.high));

  return {
    rsi: roundTo(rsi, 2),
    ema9: roundTo(ema9, decimals),
    ema21: roundTo(ema21, decimals),
    ema50: roundTo(ema50, decimals),
    macdLine: Number((macdLineSeries[lastIdx] ?? 0).toFixed(decimals + 2)),
    macdSignal: Number((macdSignalSeries[lastIdx] ?? 0).toFixed(decimals + 2)),
    macdHist: Number((macdHistSeries[lastIdx] ?? 0).toFixed(decimals + 2)),
    prevMacdHist: Number((macdHistSeries[Math.max(0, lastIdx - 1)] ?? 0).toFixed(decimals + 2)),
    bbUpper: roundTo(bb.upper[lastIdx] ?? currentClose, decimals),
    bbMid: roundTo(bb.mid[lastIdx] ?? currentClose, decimals),
    bbLower: roundTo(bb.lower[lastIdx] ?? currentClose, decimals),
    atr,
    momentum: Number(momentum.toFixed(4)),
    trend,
    support: roundTo(support, decimals),
    resistance: roundTo(resistance, decimals),
    ema9Series,
    ema21Series,
    bbUpperSeries: bb.upper,
    bbMidSeries: bb.mid,
    bbLowerSeries: bb.lower,
  };
}

export function detectCandlestickPattern(candles: Candle[]): PatternMatch {
  if (candles.length < 3) {
    return { name: 'Neutral', nameBn: 'সাধারণ ক্যান্ডেল', bias: 'WAIT', strength: 0.2 };
  }
  const c1 = candles[candles.length - 1];
  const c2 = candles[candles.length - 2];
  const c3 = candles[candles.length - 3];

  const body1 = Math.abs(c1.close - c1.open);
  const range1 = Math.max(c1.high - c1.low, 1e-9);
  const upperWick1 = c1.high - Math.max(c1.open, c1.close);
  const lowerWick1 = Math.min(c1.open, c1.close) - c1.low;
  const isBull1 = c1.close > c1.open;

  const body2 = Math.abs(c2.close - c2.open);
  const isBull2 = c2.close > c2.open;
  const isBull3 = c3.close > c3.open;

  // Bullish Engulfing
  if (!isBull2 && isBull1 && c1.close >= c2.open && c1.open <= c2.close && body1 > body2 * 1.05) {
    return { name: 'Bullish Engulfing', nameBn: 'বুলিশ এঙ্গালফিং', bias: 'CALL', strength: 0.85 };
  }
  // Bearish Engulfing
  if (isBull2 && !isBull1 && c1.close <= c2.open && c1.open >= c2.close && body1 > body2 * 1.05) {
    return { name: 'Bearish Engulfing', nameBn: 'বিয়ারিশ এঙ্গালফিং', bias: 'PUT', strength: 0.85 };
  }
  // Hammer / Bullish Pinbar
  if (lowerWick1 > body1 * 1.8 && upperWick1 < body1 * 0.9 && body1 / range1 < 0.42) {
    return { name: 'Hammer / Pinbar', nameBn: 'বুলিশ হ্যামার (পিনবার)', bias: 'CALL', strength: 0.78 };
  }
  // Shooting Star / Bearish Pinbar
  if (upperWick1 > body1 * 1.8 && lowerWick1 < body1 * 0.9 && body1 / range1 < 0.42) {
    return { name: 'Shooting Star', nameBn: 'শুটিং স্টার (রিজেকশন)', bias: 'PUT', strength: 0.78 };
  }
  // Three consecutive bullish candles (momentum continuation)
  if (isBull1 && isBull2 && isBull3) {
    return { name: 'Bullish Impulse (3)', nameBn: 'টানা ৩টি বুলিশ ক্যান্ডেল', bias: 'CALL', strength: 0.65 };
  }
  // Three consecutive bearish candles
  if (!isBull1 && !isBull2 && !isBull3) {
    return { name: 'Bearish Impulse (3)', nameBn: 'টানা ৩টি বিয়ারিশ ক্যান্ডেল', bias: 'PUT', strength: 0.65 };
  }
  // Doji
  if (body1 / range1 < 0.14) {
    return { name: 'Doji Indecision', nameBn: 'ডোজি (সিদ্ধান্তহীনতা)', bias: 'WAIT', strength: 0.35 };
  }
  // Strong Marubozu-like candle
  if (body1 / range1 > 0.72) {
    return isBull1
      ? { name: 'Strong Bullish Body', nameBn: 'শক্তিশালী বুলিশ বডি', bias: 'CALL', strength: 0.7 }
      : { name: 'Strong Bearish Body', nameBn: 'শক্তিশালী বিয়ারিশ বডি', bias: 'PUT', strength: 0.7 };
  }

  return isBull1
    ? { name: 'Bullish Close', nameBn: 'বুলিশ ক্লোজ', bias: 'CALL', strength: 0.4 }
    : { name: 'Bearish Close', nameBn: 'বিয়ারিশ ক্লোজ', bias: 'PUT', strength: 0.4 };
}

export function predictNextCandle(
  candles: Candle[],
  indicators: IndicatorSnapshot,
  intervalSec: number,
  decimals: number
): PredictedCandle {
  const last = candles[candles.length - 1];
  const pattern = detectCandlestickPattern(candles);

  let bullScore = 0;
  let bearScore = 0;
  const bullReasons: string[] = [];
  const bearReasons: string[] = [];

  // 1. EMA Trend Confluence
  if (indicators.ema9 > indicators.ema21) {
    bullScore += 22;
    bullReasons.push('EMA 9 লাইন EMA 21-এর উপরে (আপট্রেন্ড)');
  } else if (indicators.ema9 < indicators.ema21) {
    bearScore += 22;
    bearReasons.push('EMA 9 লাইন EMA 21-এর নিচে (ডাউনট্রেন্ড)');
  }

  // Price position vs EMA9
  if (last.close > indicators.ema9) {
    bullScore += 10;
  } else if (last.close < indicators.ema9) {
    bearScore += 10;
  }

  // 2. RSI(14) Mean Reversion & Momentum Zone
  if (indicators.rsi <= 32) {
    bullScore += 26;
    bullReasons.push(`RSI ওভারসোল্ড জোনে (${indicators.rsi}) — রিভার্সাল সম্ভাবনা`);
  } else if (indicators.rsi >= 68) {
    bearScore += 26;
    bearReasons.push(`RSI ওভারবট জোনে (${indicators.rsi}) — পুলব্যাক সম্ভাবনা`);
  } else if (indicators.rsi > 52) {
    bullScore += 12;
    bullReasons.push(`RSI বুলিশ জোনে (${indicators.rsi})`);
  } else if (indicators.rsi < 48) {
    bearScore += 12;
    bearReasons.push(`RSI বিয়ারিশ জোনে (${indicators.rsi})`);
  }

  // 3. MACD Histogram Momentum Acceleration
  if (indicators.macdHist > 0 && indicators.macdHist >= indicators.prevMacdHist) {
    bullScore += 18;
    bullReasons.push('MACD হিস্টোগ্রাম পজিটিভ ও বাড়ছে');
  } else if (indicators.macdHist < 0 && indicators.macdHist <= indicators.prevMacdHist) {
    bearScore += 18;
    bearReasons.push('MACD হিস্টোগ্রাম নেগেটিভ ও কমছে');
  } else if (indicators.macdHist > indicators.prevMacdHist) {
    bullScore += 9;
  } else {
    bearScore += 9;
  }

  // 4. Bollinger Band Touch / Squeeze Reaction
  const bandRange = Math.max(indicators.bbUpper - indicators.bbLower, 1e-9);
  const bbPos = (last.close - indicators.bbLower) / bandRange;
  if (bbPos <= 0.14) {
    bullScore += 20;
    bullReasons.push('দাম লোয়ার বলিঙ্গার ব্যান্ড স্পর্শ করেছে (বাউন্স জোন)');
  } else if (bbPos >= 0.86) {
    bearScore += 20;
    bearReasons.push('দাম আপার বলিঙ্গার ব্যান্ড স্পর্শ করেছে (রিজেকশন জোন)');
  } else if (bbPos > 0.55) {
    bullScore += 5;
  } else if (bbPos < 0.45) {
    bearScore += 5;
  }

  // 5. Candlestick Price Action Pattern
  if (pattern.bias === 'CALL') {
    const pts = Math.round(pattern.strength * 22);
    bullScore += pts;
    bullReasons.push(`প্যাটার্ন শনাক্ত: ${pattern.nameBn}`);
  } else if (pattern.bias === 'PUT') {
    const pts = Math.round(pattern.strength * 22);
    bearScore += pts;
    bearReasons.push(`প্যাটার্ন শনাক্ত: ${pattern.nameBn}`);
  }

  // 6. Recent Momentum Slope
  if (indicators.momentum > 0.008) {
    bullScore += 8;
  } else if (indicators.momentum < -0.008) {
    bearScore += 8;
  }

  const totalScore = Math.max(1, bullScore + bearScore);
  const rawDominance = Math.abs(bullScore - bearScore) / totalScore;
  const confidence = Math.min(91, Math.max(51, Math.round(52 + rawDominance * 44)));

  let direction: SignalDirection = 'WAIT';
  if (bullScore - bearScore >= 8) direction = 'CALL';
  else if (bearScore - bullScore >= 8) direction = 'PUT';
  else direction = 'WAIT';

  const strengthLabelBn =
    direction === 'WAIT'
      ? 'সাইডওয়েজ / অপেক্ষা'
      : confidence >= 78
        ? 'শক্তিশালী সিগন্যাল'
        : confidence >= 65
          ? 'মাঝারি কনফিডেন্স'
          : 'সতর্ক এন্ট্রি';

  // Project the +1 Ghost Candle OHLC using ATR volatility & dominance
  const fallbackAtr = last.close * 0.00035;
  const stepAtr = Math.max(indicators.atr, fallbackAtr);
  const bodyScale = 0.25 + rawDominance * 0.85;
  const dirMult = direction === 'CALL' ? 1 : direction === 'PUT' ? -1 : 0;

  const open = last.close;
  const projectedDelta = dirMult * stepAtr * bodyScale;
  const close = roundTo(open + projectedDelta, decimals);

  const upperPad =
    direction === 'CALL'
      ? stepAtr * 0.34
      : direction === 'PUT'
        ? stepAtr * 0.22
        : stepAtr * 0.32;
  const lowerPad =
    direction === 'PUT'
      ? stepAtr * 0.34
      : direction === 'CALL'
        ? stepAtr * 0.22
        : stepAtr * 0.32;

  const high = roundTo(Math.max(open, close) + upperPad, decimals);
  const low = roundTo(Math.min(open, close) - lowerPad, decimals);

  const reasonsBn =
    direction === 'CALL'
      ? bullReasons.slice(0, 3)
      : direction === 'PUT'
        ? bearReasons.slice(0, 3)
        : ['বাই ও সেল প্রেসার প্রায় সমান, স্পষ্ট ব্রেকআউট পর্যন্ত অপেক্ষা করুন'];

  return {
    step: 1,
    time: last.time + intervalSec,
    open: roundTo(open, decimals),
    high,
    low,
    close,
    direction,
    confidence,
    bullScore,
    bearScore,
    pattern,
    reasonsBn: reasonsBn.length ? reasonsBn : ['প্রাইস অ্যাকশন ও মুভিং অ্যাভারেজ বিশ্লেষণ সক্রিয়'],
    strengthLabelBn,
  };
}

/**
 * Projects 2 to 3 sequential upcoming candles (+1, +2, +3) using trend, momentum,
 * RSI mean-reversion pressure, and Bollinger band limits.
 */
export function predictNextCandles(
  candles: Candle[],
  indicators: IndicatorSnapshot,
  intervalSec: number,
  decimals: number,
  count = 3
): PredictedCandle[] {
  const results: PredictedCandle[] = [];
  if (candles.length === 0) return results;

  const first = predictNextCandle(candles, indicators, intervalSec, decimals);
  results.push(first);

  const last = candles[candles.length - 1];
  const baseAtr = Math.max(indicators.atr, last.close * 0.00038);
  const emaSlope = indicators.ema9 - indicators.ema21;
  const macdAccel = indicators.macdHist - indicators.prevMacdHist;

  let prevCandle = first;
  let runningRsi = indicators.rsi;

  for (let step = 2; step <= count; step++) {
    const open = prevCandle.close;

    // Slight reversion when RSI hits extreme zones or Bollinger outer boundary
    let score = prevCandle.bullScore - prevCandle.bearScore;

    // Carry EMA trend direction with decay
    score += emaSlope > 0 ? 10 : emaSlope < 0 ? -10 : 0;
    // Carry MACD acceleration slightly
    score += macdAccel > 0 ? 6 : macdAccel < 0 ? -6 : 0;

    // Estimate RSI drift after previous projected candle
    const movedUp = prevCandle.close > prevCandle.open;
    runningRsi = Math.max(15, Math.min(85, runningRsi + (movedUp ? 6 : -6)));

    if (runningRsi >= 71) {
      score -= 22; // expect pullback / cooling
    } else if (runningRsi <= 29) {
      score += 22; // expect bounce
    }

    // Pull gently away from Bollinger extremes on step 2/3
    if (open >= indicators.bbUpper * 0.9998) {
      score -= 18;
    } else if (open <= indicators.bbLower * 1.0002) {
      score += 18;
    }

    // Step 3 softly moderates extreme runaway streaks
    if (step === 3 && Math.abs(score) > 25) {
      score *= 0.78;
    }

    const absScore = Math.abs(score);
    let direction: SignalDirection = 'WAIT';
    if (score >= 7) direction = 'CALL';
    else if (score <= -7) direction = 'PUT';
    else direction = 'WAIT';

    // Confidence naturally decays slightly for +2 and +3 candles ahead
    const stepDecay = step === 2 ? 6 : 12;
    const rawConf = Math.min(88, Math.max(50, Math.round(54 + Math.min(34, absScore * 0.65) - stepDecay)));
    const bodyFactor = Math.max(0.28, Math.min(1.05, 0.36 + absScore * 0.014));
    const dirSign = direction === 'CALL' ? 1 : direction === 'PUT' ? -1 : 0;

    const close = roundTo(open + dirSign * baseAtr * bodyFactor, decimals);
    const upperPad = baseAtr * (direction === 'CALL' ? 0.28 : 0.34);
    const lowerPad = baseAtr * (direction === 'PUT' ? 0.28 : 0.34);
    const high = roundTo(Math.max(open, close) + upperPad, decimals);
    const low = roundTo(Math.min(open, close) - lowerPad, decimals);

    const bullScore = Math.max(0, Math.round(50 + score * 0.5));
    const bearScore = Math.max(0, Math.round(50 - score * 0.5));

    const nextPred: PredictedCandle = {
      step,
      time: last.time + intervalSec * step,
      open: roundTo(open, decimals),
      high,
      low,
      close,
      direction,
      confidence: rawConf,
      bullScore,
      bearScore,
      pattern: prevCandle.pattern,
      reasonsBn:
        direction === 'CALL'
          ? [`+${step} ক্যান্ডেল ধারাবাহিকতা: আপট্রেন্ড / বাউন্স সম্ভাবনা`]
          : direction === 'PUT'
            ? [`+${step} ক্যান্ডেল ধারাবাহিকতা: রিজেকশন / পুলব্যাক সম্ভাবনা`]
            : [`+${step} ক্যান্ডেল: রেঞ্জের মধ্যে কনসলিডেশন সম্ভাবনা`],
      strengthLabelBn:
        direction === 'WAIT'
          ? 'অপেক্ষা'
          : rawConf >= 72
            ? 'উচ্চ সম্ভাবনা'
            : rawConf >= 61
              ? 'মাঝারি সম্ভাবনা'
              : 'সতর্ক পর্যবেক্ষণ',
    };

    results.push(nextPred);
    prevCandle = nextPred;
  }

  return results;
}

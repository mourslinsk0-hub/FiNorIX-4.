import 'dotenv/config';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DIST_PATH = path.resolve(__dirname, 'dist');
const isRunningUnderTsx = process.execArgv.some((arg) => arg.includes('tsx'));
const isProduction =
  process.env.NODE_ENV === 'production' ||
  process.env.npm_lifecycle_event === 'start' ||
  (!isRunningUnderTsx && fs.existsSync(path.join(DIST_PATH, 'index.html')));
const ADMIN_EMAIL = 'skmourslin23@gmail.com';
const UPLOADS_DIR = path.resolve(__dirname, 'public', 'uploads');

function getFirebaseApiKey(): string | null {
  try {
    const raw = fs.readFileSync(path.resolve(__dirname, 'firebase-applet-config.json'), 'utf8');
    const parsed = JSON.parse(raw) as { apiKey?: string };
    return parsed.apiKey ?? null;
  } catch {
    return null;
  }
}

async function verifyAdminBearer(authHeader: string | undefined): Promise<{ email: string } | null> {
  if (!authHeader?.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice(7).trim();
  const apiKey = getFirebaseApiKey();
  if (!idToken || !apiKey) return null;
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      users?: Array<{ email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (user?.email === ADMIN_EMAIL && user.emailVerified === true) {
      return { email: user.email };
    }
    return null;
  } catch {
    return null;
  }
}

// Shared Gemini client initialized strictly server-side
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface Candle {
  time: number; // unix seconds (start of candle, UTC-aligned)
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface PairMeta {
  id: string;
  label: string;
  market: 'forex' | 'crypto';
  binanceSymbol?: string;
  yahooSymbol?: string;
  anchorPrice: number;
  volatility: number; // per 1m typical move fraction
  decimals: number;
}

const PAIR_MAP: Record<string, PairMeta> = {
  'USD/CAD (OTC)': {
    id: 'USD/CAD (OTC)',
    label: 'USD/CAD (OTC)',
    market: 'forex',
    yahooSymbol: 'CAD=X',
    anchorPrice: 1.4028,
    volatility: 0.00036,
    decimals: 5,
  },
  'EUR/GBP (OTC)': {
    id: 'EUR/GBP (OTC)',
    label: 'EUR/GBP (OTC)',
    market: 'forex',
    yahooSymbol: 'EURGBP=X',
    anchorPrice: 0.8316,
    volatility: 0.0003,
    decimals: 5,
  },
  'USD/BDT (OTC)': {
    id: 'USD/BDT (OTC)',
    label: 'USD/BDT (OTC)',
    market: 'forex',
    yahooSymbol: 'BDT=X',
    anchorPrice: 119.5,
    volatility: 0.00028,
    decimals: 3,
  },
  'BTC/USDT': {
    id: 'BTC/USDT',
    label: 'BTC/USDT',
    market: 'crypto',
    binanceSymbol: 'BTCUSDT',
    anchorPrice: 97420,
    volatility: 0.0014,
    decimals: 2,
  },
  'ETH/USDT': {
    id: 'ETH/USDT',
    label: 'ETH/USDT',
    market: 'crypto',
    binanceSymbol: 'ETHUSDT',
    anchorPrice: 3640,
    volatility: 0.0018,
    decimals: 2,
  },
  'SOL/USDT': {
    id: 'SOL/USDT',
    label: 'SOL/USDT',
    market: 'crypto',
    binanceSymbol: 'SOLUSDT',
    anchorPrice: 218.5,
    volatility: 0.0024,
    decimals: 2,
  },
  'BNB/USDT': {
    id: 'BNB/USDT',
    label: 'BNB/USDT',
    market: 'crypto',
    binanceSymbol: 'BNBUSDT',
    anchorPrice: 688.4,
    volatility: 0.0015,
    decimals: 2,
  },
  'EUR/USD': {
    id: 'EUR/USD',
    label: 'EUR/USD',
    market: 'forex',
    yahooSymbol: 'EURUSD=X',
    anchorPrice: 1.0542,
    volatility: 0.00032,
    decimals: 5,
  },
  'GBP/USD': {
    id: 'GBP/USD',
    label: 'GBP/USD',
    market: 'forex',
    yahooSymbol: 'GBPUSD=X',
    anchorPrice: 1.2684,
    volatility: 0.00038,
    decimals: 5,
  },
  'USD/JPY': {
    id: 'USD/JPY',
    label: 'USD/JPY',
    market: 'forex',
    yahooSymbol: 'JPY=X',
    anchorPrice: 153.62,
    volatility: 0.00042,
    decimals: 3,
  },
  'AUD/USD': {
    id: 'AUD/USD',
    label: 'AUD/USD',
    market: 'forex',
    yahooSymbol: 'AUDUSD=X',
    anchorPrice: 0.6358,
    volatility: 0.00035,
    decimals: 5,
  },
  'EUR/JPY': {
    id: 'EUR/JPY',
    label: 'EUR/JPY',
    market: 'forex',
    yahooSymbol: 'EURJPY=X',
    anchorPrice: 161.94,
    volatility: 0.00045,
    decimals: 3,
  },
  'USD/CHF': {
    id: 'USD/CHF',
    label: 'USD/CHF',
    market: 'forex',
    yahooSymbol: 'CHF=X',
    anchorPrice: 0.8924,
    volatility: 0.00033,
    decimals: 5,
  },
};

const INTERVAL_SECONDS: Record<string, number> = {
  '1m': 60,
  '2m': 120,
  '5m': 300,
  '15m': 900,
};

// Deterministic seeded PRNG so synced fallback candles look consistent across reloads
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function roundTo(val: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

function generateSyncedCandles(pair: PairMeta, intervalSec: number, limit: number): Candle[] {
  const nowSec = Math.floor(Date.now() / 1000);
  const currentBucket = Math.floor(nowSec / intervalSec) * intervalSec;
  const candles: Candle[] = [];
  const scaleFactor = Math.sqrt(intervalSec / 60);
  const vol = pair.volatility * scaleFactor;
  const pairSeed = hashString(pair.id);

  // Build deterministic wave + walk from oldest bucket to current bucket
  let prevClose = pair.anchorPrice;
  const startBucket = currentBucket - (limit - 1) * intervalSec;

  // Prime a slight macro offset based on startBucket so the curve moves naturally over time
  const startRand = mulberry32(pairSeed ^ Math.floor(startBucket / (intervalSec * 40)));
  prevClose = pair.anchorPrice * (1 + (startRand() - 0.5) * vol * 16);

  for (let i = 0; i < limit; i++) {
    const t = startBucket + i * intervalSec;
    const rng = mulberry32(pairSeed ^ t);
    const wave = Math.sin(t / (intervalSec * 14)) * vol * 0.55 + Math.cos(t / (intervalSec * 31)) * vol * 0.35;
    const impulse = (rng() - 0.495) * vol * 2.2;
    const open = prevClose;
    const rawClose = open * (1 + wave + impulse);
    const bodyMax = Math.max(open, rawClose);
    const bodyMin = Math.min(open, rawClose);
    const upperWick = bodyMax * (rng() * vol * 0.85);
    const lowerWick = bodyMin * (rng() * vol * 0.85);

    const high = roundTo(bodyMax + upperWick, pair.decimals);
    const low = roundTo(Math.max(bodyMin - lowerWick, open * 0.5), pair.decimals);
    const close = roundTo(rawClose, pair.decimals);
    const roundedOpen = roundTo(open, pair.decimals);

    candles.push({
      time: t,
      open: roundedOpen,
      high: Math.max(high, roundedOpen, close),
      low: Math.min(low, roundedOpen, close),
      close,
      volume: Math.round(80 + rng() * 920),
    });

    prevClose = close;
  }

  return candles;
}

async function fetchWithTimeout(url: string, timeoutMs = 4500): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; FinorixProAI/1.0)',
        Accept: 'application/json',
      },
    });
  } finally {
    clearTimeout(id);
  }
}

async function fetchBinanceKlines(symbol: string, interval: string, limit: number): Promise<Candle[]> {
  const binanceInterval = interval === '2m' ? '1m' : interval;
  const fetchLimit = interval === '2m' ? Math.min(limit * 2, 200) : limit;
  const url = `https://api.binance.com/api/v3/klines?symbol=${encodeURIComponent(symbol)}&interval=${binanceInterval}&limit=${fetchLimit}`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) throw new Error(`Binance HTTP ${res.status}`);
  const rows = (await res.json()) as Array<[number, string, string, string, string, string]>;
  if (!Array.isArray(rows) || rows.length === 0) throw new Error('Empty Binance response');

  const rawCandles: Candle[] = rows.map((r) => ({
    time: Math.floor(r[0] / 1000),
    open: Number(r[1]),
    high: Number(r[2]),
    low: Number(r[3]),
    close: Number(r[4]),
    volume: Number(r[5]),
  }));

  if (interval === '2m') {
    const merged: Candle[] = [];
    for (let i = 0; i < rawCandles.length; i += 2) {
      const a = rawCandles[i];
      const b = rawCandles[i + 1];
      if (!b) {
        merged.push(a);
      } else {
        merged.push({
          time: Math.floor(a.time / 120) * 120,
          open: a.open,
          high: Math.max(a.high, b.high),
          low: Math.min(a.low, b.low),
          close: b.close,
          volume: a.volume + b.volume,
        });
      }
    }
    return merged.slice(-limit);
  }

  return rawCandles;
}

async function fetchYahooKlines(symbol: string, interval: string, limit: number): Promise<Candle[]> {
  const yInterval = interval === '5m' ? '5m' : interval === '15m' ? '15m' : interval === '2m' ? '2m' : '1m';
  const yRange = interval === '15m' ? '5d' : interval === '5m' ? '2d' : '1d';
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=${yInterval}&range=${yRange}`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) throw new Error(`Yahoo HTTP ${res.status}`);
  const data = (await res.json()) as {
    chart?: {
      result?: Array<{
        timestamp?: number[];
        indicators?: {
          quote?: Array<{
            open?: Array<number | null>;
            high?: Array<number | null>;
            low?: Array<number | null>;
            close?: Array<number | null>;
            volume?: Array<number | null>;
          }>;
        };
      }>;
    };
  };

  const result = data.chart?.result?.[0];
  const ts = result?.timestamp;
  const q = result?.indicators?.quote?.[0];
  if (!ts || !q || !q.close) throw new Error('Malformed Yahoo chart response');

  const candles: Candle[] = [];
  for (let i = 0; i < ts.length; i++) {
    const o = q.open?.[i];
    const h = q.high?.[i];
    const l = q.low?.[i];
    const c = q.close?.[i];
    if (o == null || h == null || l == null || c == null) continue;
    candles.push({
      time: ts[i],
      open: o,
      high: h,
      low: l,
      close: c,
      volume: q.volume?.[i] ?? 100,
    });
  }

  if (candles.length < 10) throw new Error('Too few Yahoo candles');
  return candles.slice(-limit);
}

// Lightweight response cache to stay polite to upstream public APIs
const klineCache = new Map<string, { at: number; source: 'binance' | 'yahoo'; candles: Candle[] }>();

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, serverTime: Date.now() });
  });

  // Ensure uploads directory exists (safe on read-only containers) and serve uploaded guide videos statically
  try {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    app.use('/uploads', express.static(UPLOADS_DIR));
  } catch (err) {
    console.warn('Uploads dir not writable on startup:', err instanceof Error ? err.message : err);
  }

  // Admin-only video upload endpoint for Slot 1 & Slot 2 (up to 50MB)
  const VIDEO_MIME_EXT: Record<string, string> = {
    'video/mp4': 'mp4',
    'video/webm': 'webm',
    'video/ogg': 'ogv',
    'video/quicktime': 'mov',
  };

  app.post(
    '/api/videos/upload',
    express.raw({
      type: ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime', 'application/octet-stream'],
      limit: '50mb',
    }),
    async (req, res) => {
      const admin = await verifyAdminBearer(req.headers.authorization);
      if (!admin) {
        res.status(403).json({ error: 'Only verified admin can upload videos.' });
        return;
      }

      const slotParam = String(req.query.slot || '1');
      if (slotParam !== '1' && slotParam !== '2') {
        res.status(400).json({ error: 'Slot must be 1 or 2.' });
        return;
      }

      const contentType = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      const origExtHeader = String(req.headers['x-file-ext'] || '').replace(/[^a-z0-9]/gi, '').toLowerCase();
      const ext =
        VIDEO_MIME_EXT[contentType] ||
        (['mp4', 'webm', 'mov', 'ogv'].includes(origExtHeader) ? origExtHeader : 'mp4');

      const bodyBuffer = Buffer.isBuffer(req.body) ? req.body : null;
      if (!bodyBuffer || bodyBuffer.length === 0) {
        res.status(400).json({ error: 'Empty video payload.' });
        return;
      }
      if (bodyBuffer.length > 50 * 1024 * 1024) {
        res.status(413).json({ error: 'Video exceeds 50MB limit.' });
        return;
      }

      try {
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
        // Clean up any older file for this slot
        const prefix = `slot-${slotParam}-`;
        for (const existingName of fs.readdirSync(UPLOADS_DIR)) {
          if (existingName.startsWith(prefix)) {
            fs.unlinkSync(path.join(UPLOADS_DIR, existingName));
          }
        }
        const safeName = `${prefix}${Date.now()}.${ext}`;
        const targetPath = path.join(UPLOADS_DIR, safeName);
        fs.writeFileSync(targetPath, bodyBuffer);
        res.json({ ok: true, url: `/uploads/${safeName}`, size: bodyBuffer.length });
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Failed to save video file.';
        res.status(500).json({ error: msg });
      }
    }
  );

  // Live synced candles endpoint (real Binance/Yahoo with explicit source label)
  app.get('/api/market/klines', async (req, res) => {
    const symbolParam = String(req.query.symbol || 'USD/CAD (OTC)').toUpperCase();
    const intervalParam = String(req.query.interval || '1m');
    const limitParam = Math.min(120, Math.max(30, Number(req.query.limit) || 70));

    const pair = PAIR_MAP[symbolParam] ?? PAIR_MAP['USD/CAD (OTC)'];
    const interval = INTERVAL_SECONDS[intervalParam] ? intervalParam : '1m';
    const intervalSec = INTERVAL_SECONDS[interval];
    const cacheKey = `${pair.id}:${interval}:${limitParam}`;

    const cached = klineCache.get(cacheKey);
    if (cached && Date.now() - cached.at < 2500) {
      res.json({
        symbol: pair.id,
        market: pair.market,
        interval,
        intervalSec,
        decimals: pair.decimals,
        source: cached.source,
        serverTime: Date.now(),
        candles: cached.candles,
      });
      return;
    }

    try {
      let candles: Candle[];
      let source: 'binance' | 'yahoo';
      if (pair.market === 'crypto' && pair.binanceSymbol) {
        candles = await fetchBinanceKlines(pair.binanceSymbol, interval, limitParam);
        source = 'binance';
      } else if (pair.yahooSymbol) {
        candles = await fetchYahooKlines(pair.yahooSymbol, interval, limitParam);
        source = 'yahoo';
      } else {
        throw new Error('No upstream symbol');
      }

      klineCache.set(cacheKey, { at: Date.now(), source, candles });
      res.json({
        symbol: pair.id,
        market: pair.market,
        interval,
        intervalSec,
        decimals: pair.decimals,
        source,
        serverTime: Date.now(),
        candles,
      });
    } catch {
      const candles = generateSyncedCandles(pair, intervalSec, limitParam);
      res.json({
        symbol: pair.id,
        market: pair.market,
        interval,
        intervalSec,
        decimals: pair.decimals,
        source: 'otc-synced',
        serverTime: Date.now(),
        candles,
      });
    }
  });

  // Gemini AI deep candle analysis endpoint (uses modern Interactions API)
  app.post('/api/ai/analyze', async (req, res) => {
    try {
      const { symbol, interval, price, indicators, pattern, forecast, recentCandles } = req.body ?? {};
      if (!symbol || !indicators || !Array.isArray(recentCandles)) {
        res.status(400).json({ error: 'Invalid market analysis payload.' });
        return;
      }

      const ai = getGeminiClient();
      const summaryLines = recentCandles
        .slice(-12)
        .map(
          (c: Candle, i: number) =>
            `C-${12 - i}: O=${c.open} H=${c.high} L=${c.low} C=${c.close}`
        )
        .join('\n');

      const prompt = `Analyze this live binary options chart snapshot for ${symbol} (${interval}) and evaluate the NEXT 1 candle outlook.

Current price: ${price}
Quant forecast: ${forecast?.direction} (confidence ${forecast?.confidence}%)
Detected candle pattern: ${pattern?.nameBn || pattern?.name || 'None'}
Indicators:
- RSI(14): ${indicators.rsi}
- EMA(9): ${indicators.ema9}
- EMA(21): ${indicators.ema21}
- MACD histogram: ${indicators.macdHist}
- Bollinger Upper/Mid/Lower: ${indicators.bbUpper} / ${indicators.bbMid} / ${indicators.bbLower}
- Momentum (5 candles): ${indicators.momentum}%
- Trend: ${indicators.trend}

Last 12 candles (oldest to newest):
${summaryLines}

Respond strictly in JSON matching the requested schema. All text fields MUST be in clear, natural Bengali (বাংলা) while keeping standard trading terms like CALL, PUT, RSI, EMA, MACD, Support, Resistance readable. Be realistic and honest: binary markets are probabilistic and never 100% guaranteed.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        system_instruction:
          'You are Finorix Pro AI, a disciplined technical analyst for short-timeframe candlestick charts. Provide concise, evidence-based Bengali market commentary focused on the next single candle without promising guaranteed profits.',
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              bias: {
                type: 'string',
                description: 'Must be exactly CALL, PUT, or WAIT',
              },
              confidence: {
                type: 'number',
                description: 'Integer probability between 48 and 88',
              },
              summaryBn: {
                type: 'string',
                description: 'Concise 2-3 sentence Bengali analysis of the next candle.',
              },
              keyReasonsBn: {
                type: 'array',
                items: { type: 'string' },
                description: '3 short Bengali bullet points referencing RSI, EMA, MACD, or candle structure.',
              },
              supportLevel: {
                type: 'string',
                description: 'Nearest support price level formatted cleanly.',
              },
              resistanceLevel: {
                type: 'string',
                description: 'Nearest resistance price level formatted cleanly.',
              },
              riskNoteBn: {
                type: 'string',
                description: 'Short 1-sentence Bengali risk/caution note.',
              },
            },
            required: [
              'bias',
              'confidence',
              'summaryBn',
              'keyReasonsBn',
              'supportLevel',
              'resistanceLevel',
              'riskNoteBn',
            ],
          },
        },
      });

      const raw = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(raw);
      res.json({ analysis: parsed, analyzedAt: new Date().toISOString() });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'AI analysis request failed.';
      res.status(500).json({ error: msg });
    }
  });

  if (!isProduction) {
    const vite = await import('vite');
    const viteServer = await vite.createServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.get(['/admin', '/admin/', '/admin/*'], async (req, res, next) => {
      try {
        const htmlPath = path.resolve(__dirname, 'admin.html');
        const template = fs.readFileSync(htmlPath, 'utf8');
        const transformed = await viteServer.transformIndexHtml(req.originalUrl, template);
        const cleaned = transformed.replace(/<link\s+rel="manifest"\s+href="\/manifest\.webmanifest"\s*\/?>/gi, '');
        res.status(200).set({ 'Content-Type': 'text/html' }).end(cleaned);
      } catch (err) {
        next(err);
      }
    });
    app.use(viteServer.middlewares);
  } else {
    app.use(express.static(DIST_PATH));
    app.get(['/admin', '/admin/', '/admin/*'], (_req, res) => {
      res.sendFile(path.join(DIST_PATH, 'admin.html'));
    });
    app.get('*', (_req, res) => {
      res.sendFile(path.join(DIST_PATH, 'index.html'));
    });
  }

  const server = http.createServer(app);
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Finorix Pro AI server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Finorix Pro AI server:', err);
  process.exit(1);
});

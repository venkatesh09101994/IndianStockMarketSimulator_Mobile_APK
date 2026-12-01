import type { PriceProvider, QuoteUpdate } from './types';

const SPARK_URL = 'https://query1.finance.yahoo.com/v7/finance/spark';
const BATCH_SIZE = 40;

interface SparkMeta {
  regularMarketPrice?: number;
  previousClose?: number;
  chartPreviousClose?: number;
  regularMarketDayHigh?: number;
  regularMarketDayLow?: number;
  regularMarketVolume?: number;
  fiftyTwoWeekHigh?: number;
  fiftyTwoWeekLow?: number;
}

interface SparkResult {
  symbol: string;
  response?: {
    meta?: SparkMeta;
    indicators?: {
      quote?: { close?: (number | null)[] }[];
    };
  }[];
}

interface SparkPayload {
  spark?: {
    result?: SparkResult[];
    error?: unknown;
  };
}

function rupeesToPaise(value: unknown): number {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.round(number * 100) : 0;
}

async function fetchBatch(symbols: string[]): Promise<Map<string, SparkResult>> {
  const query = symbols.map(encodeURIComponent).join(',');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  let response: Response;
  try {
    response = await fetch(`${SPARK_URL}?symbols=${query}&range=1d&interval=5m`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
  if (!response.ok) {
    throw new Error(`Live quote request failed with HTTP ${response.status}`);
  }

  const payload = (await response.json()) as SparkPayload;
  const results = payload.spark?.result ?? [];
  return new Map(results.map((result) => [result.symbol, result]));
}

function toQuote(
  stockId: number,
  result: SparkResult,
  updatedAt: number,
): QuoteUpdate | null {
  const chart = result.response?.[0];
  const meta = chart?.meta;
  if (!meta) return null;

  const price = rupeesToPaise(meta.regularMarketPrice);
  if (price <= 0) return null;

  const prevClose =
    rupeesToPaise(meta.previousClose) || rupeesToPaise(meta.chartPreviousClose) || price;
  const closes = chart?.indicators?.quote?.[0]?.close ?? [];
  const firstClose = closes.find((value) => typeof value === 'number' && value > 0);
  const open = rupeesToPaise(firstClose) || price;
  const dayHigh = rupeesToPaise(meta.regularMarketDayHigh) || price;
  const dayLow = rupeesToPaise(meta.regularMarketDayLow) || price;
  const dayChange = price - prevClose;

  return {
    stockId,
    price,
    prevClose,
    open,
    dayHigh: Math.max(dayHigh, price),
    dayLow: Math.min(dayLow, price),
    volume: Math.max(0, Math.round(Number(meta.regularMarketVolume) || 0)),
    dayChange,
    dayChangePct: (dayChange / prevClose) * 100,
    week52High: rupeesToPaise(meta.fiftyTwoWeekHigh) || null,
    week52Low: rupeesToPaise(meta.fiftyTwoWeekLow) || null,
    updatedAt,
  };
}

/** Live NSE quotes via Yahoo's keyless spark endpoint. Caller falls back to replay. */
export const livePriceProvider: PriceProvider = {
  id: 'live',
  label: 'Live NSE (Yahoo)',
  async getQuotes(db): Promise<QuoteUpdate[]> {
    const stocks = db.getAllSync<{ id: number; yfSymbol: string }>(
      'SELECT id, yf_symbol AS yfSymbol FROM stocks WHERE is_active = 1',
    );
    if (stocks.length === 0) return [];

    const bySymbol = new Map(stocks.map((stock) => [stock.yfSymbol, stock.id]));
    const quotes: QuoteUpdate[] = [];
    const now = Date.now();

    for (let start = 0; start < stocks.length; start += BATCH_SIZE) {
      const batch = stocks.slice(start, start + BATCH_SIZE).map((stock) => stock.yfSymbol);
      const results = await fetchBatch(batch);
      for (const [symbol, result] of results) {
        const stockId = bySymbol.get(symbol);
        if (stockId === undefined) continue;
        const quote = toQuote(stockId, result, now);
        if (quote) quotes.push(quote);
      }
    }

    if (quotes.length < stocks.length) {
      throw new Error(
        `Live quote provider returned ${quotes.length} of ${stocks.length} quotes.`,
      );
    }
    return quotes;
  },
};

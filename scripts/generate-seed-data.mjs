#!/usr/bin/env node
/**
 * Generates src/db/seed-data.ts from the bundled seed assets.
 *
 *   src/assets/data/nifty50.csv          -> stock metadata (upstream source of truth)
 *   src/assets/data/default-prices.json  -> offline base prices in paise
 *
 * Run after changing either asset:
 *
 *   npm run seed:gen
 *
 * The output is a plain typed module so the app needs no runtime CSV parsing,
 * asset loading, or file-system access to seed the database.
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const csvPath = join(root, 'src', 'assets', 'data', 'nifty50.csv');
const pricesPath = join(root, 'src', 'assets', 'data', 'default-prices.json');
const outPath = join(root, 'src', 'db', 'seed-data.ts');

/** Minimal RFC-4180 CSV parser: handles quoted fields, escaped quotes and CRLF. */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];

    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
      continue;
    }

    if (c === '"') {
      inQuotes = true;
    } else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (c !== '\r') {
      field += c;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

const csvRows = parseCsv(readFileSync(csvPath, 'utf8').replace(/^\uFEFF/, ''));
const header = csvRows.shift();
const index = Object.fromEntries(header.map((name, i) => [name, i]));

for (const required of ['symbol', 'yf_symbol', 'company_name']) {
  if (!(required in index)) {
    throw new Error(`nifty50.csv is missing the "${required}" column`);
  }
}

const prices = JSON.parse(readFileSync(pricesPath, 'utf8').replace(/^\uFEFF/, ''));
const missing = [];
const stocks = [];

for (const row of csvRows) {
  if (row.length === 1 && row[0].trim() === '') continue;

  const symbol = row[index.symbol];
  const basePricePaise = prices[symbol];

  if (basePricePaise == null) {
    missing.push(symbol);
    continue;
  }

  stocks.push({
    symbol,
    yfSymbol: row[index.yf_symbol],
    exchange: row[index.exchange] || 'NSE',
    companyName: row[index.company_name],
    sector: row[index.sector] || null,
    industry: row[index.industry] || null,
    description: row[index.description] || null,
    basePricePaise,
  });
}

if (missing.length > 0) {
  throw new Error(`No base price for: ${missing.join(', ')}`);
}

const json = (value) => JSON.stringify(value, null, 2);

const output = `/**
 * AUTO-GENERATED FILE - do not edit by hand.
 *
 * Source: src/assets/data/nifty50.csv + src/assets/data/default-prices.json
 * Regenerate with: npm run seed:gen
 */

/** Money is stored in paise (integer) everywhere to avoid float drift. */
export interface SeedStock {
  symbol: string;
  yfSymbol: string;
  exchange: string;
  companyName: string;
  sector: string | null;
  industry: string | null;
  description: string | null;
  /** Offline base price in paise, used until a live/replay quote replaces it. */
  basePricePaise: number;
}

export const SEED_STOCKS: readonly SeedStock[] = ${json(stocks)};
`;

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, output, 'utf8');

const sectors = new Set(stocks.map((s) => s.sector).filter(Boolean));
console.log(`Wrote ${stocks.length} stocks across ${sectors.size} sectors to src/db/seed-data.ts`);

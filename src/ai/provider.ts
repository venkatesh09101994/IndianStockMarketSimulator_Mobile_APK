import type { SQLiteDatabase } from 'expo-sqlite';

import { getAiStatus } from './config';

export type AiAction = 'BUY' | 'SELL' | 'HOLD';

export interface AiDecision {
  action: AiAction;
  quantity: number;
  confidence: number;
  reasoning: string;
  guardrailNote?: string;
}

export type AiResult =
  | { ok: true; decision: AiDecision }
  | { ok: false; error: string };

export interface AiConnectionResult {
  reachable: boolean;
  models: string[];
  error?: string;
}

export async function testAiConnection(db: SQLiteDatabase): Promise<AiConnectionResult> {
  const status = getAiStatus(db);
  if (!status.configured) return { reachable: false, models: [], error: status.reason };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8_000);
  try {
    const response = await fetch(`${status.baseUrl.replace(/\/+$/, '')}/models`, {
      headers: { Authorization: `Bearer ${status.apiKey}` },
      signal: controller.signal,
    });
    if (!response.ok) {
      return { reachable: false, models: [], error: `HTTP ${response.status}` };
    }
    const data = (await response.json()) as { data?: { id?: string }[] };
    const models = Array.isArray(data.data)
      ? data.data.map((item) => item.id).filter((id): id is string => typeof id === 'string')
      : [];
    return { reachable: true, models };
  } catch (error) {
    return {
      reachable: false,
      models: [],
      error: error instanceof Error ? error.message : 'request failed',
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

export interface AnalyzeInput {
  symbol: string;
  companyName?: string;
  pricePaise: number;
  cashPaise: number;
  holdingsQuantity?: number;
  /** Recent daily closes in paise, oldest first. */
  historyPaise?: number[];
}

interface ChatPayload {
  choices?: { message?: { content?: string } }[];
}

function parseDecision(content: string): AiDecision | null {
  const start = content.indexOf('{');
  const end = content.lastIndexOf('}');
  if (start < 0 || end <= start) return null;

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(content.slice(start, end)) as Record<string, unknown>;
  } catch {
    return null;
  }

  const action = String(parsed.action ?? '').toUpperCase();
  if (action !== 'BUY' && action !== 'SELL' && action !== 'HOLD') return null;

  const quantity = Math.max(0, Math.floor(Number(parsed.quantity) || 0));
  const confidence = Math.min(1, Math.max(0, Number(parsed.confidence) || 0));
  const reasoning = String(parsed.reasoning ?? '').trim();
  if (!reasoning) return null;

  return { action, quantity, confidence, reasoning };
}

function applyGuardrails(db: SQLiteDatabase, input: AnalyzeInput, decision: AiDecision): AiDecision {
  if (decision.action === 'HOLD' || decision.quantity <= 0 || input.pricePaise <= 0) {
    return { ...decision, quantity: decision.action === 'HOLD' ? 0 : decision.quantity };
  }

  const limit =
    decision.action === 'BUY'
      ? Math.floor((input.cashPaise * 0.2) / input.pricePaise)
      : Math.max(0, input.holdingsQuantity ?? 0);

  if (decision.quantity <= limit) return decision;

  if (decision.action === 'BUY' && limit <= 0) {
    return {
      ...decision,
      action: 'HOLD',
      quantity: 0,
      guardrailNote: 'Capped: insufficient cash for even 1 share within the 20% limit.',
    };
  }

  return {
    ...decision,
    quantity: limit,
    guardrailNote: `Quantity capped at ${limit} by the on-device risk limit.`,
  };
}

function recordDecision(
  db: SQLiteDatabase,
  input: AnalyzeInput,
  decision: AiDecision,
  model: string,
): void {
  db.runSync(
    `INSERT INTO ai_decisions
       (symbol, action, quantity, confidence, reasoning, model,
        executed, dry_run, scheduled, guardrail_note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, 1, 0, ?, ?)`,
    input.symbol,
    decision.action,
    decision.quantity,
    decision.confidence,
    decision.reasoning,
    model,
    decision.guardrailNote ?? null,
    Date.now(),
  );
}

/**
 * OpenAI-compatible single-stock analysis. Missing config is a normal result,
 * not an exception, so screens can show a "not configured" state quietly.
 */
export async function analyzeStock(
  db: SQLiteDatabase,
  input: AnalyzeInput,
): Promise<AiResult> {
  const status = getAiStatus(db);
  if (!status.configured) return { ok: false, error: status.reason };

  const history = (input.historyPaise ?? [])
    .slice(-10)
    .map((value) => (value / 100).toFixed(2))
    .join(', ');
  const prompt = [
    `Analyze ${input.symbol} (${input.companyName ?? input.symbol}).`,
    `Current price: ${(input.pricePaise / 100).toFixed(2)} INR.`,
    `Available cash: ${(input.cashPaise / 100).toFixed(2)} INR.`,
    `Existing holdings: ${input.holdingsQuantity ?? 0} shares.`,
    history ? `Last closes in INR: ${history}.` : '',
    'Return strict JSON only: {"action":"BUY|SELL|HOLD","quantity":0,"confidence":0.0,"reasoning":"short reason"}.',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 180_000);
    const response = await fetch(`${status.baseUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${status.apiKey}`,
      },
      body: JSON.stringify({
        model: status.model,
        temperature: 0.2,
        messages: [
          {
            role: 'system',
            content: 'You are a cautious Indian equity trading assistant. Reply with JSON only.',
          },
          { role: 'user', content: prompt },
        ],
      }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      return { ok: false, error: `AI provider returned HTTP ${response.status}.` };
    }

    const payload = (await response.json()) as ChatPayload;
    const content = payload.choices?.[0]?.message?.content;
    if (typeof content !== 'string') {
      return { ok: false, error: 'AI provider returned no text to parse.' };
    }

    const parsed = parseDecision(content);
    if (!parsed) {
      return { ok: false, error: 'AI provider returned an invalid decision.' };
    }

    const decision = applyGuardrails(db, input, parsed);
    recordDecision(db, input, decision, status.model);
    return { ok: true, decision };
  } catch (error) {
    return {
      ok: false,
      error: `LLM error: ${error instanceof Error ? error.message : 'request failed'}`,
    };
  }
}

import type { SQLiteDatabase } from 'expo-sqlite';

import { getAppState, setAppState } from '@/db/app-state';

export interface AiConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface AiStatus extends AiConfig {
  configured: boolean;
  reason: string;
  maskedKey: string;
}

/** DB-backed overrides, matching the desktop ai_config.py AppState keys. */
export function getAiConfig(db: SQLiteDatabase): AiConfig {
  return {
    baseUrl: getAppState(db, 'llm.base_url', '').trim(),
    apiKey: getAppState(db, 'llm.api_key', '').trim(),
    model: getAppState(db, 'llm.model', '').trim() || 'llama3.1',
  };
}

export function setAiConfig(db: SQLiteDatabase, config: AiConfig): void {
  setAppState(db, 'llm.base_url', config.baseUrl.trim());
  setAppState(db, 'llm.api_key', config.apiKey.trim());
  setAppState(db, 'llm.model', config.model.trim() || 'llama3.1');
}

function maskKey(key: string): string {
  if (key.length <= 4) return key ? '••••' : '';
  return `${key.slice(0, 2)}••••${key.slice(-2)}`;
}

/** Never throws: callers can show this state before making any network call. */
export function getAiStatus(db: SQLiteDatabase): AiStatus {
  const config = getAiConfig(db);
  let reason = '';

  if (!config.baseUrl) {
    reason = 'AI provider is not configured. Set a base URL such as http://localhost:11434/v1.';
  } else if (!config.apiKey) {
    reason = 'AI provider is not configured. Set an API key.';
  } else if (!config.model) {
    reason = 'AI provider is not configured. Set a model.';
  }

  return { ...config, configured: reason === '', reason, maskedKey: maskKey(config.apiKey) };
}

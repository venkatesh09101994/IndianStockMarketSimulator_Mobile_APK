import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Screen } from '@/components/screen';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { getAiConfig, getAiStatus, setAiConfig } from '@/ai/config';
import { testAiConnection } from '@/ai/provider';
import { getAppState, isReplayMode, setAppState } from '@/db/app-state';
import { refreshQuotes } from '@/providers/price';
import { isTradingSessionOpen } from '@/utils/market-clock';

export default function MoreScreen() {
  const db = useSQLiteContext();

  const initialAi = getAiConfig(db);
  const [replayMode, setReplayModeState] = useState(() => isReplayMode(db));
  const [baseUrl, setBaseUrl] = useState(initialAi.baseUrl);
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState(initialAi.model);
  const [provider, setProvider] = useState(() => getAppState(db, 'quote_provider', 'replay'));
  const [quoteUpdatedAt, setQuoteUpdatedAt] = useState(() =>
    getAppState(db, 'quote_updated_at', ''),
  );
  const [quoteError, setQuoteError] = useState(() => getAppState(db, 'quote_error', ''));
  const [aiMessage, setAiMessage] = useState(() => {
    const status = getAiStatus(db);
    return status.configured ? 'Configured.' : status.reason;
  });
  const [busy, setBusy] = useState(false);
  const liveOffHours = !replayMode && !isTradingSessionOpen(db);

  async function switchSource(nextReplay: boolean) {
    setBusy(true);
    try {
      setReplayModeState(nextReplay);
      setAppState(db, 'replay_mode', String(nextReplay));
      const result = await refreshQuotes(db);
      setProvider(result.provider);
      setQuoteUpdatedAt(String(Date.now()));
      setQuoteError(result.fallbackError ?? '');
    } catch (error) {
      setQuoteError(error instanceof Error ? error.message : 'Quote refresh failed.');
    } finally {
      setBusy(false);
    }
  }

  async function refreshNow() {
    setBusy(true);
    try {
      const result = await refreshQuotes(db);
      setProvider(result.provider);
      setQuoteUpdatedAt(String(Date.now()));
      setQuoteError(result.fallbackError ?? '');
    } catch (error) {
      setQuoteError(error instanceof Error ? error.message : 'Quote refresh failed.');
    } finally {
      setBusy(false);
    }
  }

  async function saveAi() {
    setBusy(true);
    try {
      const current = getAiConfig(db);
      setAiConfig(db, {
        baseUrl,
        apiKey: apiKey.trim() || current.apiKey,
        model,
      });
      setApiKey('');
      const status = getAiStatus(db);
      setAiMessage(status.configured ? 'Saved.' : status.reason);
    } finally {
      setBusy(false);
    }
  }

  async function testAi() {
    setBusy(true);
    try {
      const result = await testAiConnection(db);
      setAiMessage(
        result.reachable
          ? `Connected. ${result.models.length} model(s) available.`
          : `Not reachable: ${result.error ?? 'unknown error'}`,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityLabel="Back">
          <Text style={styles.backText}>‹ Back</Text>
        </Pressable>
        <Text style={styles.crumb}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Price source</Text>
          <Text style={styles.body}>
            Replay is the default offline simulator. Live uses Yahoo&apos;s NSE spark
            feed and falls back to replay if it fails.
          </Text>
          <View style={styles.row}>
            <Pressable
              onPress={() => switchSource(true)}
              disabled={busy}
              style={[styles.choice, replayMode && styles.choiceSelected]}>
              <Text style={[styles.choiceText, replayMode && styles.choiceTextSelected]}>
                Replay
              </Text>
            </Pressable>
            <Pressable
              onPress={() => switchSource(false)}
              disabled={busy || liveOffHours}
              style={[
                styles.choice,
                !replayMode && styles.choiceSelected,
                liveOffHours && styles.choiceDisabled,
              ]}>
              <Text style={[styles.choiceText, !replayMode && styles.choiceTextSelected]}>
                Live NSE
              </Text>
            </Pressable>
          </View>
          {liveOffHours ? (
            <Text style={styles.meta}>
              Live quotes are available during 09:15 - 15:30 IST on trading days.
            </Text>
          ) : null}
          <Text style={styles.meta}>Active provider: {provider}</Text>
          <Text style={styles.meta}>
            Last update:{' '}
            {quoteUpdatedAt
              ? new Date(Number(quoteUpdatedAt)).toLocaleTimeString()
              : 'never'}
          </Text>
          {quoteError ? <Text style={styles.error}>{quoteError}</Text> : null}
          <Pressable onPress={refreshNow} disabled={busy} style={styles.button}>
            <Text style={styles.buttonText}>Refresh now</Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>AI provider</Text>
          <Text style={styles.body}>
            OpenAI-compatible endpoint. Leave the key blank to keep the stored
            key. Nothing is sent except your analyze requests.
          </Text>
          <Field label="Base URL">
            <TextInput
              value={baseUrl}
              onChangeText={setBaseUrl}
              placeholder="http://localhost:11434/v1"
              placeholderTextColor={Colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
            />
          </Field>
          <Field label="API key">
            <TextInput
              value={apiKey}
              onChangeText={setApiKey}
              placeholder={getAiStatus(db).maskedKey || 'not set'}
              placeholderTextColor={Colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
              style={styles.input}
            />
          </Field>
          <Field label="Model">
            <TextInput
              value={model}
              onChangeText={setModel}
              placeholder="llama3.1"
              placeholderTextColor={Colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
            />
          </Field>
          <Text style={styles.meta}>{aiMessage}</Text>
          <View style={styles.row}>
            <Pressable onPress={saveAi} disabled={busy} style={styles.button}>
              <Text style={styles.buttonText}>Save</Text>
            </Pressable>
            <Pressable onPress={testAi} disabled={busy} style={styles.buttonSecondary}>
              <Text style={styles.buttonSecondaryText}>Test connection</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.two,
  },
  backText: {
    color: Colors.accentText,
    fontSize: 15,
    fontWeight: '700',
  },
  crumb: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  content: {
    padding: Spacing.three,
    gap: Spacing.four,
    paddingBottom: Spacing.six,
  },
  card: {
    backgroundColor: Colors.backgroundElement,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 17,
    fontWeight: '800',
  },
  body: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
    flexWrap: 'wrap',
  },
  choice: {
    flex: 1,
    minWidth: 120,
    paddingVertical: Spacing.two,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    backgroundColor: Colors.backgroundSecondary,
    alignItems: 'center',
  },
  choiceSelected: {
    borderColor: Colors.accent,
    backgroundColor: Colors.accentSubtle,
  },
  choiceDisabled: {
    opacity: 0.45,
  },
  choiceText: {
    color: Colors.textSecondary,
    fontWeight: '700',
  },
  choiceTextSelected: {
    color: Colors.accentText,
  },
  meta: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  error: {
    color: Colors.lossText,
    fontSize: 12,
    lineHeight: 16,
  },
  button: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.md,
    backgroundColor: Colors.accentSubtle,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.accent,
  },
  buttonText: {
    color: Colors.accentText,
    fontWeight: '700',
  },
  buttonSecondary: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.md,
    backgroundColor: Colors.backgroundSecondary,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  buttonSecondaryText: {
    color: Colors.textSecondary,
    fontWeight: '700',
  },
  field: {
    gap: 4,
  },
  fieldLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  input: {
    color: Colors.text,
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 15,
  },
});

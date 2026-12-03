/**
 * Over-the-air updates (EAS Update).
 * The app checks for a new version each time it opens, and again when it comes back to the
 * foreground (at most every 30 minutes). A downloaded update would normally wait for the next
 * cold start; this shows a small "Restart" prompt instead. Restarting is the user's choice,
 * so a voice chat or recording is never cut off.
 */
import * as Updates from 'expo-updates';
import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Appear, Icon, T } from '@/components/kit';
import { useTheme } from '@/hooks/use-theme';

const CHECK_EVERY_MS = 30 * 60 * 1000;

export function UpdatePrompt() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { isUpdatePending } = Updates.useUpdates();
  const [hidden, setHidden] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const lastCheck = useRef(Date.now()); // the launch check already ran

  useEffect(() => {
    if (!Updates.isEnabled) return; // development and Expo Go
    const sub = AppState.addEventListener('change', async (state) => {
      if (state !== 'active' || Date.now() - lastCheck.current < CHECK_EVERY_MS) return;
      lastCheck.current = Date.now();
      try {
        const result = await Updates.checkForUpdateAsync();
        if (result.isAvailable) await Updates.fetchUpdateAsync();
      } catch {
        // Offline or the server is busy: try again next time.
      }
    });
    return () => sub.remove();
  }, []);

  if (!Updates.isEnabled || !isUpdatePending || hidden) return null;

  const restart = async () => {
    setRestarting(true);
    try {
      await Updates.reloadAsync();
    } catch {
      setRestarting(false);
    }
  };

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { top: insets.top + 8 }]}>
      <Appear>
        <View
          style={[
            styles.card,
            { backgroundColor: theme.backgroundElement, borderColor: theme.accent, boxShadow: `0 6px 20px ${theme.shadow}` },
          ]}>
          <View style={[styles.icon, { backgroundColor: theme.accentSoft }]}>
            <Icon name="sparkles" size={16} color={theme.accentText} />
          </View>
          <View style={styles.text}>
            <T variant="smallStrong">New version ready</T>
            <T variant="caption" color="textSecondary">
              Restart to get the latest fixes
            </T>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Restart the app to update"
            disabled={restarting}
            onPress={restart}
            style={({ pressed }) => [styles.restart, { backgroundColor: theme.accent, opacity: pressed || restarting ? 0.7 : 1 }]}>
            <T variant="smallStrong" style={{ color: theme.onAccent }}>
              {restarting ? 'Restarting...' : 'Restart'}
            </T>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Later" hitSlop={10} onPress={() => setHidden(true)}>
            <Icon name="close" size={18} color={theme.textSecondary} />
          </Pressable>
        </View>
      </Appear>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, right: 12, zIndex: 100 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, paddingLeft: 12, borderRadius: 18, borderWidth: 1.5 },
  icon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1 },
  restart: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999 },
});

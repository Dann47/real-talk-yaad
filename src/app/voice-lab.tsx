/**
 * Voice lab (admins only): hear the same Patois lines in candidate voices and pick the AI's voice for everyone.
 * Designed voices change a little on every take, so the take you choose is saved as a fixed voice.
 */
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Appear, Button, Card, Header, Icon, IconTile, Notice, Screen, SectionHeader, T, inputText } from '@/components/kit';
import { useTheme } from '@/hooks/use-theme';
import { chooseVoice, loadLab, previewVoice, voiceOff, type LabCandidate } from '@/lib/tts';

const LINES = [
  'Wah gwaan! Mi deh yah, ready fi reason wid yuh.',
  'Yuh eat breakfast yet? Mi just done cook some ackee an saltfish.',
  'Di sun hot today, eeh? Mek wi find likkle shade.',
  'A weh yuh did go last night? Mi neva see yuh a di session.',
  'Nuh worry yuhself, everyting irie. Wi a go sort it out.',
];

type Take = { url: string; path: string; line: string };

export default function VoiceLabScreen() {
  const theme = useTheme();
  const player = useAudioPlayer();
  const status = useAudioPlayerStatus(player);
  const [candidates, setCandidates] = useState<LabCandidate[] | null>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const [line, setLine] = useState(LINES[0]);
  const [takes, setTakes] = useState<Record<string, Take>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    loadLab()
      .then((lab) => {
        setCandidates(lab.candidates);
        setCurrent(lab.current);
      })
      .catch((e) => {
        setError((e as Error).message);
        setCandidates([]);
      });
  }, []);

  useEffect(() => {
    if (status.didJustFinish) setPlaying(null);
  }, [status.didJustFinish]);

  const play = (key: string, url: string) => {
    if (playing === key && status.playing) {
      player.pause();
      setPlaying(null);
      return;
    }
    player.replace({ uri: url });
    player.play();
    setPlaying(key);
  };

  const makeTake = async (candidate: LabCandidate) => {
    setBusy(candidate.key);
    setError(null);
    try {
      const result = await previewVoice(candidate.key, line);
      if (!result.url) throw new Error('No audio came back. Try again.');
      setTakes((t) => ({ ...t, [candidate.key]: { url: result.url!, path: result.path, line } }));
      play(candidate.key, result.url);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const use = async (candidate: LabCandidate) => {
    setBusy(`use-${candidate.key}`);
    setError(null);
    try {
      const result = await chooseVoice(candidate.key, takes[candidate.key]?.path);
      setCurrent(result.current);
      setNotice(`Voice chat now speaks as "${result.current}". New replies use it straight away.`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const off = async () => {
    setBusy('off');
    try {
      await voiceOff();
      setCurrent(null);
      setNotice('Voice chat is back on the phone voice.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Screen title="Voice lab" header={<Header title="Voice lab" subtitle="Admin: pick the AI's voice" />}>
      <Appear>
        <Card tone="hero" style={styles.current}>
          <T variant="overline" style={{ color: theme.onAccent, opacity: 0.85 }}>
            Voice chat speaks with
          </T>
          <T variant="title" style={{ color: theme.onAccent }}>
            {current ?? "The phone's built-in voice"}
          </T>
          {current ? (
            <Button label={busy === 'off' ? 'Switching...' : 'Go back to the phone voice'} variant="onAccent" compact disabled={!!busy} onPress={off} />
          ) : null}
        </Card>
      </Appear>

      {error ? <Notice tone="error" text={error} /> : null}
      {notice ? <Notice tone="success" text={notice} /> : null}

      <SectionHeader title="Line to test" />
      <View style={styles.lines}>
        {LINES.map((l) => (
          <Pressable
            key={l}
            accessibilityRole="radio"
            accessibilityState={{ selected: l === line }}
            onPress={() => setLine(l)}
            style={[styles.line, { backgroundColor: l === line ? theme.accentSoft : theme.backgroundElement, borderColor: l === line ? theme.accent : theme.backgroundSelected }]}>
            <T variant="small">{l}</T>
          </Pressable>
        ))}
        <TextInput
          value={line}
          onChangeText={setLine}
          multiline
          maxLength={300}
          accessibilityLabel="Your own line to test"
          placeholder="Or type your own Patois line"
          placeholderTextColor={theme.textSecondary}
          style={[
            styles.input,
            inputText,
            { color: theme.text, backgroundColor: theme.background, borderColor: theme.backgroundSelected },
            Platform.OS === 'web' && ({ outlineWidth: 0 } as object),
          ]}
        />
      </View>

      <SectionHeader title="Voices" />
      {!candidates ? (
        <ActivityIndicator color={theme.accentText} />
      ) : (
        candidates.map((c) => {
          const take = takes[c.key];
          return (
            <Card key={c.key} style={styles.voice}>
              <View style={styles.voiceTop}>
                <IconTile icon={c.designed ? 'sparkles' : 'speaker'} size={36} tone={c.designed ? 'reward' : 'accent'} />
                <View style={styles.flex}>
                  <T variant="bodyStrong">{c.label}</T>
                  <T variant="caption" color="textSecondary">
                    {c.designed ? 'Described in words. Every take is a little different.' : 'A fixed preset voice.'}
                  </T>
                </View>
              </View>
              <View style={styles.row}>
                <Button
                  label={busy === c.key ? 'Making...' : take ? 'New take' : 'Hear it'}
                  icon={take ? 'undo' : 'play'}
                  variant="secondary"
                  compact
                  disabled={!!busy || !line.trim()}
                  onPress={() => makeTake(c)}
                  style={styles.flex}
                />
                {take ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={playing === c.key && status.playing ? 'Stop' : 'Play again'}
                    onPress={() => play(c.key, take.url)}
                    style={[styles.playButton, { backgroundColor: theme.accent }]}>
                    <Icon name={playing === c.key && status.playing ? 'stop' : 'play'} size={16} color={theme.onAccent} />
                  </Pressable>
                ) : null}
              </View>
              {take || !c.designed ? (
                <Button
                  label={busy === `use-${c.key}` ? 'Saving...' : c.designed ? 'Use this take for everyone' : 'Use this voice for everyone'}
                  icon="check"
                  compact
                  disabled={!!busy || (c.designed && !take)}
                  onPress={() => use(c)}
                />
              ) : null}
            </Card>
          );
        })
      )}

      <T variant="caption" color="textSecondary">
        All voices here are synthetic (no real person). Each spoken reply is made once and saved, so replays are free. If the AI
        voice is ever slow or down, Voice chat falls back to the phone voice.
      </T>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  current: { gap: 8, padding: 20 },
  lines: { gap: 8 },
  line: { padding: 12, borderRadius: 14, borderWidth: 1.5 },
  input: { minHeight: 60, borderWidth: 1.5, borderRadius: 14, padding: 12, textAlignVertical: 'top' },
  voice: { gap: 12 },
  voiceTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  playButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});

/** The AI's natural voice (made on the server with Qwen3-TTS), and the admin Voice lab. */
import { call } from '@/lib/chat';

/** How long to wait for the AI voice before falling back to the phone's voice. */
const SPEAK_TIMEOUT_MS = 12_000;

/** A link to the AI reply as speech, or null (voice off, busy, or too slow: use the phone voice instead). */
export async function aiVoiceUrl(messageId: number): Promise<string | null> {
  try {
    const result = await Promise.race([
      call<{ url: string | null }>({ action: 'speak', messageId }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), SPEAK_TIMEOUT_MS)),
    ]);
    return result?.url ?? null;
  } catch {
    return null;
  }
}

export type LabCandidate = { key: string; label: string; designed: boolean };

export function loadLab() {
  return call<{ candidates: LabCandidate[]; current: string | null }>({ action: 'tts_lab' });
}

export function previewVoice(key: string, text: string) {
  return call<{ url: string | null; path: string }>({ action: 'tts_preview', key, text });
}

export function chooseVoice(key: string, path?: string) {
  return call<{ current: string | null }>({ action: 'tts_choose', key, path });
}

export function voiceOff() {
  return call<{ current: string | null }>({ action: 'tts_choose', off: true });
}

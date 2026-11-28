import { TtsVoiceName, VoicePerspective } from '../types/museum';

const ttsCache = new Map<string, string>();

export function base64ToBlobUrl(base64: string, mimeType = 'audio/wav'): string {
  const byteChars = atob(base64);
  const byteNumbers = new Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i += 1) {
    byteNumbers[i] = byteChars.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  const blob = new Blob([byteArray], { type: mimeType });
  return URL.createObjectURL(blob);
}

export async function synthesizeTtsAudio(
  text: string,
  voiceName: TtsVoiceName,
  style: string,
): Promise<string> {
  const key = `${voiceName}::${style}::${text}`;
  const cached = ttsCache.get(key);
  if (cached) {
    return cached;
  }

  const res = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, voiceName, style }),
  });

  const data = (await res.json()) as { audioBase64?: string; mimeType?: string; error?: string };
  if (!res.ok || !data.audioBase64) {
    throw new Error(data.error || 'AI 음성 생성에 실패했습니다.');
  }

  const objectUrl = base64ToBlobUrl(data.audioBase64, data.mimeType || 'audio/wav');
  ttsCache.set(key, objectUrl);
  return objectUrl;
}

export async function draftDocentScript(params: {
  artifactName: string;
  era: string;
  periodLabel: string;
  perspective: VoicePerspective;
  keywords?: string;
  currentScript?: string;
}): Promise<string> {
  const res = await fetch('/api/draft-script', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = (await res.json()) as { script?: string; error?: string };
  if (!res.ok || !data.script) {
    throw new Error(data.error || '해설 대본 작성에 실패했습니다.');
  }
  return data.script;
}

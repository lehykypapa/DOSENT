import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY가 설정되지 않았습니다.');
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

const ALLOWED_VOICES = new Set(['Kore', 'Puck', 'Zephyr', 'Charon', 'Fenrir']);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/tts', async (req, res) => {
    try {
      const { text, voiceName, style } = req.body as {
        text?: string;
        voiceName?: string;
        style?: string;
      };

      const cleanText = typeof text === 'string' ? text.trim() : '';
      if (!cleanText || cleanText.length > 1200) {
        res.status(400).json({ error: '해설 문장은 1자 이상 1200자 이하로 입력해 주세요.' });
        return;
      }

      const selectedVoice = voiceName && ALLOWED_VOICES.has(voiceName) ? voiceName : 'Kore';
      const cleanStyle = typeof style === 'string' && style.trim()
        ? style.trim().slice(0, 120)
        : 'Warm, clear Korean museum docent storytelling voice';

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleanText,
                speechMetadata: {
                  style: cleanStyle,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: selectedVoice,
              },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(502).json({ error: '음성 데이터를 생성하지 못했습니다. 다시 시도해 주세요.' });
        return;
      }

      res.json({
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
      });
    } catch (error) {
      console.error('TTS error:', error);
      const message = error instanceof Error ? error.message : '음성 생성 중 오류가 발생했습니다.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/draft-script', async (req, res) => {
    try {
      const { artifactName, era, periodLabel, perspective, keywords, currentScript } = req.body as {
        artifactName?: string;
        era?: string;
        periodLabel?: string;
        perspective?: 'artifact' | 'curator';
        keywords?: string;
        currentScript?: string;
      };

      if (!artifactName || !era) {
        res.status(400).json({ error: '유물 이름과 시대 정보가 필요합니다.' });
        return;
      }

      const isArtifactVoice = perspective !== 'curator';
      const instruction = isArtifactVoice
        ? [
            '당신은 한국사 교과서 속 유물이 되어 초등·중학생 관람객에게 직접 말을 거는 1인칭 도슨트 대본 작가입니다.',
            '유물 자신이 주인공이 되어 "안녕! 나는 ...야." 또는 "나는 ...에서 만들어진 ...야."처럼 친근하고 생생한 반말 또는 다정한 구어체로 3~5문장(180~280자 내외)을 작성하세요.',
            '역사적 사실(시대, 재료, 쓰임새, 특징)을 정확하고 쉽게 녹여내고, 관람객이 유물의 눈으로 당시 사람들의 삶을 상상할 수 있게 쓰세요.',
            '무대 지시문이나 괄호, 마크다운 기호(*, #) 없이 바로 소리 내어 읽을 수 있는 자연스러운 한국어 대본만 출력하세요.',
          ].join(' ')
        : [
            '당신은 어린이·청소년 박물관의 다정한 학생 큐레이터입니다.',
            '관람객에게 유물을 소개하는 존댓말 도슨트 해설을 3~5문장(180~280자 내외)으로 작성하세요.',
            '역사적 배경과 유물의 감상 포인트를 쉽고 생생하게 전달하세요.',
            '무대 지시문이나 마크다운 기호(*, #) 없이 바로 소리 내어 읽을 수 있는 한국어 해설 문장만 출력하세요.',
          ].join(' ');

      const promptParts = [
        `유물명: ${artifactName}`,
        `시대: ${era} (${periodLabel || ''})`,
        keywords ? `포함하고 싶은 키워드/메모: ${keywords}` : '',
        currentScript ? `기존 초안(다듬기 참고): ${currentScript}` : '',
      ].filter(Boolean).join('\n');

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: promptParts,
        config: {
          systemInstruction: instruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const script = (response.text ?? '').trim();
      if (!script) {
        res.status(502).json({ error: '해설 대본을 생성하지 못했습니다.' });
        return;
      }

      res.json({ script });
    } catch (error) {
      console.error('Draft script error:', error);
      const message = error instanceof Error ? error.message : '대본 생성 중 오류가 발생했습니다.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Museum AR Docent server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();

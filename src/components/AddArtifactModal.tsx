import { useRef, useState } from 'react';
import { ImagePlus, Loader2, Sparkles, Upload, Wand2, X } from 'lucide-react';
import { ERAS, TTS_VOICES } from '../data/artifacts';
import { draftDocentScript } from '../lib/audioService';
import { EraType, ExhibitData, TtsVoiceName, VoicePerspective } from '../types/museum';

interface AddArtifactModalProps {
  initialEra: EraType;
  nextOrder: number;
  onClose: () => void;
  onAddExhibit: (exhibit: ExhibitData) => void;
}

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 480;
        let width = img.width;
        let height = img.height;
        if (width > height && width > maxSide) {
          height = Math.round((height * maxSide) / width);
          width = maxSide;
        } else if (height >= width && height > maxSide) {
          width = Math.round((width * maxSide) / height);
          height = maxSide;
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('이미지 변환에 실패했습니다.'));
          return;
        }
        ctx.fillStyle = '#181512';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.74);
        if (dataUrl.length > 195000) {
          resolve(canvas.toDataURL('image/jpeg', 0.55));
        } else {
          resolve(dataUrl);
        }
      };
      img.onerror = () => reject(new Error('선택한 이미지 파일을 읽을 수 없습니다.'));
      img.src = typeof reader.result === 'string' ? reader.result : '';
    };
    reader.onerror = () => reject(new Error('파일을 불러오지 못했습니다.'));
    reader.readAsDataURL(file);
  });
}

function createPlaqueFallbackImage(name: string, era: EraType): string {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 480;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const grad = ctx.createRadialGradient(240, 200, 30, 240, 240, 300);
  grad.addColorStop(0, '#3D3126');
  grad.addColorStop(1, '#161310');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 480, 480);

  ctx.strokeStyle = 'rgba(214, 206, 190, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, 424, 424);

  ctx.fillStyle = '#C49A6C';
  ctx.font = '600 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(era, 240, 175);

  ctx.fillStyle = '#F7F4EE';
  ctx.font = 'bold 34px serif';
  ctx.fillText(name.slice(0, 14) || '새 유물', 240, 245);

  ctx.fillStyle = '#A8A29E';
  ctx.font = '16px sans-serif';
  ctx.fillText('학생 큐레이터 소장품', 240, 305);

  return canvas.toDataURL('image/jpeg', 0.8);
}

export function AddArtifactModal({
  initialEra,
  nextOrder,
  onClose,
  onAddExhibit,
}: AddArtifactModalProps) {
  const [era, setEra] = useState<EraType>(initialEra);
  const [name, setName] = useState('');
  const [periodLabel, setPeriodLabel] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [voicePerspective, setVoicePerspective] = useState<VoicePerspective>('artifact');
  const [script, setScript] = useState('');
  const [ttsVoice, setTtsVoice] = useState<TtsVoiceName>('Kore');

  const [isCompressing, setIsCompressing] = useState(false);
  const [isDrafting, setIsDrafting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setIsCompressing(true);
    try {
      const compressed = await compressImageToDataUrl(file);
      setImageUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : '이미지 처리 중 오류가 발생했습니다.');
    } finally {
      setIsCompressing(false);
    }
  };

  const handleGeneratePlaque = () => {
    const title = name.trim() || '우리 반 새 유물';
    setImageUrl(createPlaqueFallbackImage(title, era));
  };

  const handleAiScript = async () => {
    if (!name.trim()) {
      setError('먼저 유물 이름을 입력하면 AI가 해설 초안을 만들어 드립니다.');
      return;
    }
    setError(null);
    setIsDrafting(true);
    try {
      const generated = await draftDocentScript({
        artifactName: name.trim(),
        era,
        periodLabel: periodLabel.trim() || era,
        perspective: voicePerspective,
      });
      setScript(generated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI 대본 작성에 실패했습니다.');
    } finally {
      setIsDrafting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanName = name.trim();
    const cleanScript = script.trim();

    if (!cleanName) {
      setError('유물 이름을 입력해 주세요.');
      return;
    }
    if (!cleanScript) {
      setError('유물 해설 대본을 입력해 주세요.');
      return;
    }

    const finalImage = imageUrl || createPlaqueFallbackImage(cleanName, era);
    const id = `custom_${Date.now().toString(36)}`;

    const newExhibit: ExhibitData = {
      id,
      museumId: 'local-draft',
      ownerId: 'local',
      isPublished: false,
      artifactKey: id,
      era,
      name: cleanName.slice(0, 80),
      periodLabel: (periodLabel.trim() || `${era} 소장 유물`).slice(0, 60),
      imageUrl: finalImage,
      voicePerspective,
      script: cleanScript.slice(0, 1200),
      audioSource: 'tts',
      ttsVoice,
      ttsStyle: 'Warm, clear Korean museum docent voice',
      recordedAudioBase64: '',
      recordedMimeType: '',
      displayOrder: nextOrder,
    };

    onAddExhibit(newExhibit);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="새 유물 추가"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4"
    >
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl border border-[#E2DDD2] bg-[#F7F4EE] text-[#1C1917] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E2DDD2] bg-white px-5 py-4">
          <div>
            <p className="text-xs font-medium text-[#8C3B1A]">전시품 등록</p>
            <h2 className="font-serif text-lg sm:text-xl font-bold text-[#1C1917]">
              새 유물 추가하기
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#57534E] hover:bg-[#EFEAE0] hover:text-[#1C1917]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Era Selection */}
          <div>
            <p className="text-xs font-medium text-[#57534E]">전시할 시대 선택</p>
            <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-lg bg-[#EFEAE0] p-1">
              {ERAS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setEra(item)}
                  className={`min-h-[40px] rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    era === item
                      ? 'bg-white text-[#1C1917] shadow-sm font-semibold'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* Photo Upload */}
          <div>
            <p className="text-xs font-medium text-[#57534E]">유물 사진</p>
            <div className="mt-2 flex flex-col sm:flex-row items-center gap-4 rounded-xl border border-[#D6CEBE] bg-white p-4">
              <div className="h-28 w-28 shrink-0 overflow-hidden rounded-xl border border-[#E2DDD2] bg-[#181512] flex items-center justify-center">
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt="유물 미리보기"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImagePlus className="h-7 w-7 text-[#A8A29E]" />
                )}
              </div>

              <div className="flex-1 space-y-2 text-center sm:text-left">
                <p className="text-xs leading-relaxed text-[#57534E]">
                  직접 찍은 사진이나 교과서 유물 이미지를 올려 주세요. (자동 크기 최적화)
                </p>
                <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isCompressing}
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-[#1C1917] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#332E2A]"
                  >
                    {isCompressing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>사진 선택하기</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleGeneratePlaque}
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-xs font-medium text-[#57534E] hover:text-[#1C1917]"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#8C3B1A]" />
                    <span>기본 유물 액자 만들기</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Name & Period */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="add-artifact-name" className="block text-xs font-medium text-[#57534E]">
                유물 이름 *
              </label>
              <input
                id="add-artifact-name"
                type="text"
                required
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="예: 고인돌, 첨성대, 천마도"
                className="mt-1 w-full rounded-lg border border-[#D6CEBE] bg-white px-3 py-2.5 text-sm text-[#1C1917] focus:border-[#8C3B1A] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="add-artifact-period" className="block text-xs font-medium text-[#57534E]">
                시기 / 한 줄 분류
              </label>
              <input
                id="add-artifact-period"
                type="text"
                maxLength={60}
                value={periodLabel}
                onChange={(e) => setPeriodLabel(e.target.value)}
                placeholder={`예: ${era} · 기원전 5세기`}
                className="mt-1 w-full rounded-lg border border-[#D6CEBE] bg-white px-3 py-2.5 text-sm text-[#1C1917] focus:border-[#8C3B1A] focus:outline-none"
              />
            </div>
          </div>

          {/* Perspective + Script */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#57534E]">해설 말하기 시점 및 대본 *</p>
              <button
                type="button"
                onClick={handleAiScript}
                disabled={isDrafting}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#8C3B1A] hover:underline disabled:opacity-50"
              >
                {isDrafting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Wand2 className="h-3.5 w-3.5" />
                )}
                <span>AI 대본 자동 쓰기</span>
              </button>
            </div>

            <div className="mt-2 grid grid-cols-2 gap-1.5 rounded-lg bg-[#EFEAE0] p-1">
              <button
                type="button"
                onClick={() => setVoicePerspective('artifact')}
                className={`min-h-[38px] rounded-md px-2 text-xs font-medium ${
                  voicePerspective === 'artifact'
                    ? 'bg-white text-[#1C1917] shadow-sm font-semibold'
                    : 'text-[#57534E]'
                }`}
              >
                1인칭 유물 목소리
              </button>
              <button
                type="button"
                onClick={() => setVoicePerspective('curator')}
                className={`min-h-[38px] rounded-md px-2 text-xs font-medium ${
                  voicePerspective === 'curator'
                    ? 'bg-white text-[#1C1917] shadow-sm font-semibold'
                    : 'text-[#57534E]'
                }`}
              >
                큐레이터 해설
              </button>
            </div>

            <textarea
              rows={4}
              required
              maxLength={1200}
              value={script}
              onChange={(e) => setScript(e.target.value)}
              placeholder={
                voicePerspective === 'artifact'
                  ? '예: 안녕! 나는 신라 시대에 별을 관측하기 위해 세워진 첨성대야...'
                  : '예: 지금 보시는 유물은 신라 시대의 천문 관측대인 첨성대입니다...'
              }
              className="mt-2 w-full rounded-xl border border-[#D6CEBE] bg-white p-3 text-sm leading-relaxed text-[#1C1917] focus:border-[#8C3B1A] focus:outline-none"
            />
          </div>

          {/* Default AI Voice */}
          <div>
            <label htmlFor="add-artifact-voice" className="block text-xs font-medium text-[#57534E]">
              기본 AI 목소리 (추가 후 스튜디오에서 직접 녹음으로 바꿀 수 있어요)
            </label>
            <select
              id="add-artifact-voice"
              value={ttsVoice}
              onChange={(e) => setTtsVoice(e.target.value as TtsVoiceName)}
              className="mt-1 w-full rounded-lg border border-[#D6CEBE] bg-white px-3 py-2.5 text-sm text-[#1C1917] focus:border-[#8C3B1A] focus:outline-none"
            >
              {TTS_VOICES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label} — {v.description}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-[#D6CEBE] bg-white px-4 py-2 text-sm font-medium text-[#57534E] hover:text-[#1C1917]"
            >
              취소
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-[#8C3B1A] px-5 py-2 text-sm font-semibold text-white hover:bg-[#732F14]"
            >
              전시관에 유물 추가
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

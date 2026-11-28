import { useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Mic,
  Play,
  Plus,
  RotateCcw,
  Square,
  Trash2,
  UploadCloud,
  Volume2,
  Wand2,
} from 'lucide-react';
import { ERAS, getArtifactTemplate, TTS_VOICES } from '../data/artifacts';
import {
  base64ToBlobUrl,
  draftDocentScript,
  synthesizeTtsAudio,
} from '../lib/audioService';
import { EraType, ExhibitData, MuseumData, TtsVoiceName, VoicePerspective } from '../types/museum';

interface StudioViewProps {
  museum: MuseumData;
  exhibits: ExhibitData[];
  currentUser: User | null;
  publishedMuseumId: string | null;
  isPublishing: boolean;
  publishError: string | null;
  onUpdateMuseum: (patch: Partial<MuseumData>) => void;
  onUpdateExhibit: (exhibitId: string, patch: Partial<ExhibitData>) => void;
  onOpenAddArtifact: (era: EraType) => void;
  onDeleteExhibit: (exhibitId: string) => void;
  onResetDefaults: () => void;
  onPreviewAR: (index: number) => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onPublish: () => Promise<void>;
  onOpenPublishedMuseum: (museumId: string) => void;
}

const MAX_RECORD_SECONDS = 45;

export function StudioView({
  museum,
  exhibits,
  currentUser,
  publishedMuseumId,
  isPublishing,
  publishError,
  onUpdateMuseum,
  onUpdateExhibit,
  onOpenAddArtifact,
  onDeleteExhibit,
  onResetDefaults,
  onPreviewAR,
  onSignIn,
  onSignOut,
  onPublish,
  onOpenPublishedMuseum,
}: StudioViewProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [aiKeywords, setAiKeywords] = useState('');
  const [isDraftingScript, setIsDraftingScript] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);

  const [isPreviewingTts, setIsPreviewingTts] = useState(false);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordError, setRecordError] = useState<string | null>(null);
  const [copiedShareLink, setCopiedShareLink] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const currentExhibit = exhibits[selectedIndex] || exhibits[0];
  const template = getArtifactTemplate(currentExhibit.artifactKey);

  const stopRecordingTracks = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopRecordingTracks();
      if (ttsAudioRef.current) {
        ttsAudioRef.current.pause();
      }
    };
  }, []);

  const handlePerspectiveChange = (perspective: VoicePerspective) => {
    const patch: Partial<ExhibitData> = { voicePerspective: perspective };
    if (template) {
      const isCurrentlyDefault =
        currentExhibit.script === template.defaultArtifactScript ||
        currentExhibit.script === template.defaultCuratorScript;
      if (isCurrentlyDefault) {
        patch.script =
          perspective === 'artifact'
            ? template.defaultArtifactScript
            : template.defaultCuratorScript;
      }
    }
    onUpdateExhibit(currentExhibit.id, patch);
  };

  const handleDraftWithAI = async () => {
    setDraftError(null);
    setIsDraftingScript(true);
    try {
      const script = await draftDocentScript({
        artifactName: currentExhibit.name,
        era: currentExhibit.era,
        periodLabel: currentExhibit.periodLabel,
        perspective: currentExhibit.voicePerspective,
        keywords: aiKeywords.trim(),
        currentScript: currentExhibit.script,
      });
      onUpdateExhibit(currentExhibit.id, { script });
    } catch (err) {
      setDraftError(err instanceof Error ? err.message : 'AI 대본 작성 중 오류가 발생했습니다.');
    } finally {
      setIsDraftingScript(false);
    }
  };

  const handlePreviewTts = async () => {
    setTtsError(null);
    setIsPreviewingTts(true);
    try {
      const url = await synthesizeTtsAudio(
        currentExhibit.script,
        currentExhibit.ttsVoice,
        currentExhibit.ttsStyle,
      );
      if (!ttsAudioRef.current) {
        ttsAudioRef.current = new Audio();
      }
      ttsAudioRef.current.src = url;
      await ttsAudioRef.current.play();
    } catch (err) {
      setTtsError(err instanceof Error ? err.message : 'AI 음성 미리듣기에 실패했습니다.');
    } finally {
      setIsPreviewingTts(false);
    }
  };

  const startRecording = async () => {
    setRecordError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setRecordError('이 브라우저에서는 마이크 녹음을 지원하지 않습니다. AI 음성을 사용해 보세요.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';

      const options: MediaRecorderOptions = mimeType
        ? { mimeType, audioBitsPerSecond: 24000 }
        : { audioBitsPerSecond: 24000 };

      const recorder = new MediaRecorder(stream, options);
      recorderRef.current = recorder;
      chunksRef.current = [];
      setRecordSeconds(0);

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        stopRecordingTracks();
        setIsRecording(false);

        const finalMime = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: finalMime });
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = typeof reader.result === 'string' ? reader.result : '';
          const base64 = result.includes(',') ? result.split(',')[1] : '';
          if (base64.length > 340000) {
            setRecordError(
              '녹음 파일 용량이 커서 저장할 수 없습니다. 35초 이내로 조금 더 짧게 녹음해 주세요.',
            );
            return;
          }
          onUpdateExhibit(currentExhibit.id, {
            audioSource: 'recording',
            recordedAudioBase64: base64,
            recordedMimeType: finalMime,
          });
        };
        reader.readAsDataURL(blob);
      };

      recorder.start(250);
      setIsRecording(true);

      timerRef.current = window.setInterval(() => {
        setRecordSeconds((prev) => {
          if (prev + 1 >= MAX_RECORD_SECONDS) {
            recorder.stop();
            return MAX_RECORD_SECONDS;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      stopRecordingTracks();
      setRecordError('마이크 사용 권한이 필요합니다. 브라우저 설정에서 마이크를 허용해 주세요.');
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const recordedPreviewUrl =
    currentExhibit.recordedAudioBase64
      ? base64ToBlobUrl(
          currentExhibit.recordedAudioBase64,
          currentExhibit.recordedMimeType || 'audio/webm',
        )
      : null;

  const shareUrl = publishedMuseumId
    ? `${window.location.origin}/?museum=${encodeURIComponent(publishedMuseumId)}`
    : null;

  const handleCopyShareUrl = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShareLink(true);
      setTimeout(() => setCopiedShareLink(false), 2200);
    } catch {
      setCopiedShareLink(false);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 pt-8 pb-24 sm:px-6 lg:px-8 lg:pb-16">
      <div className="flex flex-col gap-4 border-b border-[#E2DDD2] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#8C3B1A]">도슨트 제작 스튜디오</p>
          <h1 className="mt-1 font-serif text-2xl sm:text-3xl font-bold text-[#1C1917]">
            나만의 AR 유물 도슨트 만들기
          </h1>
          <p className="mt-1.5 text-sm text-[#57534E]">
            유물의 1인칭 목소리나 큐레이터 해설을 적고, 직접 녹음하거나 AI 음성으로 완성해 보세요.
          </p>
        </div>

        <button
          type="button"
          onClick={onResetDefaults}
          className="min-h-[40px] self-start sm:self-auto inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBE] bg-white px-3.5 py-2 text-xs font-medium text-[#57534E] hover:text-[#1C1917] whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>기본 전시관으로 초기화</span>
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Rail: Museum Info + Artifact Selector */}
        <div className="space-y-6 lg:col-span-4">
          <section className="rounded-2xl border border-[#E2DDD2] bg-white p-5">
            <h2 className="font-serif text-lg font-bold text-[#1C1917]">박물관 기본 정보</h2>
            <div className="mt-4 space-y-3.5">
              <div>
                <label htmlFor="museum-title" className="block text-xs font-medium text-[#57534E]">
                  박물관 이름
                </label>
                <input
                  id="museum-title"
                  type="text"
                  maxLength={80}
                  value={museum.title}
                  onChange={(e) => onUpdateMuseum({ title: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#8C3B1A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="curator-name"
                    className="block text-xs font-medium text-[#57534E]"
                  >
                    큐레이터 이름
                  </label>
                  <input
                    id="curator-name"
                    type="text"
                    maxLength={60}
                    value={museum.curatorName}
                    onChange={(e) => onUpdateMuseum({ curatorName: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#8C3B1A] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="school-grade"
                    className="block text-xs font-medium text-[#57534E]"
                  >
                    학년 / 모둠
                  </label>
                  <input
                    id="school-grade"
                    type="text"
                    maxLength={40}
                    value={museum.schoolGrade}
                    onChange={(e) => onUpdateMuseum({ schoolGrade: e.target.value })}
                    placeholder="예: 5학년 2반"
                    className="mt-1 w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#8C3B1A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="museum-subtitle"
                  className="block text-xs font-medium text-[#57534E]"
                >
                  전시 인사말
                </label>
                <textarea
                  id="museum-subtitle"
                  rows={2}
                  maxLength={180}
                  value={museum.subtitle}
                  onChange={(e) => onUpdateMuseum({ subtitle: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#8C3B1A] focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Era-Grouped Artifact List with + Add Button */}
          <section className="rounded-2xl border border-[#E2DDD2] bg-white p-4">
            <div className="flex items-center justify-between px-1 pb-3 border-b border-[#EFEAE0]">
              <h2 className="font-serif text-base font-bold text-[#1C1917]">
                시대별 유물 관리 ({exhibits.length}점)
              </h2>
              <span className="text-xs text-[#78716C]">+ 눌러 추가</span>
            </div>

            <div className="mt-3 space-y-4">
              {ERAS.map((era) => {
                const eraItems = exhibits
                  .map((ex, idx) => ({ ex, idx }))
                  .filter(({ ex }) => ex.era === era);

                return (
                  <div key={era} className="space-y-1.5">
                    <div className="flex items-center justify-between px-1">
                      <h3 className="text-xs font-semibold text-[#57534E]">
                        {era} ({eraItems.length})
                      </h3>
                      <button
                        type="button"
                        onClick={() => onOpenAddArtifact(era)}
                        aria-label={`${era} 유물 추가`}
                        className="min-h-[32px] inline-flex items-center gap-1 rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-2 py-1 text-[11px] font-semibold text-[#8C3B1A] hover:bg-[#EFEAE0]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>추가</span>
                      </button>
                    </div>

                    {eraItems.length === 0 ? (
                      <p className="px-2 py-2 text-xs text-[#A8A29E]">
                        이 시대에 등록된 유물이 없습니다.
                      </p>
                    ) : (
                      <div className="space-y-1">
                        {eraItems.map(({ ex, idx }) => {
                          const active = idx === selectedIndex;
                          return (
                            <button
                              key={ex.id}
                              type="button"
                              onClick={() => setSelectedIndex(idx)}
                              className={`min-h-[54px] w-full flex items-center gap-3 px-2.5 py-2 text-left rounded-xl transition-colors ${
                                active ? 'bg-[#EFEAE0]' : 'hover:bg-[#F7F4EE]'
                              }`}
                            >
                              <img
                                src={ex.imageUrl}
                                alt={ex.name}
                                referrerPolicy="no-referrer"
                                className="h-10 w-10 shrink-0 rounded-lg object-cover bg-[#181512]"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-[11px] text-[#78716C] truncate">
                                  {ex.audioSource === 'recording'
                                    ? '직접 녹음'
                                    : `AI (${ex.ttsVoice})`}
                                </p>
                                <p className="truncate text-sm font-semibold text-[#1C1917]">
                                  {ex.name}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Workbench: Selected Artifact Script & Voice Studio */}
        <div className="space-y-6 lg:col-span-8">
          <section className="rounded-2xl border border-[#E2DDD2] bg-white p-5 sm:p-6">
            <div className="flex flex-col gap-4 border-b border-[#EFEAE0] pb-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <img
                  src={currentExhibit.imageUrl}
                  alt={currentExhibit.name}
                  referrerPolicy="no-referrer"
                  className="h-16 w-16 rounded-xl object-cover bg-[#181512] shrink-0"
                />
                <div>
                  <p className="text-xs text-[#57534E]">
                    {currentExhibit.era} · {currentExhibit.periodLabel}
                  </p>
                  <h2 className="mt-0.5 font-serif text-xl font-bold text-[#1C1917]">
                    {currentExhibit.name}
                  </h2>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onPreviewAR(selectedIndex)}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-4 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#EFEAE0] whitespace-nowrap"
                >
                  <Play className="h-4 w-4 text-[#8C3B1A]" />
                  <span>AR 화면 미리보기</span>
                </button>

                {exhibits.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteExhibit(currentExhibit.id);
                      setSelectedIndex(0);
                    }}
                    aria-label="선택한 유물 삭제"
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-[#D6CEBE] bg-white px-3 py-2 text-xs text-[#57534E] hover:border-red-300 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Editable Name & Period Label */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="edit-exhibit-name" className="block text-xs font-medium text-[#57534E]">
                  유물 이름
                </label>
                <input
                  id="edit-exhibit-name"
                  type="text"
                  maxLength={80}
                  value={currentExhibit.name}
                  onChange={(e) =>
                    onUpdateExhibit(currentExhibit.id, { name: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#8C3B1A] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="edit-exhibit-period" className="block text-xs font-medium text-[#57534E]">
                  시대·연대 설명
                </label>
                <input
                  id="edit-exhibit-period"
                  type="text"
                  maxLength={60}
                  value={currentExhibit.periodLabel}
                  onChange={(e) =>
                    onUpdateExhibit(currentExhibit.id, { periodLabel: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#8C3B1A] focus:outline-none"
                />
              </div>
            </div>

            {/* Voice Perspective Toggle */}
            <div className="mt-5">
              <p className="text-xs font-medium text-[#57534E]">말하기 시점 선택</p>
              <div className="mt-2 grid grid-cols-2 gap-2 rounded-lg bg-[#EFEAE0] p-1">
                <button
                  type="button"
                  onClick={() => handlePerspectiveChange('artifact')}
                  className={`min-h-[40px] rounded-md px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors ${
                    currentExhibit.voicePerspective === 'artifact'
                      ? 'bg-white text-[#1C1917] shadow-sm font-semibold'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  1인칭 유물 목소리 (“나는 ...야”)
                </button>
                <button
                  type="button"
                  onClick={() => handlePerspectiveChange('curator')}
                  className={`min-h-[40px] rounded-md px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors ${
                    currentExhibit.voicePerspective === 'curator'
                      ? 'bg-white text-[#1C1917] shadow-sm font-semibold'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  큐레이터 해설 (“소개합니다”)
                </button>
              </div>
            </div>

            {/* Docent Script Editor + AI Helper */}
            <div className="mt-5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="exhibit-script"
                  className="text-xs font-medium text-[#57534E]"
                >
                  도슨트 해설 대본
                </label>
                <span className="font-mono text-xs text-[#78716C] tabular-nums">
                  {currentExhibit.script.length} / 1200자
                </span>
              </div>

              <textarea
                id="exhibit-script"
                rows={4}
                maxLength={1200}
                value={currentExhibit.script}
                onChange={(e) =>
                  onUpdateExhibit(currentExhibit.id, { script: e.target.value })
                }
                className="mt-1.5 w-full rounded-xl border border-[#D6CEBE] bg-[#FBF9F5] p-3.5 text-sm leading-relaxed text-[#1C1917] focus:border-[#8C3B1A] focus:outline-none"
              />

              {/* AI Script Assistant Row */}
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={aiKeywords}
                  onChange={(e) => setAiKeywords(e.target.value)}
                  placeholder="AI 대본 힌트 (예: 초등학생 눈높이, 빗살무늬의 과학적 원리 강조)"
                  className="flex-1 rounded-lg border border-[#D6CEBE] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#8C3B1A] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleDraftWithAI}
                  disabled={isDraftingScript}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg border border-[#8C3B1A]/30 bg-[#8C3B1A]/8 px-4 py-2 text-xs font-semibold text-[#8C3B1A] hover:bg-[#8C3B1A]/15 disabled:opacity-60 whitespace-nowrap"
                >
                  {isDraftingScript ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>대본 쓰는 중...</span>
                    </>
                  ) : (
                    <>
                      <Wand2 className="h-4 w-4" />
                      <span>AI로 대본 다듬기</span>
                    </>
                  )}
                </button>
              </div>
              {draftError && <p className="mt-2 text-xs text-red-700">{draftError}</p>}
            </div>

            {/* Voice Mode Switch: AI TTS vs Direct Recording */}
            <div className="mt-7 border-t border-[#EFEAE0] pt-6">
              <p className="text-xs font-medium text-[#57534E]">목소리 들려주기 방식</p>
              <div className="mt-2 grid grid-cols-2 gap-2 rounded-lg bg-[#EFEAE0] p-1">
                <button
                  type="button"
                  onClick={() => onUpdateExhibit(currentExhibit.id, { audioSource: 'tts' })}
                  className={`min-h-[42px] rounded-md px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors ${
                    currentExhibit.audioSource === 'tts'
                      ? 'bg-white text-[#1C1917] shadow-sm font-semibold'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  AI 텍스트-음성 (TTS)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateExhibit(currentExhibit.id, { audioSource: 'recording' })
                  }
                  className={`min-h-[42px] rounded-md px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors ${
                    currentExhibit.audioSource === 'recording'
                      ? 'bg-white text-[#1C1917] shadow-sm font-semibold'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  내 목소리 직접 녹음
                </button>
              </div>

              {currentExhibit.audioSource === 'tts' ? (
                <div className="mt-4 space-y-4">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {TTS_VOICES.map((voice) => {
                      const active = currentExhibit.ttsVoice === voice.id;
                      return (
                        <button
                          key={voice.id}
                          type="button"
                          onClick={() =>
                            onUpdateExhibit(currentExhibit.id, {
                              ttsVoice: voice.id as TtsVoiceName,
                            })
                          }
                          className={`min-h-[56px] rounded-xl border p-3 text-left transition-colors ${
                            active
                              ? 'border-[#8C3B1A] bg-[#8C3B1A]/6'
                              : 'border-[#E2DDD2] bg-[#FBF9F5] hover:border-[#C49A6C]'
                          }`}
                        >
                          <p className="text-xs font-semibold text-[#1C1917]">{voice.label}</p>
                          <p className="mt-0.5 text-[11px] text-[#57534E]">{voice.description}</p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                    <div className="flex-1">
                      <label
                        htmlFor="tts-style"
                        className="block text-xs font-medium text-[#57534E]"
                      >
                        AI 말투·분위기 지시 (선택)
                      </label>
                      <input
                        id="tts-style"
                        type="text"
                        maxLength={120}
                        value={currentExhibit.ttsStyle}
                        onChange={(e) =>
                          onUpdateExhibit(currentExhibit.id, { ttsStyle: e.target.value })
                        }
                        placeholder="예: Warm, curious ancient Korean treasure speaking clearly"
                        className="mt-1 w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-xs text-[#1C1917] focus:border-[#8C3B1A] focus:outline-none"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handlePreviewTts}
                      disabled={isPreviewingTts || !currentExhibit.script.trim()}
                      className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#1C1917] px-4 py-2 text-xs font-semibold text-white hover:bg-[#332E2A] disabled:opacity-50 whitespace-nowrap"
                    >
                      {isPreviewingTts ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>음성 합성 중...</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-4 w-4" />
                          <span>AI 음성 미리듣기</span>
                        </>
                      )}
                    </button>
                  </div>

                  {ttsError && <p className="text-xs text-red-700">{ttsError}</p>}
                </div>
              ) : (
                <div className="mt-4 rounded-xl border border-[#E2DDD2] bg-[#FBF9F5] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#1C1917]">
                        직접 목소리 녹음하기
                      </p>
                      <p className="text-xs text-[#57534E]">
                        위의 대본을 보면서 45초 이내로 유물 목소리를 연기해 보세요.
                      </p>
                    </div>
                    <span className="font-mono text-xs font-medium text-[#8C3B1A] tabular-nums">
                      00:{String(recordSeconds).padStart(2, '0')} / 00:{MAX_RECORD_SECONDS}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {!isRecording ? (
                      <button
                        type="button"
                        onClick={startRecording}
                        className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-[#8C3B1A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#732F14]"
                      >
                        <Mic className="h-4 w-4" />
                        <span>
                          {currentExhibit.recordedAudioBase64 ? '다시 녹음하기' : '녹음 시작'}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={stopRecording}
                        className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
                      >
                        <Square className="h-3.5 w-3.5 fill-current" />
                        <span>녹음 끝내기</span>
                      </button>
                    )}

                    {currentExhibit.recordedAudioBase64 && !isRecording && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateExhibit(currentExhibit.id, {
                            recordedAudioBase64: '',
                            recordedMimeType: '',
                            audioSource: 'tts',
                          })
                        }
                        className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBE] bg-white px-3 py-2 text-xs font-medium text-[#57534E] hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>녹음 지우기</span>
                      </button>
                    )}
                  </div>

                  {recordedPreviewUrl && (
                    <div className="pt-1">
                      <p className="mb-1 text-xs font-medium text-[#57534E]">녹음된 해설 미리듣기</p>
                      <audio controls src={recordedPreviewUrl} className="w-full h-10" />
                    </div>
                  )}

                  {recordError && <p className="text-xs text-red-700">{recordError}</p>}
                </div>
              )}
            </div>
          </section>

          {/* Publish & Share Card */}
          <section className="rounded-2xl border border-[#E2DDD2] bg-white p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-serif text-lg font-bold text-[#1C1917]">
                  박물관 퍼블리싱 및 친구에게 공유하기
                </h2>
                <p className="mt-1 text-xs text-[#57534E]">
                  {currentUser
                    ? `${currentUser.displayName || currentUser.email} 계정으로 연결됨 · 저장하면 누구나 링크로 유물을 구경할 수 있어요.`
                    : 'Google 계정으로 로그인하면 내 유물 박물관을 웹에 퍼블리싱하고 공유 링크를 만들 수 있어요.'}
                </p>
              </div>

              {currentUser ? (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="min-h-[40px] self-start sm:self-auto rounded-lg border border-[#D6CEBE] px-3 py-1.5 text-xs font-medium text-[#57534E] hover:text-[#1C1917] whitespace-nowrap"
                >
                  로그아웃
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="min-h-[44px] self-start sm:self-auto rounded-lg border border-[#1C1917] bg-white px-4 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#EFEAE0] whitespace-nowrap"
                >
                  Google 로그인
                </button>
              )}
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onPublish}
                disabled={isPublishing}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#8C3B1A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#732F14] disabled:opacity-60 whitespace-nowrap"
              >
                {isPublishing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>박물관 퍼블리싱 중...</span>
                  </>
                ) : (
                  <>
                    <UploadCloud className="h-4 w-4" />
                    <span>
                      {publishedMuseumId ? '변경 내용으로 다시 퍼블리싱' : '박물관 퍼블리싱하기'}
                    </span>
                  </>
                )}
              </button>

              {shareUrl && (
                <div className="flex flex-1 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyShareUrl}
                    className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#EFEAE0]"
                  >
                    {copiedShareLink ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-700" />
                        <span>링크 복사 완료</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 text-[#8C3B1A]" />
                        <span>공유 링크 복사</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => publishedMuseumId && onOpenPublishedMuseum(publishedMuseumId)}
                    className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBE] bg-white px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#EFEAE0]"
                  >
                    <ExternalLink className="h-4 w-4" />
                    <span>공개된 내 전시관 열기</span>
                  </button>
                </div>
              )}
            </div>

            {shareUrl && (
              <p className="mt-3 break-all rounded-lg border border-[#EFEAE0] bg-[#FBF9F5] px-3 py-2 font-mono text-xs text-[#57534E]">
                {shareUrl}
              </p>
            )}

            {publishError && (
              <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {publishError}
              </p>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

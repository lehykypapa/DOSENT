import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Camera,
  CameraOff,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Square,
  Volume2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { getArtifactTemplate } from '../data/artifacts';
import { base64ToBlobUrl, synthesizeTtsAudio } from '../lib/audioService';
import { ExhibitData } from '../types/museum';

interface ARStageModalProps {
  exhibits: ExhibitData[];
  initialIndex: number;
  curatorName: string;
  onClose: () => void;
}

export function ARStageModal({
  exhibits,
  initialIndex,
  curatorName,
  onClose,
}: ARStageModalProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [arCameraEnabled, setArCameraEnabled] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [activePanel, setActivePanel] = useState<'voice' | 'study'>('voice');
  const [zoomed, setZoomed] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [selectedQuizOption, setSelectedQuizOption] = useState<number | null>(null);
  const [imageError, setImageError] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const exhibit = exhibits[currentIndex] || exhibits[0];
  const template = getArtifactTemplate(exhibit.artifactKey);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
  };

  useEffect(() => {
    setSelectedQuizOption(null);
    setAudioError(null);
    setImageError(false);
    setZoomed(false);
    stopAudio();
  }, [currentIndex]);

  useEffect(() => {
    let cancelled = false;

    async function toggleCamera() {
      if (!arCameraEnabled) {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
        }
        return;
      }

      setCameraError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('이 브라우저에서는 카메라 AR 모드를 지원하지 않아 가상 전시실 모드로 표시됩니다.');
        setArCameraEnabled(false);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch {
        if (!cancelled) {
          setCameraError('카메라 접근 권한이 허용되지 않았습니다. 가상 박물관 AR 무대로 체험해 보세요.');
          setArCameraEnabled(false);
        }
      }
    }

    toggleCamera();
    return () => {
      cancelled = true;
    };
  }, [arCameraEnabled]);

  useEffect(() => {
    return () => {
      stopAudio();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const handleSpeak = async () => {
    if (isPlaying) {
      stopAudio();
      return;
    }

    setAudioError(null);
    setIsLoadingAudio(true);

    try {
      let audioUrl = '';
      if (exhibit.audioSource === 'recording' && exhibit.recordedAudioBase64) {
        audioUrl = base64ToBlobUrl(
          exhibit.recordedAudioBase64,
          exhibit.recordedMimeType || 'audio/webm',
        );
      } else {
        audioUrl = await synthesizeTtsAudio(
          exhibit.script,
          exhibit.ttsVoice,
          exhibit.ttsStyle || 'Warm Korean museum storyteller',
        );
      }

      if (!audioRef.current) {
        audioRef.current = new Audio();
      }
      const audio = audioRef.current;
      audio.src = audioUrl;
      audio.onended = () => setIsPlaying(false);
      audio.onerror = () => {
        setIsPlaying(false);
        setAudioError('음성을 재생하는 중 문제가 발생했습니다.');
      };
      await audio.play();
      setIsPlaying(true);
    } catch (error) {
      setAudioError(error instanceof Error ? error.message : '음성 재생에 실패했습니다.');
    } finally {
      setIsLoadingAudio(false);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      x: Math.max(-10, Math.min(10, -relY * 14)),
      y: Math.max(-10, Math.min(10, relX * 14)),
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${exhibit.name} AR 유물 도슨트`}
      className="fixed inset-0 z-50 flex flex-col bg-[#11100E] text-[#F7F4EE]"
    >
      {/* Top AR Control Bar */}
      <div className="relative z-20 flex items-center justify-between gap-3 border-b border-white/10 bg-[#11100E]/85 px-4 py-3 backdrop-blur-md sm:px-6">
        <div className="min-w-0">
          <p className="text-xs text-[#D6CEBE] truncate">
            {exhibit.era} · {exhibit.periodLabel}
          </p>
          <h2 className="font-serif text-base sm:text-lg font-bold text-white truncate">
            {exhibit.name}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setArCameraEnabled((prev) => !prev)}
            className={`min-h-[44px] inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              arCameraEnabled
                ? 'bg-[#8C3B1A] text-white'
                : 'border border-white/20 bg-white/10 text-[#F7F4EE] hover:bg-white/15'
            }`}
          >
            {arCameraEnabled ? <CameraOff className="h-4 w-4" /> : <Camera className="h-4 w-4" />}
            <span>{arCameraEnabled ? '카메라 끄기' : '카메라 AR'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="전시실로 돌아가기"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white hover:bg-white/20 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Main Responsive Split: AR Viewport + Docent Dialogue/Study */}
      <div className="relative flex-1 overflow-y-auto lg:overflow-hidden">
        <div className="mx-auto grid h-full max-w-7xl grid-cols-1 lg:grid-cols-12">
          {/* AR Spatial Stage */}
          <div
            onPointerMove={handlePointerMove}
            onPointerLeave={() => setTilt({ x: 0, y: 0 })}
            className="relative flex min-h-[340px] sm:min-h-[420px] lg:col-span-7 lg:h-full items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_42%,rgba(196,154,108,0.16),rgba(17,16,14,0.98)_70%)] p-6"
          >
            {arCameraEnabled && (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}

            {/* Subtle AR Spatial Calibration Frame */}
            <div className="pointer-events-none absolute inset-6 sm:inset-10">
              <div className="absolute top-0 left-0 h-6 w-6 border-t-2 border-l-2 border-[#D6CEBE]/45" />
              <div className="absolute top-0 right-0 h-6 w-6 border-t-2 border-r-2 border-[#D6CEBE]/45" />
              <div className="absolute bottom-0 left-0 h-6 w-6 border-b-2 border-l-2 border-[#D6CEBE]/45" />
              <div className="absolute bottom-0 right-0 h-6 w-6 border-b-2 border-r-2 border-[#D6CEBE]/45" />
            </div>

            {cameraError && (
              <div className="absolute top-4 left-4 right-4 z-20 mx-auto max-w-md rounded-lg border border-amber-300/30 bg-black/75 px-3.5 py-2 text-center text-xs text-amber-200">
                {cameraError}
              </div>
            )}

            {/* Floating Interactive Artifact */}
            <div
              onClick={handleSpeak}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleSpeak();
                }
              }}
              aria-label="유물을 눌러 도슨트 해설 듣기"
              style={{
                transform: `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) scale(${
                  zoomed ? 1.18 : 1
                })`,
              }}
              className="relative z-10 cursor-pointer transition-transform duration-200 ease-out focus-visible:outline-2 focus-visible:outline-[#D6CEBE]"
            >
              <div
                className={`relative mx-auto w-56 sm:w-72 lg:w-80 aspect-square overflow-hidden rounded-2xl border border-white/15 shadow-[0_28px_70px_rgba(0,0,0,0.75)] ${
                  isPlaying ? 'ring-2 ring-[#C49A6C]' : ''
                } animate-ar-float`}
              >
                {imageError ? (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-[#1E1B18] p-6 text-center">
                    <span className="font-serif text-lg font-bold text-[#D6CEBE]">{exhibit.name}</span>
                    <span className="mt-1 text-xs text-[#A8A29E]">{exhibit.era}</span>
                  </div>
                ) : (
                  <img
                    src={exhibit.imageUrl}
                    alt={exhibit.name}
                    referrerPolicy="no-referrer"
                    onError={() => setImageError(true)}
                    className="h-full w-full object-cover"
                  />
                )}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent p-3.5 text-center">
                  <p className="text-xs font-medium text-[#F7F4EE]">
                    {isPlaying ? '이야기 들려주는 중...' : '유물을 누르면 말을 건네요'}
                  </p>
                </div>
              </div>

              {/* Pedestal Halo */}
              <div className="mx-auto mt-4 h-3 w-44 rounded-full bg-[#C49A6C]/25 blur-md" />
            </div>

            {/* Bottom-right Zoom Inspection Toggle */}
            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              aria-label={zoomed ? '원래 크기로 보기' : '유물 확대해서 보기'}
              className="absolute bottom-4 right-4 z-20 min-h-[44px] min-w-[44px] flex items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-black/60 px-3 text-xs text-white backdrop-blur-md hover:bg-black/80"
            >
              {zoomed ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
              <span className="hidden sm:inline">{zoomed ? '축소' : '자세히 보기'}</span>
            </button>
          </div>

          {/* Right / Bottom Docent Voice & Textbook Card */}
          <div className="flex flex-col justify-between border-t border-white/10 bg-[#1A1815] p-5 sm:p-6 lg:col-span-5 lg:border-t-0 lg:border-l lg:overflow-y-auto">
            <div>
              {/* Segmented Switch: Docent Speech vs Study Quiz */}
              <div className="flex items-center gap-1 rounded-lg bg-white/5 p-1">
                <button
                  type="button"
                  onClick={() => setActivePanel('voice')}
                  className={`flex-1 min-h-[40px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    activePanel === 'voice'
                      ? 'bg-[#F7F4EE] text-[#1C1917]'
                      : 'text-[#D6CEBE] hover:text-white'
                  }`}
                >
                  도슨트 이야기
                </button>
                <button
                  type="button"
                  onClick={() => setActivePanel('study')}
                  className={`flex-1 min-h-[40px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    activePanel === 'study'
                      ? 'bg-[#F7F4EE] text-[#1C1917]'
                      : 'text-[#D6CEBE] hover:text-white'
                  }`}
                >
                  유물 탐구 · 퀴즈
                </button>
              </div>

              {activePanel === 'voice' ? (
                <div className="mt-5 space-y-5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#A8A29E]">
                    <span>
                      {exhibit.voicePerspective === 'artifact'
                        ? '1인칭 유물 시점'
                        : `${curatorName} 큐레이터 해설`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {exhibit.audioSource === 'recording'
                        ? '학생 직접 녹음'
                        : `AI 음성 (${exhibit.ttsVoice})`}
                    </span>
                    {template?.designation && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{template.designation}</span>
                      </>
                    )}
                  </div>

                  {/* Primary Dialogue Card */}
                  <div className="rounded-xl border border-white/10 bg-white/[0.04] p-5">
                    <p className="font-serif text-base sm:text-lg leading-relaxed text-[#F7F4EE]">
                      “{exhibit.script}”
                    </p>
                  </div>

                  {/* Audio Action Button */}
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={handleSpeak}
                      disabled={isLoadingAudio}
                      className="min-h-[48px] w-full flex items-center justify-center gap-2.5 rounded-xl bg-[#8C3B1A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#A04520] active:scale-[0.99] disabled:opacity-60 transition-all"
                    >
                      {isLoadingAudio ? (
                        <>
                          <Loader2 className="h-5 w-5 animate-spin" />
                          <span>유물 목소리 불러오는 중...</span>
                        </>
                      ) : isPlaying ? (
                        <>
                          <Square className="h-4 w-4 fill-current" />
                          <span>해설 멈추기</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-5 w-5" />
                          <span>유물 목소리 듣기</span>
                        </>
                      )}
                    </button>

                    {audioError && (
                      <p className="rounded-lg border border-red-400/30 bg-red-950/50 px-3 py-2 text-xs text-red-200">
                        {audioError}
                      </p>
                    )}
                  </div>

                  {template && (
                    <dl className="grid grid-cols-2 gap-4 border-t border-white/10 pt-4 text-xs">
                      <div>
                        <dt className="text-[#A8A29E]">제작·출토지</dt>
                        <dd className="mt-1 font-medium text-[#F7F4EE]">{template.discoverySite}</dd>
                      </div>
                      <div>
                        <dt className="text-[#A8A29E]">재료 및 특징</dt>
                        <dd className="mt-1 font-medium text-[#F7F4EE]">{template.material}</dd>
                      </div>
                    </dl>
                  )}
                </div>
              ) : (
                <div className="mt-5 space-y-5">
                  {template ? (
                    <>
                      <div>
                        <h3 className="flex items-center gap-2 text-sm font-semibold text-[#F7F4EE]">
                          <BookOpen className="h-4 w-4 text-[#C49A6C]" />
                          <span>교과서 핵심 포인트</span>
                        </h3>
                        <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#D6CEBE]">
                          {template.studyFacts.map((fact, idx) => (
                            <li key={idx} className="flex gap-2.5">
                              <span className="font-mono text-xs text-[#C49A6C] tabular-nums pt-0.5">
                                0{idx + 1}
                              </span>
                              <span>{fact}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="border-t border-white/10 pt-4">
                        <h4 className="text-xs font-semibold text-[#C49A6C]">확인 퀴즈</h4>
                        <p className="mt-1.5 text-sm font-medium text-white">
                          {template.quiz.question}
                        </p>
                        <div className="mt-3 space-y-2">
                          {template.quiz.options.map((opt, idx) => {
                            const isSelected = selectedQuizOption === idx;
                            const isCorrect = idx === template.quiz.correctIndex;
                            const showResult = selectedQuizOption !== null;
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => setSelectedQuizOption(idx)}
                                className={`min-h-[44px] w-full rounded-lg border px-3.5 py-2.5 text-left text-xs sm:text-sm transition-colors ${
                                  showResult && isCorrect
                                    ? 'border-emerald-500/70 bg-emerald-950/50 text-emerald-100'
                                    : showResult && isSelected && !isCorrect
                                      ? 'border-red-400/60 bg-red-950/40 text-red-100'
                                      : 'border-white/15 bg-white/5 text-[#E7E5E4] hover:bg-white/10'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {selectedQuizOption !== null && (
                          <div className="mt-3 flex items-start gap-2 rounded-lg border border-white/10 bg-white/5 p-3 text-xs leading-relaxed text-[#D6CEBE]">
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
                            <span>{template.quiz.explanation}</span>
                          </div>
                        )}
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-[#A8A29E]">탐구 정보가 없습니다.</p>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Prev/Next Exhibit Bar */}
            <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() =>
                  setCurrentIndex((prev) => (prev - 1 + exhibits.length) % exhibits.length)
                }
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium text-[#E7E5E4] hover:bg-white/10 whitespace-nowrap"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>이전 유물</span>
              </button>

              <span className="font-mono text-xs text-[#A8A29E] tabular-nums">
                {currentIndex + 1} / {exhibits.length}
              </span>

              <button
                type="button"
                onClick={() => setCurrentIndex((prev) => (prev + 1) % exhibits.length)}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium text-[#E7E5E4] hover:bg-white/10 whitespace-nowrap"
              >
                <span>다음 유물</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

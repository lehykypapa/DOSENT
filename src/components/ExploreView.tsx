import { useState } from 'react';
import { ArrowRight, Landmark, Loader2, RefreshCw } from 'lucide-react';
import { MuseumData } from '../types/museum';

interface ExploreViewProps {
  publishedMuseums: MuseumData[];
  isLoading: boolean;
  error: string | null;
  onRefresh: () => void;
  onOpenMuseum: (museumId: string) => void;
  onOpenLocalDraft: () => void;
}

export function ExploreView({
  publishedMuseums,
  isLoading,
  error,
  onRefresh,
  onOpenMuseum,
  onOpenLocalDraft,
}: ExploreViewProps) {
  const [linkInput, setLinkInput] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);

  const handleOpenByLink = (e: React.FormEvent) => {
    e.preventDefault();
    setLinkError(null);
    const trimmed = linkInput.trim();
    if (!trimmed) return;

    let extractedId = trimmed;
    try {
      if (trimmed.includes('http://') || trimmed.includes('https://') || trimmed.includes('?')) {
        const parsed = new URL(trimmed, window.location.origin);
        const param = parsed.searchParams.get('museum');
        if (param) {
          extractedId = param;
        }
      }
    } catch {
      // Fallback to raw ID
    }

    const cleanId = extractedId.replace(/[^a-zA-Z0-9_-]/g, '');
    if (!cleanId) {
      setLinkError('올바른 박물관 공유 링크나 박물관 ID를 입력해 주세요.');
      return;
    }
    onOpenMuseum(cleanId);
  };

  return (
    <main className="mx-auto max-w-7xl px-4 pt-8 pb-24 sm:px-6 lg:px-8 lg:pb-16">
      <section className="flex flex-col gap-4 border-b border-[#E2DDD2] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#8C3B1A]">공유 전시관 아카이브</p>
          <h1 className="mt-1 font-serif text-2xl sm:text-3xl font-bold text-[#1C1917]">
            친구들이 만든 AR 유물 박물관 구경하기
          </h1>
          <p className="mt-1.5 text-sm text-[#57534E]">
            우리 반 친구들이 직접 녹음하고 대본을 쓴 박물관에 들어가 유물의 목소리를 들어 보세요.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenLocalDraft}
            className="min-h-[40px] rounded-lg border border-[#D6CEBE] bg-white px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#EFEAE0] whitespace-nowrap"
          >
            내 전시관으로 돌아가기
          </button>
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-[#1C1917] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#332E2A] disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>새로고침</span>
          </button>
        </div>
      </section>

      {/* Open by Shared URL / ID */}
      <section className="mt-6 rounded-2xl border border-[#E2DDD2] bg-white p-5">
        <form onSubmit={handleOpenByLink} className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1">
            <label htmlFor="museum-link-input" className="block text-xs font-medium text-[#57534E]">
              친구가 보내준 공유 링크나 박물관 코드로 바로 열기
            </label>
            <input
              id="museum-link-input"
              type="text"
              value={linkInput}
              onChange={(e) => setLinkInput(e.target.value)}
              placeholder="예: https://.../?museum=museum_abc123 또는 museum_abc123"
              className="mt-1.5 w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#8C3B1A] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] sm:mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-[#8C3B1A] px-4 py-2 text-sm font-medium text-white hover:bg-[#732F14] whitespace-nowrap"
          >
            <span>입장하기</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
        {linkError && <p className="mt-2 text-xs text-red-700">{linkError}</p>}
      </section>

      {/* Published Museums Directory */}
      <section className="mt-8">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#E2DDD2] bg-white py-14 text-sm text-[#57534E]">
            <Loader2 className="h-4 w-4 animate-spin text-[#8C3B1A]" />
            <span>공개된 박물관을 불러오는 중입니다...</span>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
            {error}
          </div>
        ) : publishedMuseums.length === 0 ? (
          <div className="rounded-2xl border border-[#E2DDD2] bg-white p-12 text-center">
            <Landmark className="mx-auto h-8 w-8 text-[#A8A29E]" />
            <h2 className="mt-3 font-serif text-lg font-bold text-[#1C1917]">
              아직 공개된 친구 박물관이 없습니다
            </h2>
            <p className="mt-1 text-sm text-[#57534E]">
              도슨트 스튜디오에서 첫 번째 AR 유물 박물관을 퍼블리싱해 보세요!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {publishedMuseums.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onOpenMuseum(m.id)}
                className="group flex flex-col justify-between rounded-2xl border border-[#E2DDD2] bg-white p-5 text-left transition-colors hover:border-[#8C3B1A] focus-visible:outline-2 focus-visible:outline-[#8C3B1A]"
              >
                <div>
                  <p className="text-xs text-[#57534E]">
                    <span>{m.curatorName}</span>
                    {m.schoolGrade && (
                      <>
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        <span>{m.schoolGrade}</span>
                      </>
                    )}
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    <span className="tabular-nums">유물 {m.artifactCount}점</span>
                  </p>
                  <h2 className="mt-2 font-serif text-xl font-bold text-[#1C1917] group-hover:text-[#8C3B1A] transition-colors">
                    {m.title}
                  </h2>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#57534E]">
                    {m.subtitle}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#EFEAE0] pt-3 text-xs font-semibold text-[#8C3B1A]">
                  <span>AR 전시관 입장하기</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

import { useState } from 'react';
import { User } from 'firebase/auth';
import { Check, Copy, Edit3, MessageSquarePlus, Play, Share2 } from 'lucide-react';
import { ERAS, getArtifactTemplate } from '../data/artifacts';
import { EraType, ExhibitData, GuestbookNote, MuseumData } from '../types/museum';

interface GalleryViewProps {
  museum: MuseumData;
  exhibits: ExhibitData[];
  isPublishedView: boolean;
  isOwner: boolean;
  publishedMuseumId: string | null;
  guestbookNotes: GuestbookNote[];
  currentUser: User | null;
  onSelectExhibit: (index: number) => void;
  onOpenStudio: () => void;
  onSignInForGuestbook: () => Promise<void>;
  onSubmitGuestbook: (authorName: string, message: string, favoriteArtifactName: string) => Promise<void>;
}

export function GalleryView({
  museum,
  exhibits,
  isPublishedView,
  isOwner,
  publishedMuseumId,
  guestbookNotes,
  currentUser,
  onSelectExhibit,
  onOpenStudio,
  onSignInForGuestbook,
  onSubmitGuestbook,
}: GalleryViewProps) {
  const [selectedEra, setSelectedEra] = useState<'전체' | EraType>('전체');
  const [copiedLink, setCopiedLink] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [authorName, setAuthorName] = useState(currentUser?.displayName || '');
  const [guestMessage, setGuestMessage] = useState('');
  const [favoriteArtifact, setFavoriteArtifact] = useState(exhibits[0]?.name || '');
  const [submittingNote, setSubmittingNote] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);

  const filteredExhibits =
    selectedEra === '전체' ? exhibits : exhibits.filter((ex) => ex.era === selectedEra);

  const shareUrl = publishedMuseumId
    ? `${window.location.origin}/?museum=${encodeURIComponent(publishedMuseumId)}`
    : null;

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleGuestbookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestMessage.trim()) return;
    setNoteError(null);
    setSubmittingNote(true);
    try {
      await onSubmitGuestbook(
        authorName.trim() || currentUser?.displayName || '반가운 관람객',
        guestMessage.trim(),
        favoriteArtifact || exhibits[0]?.name || '',
      );
      setGuestMessage('');
    } catch (err) {
      setNoteError(err instanceof Error ? err.message : '방명록 등록에 실패했습니다.');
    } finally {
      setSubmittingNote(false);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 pt-8 pb-24 sm:px-6 lg:px-8 lg:pb-16">
      {/* Editorial Exhibition Hero Plaque */}
      <section className="border-b border-[#E2DDD2] pb-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-[#57534E]">
              <span>{museum.curatorName}</span>
              {museum.schoolGrade && (
                <>
                  <span aria-hidden="true" className="mx-2">·</span>
                  <span>{museum.schoolGrade}</span>
                </>
              )}
              <span aria-hidden="true" className="mx-2">·</span>
              <span className="tabular-nums">소장 유물 {exhibits.length}점</span>
              <span aria-hidden="true" className="mx-2">·</span>
              <span>{isPublishedView ? '퍼블리싱된 공개 전시관' : '나만의 초안 전시관'}</span>
            </p>

            <h1 className="mt-3 font-serif text-3xl sm:text-4xl lg:text-[2.75rem] font-bold leading-tight text-[#1C1917] [text-wrap:balance]">
              {museum.title}
            </h1>

            <p className="mt-3 text-base leading-relaxed text-[#57534E]">
              {museum.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {shareUrl && (
              <button
                type="button"
                onClick={handleCopyLink}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-lg border border-[#D6CEBE] bg-white px-4 py-2 text-sm font-medium text-[#1C1917] hover:bg-[#EFEAE0] transition-colors whitespace-nowrap"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-700" />
                    <span>공유 링크 복사됨</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-[#8C3B1A]" />
                    <span>전시관 링크 복사</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onOpenStudio}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-[#1C1917] px-4 py-2 text-sm font-medium text-white hover:bg-[#332E2A] transition-colors whitespace-nowrap"
            >
              {isPublishedView && !isOwner ? (
                <>
                  <Share2 className="h-4 w-4" />
                  <span>내 박물관도 만들기</span>
                </>
              ) : (
                <>
                  <Edit3 className="h-4 w-4" />
                  <span>유물 대본·목소리 편집</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Era Segmented Filter Tabs */}
      <section className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="시대별 유물 분류"
          className="flex items-center gap-1 overflow-x-auto rounded-lg bg-[#EFEAE0] p-1"
        >
          {(['전체', ...ERAS] as const).map((era) => {
            const active = selectedEra === era;
            return (
              <button
                key={era}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedEra(era)}
                className={`min-h-[40px] rounded-md px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-[#1C1917] shadow-sm font-semibold'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {era}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-[#57534E]">
          스마트폰이나 화면 속 유물 카드를 누르면 AR 무대에서 유물이 직접 말을 건네요.
        </p>
      </section>

      {/* Artifact Exhibition Grid */}
      <section className="mt-7">
        {filteredExhibits.length === 0 ? (
          <div className="rounded-2xl border border-[#E2DDD2] bg-white p-10 text-center">
            <p className="font-serif text-lg font-medium text-[#1C1917]">
              선택한 시대에 전시된 유물이 아직 없습니다.
            </p>
            <p className="mt-1 text-sm text-[#57534E]">
              다른 시대 탭을 선택하거나 도슨트 스튜디오에서 유물을 추가해 보세요.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {filteredExhibits.map((exhibit) => {
              const globalIndex = exhibits.findIndex((item) => item.id === exhibit.id);
              const template = getArtifactTemplate(exhibit.artifactKey);
              const imgFailed = Boolean(failedImages[exhibit.id]);

              return (
                <button
                  key={exhibit.id}
                  type="button"
                  onClick={() => onSelectExhibit(globalIndex >= 0 ? globalIndex : 0)}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#E2DDD2] bg-white text-left transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#C49A6C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8C3B1A]"
                >
                  <div className="relative aspect-square w-full overflow-hidden bg-[#181512]">
                    {imgFailed ? (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-[#231F1B] p-6 text-center">
                        <span className="font-serif text-lg font-bold text-[#EFEAE0]">
                          {exhibit.name}
                        </span>
                        <span className="mt-1 text-xs text-[#A8A29E]">{exhibit.era}</span>
                      </div>
                    ) : (
                      <img
                        src={exhibit.imageUrl}
                        alt={exhibit.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [exhibit.id]: true }))
                        }
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    )}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-3.5">
                      <div className="flex items-center justify-between text-xs text-[#F7F4EE]">
                        <span className="font-mono tabular-nums text-[#D6CEBE]">
                          {template?.accessionNo || `ARC.0${globalIndex + 1}`}
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium text-white">
                          <Play className="h-3.5 w-3.5 fill-current" />
                          <span>AR 도슨트</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <p className="text-xs text-[#57534E]">
                        <span>{exhibit.era}</span>
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        <span>
                          {exhibit.voicePerspective === 'artifact' ? '유물 1인칭' : '큐레이터'}
                        </span>
                      </p>

                      <h2 className="mt-1.5 font-serif text-lg font-bold text-[#1C1917] group-hover:text-[#8C3B1A] transition-colors">
                        {exhibit.name}
                      </h2>

                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#57534E]">
                        “{exhibit.script}”
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#EFEAE0] pt-3 text-xs text-[#78716C]">
                      <span>
                        {exhibit.audioSource === 'recording'
                          ? '직접 녹음 음성'
                          : `AI 음성 · ${exhibit.ttsVoice}`}
                      </span>
                      <span className="font-medium text-[#8C3B1A]">터치해 듣기</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Published Museum Guestbook */}
      {isPublishedView && publishedMuseumId && (
        <section className="mt-14 border-t border-[#E2DDD2] pt-10">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 className="font-serif text-2xl font-bold text-[#1C1917]">
                전시관 관람 방명록
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
                친구가 만든 유물 해설 중 가장 인상 깊었던 유물과 응원 메시지를 남겨 보세요.
              </p>

              {!currentUser ? (
                <div className="mt-5 rounded-xl border border-[#E2DDD2] bg-white p-5">
                  <p className="text-sm text-[#57534E]">
                    방명록을 작성하려면 Google 계정으로 간단히 로그인해 주세요.
                  </p>
                  <button
                    type="button"
                    onClick={onSignInForGuestbook}
                    className="mt-3 min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-[#1C1917] px-4 py-2 text-sm font-medium text-white hover:bg-[#332E2A]"
                  >
                    <MessageSquarePlus className="h-4 w-4" />
                    <span>Google 로그인하고 방명록 쓰기</span>
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleGuestbookSubmit}
                  className="mt-5 space-y-3 rounded-xl border border-[#E2DDD2] bg-white p-5"
                >
                  <div>
                    <label
                      htmlFor="guestbook-author"
                      className="block text-xs font-medium text-[#57534E]"
                    >
                      관람객 이름
                    </label>
                    <input
                      id="guestbook-author"
                      type="text"
                      maxLength={60}
                      value={authorName}
                      onChange={(e) => setAuthorName(e.target.value)}
                      placeholder={currentUser.displayName || '이름을 입력하세요'}
                      className="mt-1 w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#8C3B1A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="guestbook-artifact"
                      className="block text-xs font-medium text-[#57534E]"
                    >
                      가장 좋았던 유물
                    </label>
                    <select
                      id="guestbook-artifact"
                      value={favoriteArtifact}
                      onChange={(e) => setFavoriteArtifact(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#8C3B1A] focus:outline-none"
                    >
                      {exhibits.map((ex) => (
                        <option key={ex.id} value={ex.name}>
                          {ex.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="guestbook-message"
                      className="block text-xs font-medium text-[#57534E]"
                    >
                      감상평 및 응원 메시지
                    </label>
                    <textarea
                      id="guestbook-message"
                      rows={3}
                      maxLength={300}
                      required
                      value={guestMessage}
                      onChange={(e) => setGuestMessage(e.target.value)}
                      placeholder="예: 금동대향로가 직접 말해주는 목소리가 정말 생생해서 재미있었어요!"
                      className="mt-1 w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#8C3B1A] focus:outline-none"
                    />
                  </div>

                  {noteError && (
                    <p className="text-xs text-red-700">{noteError}</p>
                  )}

                  <button
                    type="submit"
                    disabled={submittingNote || !guestMessage.trim()}
                    className="min-h-[44px] w-full rounded-lg bg-[#8C3B1A] px-4 py-2 text-sm font-medium text-white hover:bg-[#732F14] disabled:opacity-50"
                  >
                    {submittingNote ? '등록 중...' : '방명록 남기기'}
                  </button>
                </form>
              )}
            </div>

            <div className="lg:col-span-7">
              {guestbookNotes.length === 0 ? (
                <div className="rounded-xl border border-[#E2DDD2] bg-white p-8 text-center">
                  <p className="text-sm text-[#57534E]">
                    아직 남겨진 방명록이 없습니다. 첫 번째 응원 메시지를 남겨 보세요.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#E2DDD2] rounded-xl border border-[#E2DDD2] bg-white">
                  {guestbookNotes.map((note) => (
                    <article key={note.id} className="p-5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
                        <span className="font-semibold text-[#1C1917]">{note.authorName}</span>
                        {note.favoriteArtifactName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>인상 깊은 유물: {note.favoriteArtifactName}</span>
                          </>
                        )}
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-[#292524]">
                        {note.message}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}

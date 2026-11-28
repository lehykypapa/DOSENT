import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { Loader2, MessageSquarePlus, X } from 'lucide-react';
import { AddArtifactModal } from './components/AddArtifactModal';
import { ARStageModal } from './components/ARStageModal';
import { ExploreView } from './components/ExploreView';
import { Museum3DView } from './components/Museum3DView';
import { StudioView } from './components/StudioView';
import { AppTab, TopNav } from './components/TopNav';
import { createDefaultExhibits } from './data/artifacts';
import {
  auth,
  signInWithGoogle,
  signOutUser,
  testFirestoreConnection,
} from './lib/firebase';
import {
  addGuestbookNote,
  fetchGuestbookNotes,
  fetchMuseumWithExhibits,
  fetchMyMuseums,
  fetchPublishedMuseums,
  publishMuseumToFirestore,
} from './lib/museumService';
import { EraType, ExhibitData, GuestbookNote, MuseumData } from './types/museum';

const DRAFT_STORAGE_KEY = 'korean_ar_museum_draft_v1';

function createInitialDraftMuseum(): MuseumData {
  return {
    id: 'local-draft',
    ownerId: 'local',
    curatorName: '우리 반 큐레이터',
    title: '선사부터 고려까지, 말 거는 AR 유물 박물관',
    subtitle:
      '실제 전시관을 거닐며 유물을 눌러 보세요. 교과서 속 유물들이 1인칭 목소리로 자신의 이야기를 들려줍니다.',
    schoolGrade: '한국사 탐구 프로젝트',
    isPublished: false,
    artifactCount: 8,
  };
}

interface StoredDraft {
  museum: MuseumData;
  exhibits: ExhibitData[];
  publishedMuseumId: string | null;
}

function loadDraftFromStorage(): StoredDraft {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) {
      return {
        museum: createInitialDraftMuseum(),
        exhibits: createDefaultExhibits(),
        publishedMuseumId: null,
      };
    }
    const parsed = JSON.parse(raw) as Partial<StoredDraft>;
    if (!parsed.museum || !Array.isArray(parsed.exhibits) || parsed.exhibits.length === 0) {
      throw new Error('Invalid draft');
    }
    return {
      museum: parsed.museum,
      exhibits: parsed.exhibits,
      publishedMuseumId: parsed.publishedMuseumId || null,
    };
  } catch {
    return {
      museum: createInitialDraftMuseum(),
      exhibits: createDefaultExhibits(),
      publishedMuseumId: null,
    };
  }
}

export default function App() {
  const initialDraft = loadDraftFromStorage();

  const [activeTab, setActiveTab] = useState<AppTab>('gallery');
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Student's local draft museum & exhibits
  const [draftMuseum, setDraftMuseum] = useState<MuseumData>(initialDraft.museum);
  const [draftExhibits, setDraftExhibits] = useState<ExhibitData[]>(initialDraft.exhibits);
  const [publishedMuseumId, setPublishedMuseumId] = useState<string | null>(
    initialDraft.publishedMuseumId,
  );

  // Currently viewed published museum (when visiting ?museum=<id> or from Explore)
  const [viewedMuseum, setViewedMuseum] = useState<MuseumData | null>(null);
  const [viewedExhibits, setViewedExhibits] = useState<ExhibitData[]>([]);
  const [guestbookNotes, setGuestbookNotes] = useState<GuestbookNote[]>([]);
  const [loadingSharedMuseum, setLoadingSharedMuseum] = useState(false);
  const [sharedMuseumError, setSharedMuseumError] = useState<string | null>(null);

  // Modals: AR Stage, Add Artifact, Published Guestbook
  const [arExhibitIndex, setArExhibitIndex] = useState<number | null>(null);
  const [addArtifactEra, setAddArtifactEra] = useState<EraType | null>(null);
  const [guestbookOpen, setGuestbookOpen] = useState(false);
  const [guestAuthorName, setGuestAuthorName] = useState('');
  const [guestMessage, setGuestMessage] = useState('');
  const [guestFavorite, setGuestFavorite] = useState('');
  const [submittingNote, setSubmittingNote] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);

  // Publishing & Explore state
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishedList, setPublishedList] = useState<MuseumData[]>([]);
  const [loadingExplore, setLoadingExplore] = useState(false);
  const [exploreError, setExploreError] = useState<string | null>(null);

  // Persist working draft locally
  useEffect(() => {
    try {
      const payload: StoredDraft = {
        museum: { ...draftMuseum, artifactCount: draftExhibits.length },
        exhibits: draftExhibits,
        publishedMuseumId,
      };
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota issues for large audio drafts
    }
  }, [draftMuseum, draftExhibits, publishedMuseumId]);

  const openSharedMuseum = useCallback(async (museumId: string) => {
    setLoadingSharedMuseum(true);
    setSharedMuseumError(null);
    try {
      const data = await fetchMuseumWithExhibits(museumId);
      if (!data) {
        setSharedMuseumError('요청하신 공개 박물관을 찾을 수 없습니다.');
        return;
      }
      setViewedMuseum(data.museum);
      setViewedExhibits(data.exhibits);
      setGuestFavorite(data.exhibits[0]?.name || '');
      setActiveTab('gallery');

      const url = new URL(window.location.href);
      url.searchParams.set('museum', museumId);
      window.history.replaceState({}, '', url.toString());

      try {
        const notes = await fetchGuestbookNotes(museumId);
        setGuestbookNotes(notes);
      } catch {
        setGuestbookNotes([]);
      }
    } catch (err) {
      setSharedMuseumError(
        err instanceof Error ? err.message : '박물관 데이터를 불러오지 못했습니다.',
      );
    } finally {
      setLoadingSharedMuseum(false);
    }
  }, []);

  const refreshExploreMuseums = useCallback(async () => {
    setLoadingExplore(true);
    setExploreError(null);
    try {
      const list = await fetchPublishedMuseums();
      setPublishedList(list);
    } catch (err) {
      setExploreError(
        err instanceof Error ? err.message : '공개된 박물관 목록을 불러오지 못했습니다.',
      );
    } finally {
      setLoadingExplore(false);
    }
  }, []);

  useEffect(() => {
    testFirestoreConnection();

    const unsub = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        setDraftMuseum((prev) =>
          prev.curatorName === '우리 반 큐레이터' && user.displayName
            ? { ...prev, curatorName: `${user.displayName} 큐레이터` }
            : prev,
        );
        try {
          const myMuseums = await fetchMyMuseums(user.uid);
          if (myMuseums.length > 0 && !publishedMuseumId) {
            setPublishedMuseumId(myMuseums[0].id);
          }
        } catch {
          // Ignore silent check
        }
      }
    });

    const params = new URLSearchParams(window.location.search);
    const sharedId = params.get('museum');
    if (sharedId) {
      openSharedMuseum(sharedId);
    }

    return () => unsub();
  }, [openSharedMuseum]);

  useEffect(() => {
    if (activeTab === 'explore') {
      refreshExploreMuseums();
    }
  }, [activeTab, refreshExploreMuseums]);

  const handleReturnToLocalDraft = () => {
    setViewedMuseum(null);
    setViewedExhibits([]);
    setGuestbookNotes([]);
    setSharedMuseumError(null);
    setGuestbookOpen(false);
    const url = new URL(window.location.href);
    url.searchParams.delete('museum');
    window.history.replaceState({}, '', url.toString());
    setActiveTab('gallery');
  };

  const handlePublish = async () => {
    setPublishError(null);
    setIsPublishing(true);
    try {
      if (!auth.currentUser) {
        await signInWithGoogle();
      }
      const result = await publishMuseumToFirestore(
        { ...draftMuseum, artifactCount: draftExhibits.length },
        draftExhibits,
        publishedMuseumId,
      );
      setPublishedMuseumId(result.museumId);
      setDraftMuseum((prev) => ({
        ...prev,
        id: result.museumId,
        ownerId: result.museum.ownerId,
        isPublished: true,
        artifactCount: draftExhibits.length,
      }));
    } catch (err) {
      setPublishError(
        err instanceof Error ? err.message : '퍼블리싱 중 오류가 발생했습니다.',
      );
    } finally {
      setIsPublishing(false);
    }
  };

  const handleAddExhibit = (newExhibit: ExhibitData) => {
    if (viewedMuseum && isOwnerOfViewed) {
      setViewedExhibits((prev) => [...prev, newExhibit]);
    }
    setDraftExhibits((prev) => [...prev, newExhibit]);
    setDraftMuseum((prev) => ({ ...prev, artifactCount: prev.artifactCount + 1 }));
  };

  const handleDeleteExhibit = (exhibitId: string) => {
    setDraftExhibits((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((item) => item.id !== exhibitId);
    });
  };

  const handleGuestbookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!viewedMuseum || !guestMessage.trim()) return;
    setNoteError(null);
    setSubmittingNote(true);
    try {
      const note = await addGuestbookNote(
        viewedMuseum.id,
        guestAuthorName.trim() || currentUser?.displayName || '반가운 관람객',
        guestMessage.trim(),
        guestFavorite || viewedExhibits[0]?.name || '',
      );
      setGuestbookNotes((prev) => [note, ...prev]);
      setGuestMessage('');
    } catch (err) {
      setNoteError(err instanceof Error ? err.message : '방명록 등록에 실패했습니다.');
    } finally {
      setSubmittingNote(false);
    }
  };

  const activeMuseum = viewedMuseum || draftMuseum;
  const activeExhibits = viewedMuseum ? viewedExhibits : draftExhibits;
  const isPublishedView = Boolean(viewedMuseum);
  const isOwnerOfViewed = Boolean(
    viewedMuseum && currentUser && viewedMuseum.ownerId === currentUser.uid,
  );

  return (
    <div className="min-h-screen bg-[#F7F4EE] text-[#1C1917]">
      <TopNav
        activeTab={activeTab}
        onChangeTab={(tab) => {
          setActiveTab(tab);
          if (tab === 'studio' && viewedMuseum && !isOwnerOfViewed) {
            setViewedMuseum(null);
          }
        }}
        onPrimaryPublish={() => {
          if (isPublishedView) {
            handleReturnToLocalDraft();
            setActiveTab('studio');
          } else {
            setActiveTab('studio');
          }
        }}
        isPublishedView={isPublishedView}
      />

      {loadingSharedMuseum ? (
        <div className="mx-auto flex max-w-2xl items-center justify-center gap-3 py-24 text-sm text-[#57534E]">
          <Loader2 className="h-5 w-5 animate-spin text-[#8C3B1A]" />
          <span>공유된 3D AR 유물 박물관을 여는 중입니다...</span>
        </div>
      ) : sharedMuseumError ? (
        <div className="mx-auto max-w-xl px-4 py-16 text-center">
          <div className="rounded-2xl border border-[#E2DDD2] bg-white p-8">
            <h1 className="font-serif text-xl font-bold text-[#1C1917]">
              전시관을 불러올 수 없습니다
            </h1>
            <p className="mt-2 text-sm text-[#57534E]">{sharedMuseumError}</p>
            <button
              type="button"
              onClick={handleReturnToLocalDraft}
              className="mt-5 min-h-[44px] rounded-lg bg-[#8C3B1A] px-5 py-2 text-sm font-medium text-white hover:bg-[#732F14]"
            >
              기본 전시관으로 돌아가기
            </button>
          </div>
        </div>
      ) : activeTab === 'gallery' ? (
        <Museum3DView
          museum={activeMuseum}
          exhibits={activeExhibits}
          isPublishedView={isPublishedView}
          isOwner={isOwnerOfViewed}
          publishedMuseumId={viewedMuseum ? viewedMuseum.id : publishedMuseumId}
          guestbookCount={guestbookNotes.length}
          onSelectExhibit={(idx) => setArExhibitIndex(idx)}
          onOpenAddArtifact={(era) => {
            if (isPublishedView && !isOwnerOfViewed) {
              handleReturnToLocalDraft();
            }
            setAddArtifactEra(era);
          }}
          onOpenStudio={() => {
            if (isPublishedView && !isOwnerOfViewed) {
              handleReturnToLocalDraft();
            }
            setActiveTab('studio');
          }}
          onOpenGuestbook={() => setGuestbookOpen(true)}
        />
      ) : activeTab === 'studio' ? (
        <StudioView
          museum={draftMuseum}
          exhibits={draftExhibits}
          currentUser={currentUser}
          publishedMuseumId={publishedMuseumId}
          isPublishing={isPublishing}
          publishError={publishError}
          onUpdateMuseum={(patch) =>
            setDraftMuseum((prev) => ({ ...prev, ...patch }))
          }
          onUpdateExhibit={(exhibitId, patch) =>
            setDraftExhibits((prev) =>
              prev.map((item) => (item.id === exhibitId ? { ...item, ...patch } : item)),
            )
          }
          onOpenAddArtifact={(era) => setAddArtifactEra(era)}
          onDeleteExhibit={handleDeleteExhibit}
          onResetDefaults={() => {
            setDraftMuseum(createInitialDraftMuseum());
            setDraftExhibits(createDefaultExhibits());
            setPublishedMuseumId(null);
          }}
          onPreviewAR={(idx) => setArExhibitIndex(idx)}
          onSignIn={async () => {
            await signInWithGoogle();
          }}
          onSignOut={async () => {
            await signOutUser();
          }}
          onPublish={handlePublish}
          onOpenPublishedMuseum={(id) => openSharedMuseum(id)}
        />
      ) : (
        <ExploreView
          publishedMuseums={publishedList}
          isLoading={loadingExplore}
          error={exploreError}
          onRefresh={refreshExploreMuseums}
          onOpenMuseum={(id) => openSharedMuseum(id)}
          onOpenLocalDraft={handleReturnToLocalDraft}
        />
      )}

      {arExhibitIndex !== null && activeExhibits.length > 0 && (
        <ARStageModal
          exhibits={activeExhibits}
          initialIndex={arExhibitIndex}
          curatorName={activeMuseum.curatorName}
          onClose={() => setArExhibitIndex(null)}
        />
      )}

      {addArtifactEra !== null && (
        <AddArtifactModal
          initialEra={addArtifactEra}
          nextOrder={draftExhibits.length}
          onClose={() => setAddArtifactEra(null)}
          onAddExhibit={handleAddExhibit}
        />
      )}

      {guestbookOpen && isPublishedView && viewedMuseum && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="전시관 관람 방명록"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4"
        >
          <div className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl border border-[#E2DDD2] bg-[#F7F4EE] text-[#1C1917] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2DDD2] bg-white px-5 py-4">
              <div>
                <p className="text-xs text-[#8C3B1A] font-medium">{viewedMuseum.title}</p>
                <h2 className="font-serif text-lg font-bold text-[#1C1917]">
                  전시관 관람 방명록
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setGuestbookOpen(false)}
                aria-label="방명록 닫기"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#57534E] hover:bg-[#EFEAE0]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {!currentUser ? (
                <div className="rounded-xl border border-[#E2DDD2] bg-white p-4">
                  <p className="text-sm text-[#57534E]">
                    방명록을 작성하려면 Google 계정으로 간단히 로그인해 주세요.
                  </p>
                  <button
                    type="button"
                    onClick={() => signInWithGoogle()}
                    className="mt-3 min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-[#1C1917] px-4 py-2 text-sm font-medium text-white hover:bg-[#332E2A]"
                  >
                    <MessageSquarePlus className="h-4 w-4" />
                    <span>Google 로그인하고 방명록 쓰기</span>
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleGuestbookSubmit}
                  className="space-y-3 rounded-xl border border-[#E2DDD2] bg-white p-4"
                >
                  <input
                    type="text"
                    maxLength={60}
                    value={guestAuthorName}
                    onChange={(e) => setGuestAuthorName(e.target.value)}
                    placeholder={currentUser.displayName || '관람객 이름'}
                    className="w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#8C3B1A] focus:outline-none"
                  />
                  <select
                    value={guestFavorite}
                    onChange={(e) => setGuestFavorite(e.target.value)}
                    className="w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#8C3B1A] focus:outline-none"
                  >
                    {activeExhibits.map((ex) => (
                      <option key={ex.id} value={ex.name}>
                        인상 깊은 유물: {ex.name}
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={3}
                    maxLength={300}
                    required
                    value={guestMessage}
                    onChange={(e) => setGuestMessage(e.target.value)}
                    placeholder="친구 박물관을 구경한 소감을 남겨 주세요."
                    className="w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#8C3B1A] focus:outline-none"
                  />
                  {noteError && <p className="text-xs text-red-700">{noteError}</p>}
                  <button
                    type="submit"
                    disabled={submittingNote || !guestMessage.trim()}
                    className="min-h-[44px] w-full rounded-lg bg-[#8C3B1A] px-4 py-2 text-sm font-medium text-white hover:bg-[#732F14] disabled:opacity-50"
                  >
                    {submittingNote ? '등록 중...' : '방명록 남기기'}
                  </button>
                </form>
              )}

              <div className="space-y-2.5">
                {guestbookNotes.length === 0 ? (
                  <p className="py-6 text-center text-sm text-[#57534E]">
                    아직 남겨진 방명록이 없습니다.
                  </p>
                ) : (
                  guestbookNotes.map((note) => (
                    <article
                      key={note.id}
                      className="rounded-xl border border-[#E2DDD2] bg-white p-4"
                    >
                      <p className="text-xs text-[#57534E]">
                        <span className="font-semibold text-[#1C1917]">{note.authorName}</span>
                        {note.favoriteArtifactName && (
                          <>
                            <span aria-hidden="true" className="mx-1.5">·</span>
                            <span>{note.favoriteArtifactName}</span>
                          </>
                        )}
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#292524]">
                        {note.message}
                      </p>
                    </article>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

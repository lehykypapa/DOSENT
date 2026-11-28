import { Compass, Landmark, Mic } from 'lucide-react';

export type AppTab = 'gallery' | 'studio' | 'explore';

interface TopNavProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
  onPrimaryPublish: () => void;
  isPublishedView: boolean;
}

export function TopNav({
  activeTab,
  onChangeTab,
  onPrimaryPublish,
  isPublishedView,
}: TopNavProps) {
  return (
    <>
      <header className="sticky top-0 z-30 h-14 border-b border-[#E2DDD2] bg-[#F7F4EE]/92 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => onChangeTab('gallery')}
            className="font-serif text-lg font-bold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#8C3B1A]"
          >
            우리가 만드는 박물관
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]">
            <button
              type="button"
              onClick={() => onChangeTab('gallery')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'gallery'
                  ? 'border-[#8C3B1A] text-[#1C1917] font-semibold'
                  : 'border-transparent hover:text-[#1C1917]'
              }`}
            >
              전시관 보기
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('studio')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'studio'
                  ? 'border-[#8C3B1A] text-[#1C1917] font-semibold'
                  : 'border-transparent hover:text-[#1C1917]'
              }`}
            >
              도슨트 스튜디오
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('explore')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'explore'
                  ? 'border-[#8C3B1A] text-[#1C1917] font-semibold'
                  : 'border-transparent hover:text-[#1C1917]'
              }`}
            >
              친구 박물관
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onPrimaryPublish}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#8C3B1A] text-white text-xs sm:text-sm font-medium hover:bg-[#732F14] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8C3B1A]"
            >
              {isPublishedView ? '내 박물관 만들기' : '퍼블리싱 · 공유'}
            </button>
          </div>
        </div>
      </header>

      <nav
        aria-label="모바일 하단 메뉴"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-14 border-t border-[#E2DDD2] bg-[#F7F4EE]/95 backdrop-blur-md"
      >
        <div className="grid h-full grid-cols-3">
          <button
            type="button"
            onClick={() => onChangeTab('gallery')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium whitespace-nowrap ${
              activeTab === 'gallery' ? 'text-[#8C3B1A] font-semibold' : 'text-[#57534E]'
            }`}
          >
            <Landmark className="h-5 w-5" />
            <span>전시관</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('studio')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium whitespace-nowrap ${
              activeTab === 'studio' ? 'text-[#8C3B1A] font-semibold' : 'text-[#57534E]'
            }`}
          >
            <Mic className="h-5 w-5" />
            <span>스튜디오</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('explore')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium whitespace-nowrap ${
              activeTab === 'explore' ? 'text-[#8C3B1A] font-semibold' : 'text-[#57534E]'
            }`}
          >
            <Compass className="h-5 w-5" />
            <span>친구 박물관</span>
          </button>
        </div>
      </nav>
    </>
  );
}

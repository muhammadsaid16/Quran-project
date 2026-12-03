'use client';

import React, { useEffect } from 'react';
import { useSessionStore } from '@/stores/session-store';
import {
  useActiveRecallStore,
  RecallMode,
  GhostTextLevel,
  getGhostTierNumber,
  getGhostTierLabel,
} from '@/stores/active-recall-store';
import { SURAHS } from '@/data/surahs';
import { MushafSpread } from './MushafSpread';
import { AcquisitionGuide } from './AcquisitionGuide';
import { RetentionGuide } from './RetentionGuide';
import { RandomAyahTestView } from './RandomAyahTestView';
import { RecitationHUD } from '@/components/hud/RecitationHUD';
import { AyahSpotter } from './AyahSpotter';
import { useRecitationStore } from '@/stores/recitation-store';
import { MEDINA_PAGES } from '@/data/medina-pages';
import {
  ChevronRight,
  ChevronLeft,
  ChevronsRight,
  ChevronsLeft,
  Brain,
  Repeat,
  ArrowRightLeft,
  Shuffle,
  Eye,
  EyeOff,
  BookOpen,
  ChevronDown,
  Mic,
} from 'lucide-react';

export const MushafViewer: React.FC = () => {
  const { currentPage, setCurrentPage, currentSurah, setCurrentSurah } =
    useSessionStore();

  const {
    recallSessionActive,
    mode,
    setMode,
    ghostTextLevel,
    setGhostTextLevel,
    setAcquisitionStep,
    setPageTurnDirection,
    clearRevealAnchor,
    resetHints,
  } = useActiveRecallStore();

  const { isSpotterOpen, setSpotterOpen, micActive } = useRecitationStore();

  const [showAdvancedControls, setShowAdvancedControls] = React.useState(false);

  useEffect(() => {
    const pageData = MEDINA_PAGES[currentPage];
    if (!pageData || !pageData.startSurah) return;
    // Only re-sync when the current surah is not shown on this page at all.
    // 58 of the 114 surahs start part-way down a page; overwriting the chosen
    // surah with the page's top surah made the dropdown snap back (e.g.
    // selecting Ya-Sin on page 440 reverted to Fatir).
    const inRange =
      currentSurah >= pageData.startSurah && currentSurah <= pageData.endSurah;
    if (!inRange) {
      setCurrentSurah(pageData.startSurah);
    }
  }, [currentPage, currentSurah, setCurrentSurah]);

  const handleNextPage = () => {
    if (currentPage < 604) {
      setPageTurnDirection('next');
      const nextPage = currentPage + 1;
      setCurrentPage(nextPage);
      const pageData = MEDINA_PAGES[nextPage];
      if (pageData && pageData.startSurah) {
        setCurrentSurah(pageData.startSurah);
      }
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setPageTurnDirection('prev');
      const prevPage = currentPage - 1;
      setCurrentPage(prevPage);
      const pageData = MEDINA_PAGES[prevPage];
      if (pageData && pageData.startSurah) {
        setCurrentSurah(pageData.startSurah);
      }
    }
  };

  const handleJumpPages = (delta: number) => {
    const target = Math.max(1, Math.min(604, currentPage + delta));
    setPageTurnDirection(delta > 0 ? 'next' : 'prev');
    setCurrentPage(target);
    const pageData = MEDINA_PAGES[target];
    if (pageData && pageData.startSurah) {
      setCurrentSurah(pageData.startSurah);
    }
  };

  const currentTier = getGhostTierNumber(ghostTextLevel);

  return (
    <div
      data-testid="mushaf-viewer-container"
      className="mx-auto w-full max-w-[1180px] px-3 py-6 pb-36 sm:px-5 sm:py-8 sm:pb-40"
      dir="rtl"
    >
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4 px-1">
        <div>
          <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.16em] text-mushaf-gold">جلسة التلاوة</p>
          <h1 className="font-arabic text-2xl font-extrabold text-mushaf-ink dark:text-darkMushaf-ink sm:text-3xl">مصحف الحفظ والاسترجاع</h1>
          <p className="mt-1 text-xs text-mushaf-ink-muted dark:text-darkMushaf-ink-muted">اقرأ، أخفِ النص، ثم دع صوتك يقود المراجعة.</p>
        </div>
        <div className="rounded-2xl border border-mushaf-gold/25 bg-mushaf-gold/10 px-4 py-2 text-center">
          <span className="block text-[10px] font-bold text-mushaf-gold">الموضع الحالي</span>
          <span className="font-uthmani text-lg font-bold text-mushaf-ink dark:text-darkMushaf-ink">صفحة {currentPage} <span className="text-xs font-sans font-normal text-mushaf-ink-muted">/ ٦٠٤</span></span>
        </div>
      </div>

      {/* Top Mushaf Controls Bar: Navigation & Ghost Text Tier Controls */}
      <div className="mushaf-material surface-panel mb-5 space-y-4 rounded-[24px] p-3 backdrop-blur-xl backdrop-saturate-150 sm:p-4">
        
        {/* Row 1: Mode Switcher & Ghost Text Tiers */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-mushaf-border/60 dark:border-darkMushaf-border">
          
          {/* Active Recall Mode Tabs */}
          <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-mushaf-border bg-mushaf-parchment p-1 dark:border-darkMushaf-border dark:bg-darkMushaf-surface">
            <button
              data-testid="mode-tab-acquisition"
              onClick={() => setMode('acquisition')}
                className={`flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-colors duration-200 ${
                mode === 'acquisition'
                  ? 'bg-mushaf-emerald text-white font-bold shadow-sm'
                  : 'text-mushaf-ink-muted hover:text-mushaf-ink'
              }`}
            >
              <Brain className="w-3.5 h-3.5" />
              <span>حفظ جديد (Acquisition)</span>
            </button>

            <button
              data-testid="mode-tab-retention"
              onClick={() => setMode('retention')}
                className={`flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-colors duration-200 ${
                mode === 'retention'
                  ? 'bg-mushaf-emerald text-white font-bold shadow-sm'
                  : 'text-mushaf-ink-muted hover:text-mushaf-ink'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              <span>مراجعة متباعدة (Retention)</span>
            </button>

            <button
              data-testid="mode-tab-transition"
              onClick={() => setMode('transition')}
                className={`flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-colors duration-200 ${
                mode === 'transition'
                  ? 'bg-mushaf-emerald text-white font-bold shadow-sm'
                  : 'text-mushaf-ink-muted hover:text-mushaf-ink'
              }`}
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>اختبار عشوائي (السابق والتالي)</span>
            </button>
          </div>

          {/* Ghost Text Selector: Conceal vs Visible (No Hints) - only in acquisition/retention */}
          {mode !== 'transition' && (
            <div
              data-testid="ghost-tier-selector"
              className="flex items-center gap-1.5 bg-mushaf-parchment dark:bg-darkMushaf-surface p-1 rounded-xl border border-mushaf-border dark:border-darkMushaf-border text-xs font-arabic"
            >
              {/* Level 1: Full Concealment (Active Recall / Memorization) */}
              <button
                data-testid="ghost-level-1-btn"
                onClick={() => {
                  setGhostTextLevel('level1_concealed');
                  clearRevealAnchor();
                  resetHints();
                  if (mode === 'acquisition') {
                    setAcquisitionStep('recite');
                  }
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-[transform,background-color,color,box-shadow] duration-150 font-semibold cursor-pointer ${
                  currentTier > 0
                    ? 'bg-mushaf-gold text-mushaf-ink font-bold shadow-sm'
                    : 'text-mushaf-ink-muted hover:text-mushaf-ink'
                }`}
                title="إخفاء كامل للنص للتسميع من الذاكرة (بدون أي تلميحات)"
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>إخفاء النص (تسميع)</span>
              </button>

              {/* Visible: Full Mushaf Text */}
              <button
                data-testid="ghost-level-visible-btn"
                onClick={() => {
                  setGhostTextLevel('visible');
                  if (mode === 'acquisition') {
                    setAcquisitionStep('read');
                  }
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-[transform,background-color,color,box-shadow] duration-150 font-semibold cursor-pointer ${
                  currentTier === 0
                    ? 'bg-mushaf-emerald text-white font-bold shadow-sm'
                    : 'text-mushaf-ink-muted hover:text-mushaf-ink'
                }`}
                title="عرض النص القرآني كاملاً للقراءة والمراجعة"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>إظهار النص (قراءة)</span>
              </button>

              {/* Hidden compatibility buttons */}
              <button data-testid="ghost-level-2-btn" onClick={() => { setGhostTextLevel('level1_concealed'); clearRevealAnchor(); resetHints(); }} className="hidden" />
              <button data-testid="ghost-level-3-btn" onClick={() => { setGhostTextLevel('level1_concealed'); clearRevealAnchor(); resetHints(); }} className="hidden" />
            </div>
          )}

        </div>

        <div className="flex items-center justify-between gap-3 border-b border-mushaf-border/60 pb-3 sm:hidden dark:border-darkMushaf-border">
          <div>
            <p className="text-[10px] font-bold text-mushaf-gold">أدوات التنقل</p>
            <p className="text-xs text-mushaf-ink-muted dark:text-darkMushaf-ink-muted">السورة، الصفحة، وتحديد موضعك بالصوت</p>
          </div>
          <button
            type="button"
            onClick={() => setShowAdvancedControls((open) => !open)}
            aria-expanded={showAdvancedControls}
            className="flex min-h-11 items-center gap-2 rounded-xl border border-mushaf-border bg-mushaf-parchment px-3 text-xs font-bold text-mushaf-ink transition-colors hover:border-mushaf-gold dark:border-darkMushaf-border dark:bg-darkMushaf-surface dark:text-darkMushaf-ink"
          >
            {showAdvancedControls ? 'إخفاء الأدوات' : 'عرض الأدوات'}
            <ChevronDown className={`h-4 w-4 transition-transform ${showAdvancedControls ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
        </div>

        {/* Row 2: Page Turning Stepper & Selectors (ZERO KEYBOARD INPUTS) */}
        <div className={`${showAdvancedControls ? 'flex' : 'hidden'} flex-wrap items-center justify-between gap-3 sm:flex`}>
          
          {/* Surah & Fast Jump Dropdowns (No keyboard typing required!) */}
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            
            {/* Surah Dropdown */}
            <div className="flex items-center gap-1.5 text-xs font-arabic">
              <span className="text-mushaf-ink-muted dark:text-darkMushaf-ink-muted">السورة:</span>
              <select
                data-testid="surah-select-dropdown"
                value={currentSurah}
                onChange={(e) => {
                  const surahNum = parseInt(e.target.value, 10);
                  setCurrentSurah(surahNum);
                  const s = SURAHS.find((item) => item.number === surahNum);
                  if (s) {
                    setPageTurnDirection('next');
                    setCurrentPage(s.startPage);
                  }
                }}
                className="bg-mushaf-parchment dark:bg-darkMushaf-surface border border-mushaf-border dark:border-darkMushaf-border text-mushaf-ink dark:text-darkMushaf-ink rounded-lg px-2.5 py-1.5 font-bold focus:outline-none focus:ring-1 focus:ring-mushaf-gold cursor-pointer"
              >
                {SURAHS.map((s) => (
                  <option key={s.number} value={s.number}>
                    {s.number}. {s.nameArabic} ({s.ayahCount} آية)
                  </option>
                ))}
              </select>
            </div>

            {/* Quick Page Jump Dropdown (ZERO keyboard input) */}
            <div className="flex items-center gap-1.5 text-xs font-arabic">
              <span className="text-mushaf-ink-muted dark:text-darkMushaf-ink-muted">انتقال لصفحة:</span>
              <select
                data-testid="page-select-dropdown"
                value={currentPage}
                onChange={(e) => {
                  const p = parseInt(e.target.value, 10);
                  if (!isNaN(p)) {
                    setPageTurnDirection(p > currentPage ? 'next' : 'prev');
                    setCurrentPage(p);
                    const pageData = MEDINA_PAGES[p];
                    if (pageData && pageData.startSurah) {
                      setCurrentSurah(pageData.startSurah);
                    }
                  }
                }}
                className="bg-mushaf-parchment dark:bg-darkMushaf-surface border border-mushaf-border dark:border-darkMushaf-border text-mushaf-ink dark:text-darkMushaf-ink rounded-lg px-2.5 py-1.5 font-bold focus:outline-none focus:ring-1 focus:ring-mushaf-gold cursor-pointer"
              >
                {Array.from({ length: 604 }, (_, i) => i + 1).map((pageNum) => (
                  <option key={pageNum} value={pageNum}>
                    صفحة {pageNum}
                  </option>
                ))}
              </select>
            </div>

          </div>

          {/* Voice Spotter: recite an ayah, jump to it */}
          <button
            type="button"
            data-testid="ayah-spotter-open"
            onClick={() => setSpotterOpen(true)}
            disabled={micActive}
            title="اتلُ أي آية من هذه الصفحة وسأحدد موضعها"
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-mushaf-emerald/10 hover:bg-mushaf-emerald/20 border border-mushaf-emerald/40 text-mushaf-emerald dark:text-darkMushaf-emerald text-xs font-arabic font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Mic className="w-4 h-4" />
            <span>أين أنا؟</span>
            <span className="text-[10px] font-normal opacity-75">قل آية وسأحددها</span>
          </button>

          {/* Stepper Page Navigation Buttons (Zero character entry) */}
          <div data-testid="page-navigation-controls" className="flex items-center gap-1.5">
            
            {/* Jump -10 */}
            <button
              onClick={() => handleJumpPages(-10)}
              disabled={currentPage <= 10}
              className="px-2 py-1.5 rounded-lg bg-mushaf-parchment dark:bg-darkMushaf-surface hover:bg-mushaf-gold/15 text-mushaf-ink dark:text-darkMushaf-ink border border-mushaf-border dark:border-darkMushaf-border text-xs font-arabic font-semibold disabled:opacity-30 transition-colors"
              title="الانتقال 10 صفحات للخلف"
            >
              <ChevronsRight className="w-4 h-4 inline" />
              <span className="mr-0.5">١٠-</span>
            </button>

            {/* Previous Page (-1) */}
            <button
              data-testid="prev-page-btn"
              onClick={handlePrevPage}
              disabled={currentPage <= 1}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-mushaf-parchment dark:bg-darkMushaf-surface hover:bg-mushaf-gold/15 text-mushaf-ink dark:text-darkMushaf-ink border border-mushaf-border dark:border-darkMushaf-border text-xs font-arabic font-semibold disabled:opacity-30 transition-colors"
              title="الصفحة السابقة"
            >
              <ChevronRight className="w-4 h-4" />
              <span>السابقة</span>
            </button>

            {/* Page Indicator (Read-only badge, NO INPUT) */}
            <div
              data-testid="current-page-badge"
              className="px-3 py-1.5 rounded-lg bg-mushaf-gold/15 border border-mushaf-gold/40 text-xs font-arabic font-bold text-mushaf-ink dark:text-darkMushaf-ink"
            >
              صفحة {currentPage} / 604
            </div>

            {/* Next Page (+1) */}
            <button
              data-testid="next-page-btn"
              onClick={handleNextPage}
              disabled={currentPage >= 604}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-mushaf-parchment dark:bg-darkMushaf-surface hover:bg-mushaf-gold/15 text-mushaf-ink dark:text-darkMushaf-ink border border-mushaf-border dark:border-darkMushaf-border text-xs font-arabic font-semibold disabled:opacity-30 transition-colors"
              title="الصفحة التالية"
            >
              <span>التالية</span>
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Jump +10 */}
            <button
              onClick={() => handleJumpPages(10)}
              disabled={currentPage >= 595}
              className="px-2 py-1.5 rounded-lg bg-mushaf-parchment dark:bg-darkMushaf-surface hover:bg-mushaf-gold/15 text-mushaf-ink dark:text-darkMushaf-ink border border-mushaf-border dark:border-darkMushaf-border text-xs font-arabic font-semibold disabled:opacity-30 transition-colors"
              title="الانتقال 10 صفحات للأمام"
            >
              <span className="ml-0.5">١٠+</span>
              <ChevronsLeft className="w-4 h-4 inline" />
            </button>

          </div>

        </div>

      </div>

      {/* Mode-Specific Interaction Guides */}
      {mode === 'acquisition' && <AcquisitionGuide />}
      {mode === 'retention' && <RetentionGuide />}
      {mode === 'transition' && <RandomAyahTestView />}

      {/* Medina 15-Line Mushaf Page Container (Only visible in normal reading/recitation modes) */}
      {mode !== 'transition' && (
        <div className="flex justify-center">
          <MushafSpread isRecallModeActive={currentTier > 0 || recallSessionActive} />
        </div>
      )}

      {/* Floating Recitation HUD (strictly active in Mushaf View) */}
      {mode !== 'transition' && <RecitationHUD />}

      {/* "Which ayah did I just recite?" page spotter */}
      {mode !== 'transition' && (
        <AyahSpotter
          open={isSpotterOpen}
          onClose={() => setSpotterOpen(false)}
          pageNumber={currentPage}
        />
      )}

    </div>
  );
};

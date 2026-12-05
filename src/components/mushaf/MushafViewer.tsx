'use client';

import React, { useEffect, useState } from 'react';
import { createAgent, registerTools } from '@ui-sdk/react/agent';
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@ui-sdk/react/dialog';
import { Activity, BookOpen, Home, Menu, Moon, Search, Settings2, Sun, Trophy, X } from 'lucide-react';
import { useSessionStore } from '@/stores/session-store';
import { useActiveRecallStore, getGhostTierNumber } from '@/stores/active-recall-store';
import { useRecitationStore } from '@/stores/recitation-store';
import { usePWAStore } from '@/stores/pwa-store';
import { SURAHS } from '@/data/surahs';
import { MEDINA_PAGES } from '@/data/medina-pages';
import { formatHizbQuarter } from '@/data/mushaf-layout';
import { MushafSpread } from './MushafSpread';
import { RandomAyahTestView } from './RandomAyahTestView';
import { RecitationHUD } from '@/components/hud/RecitationHUD';
import { AyahSpotter } from './AyahSpotter';
import { toArabicNumerals } from './AyahMarker';

export const MushafViewer: React.FC = () => {
  const { currentPage, setCurrentPage, currentSurah, setCurrentSurah, setActiveView, theme, setTheme } = useSessionStore();
  const { mode, setMode, ghostTextLevel, recallSessionActive } = useActiveRecallStore();
  const { isSpotterOpen, setSpotterOpen, micActive, status } = useRecitationStore();
  const setInstallModalOpen = usePWAStore(state => state.setInstallModalOpen);
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState<'menu' | 'settings' | 'location'>('menu');
  const navigationLocked = micActive || ['initializing', 'processing', 'evaluating'].includes(status);
  const pageData = MEDINA_PAGES[currentPage] || MEDINA_PAGES[1];

  useEffect(() => {
    if (currentSurah < pageData.startSurah || currentSurah > pageData.endSurah) setCurrentSurah(pageData.startSurah);
  }, [pageData, currentSurah, setCurrentSurah]);

  useEffect(() => registerTools(createAgent(), { allow: step => !step.confirm }), []);

  const selectPage = (page: number) => {
    if (navigationLocked) return;
    setCurrentPage(page);
    setCurrentSurah(MEDINA_PAGES[page].startSurah);
  };

  return (
    <div data-testid="mushaf-viewer-container" className="reader-shell" dir="rtl">
      <h1 className="sr-only">مصحف الحفظ والاسترجاع</h1>
      <Dialog open={open} onOpenChange={setOpen}>
        <header className="reader-header">
          <div className="reader-header-inner">
            <DialogTrigger className="reader-icon-button" aria-label="قائمة المصحف" onClick={() => setPanel('menu')}>
              <Menu aria-hidden="true" size={24} />
            </DialogTrigger>
            <DialogTrigger className="reader-location" aria-label="اختيار موضع القراءة" onClick={() => setPanel('location')} disabled={navigationLocked}>
              <span className="reader-surah-name">{pageData.surahHeaderName.replace(/^(سُورَةُ\s*|سورة\s*)/, '')}</span>
              <span className="reader-location-meta">صفحة {toArabicNumerals(currentPage)} <span aria-hidden="true">·</span> الجزء {toArabicNumerals(pageData.juzNumber)} <span aria-hidden="true">·</span> {formatHizbQuarter(pageData.hizbQuarter)}</span>
            </DialogTrigger>
            <DialogTrigger className="reader-icon-button" aria-label="البحث عن سورة أو صفحة" onClick={() => setPanel('location')} disabled={navigationLocked}>
              <Search aria-hidden="true" size={22} />
            </DialogTrigger>
            <button className="reader-icon-button reader-awards" aria-label="الإنجازات" onClick={() => setActiveView('achievements')}>
              <Trophy aria-hidden="true" size={22} />
            </button>
            <DialogTrigger className="reader-icon-button" aria-label="إعدادات المصحف" onClick={() => setPanel('settings')}>
              <Settings2 aria-hidden="true" size={22} />
            </DialogTrigger>
          </div>
        </header>
        <DialogBackdrop className="reader-dialog-backdrop" />
        <DialogContent className="reader-dialog" dir="rtl">
          <div className="reader-dialog-heading">
            <div>
              <DialogTitle>{panel === 'menu' ? 'باب الإتقان' : panel === 'settings' ? 'إعدادات المصحف' : 'موضع القراءة'}</DialogTitle>
              <DialogDescription>{panel === 'location' ? 'اختر موضع البداية قبل تشغيل التسميع.' : 'مساحة هادئة للقراءة والتسميع.'}</DialogDescription>
            </div>
            <DialogClose className="reader-icon-button" aria-label="إغلاق القائمة"><X size={22} aria-hidden="true" /></DialogClose>
          </div>
          {panel === 'menu' ? (
            <nav aria-label="قائمة المصحف" className="reader-menu">
              <button onClick={() => { setOpen(false); setActiveView('dashboard'); }} aria-label="العودة إلى الرئيسية — باب الإتقان"><Home size={20} aria-hidden="true" />الرئيسية</button>
              <button onClick={() => { setOpen(false); setActiveView('heatmap'); }}><Activity size={20} aria-hidden="true" />الذاكرة</button>
              <button onClick={() => { setOpen(false); setActiveView('achievements'); }}><Trophy size={20} aria-hidden="true" />الإنجازات</button>
              <button onClick={() => { setOpen(false); setInstallModalOpen(true); }}><BookOpen size={20} aria-hidden="true" />العمل بدون إنترنت</button>
            </nav>
          ) : panel === 'location' ? (
            <div className="reader-settings">
              <label>السورة
                <select data-testid="surah-select-dropdown" disabled={navigationLocked} value={currentSurah} onChange={event => {
                  if (navigationLocked) return;
                  const surah = SURAHS.find(item => item.number === Number(event.target.value));
                  if (surah) { setCurrentSurah(surah.number); setCurrentPage(surah.startPage); }
                }}>
                  {SURAHS.map(surah => <option key={surah.number} value={surah.number}>{surah.number}. {surah.nameArabic}</option>)}
                </select>
              </label>
              <label>الصفحة
                <select data-testid="page-select-dropdown" disabled={navigationLocked} value={currentPage} onChange={event => selectPage(Number(event.target.value))}>
                  {Array.from({ length: 604 }, (_, index) => index + 1).map(page => <option key={page} value={page}>صفحة {toArabicNumerals(page)}</option>)}
                </select>
              </label>
              <p className="reader-setting-hint">أثناء التسميع، تتغير الصفحة تلقائيًا عندما تبدأ قراءة الصفحة التالية.</p>
              <button className="reader-setting-action" disabled={navigationLocked} onClick={() => { setOpen(false); setSpotterOpen(true); }}>تحديد الموضع بالصوت</button>
              <DialogClose className="reader-setting-action reader-primary-action">بدء القراءة</DialogClose>
            </div>
          ) : (
            <div className="reader-settings">
              <label>وضع المراجعة
                <select aria-label="وضع المراجعة" value={mode} disabled={navigationLocked} onChange={event => setMode(event.target.value as typeof mode)}>
                  <option value="acquisition">حفظ جديد</option>
                  <option value="retention">مراجعة متباعدة</option>
                  <option value="transition">اختبار الوصل</option>
                </select>
              </label>
              <button className="reader-setting-action" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
                {theme === 'light' ? <Moon size={20} aria-hidden="true" /> : <Sun size={20} aria-hidden="true" />}
                {theme === 'light' ? 'تفعيل الوضع الليلي' : 'تفعيل الوضع النهاري'}
              </button>
              <p className="reader-setting-hint">عند التسميع، تظهر الكلمات التي تقرؤها فقط. تقليب الصفحات باللمس متوقف.</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
      <div className="reader-page">
        {mode === 'transition' ? <RandomAyahTestView /> : <MushafSpread isRecallModeActive={getGhostTierNumber(ghostTextLevel) > 0 || recallSessionActive} />}
      </div>
      {mode !== 'transition' && <RecitationHUD />}
      {mode !== 'transition' && <AyahSpotter pageNumber={currentPage} open={isSpotterOpen} onClose={() => setSpotterOpen(false)} />}
    </div>
  );
};

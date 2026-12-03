'use client';

import React from 'react';
import { useSessionStore } from '@/stores/session-store';
import { useActiveRecallStore, RecallMode } from '@/stores/active-recall-store';
import { useHeatmapStore } from '@/stores/heatmap-store';
import { usePWAStore } from '@/stores/pwa-store';
import {
  ArrowLeft,
  ArrowLeftRight,
  BookOpen,
  Brain,
  Check,
  Clock3,
  Flame,
  HardDrive,
  Headphones,
  Layers3,
  Radio,
  Repeat2,
  ShieldCheck,
  Smartphone,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { FirstUseTour } from '@/components/onboarding/FirstUseTour';

const formatArabic = (value: number) => value.toLocaleString('ar-EG');

export const DashboardView: React.FC = () => {
  const { setActiveView, currentPage, streakDays, todayRecitedCount, dailyGoal } = useSessionStore();
  const { startRecallSession } = useActiveRecallStore();
  const { totalMemorizedPages, masteredPagesCount, reviewDuePagesCount, highRiskPagesCount } = useHeatmapStore();
  const {
    isOnline,
    isStoragePersisted,
    isOfflinePackageInstalled,
    setInstallModalOpen,
    storageEstimate,
    requestPersistentStorage,
  } = usePWAStore();
  const [isMounted, setIsMounted] = React.useState(false);

  React.useEffect(() => setIsMounted(true), []);

  const startSession = (mode: RecallMode) => {
    startRecallSession(mode);
    setActiveView('mushaf');
  };
  const dailyProgress = dailyGoal > 0 ? Math.min(100, Math.round((todayRecitedCount / dailyGoal) * 100)) : 0;
  const metrics = [
    { label: 'صفحات راسخة', value: masteredPagesCount, detail: 'استرجاع ثابت', icon: Check, tone: 'mint' },
    { label: 'مراجعة اليوم', value: reviewDuePagesCount, detail: 'صفحة بانتظارك', icon: Clock3, tone: 'gold' },
    { label: 'تحتاج عناية', value: highRiskPagesCount, detail: 'مواضع تستحق التثبيت', icon: Layers3, tone: 'rose' },
    { label: 'أيام متتابعة', value: streakDays, detail: 'استمرارك يصنع الفرق', icon: Flame, tone: 'copper' },
  ] as const;

  return (
    <div className="dashboard-shell" dir="rtl">
      <div className="dashboard-content">
        <FirstUseTour />

        <section className="welcome-panel" aria-labelledby="welcome-title">
          <div className="welcome-copy">
            <div className="eyebrow"><span className="eyebrow-dot" /> رفيق رحلتك مع القرآن</div>
            <h1 id="welcome-title">كل آيةٍ تثبُت،<br /><span>تقربك من الإتقان.</span></h1>
            <p>مساحة هادئة لحفظٍ أرسخ، ومراجعةٍ أذكى، وتلاوةٍ تظل قريبة من قلبك.</p>
            <div className="welcome-actions">
              <button className="button button-gold" onClick={() => startSession('retention')}>
                <Repeat2 size={17} aria-hidden="true" /> ابدأ مراجعة اليوم
                <span className="button-count">{formatArabic(reviewDuePagesCount)}</span>
              </button>
              <button className="button button-glass" onClick={() => setActiveView('mushaf')}>
                <BookOpen size={17} aria-hidden="true" /> متابعة من الصفحة {formatArabic(currentPage)}
              </button>
            </div>
            <div className="privacy-note"><ShieldCheck size={15} aria-hidden="true" /> تلاوتك وبياناتك تبقى على جهازك</div>
          </div>

          <div className="welcome-art" aria-hidden="true">
            <div className="art-halo" />
            <div className="ornament ornament-one">۞</div>
            <div className="art-book">
              <div className="book-cover">
                <span className="book-frame" />
                <span className="book-symbol">۞</span>
                <span className="book-title">القرآن الكريم</span>
                <span className="book-caption">وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا</span>
              </div>
              <div className="book-pages" />
            </div>
            <div className="ornament ornament-two">۞</div>
            <div className="art-caption"><span /> سكينةٌ في كل ورد</div>
          </div>
          <div className="welcome-grain" aria-hidden="true" />
        </section>

        <section className="daily-section" aria-labelledby="daily-title">
          <div className="section-heading">
            <div>
              <span className="section-kicker">رحلتك اليوم</span>
              <h2 id="daily-title">وردٌ صغير، أثرٌ كبير</h2>
            </div>
            <span className="section-aside">كل خطوة تُحفظ لك تلقائيًا</span>
          </div>
          <div className="daily-card surface-panel">
            <div className="daily-progress-copy">
              <div className="daily-icon"><BookOpen size={20} aria-hidden="true" /></div>
              <div><span className="daily-label">إنجاز الورد اليومي</span><strong>{formatArabic(todayRecitedCount)} <i>من</i> {formatArabic(dailyGoal)} آية</strong></div>
            </div>
            <div className="daily-progress-track">
              <progress className="daily-progress" value={dailyProgress} max={100} aria-label={`إنجاز الورد اليومي ${dailyProgress}%`} />
              <div className="progress-meta"><span>باقي {formatArabic(Math.max(0, dailyGoal - todayRecitedCount))} آية على هدفك</span><strong>{formatArabic(dailyProgress)}٪</strong></div>
            </div>
            <button className="daily-continue" onClick={() => setActiveView('mushaf')} aria-label={`متابعة القراءة من الصفحة ${currentPage}`}>
              <span>تابع التلاوة</span><ArrowLeft size={17} aria-hidden="true" />
            </button>
          </div>
        </section>

        <section className="metrics-grid" aria-label="ملخص تقدمك">
          {metrics.map(({ label, value, detail, icon: Icon, tone }) => (
            <article className={`metric-tile metric-${tone}`} key={label}>
              <div className="metric-top"><span>{label}</span><span className="metric-icon"><Icon size={18} aria-hidden="true" /></span></div>
              <div className="metric-value">{isMounted ? formatArabic(value) : '٠'}</div>
              <div className="metric-detail">{detail}</div>
            </article>
          ))}
        </section>

        <section className="learning-section" aria-labelledby="learning-title">
          <div className="section-heading">
            <div><span className="section-kicker">اختر مسارك</span><h2 id="learning-title">كيف تحب أن تبدأ؟</h2></div>
            <button className="text-link" onClick={() => setActiveView('mushaf')}>افتح المصحف <ArrowLeft size={15} aria-hidden="true" /></button>
          </div>
          <div className="learning-grid">
            <button className="learning-card learning-review" onClick={() => startSession('retention')}>
              <span className="learning-icon"><Repeat2 size={21} aria-hidden="true" /></span>
              <span className="learning-number">01 <ArrowLeft size={15} aria-hidden="true" /></span>
              <strong>ثبّت ما حفظت</strong>
              <span>ورد مراجعة يُرتّب لك آياتك في وقتها المناسب.</span>
              <span className="learning-cta">ابدأ المراجعة <ArrowLeft size={15} aria-hidden="true" /></span>
            </button>
            <button className="learning-card learning-new" onClick={() => startSession('acquisition')}>
              <span className="learning-icon"><Brain size={21} aria-hidden="true" /></span>
              <span className="learning-number">02 <ArrowLeft size={15} aria-hidden="true" /></span>
              <strong>احفظ جديدًا</strong>
              <span>خطوات متدرجة تنقلك من القراءة إلى الاسترجاع.</span>
              <span className="learning-cta">ابدأ الحفظ <ArrowLeft size={15} aria-hidden="true" /></span>
            </button>
            <button className="learning-card learning-linking" onClick={() => startSession('transition')}>
              <span className="learning-icon"><ArrowLeftRight size={21} aria-hidden="true" /></span>
              <span className="learning-number">03 <ArrowLeft size={15} aria-hidden="true" /></span>
              <strong>أحكم الوصل</strong>
              <span>درّب انتقالك بين الآيات ومقاطع الصفحات.</span>
              <span className="learning-cta">اختبر الوصل <ArrowLeft size={15} aria-hidden="true" /></span>
            </button>
          </div>
        </section>

        <section className="bottom-grid" aria-label="الذاكرة والخصوصية">
          <button className="memory-card" onClick={() => setActiveView('heatmap')}>
            <div className="memory-copy"><span className="section-kicker">خريطة الذاكرة</span><strong>ذاكرتك تنمو يومًا بعد يوم</strong><span>{formatArabic(masteredPagesCount)} صفحة متقنة من {formatArabic(totalMemorizedPages)} صفحة محفوظة</span><span className="memory-cta">اكتشف تقدمك <ArrowLeft size={15} aria-hidden="true" /></span></div>
            <div className="memory-visual" aria-hidden="true"><div className="memory-orbit orbit-one" /><div className="memory-orbit orbit-two" /><span>۞</span></div>
          </button>

          <aside className="local-card surface-panel">
            <div className="local-heading"><span className="local-icon"><ShieldCheck size={19} aria-hidden="true" /></span><div><strong>مساحتك آمنة ومحلية</strong><span>خصوصيتك جزء من طريقة العمل</span></div><span className={`connection-pill ${isMounted && !isOnline ? 'is-offline' : ''}`}>{isMounted && !isOnline ? <WifiOff size={13} /> : <Wifi size={13} />}{isMounted && !isOnline ? 'دون اتصال' : 'جاهز'}</span></div>
            <div className="local-details"><span><Headphones size={15} aria-hidden="true" /> الصوت لا يغادر جهازك</span><span><HardDrive size={15} aria-hidden="true" /> {isMounted && isStoragePersisted ? 'تخزين دائم' : 'تخزين محلي'}{isMounted && storageEstimate ? ` · ${formatArabic(storageEstimate.usageMB)} م.ب` : ''}</span></div>
            <div className="local-actions">
              <button onClick={() => setInstallModalOpen(true)}><Radio size={15} aria-hidden="true" /> {isOfflinePackageInstalled ? 'إدارة الموارد' : 'تجهيز العمل دون إنترنت'}</button>
              {isMounted && !isStoragePersisted && <button onClick={requestPersistentStorage}><HardDrive size={15} aria-hidden="true" /> تثبيت التخزين</button>}
              {isMounted && <a href="/babalitqan.apk" download="باب الإتقان.apk"><Smartphone size={15} aria-hidden="true" /> تطبيق أندرويد</a>}
            </div>
          </aside>
        </section>
      </div>
    </div>
  );
};

export default DashboardView;

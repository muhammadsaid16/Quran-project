'use client';

import React from 'react';
import { useSessionStore } from '@/stores/session-store';
import { useActiveRecallStore, RecallMode } from '@/stores/active-recall-store';
import { useHeatmapStore } from '@/stores/heatmap-store';
import { usePWAStore } from '@/stores/pwa-store';
import {
  BookOpen,
  Brain,
  Repeat,
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  Flame,
  Award,
  Calendar,
  Sparkles,
  ChevronLeft,
  ShieldCheck,
  HardDrive,
  Download,
  Wifi,
  WifiOff,
  Smartphone,
} from 'lucide-react';
import { FirstUseTour } from '@/components/onboarding/FirstUseTour';

export const DashboardView: React.FC = () => {
  const { setActiveView, currentPage, streakDays, todayRecitedCount, dailyGoal } =
    useSessionStore();
  const { startRecallSession } = useActiveRecallStore();
  const {
    totalMemorizedPages,
    masteredPagesCount,
    reviewDuePagesCount,
    highRiskPagesCount,
  } = useHeatmapStore();
  const {
    isOnline,
    isInstallable,
    isStoragePersisted,
    isOfflinePackageInstalled,
    setInstallModalOpen,
    storageEstimate,
    promptInstall,
    requestPersistentStorage,
  } = usePWAStore();

  const [isMounted, setIsMounted] = React.useState(false);

  React.useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleStartMode = (mode: RecallMode) => {
    startRecallSession(mode);
    setActiveView('mushaf');
  };

  const dailyProgress = dailyGoal > 0 ? Math.min(100, Math.round((todayRecitedCount / dailyGoal) * 100)) : 0;

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-8 px-4 py-8 sm:px-6 lg:py-10" dir="rtl">
      
      {/* Hero Welcome & Daily Progress Summary */}
      <div className="dashboard-hero relative overflow-hidden rounded-[28px] p-6 text-white sm:p-8 lg:p-10">
        {/* Subtle decorative background watermark */}
        <div className="absolute -left-10 -bottom-10 opacity-10 pointer-events-none">
          <span className="font-uthmani text-[180px] leading-none">۞</span>
        </div>

        <div className="relative z-10 grid items-center gap-10 lg:grid-cols-[1fr_auto]">
          <div className="max-w-2xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-arabic text-mushaf-gold-light">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>نظام الاسترجاع المعرفي للقرآن الكريم (ع٢٫٠)</span>
          </div>

          <h1 className="mb-3 font-arabic text-2xl font-extrabold leading-tight sm:text-3xl lg:text-[2.65rem]">
            مرحبًا بك في جلسة التسميع اليومية
          </h1>

          <p className="mb-7 max-w-xl font-arabic text-sm leading-7 text-emerald-100 sm:text-base">
            استرجع آيات الذكر الحكيم عبر التسميع الصوتي المباشر دون نصوص معالجة، وجدول مراجعاتك وفق خوارزمية تكرار متباعد ذكية (FSRS).
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => handleStartMode('retention')}
              className="flex min-h-12 items-center gap-2 rounded-xl bg-mushaf-gold px-5 py-3 text-sm font-bold text-mushaf-ink shadow-lg shadow-black/10 transition-colors hover:bg-[#c99b46] active:translate-y-px"
            >
              <Repeat className="h-4 w-4" aria-hidden="true" />
              <span suppressHydrationWarning>بدء ورد المراجعة اليومي ({reviewDuePagesCount} صفحات مستحقة)</span>
            </button>

            <button
              onClick={() => handleStartMode('acquisition')}
              className="flex min-h-12 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/20"
            >
              <Brain className="h-4 w-4" aria-hidden="true" />
              <span>حفظ مقطع جديد (Acquisition)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('mushaf')}
              className="min-h-12 rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold text-emerald-50 transition-colors hover:bg-white/10 sm:hidden"
            >
              استئناف صفحة {currentPage}
            </button>
          </div>
          </div>

          <div className="hidden min-w-[210px] rounded-[24px] border border-white/15 bg-black/10 p-5 text-center backdrop-blur-sm sm:block">
            <div className="mx-auto mb-3 grid h-28 w-28 place-items-center rounded-full" style={{ background: `conic-gradient(#f5e7c1 ${dailyProgress}%, rgba(255,255,255,.16) 0)` }}>
              <div className="grid h-[92px] w-[92px] place-items-center rounded-full bg-[#195c4a]">
                <span
                  dir="ltr"
                  className="font-sans text-3xl font-bold tracking-tight tabular-nums"
                  aria-label={`${dailyProgress}% من الورد اليومي`}
                >
                  {dailyProgress}%
                </span>
              </div>
            </div>
            <p className="text-xs font-bold text-emerald-50">إنجاز ورد اليوم</p>
            <p className="mt-1 text-[11px] text-emerald-100/75">{todayRecitedCount} من {dailyGoal} آية</p>
            <button
              type="button"
              onClick={() => setActiveView('mushaf')}
              className="mt-4 min-h-10 w-full rounded-xl border border-white/20 bg-white/10 px-3 text-[11px] font-bold text-white transition-colors hover:bg-white/20"
            >
              استئناف من صفحة {currentPage}
            </button>
          </div>
        </div>
      </div>

      <FirstUseTour />

      {/* Key Metric Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        
        {/* Mastered Pages */}
        <div className="metric-card surface-panel rounded-[20px] p-5 [--metric-accent:#195c4a]">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-arabic text-mushaf-ink-muted dark:text-darkMushaf-ink-muted">
              الصفحات المتقنة
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span suppressHydrationWarning className="font-uthmani text-3xl font-bold text-mushaf-ink dark:text-darkMushaf-ink">
              {typeof masteredPagesCount === 'number' ? masteredPagesCount.toLocaleString('ar-EG') : masteredPagesCount}
            </span>
            <span className="text-xs font-arabic text-emerald-600 font-semibold">
              ≥ ٩٥٪ استرجاع
            </span>
          </div>
          <p suppressHydrationWarning className="text-[11px] text-mushaf-ink-muted mt-1">من إجمالي {typeof totalMemorizedPages === 'number' ? totalMemorizedPages.toLocaleString('ar-EG') : totalMemorizedPages} صفحة محفوظة</p>
        </div>

        {/* Due Today Queue */}
        <div className="metric-card surface-panel rounded-[20px] p-5 [--metric-accent:#b88936]">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-arabic text-mushaf-ink-muted dark:text-darkMushaf-ink-muted">
              المستحق اليوم (FSRS)
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600">
              <Clock className="h-4 w-4" aria-hidden="true" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span suppressHydrationWarning className="font-uthmani text-3xl font-bold text-amber-600 dark:text-amber-400">
              {typeof reviewDuePagesCount === 'number' ? reviewDuePagesCount.toLocaleString('ar-EG') : reviewDuePagesCount}
            </span>
            <span className="text-xs font-arabic text-amber-600 font-semibold">
              صفحة مستحقة
            </span>
          </div>
          <p className="text-[11px] text-mushaf-ink-muted mt-1">تستند إلى ثبات الذاكرة واستقرارها</p>
        </div>

        {/* High Risk / Weak Connections */}
        <div className="metric-card surface-panel rounded-[20px] p-5 [--metric-accent:#a34b3c]">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-arabic text-mushaf-ink-muted dark:text-darkMushaf-ink-muted">
              مواضع تحتاج تثبيت
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-500/10 text-red-600">
              <Award className="h-4 w-4" aria-hidden="true" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span suppressHydrationWarning className="font-uthmani text-3xl font-bold text-red-600 dark:text-red-400">
              {typeof highRiskPagesCount === 'number' ? highRiskPagesCount.toLocaleString('ar-EG') : highRiskPagesCount}
            </span>
            <span className="text-xs font-arabic text-red-600 font-semibold">
              &lt; ٨٥٪ استرجاع
            </span>
          </div>
          <p className="text-[11px] text-mushaf-ink-muted mt-1">تحتوي على تعثرات أو نسيان سابق</p>
        </div>

        {/* Daily Streak */}
        <div className="metric-card surface-panel rounded-[20px] p-5 [--metric-accent:#d76734]">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-arabic text-mushaf-ink-muted dark:text-darkMushaf-ink-muted">
              تتابع الورد اليومي
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/10 text-orange-600">
              <Flame className="h-4 w-4" aria-hidden="true" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span suppressHydrationWarning className="font-uthmani text-3xl font-bold text-orange-600 dark:text-orange-400">
              {typeof streakDays === 'number' ? streakDays.toLocaleString('ar-EG') : streakDays}
            </span>
            <span className="text-xs font-arabic text-orange-600 font-semibold">
              يومًا متواصلًا
            </span>
          </div>
          <p suppressHydrationWarning className="text-[11px] text-mushaf-ink-muted mt-1">اليوم: {typeof todayRecitedCount === 'number' ? todayRecitedCount.toLocaleString('ar-EG') : todayRecitedCount} / {typeof dailyGoal === 'number' ? dailyGoal.toLocaleString('ar-EG') : dailyGoal} آية</p>
        </div>

      </div>

      {/* Learning Modes Selection Section */}
      <div>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.16em] text-mushaf-gold">مسارات التعلم</p>
            <h2 className="font-arabic text-xl font-extrabold text-mushaf-ink dark:text-darkMushaf-ink">
              اختر طريقة جلستك اليوم
            </h2>
          </div>
          <span className="hidden text-xs text-mushaf-ink-muted dark:text-darkMushaf-ink-muted sm:block">كل جلسة تُسجّل تلقائيًا في خريطة ذاكرتك</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          {/* Acquisition Mode Card */}
          <div className="surface-panel flex flex-col justify-between rounded-[22px] p-6 transition-colors hover:border-mushaf-gold">
            <div>
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <Brain className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="font-arabic font-bold text-base text-mushaf-ink dark:text-darkMushaf-ink mb-1">
                وضع الحفظ الجديد (Acquisition)
              </h3>
              <p className="font-arabic text-xs text-mushaf-ink-muted dark:text-darkMushaf-ink-muted leading-relaxed mb-4">
                قراءة المقطع، ثم إخفاؤه تدريجيًا عبر 3 مستويات من النص الشبح (Ghost Text)، وتسميعه صوتيًا مع تحديد مواضع التردد والخطأ لحظيًا.
              </p>
            </div>
            <button
              onClick={() => handleStartMode('acquisition')}
              className="mt-5 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-mushaf-emerald/30 bg-mushaf-parchment text-xs font-bold text-mushaf-emerald transition-colors hover:bg-mushaf-emerald hover:text-white dark:bg-darkMushaf-surface dark:text-darkMushaf-emerald"
            >
              <span>بدء حفظ جديد</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          {/* Retention Mode Card */}
          <div className="surface-panel flex flex-col justify-between rounded-[22px] p-6 transition-colors hover:border-mushaf-gold">
            <div>
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <Repeat className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="font-arabic font-bold text-base text-mushaf-ink dark:text-darkMushaf-ink mb-1">
                وضع المراجعة المتباعدة (Retention)
              </h3>
              <p className="font-arabic text-xs text-mushaf-ink-muted dark:text-darkMushaf-ink-muted leading-relaxed mb-4">
                استخراج المقاطع المستحقة للمراجعة اليوم بواسطة FSRS، إخفاء النص كليًا، تسميع أعمى من الذاكرة، ثم تحديث موعد التكرار بناء على أدائك الصوتي.
              </p>
            </div>
            <button
              onClick={() => handleStartMode('retention')}
              className="mt-5 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-amber-500/30 bg-mushaf-parchment text-xs font-bold text-amber-700 transition-colors hover:bg-amber-600 hover:text-white dark:bg-darkMushaf-surface dark:text-amber-400"
            >
              <span>مراجعة المستحق ({reviewDuePagesCount})</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          {/* Transition Mode Card */}
          <div className="surface-panel flex flex-col justify-between rounded-[22px] p-6 transition-colors hover:border-mushaf-gold">
            <div>
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
                <ArrowRightLeft className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="font-arabic font-bold text-base text-mushaf-ink dark:text-darkMushaf-ink mb-1">
                اختبار الروابط والانتقال (Transition)
              </h3>
              <p className="font-arabic text-xs text-mushaf-ink-muted dark:text-darkMushaf-ink-muted leading-relaxed mb-4">
                اختبار قوة الوصل بين نهاية كل آية وبداية التالية، وبخاصة فواصل نهايات الصفحات التي تعد الموضع الأكثر عرضة للتعثر والانقطاع.
              </p>
            </div>
            <button
              onClick={() => handleStartMode('transition')}
              className="mt-5 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-blue-500/30 bg-mushaf-parchment text-xs font-bold text-blue-700 transition-colors hover:bg-blue-600 hover:text-white dark:bg-darkMushaf-surface dark:text-blue-400"
            >
              <span>اختبار روابط الصفحات</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

        </div>
      </div>

      {/* Local-First Architecture & PWA Storage Panel */}
      <div className="surface-panel rounded-[22px] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-mushaf-border/60 dark:border-darkMushaf-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-arabic font-bold text-sm text-mushaf-ink dark:text-darkMushaf-ink">
                حالة التشغيل دون اتصال (١٠٠٪ Local-First Offline PWA)
              </h3>
              <p className="font-arabic text-xs text-mushaf-ink-muted dark:text-darkMushaf-ink-muted">
                يعمل نموذج الذكاء الاصطناعي (Zipformer INT8) ومحرك FSRS وقاعدة البيانات محلياً على جهازك دون إرسال أي صوت للخوادم.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isMounted && (
              <a
                href="/babalitqan.apk"
                download="باب الإتقان.apk"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-arabic font-bold bg-amber-500/15 dark:bg-amber-500/20 text-amber-800 dark:text-amber-200 border border-amber-500/40 hover:bg-amber-500/25 transition-all shadow-xs"
                title="تحميل تطبيق أندرويد المستقل (APK - 1.2MB)"
              >
                <Smartphone className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>تحميل تطبيق أندرويد (APK)</span>
              </a>
            )}

            {isMounted && (
              <button
                onClick={() => setInstallModalOpen(true)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-arabic font-bold transition-all shadow-xs ${
                  isOfflinePackageInstalled
                    ? 'bg-emerald-600/15 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 hover:bg-emerald-600/25'
                    : 'bg-mushaf-emerald hover:bg-emerald-700 text-white animate-pulse'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isOfflinePackageInstalled ? 'إدارة الموارد المحلية (أوفلاين)' : 'تثبيت التطبيق والموارد (~87MB)'}</span>
              </button>
            )}

            {isMounted && !isStoragePersisted && (
              <button
                onClick={requestPersistentStorage}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-mushaf-parchment dark:bg-darkMushaf-surface hover:bg-mushaf-border text-mushaf-ink dark:text-darkMushaf-ink border border-mushaf-border dark:border-darkMushaf-border text-xs font-arabic font-semibold transition-all"
              >
                <HardDrive className="w-3.5 h-3.5" />
                <span>تفعيل التخزين الدائم</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 text-xs font-arabic">
          <div className="flex items-center gap-2 text-mushaf-ink dark:text-darkMushaf-ink bg-mushaf-parchment/60 dark:bg-darkMushaf-surface/60 p-2.5 rounded-lg border border-mushaf-border/40 dark:border-darkMushaf-border/40" role="status" aria-live="polite">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
            <div>
              <span className="font-bold">الموديل الصوتي:</span>
              <span className="text-mushaf-ink-muted dark:text-darkMushaf-ink-muted mr-1">Zipformer INT8 (69.3MB) + WASM (13.3MB)</span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-mushaf-ink dark:text-darkMushaf-ink bg-mushaf-parchment/60 dark:bg-darkMushaf-surface/60 p-2.5 rounded-lg border border-mushaf-border/40 dark:border-darkMushaf-border/40">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
            <div>
              <span className="font-bold">حالة التخزين:</span>
              <span suppressHydrationWarning className="text-mushaf-ink-muted dark:text-darkMushaf-ink-muted mr-1">
                {isMounted && isStoragePersisted ? 'تخزين دائم معتمد (Persistent Grant)' : 'تخزين قياسي (Standard Storage)'}
                {isMounted && storageEstimate ? ` (~${storageEstimate.usageMB}MB مستخدم)` : ''}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-mushaf-ink dark:text-darkMushaf-ink bg-mushaf-parchment/60 dark:bg-darkMushaf-surface/60 p-2.5 rounded-lg border border-mushaf-border/40 dark:border-darkMushaf-border/40">
            {(!isMounted || isOnline) ? (
              <Wifi className="w-4 h-4 text-blue-500 flex-shrink-0" />
            ) : (
              <WifiOff className="w-4 h-4 text-amber-500 flex-shrink-0" />
            )}
            <div>
              <span className="font-bold">الاتصال بالشبكة:</span>
              <span suppressHydrationWarning className="text-mushaf-ink-muted dark:text-darkMushaf-ink-muted mr-1">
                {(!isMounted || isOnline) ? 'متصل (يمكن التسميع بدون نت)' : 'غير متصل (يعمل ١٠٠٪ بكفاءة كاملة)'}
              </span>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};

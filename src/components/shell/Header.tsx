'use client';

import React, { useEffect, useState } from 'react';
import { useSessionStore, ThemeMode, ViewMode } from '@/stores/session-store';
import { useHeatmapStore } from '@/stores/heatmap-store';
import { usePWAStore } from '@/stores/pwa-store';
import {
  Activity,
  BookOpen,
  Download,
  Eye,
  Flame,
  HardDrive,
  LayoutDashboard,
  Moon,
  Smartphone,
  Sun,
  Trophy,
  Wifi,
  WifiOff,
} from 'lucide-react';

import { InstallOfflineModal } from './InstallOfflineModal';

export const Header: React.FC = () => {
  const {
    theme,
    setTheme,
    activeView,
    setActiveView,
    streakDays,
    todayRecitedCount,
    dailyGoal,
    initializeFromStorage,
  } = useSessionStore();
  const { reviewDuePagesCount } = useHeatmapStore();
  const {
    isOnline,
    isStoragePersisted,
    isOfflinePackageInstalled,
    isInstallModalOpen,
    setInstallModalOpen,
    initPWA,
  } = usePWAStore();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    initializeFromStorage();
    initPWA();
  }, [initPWA, initializeFromStorage]);

  const navItems: { id: ViewMode; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'الرئيسية', icon: <LayoutDashboard className="h-4 w-4" aria-hidden="true" /> },
    { id: 'mushaf', label: 'المصحف', icon: <BookOpen className="h-4 w-4" aria-hidden="true" /> },
    { id: 'heatmap', label: 'الذاكرة', icon: <Activity className="h-4 w-4" aria-hidden="true" /> },
    { id: 'achievements', label: 'الإنجازات', icon: <Trophy className="h-4 w-4" aria-hidden="true" /> },
  ];

  const handleCycleTheme = () => {
    const order: ThemeMode[] = ['light', 'dark', 'high-contrast'];
    setTheme(order[(order.indexOf(theme) + 1) % order.length]);
  };

  const themeLabel =
    theme === 'dark'
      ? 'الوضع الليلي — اضغط للتبديل'
      : theme === 'high-contrast'
        ? 'الوضع عالي التباين — اضغط للتبديل'
        : 'الوضع النهاري — اضغط للتبديل';

  const themeIcon =
    theme === 'dark' ? (
      <Moon className="h-[18px] w-[18px] text-mushaf-gold" aria-hidden="true" />
    ) : theme === 'high-contrast' ? (
      <Eye className="h-[18px] w-[18px] text-emerald-500" aria-hidden="true" />
    ) : (
      <Sun className="h-[18px] w-[18px] text-amber-500" aria-hidden="true" />
    );

  if (activeView === 'mushaf') {
    return <InstallOfflineModal isOpen={isInstallModalOpen} onClose={() => setInstallModalOpen(false)} />;
  }

  return (
    <header className="app-header sticky top-0 z-50 w-full border-b backdrop-blur-xl" dir="rtl">
      <div className="mx-auto flex h-[var(--header-height)] max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => setActiveView('dashboard')}
          className="group flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl px-1 text-right transition-opacity hover:opacity-85"
          aria-label="العودة إلى الرئيسية — باب الإتقان"
        >
          <span className="brand-mark flex h-10 w-10 items-center justify-center rounded-[14px] p-2 text-white">
            <svg viewBox="0 0 512 400" className="h-full w-full" fill="none" aria-hidden="true">
              <path d="M112 340V180C112 100 174 48 256 20c82 28 144 80 144 160v160" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
              <path d="M145 340V183c0-59 46-100 111-126 65 26 111 67 111 126v157" stroke="#F5E7C1" strokeWidth="7" strokeLinecap="round" />
              <path d="M100 340h312" stroke="currentColor" strokeWidth="15" strokeLinecap="round" />
            </svg>
          </span>
          <span className="hidden sm:block">
            <span className="flex items-center gap-2">
              <span className="font-arabic text-[17px] font-extrabold leading-none text-mushaf-ink dark:text-darkMushaf-ink">باب الإتقان</span>
              <span className="rounded-full border border-mushaf-gold/30 bg-mushaf-gold/10 px-1.5 py-0.5 text-[10px] font-bold text-mushaf-gold dark:text-darkMushaf-gold">ع٢٫٠</span>
            </span>
            <span className="mt-1 block text-[10px] leading-none text-mushaf-ink-muted dark:text-darkMushaf-ink-muted">رفيقك في تثبيت القرآن</span>
          </span>
        </button>

        <nav className="mx-auto hidden items-center gap-1 rounded-2xl border border-mushaf-border/70 bg-mushaf-parchment/70 p-1 lg:flex dark:border-darkMushaf-border/70 dark:bg-darkMushaf-surface/70" aria-label="التنقل الرئيسي">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex min-h-10 items-center gap-2 rounded-xl px-4 text-xs font-bold transition-colors duration-200 ${
                  isActive
                    ? 'bg-mushaf-surface text-mushaf-emerald shadow-sm ring-1 ring-mushaf-border/80 dark:bg-darkMushaf-card dark:text-darkMushaf-emerald dark:ring-darkMushaf-border'
                    : 'text-mushaf-ink-muted hover:bg-mushaf-surface/70 hover:text-mushaf-ink dark:text-darkMushaf-ink-muted dark:hover:bg-darkMushaf-card/70 dark:hover:text-darkMushaf-ink'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.id === 'heatmap' && isMounted && reviewDuePagesCount > 0 && (
                  <span className="min-w-5 rounded-full bg-recall-warning px-1.5 py-0.5 text-center text-[10px] text-white" aria-label={`${reviewDuePagesCount} صفحات مستحقة`}>
                    {reviewDuePagesCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mr-auto flex items-center gap-1.5 sm:gap-2">
          <div className="hidden items-center gap-1.5 rounded-xl border border-orange-500/20 bg-orange-500/10 px-2.5 py-2 text-xs font-bold text-orange-700 dark:text-orange-300 sm:flex" title="تتابع الإنجاز اليومي">
            <Flame className="h-4 w-4 fill-orange-500 text-orange-500" aria-hidden="true" />
            <span suppressHydrationWarning>{isMounted ? streakDays.toLocaleString('ar-EG') : '٠'} يوم</span>
          </div>

          <div className="hidden items-center gap-1.5 border-x border-mushaf-border px-3 text-[11px] text-mushaf-ink-muted dark:border-darkMushaf-border dark:text-darkMushaf-ink-muted xl:flex" title="تقدم ورد اليوم">
            <span>ورد اليوم</span>
            <strong className="text-mushaf-ink dark:text-darkMushaf-ink" suppressHydrationWarning>
              {isMounted ? todayRecitedCount.toLocaleString('ar-EG') : '٠'}/{dailyGoal.toLocaleString('ar-EG')}
            </strong>
          </div>

          <button
            type="button"
            onClick={handleCycleTheme}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-mushaf-border bg-mushaf-surface transition-colors hover:border-mushaf-gold hover:bg-mushaf-gold/10 dark:border-darkMushaf-border dark:bg-darkMushaf-card"
            title={themeLabel}
            aria-label={themeLabel}
          >
            {themeIcon}
          </button>

          {isMounted && (
            <button
              type="button"
              onClick={() => setInstallModalOpen(true)}
              className={`hidden min-h-11 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors sm:flex ${
                isOfflinePackageInstalled
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300'
                  : 'border-mushaf-emerald bg-mushaf-emerald text-white hover:bg-mushaf-emerald/90'
              }`}
              title="إدارة العمل بدون اتصال"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{isOfflinePackageInstalled ? 'أوفلاين' : 'تثبيت'}</span>
            </button>
          )}

          {isMounted && (
            <a
              href="/babalitqan.apk"
              download="باب الإتقان.apk"
              className="hidden min-h-11 min-w-11 items-center justify-center rounded-xl border border-amber-500/25 bg-amber-500/10 text-amber-700 transition-colors hover:bg-amber-500/20 lg:flex dark:text-amber-300"
              title="تحميل تطبيق أندرويد"
              aria-label="تحميل تطبيق أندرويد"
            >
              <Smartphone className="h-4 w-4" aria-hidden="true" />
            </a>
          )}

          <button
            type="button"
            onClick={() => setInstallModalOpen(true)}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-mushaf-emerald/20 bg-mushaf-emerald/10 text-mushaf-emerald transition-colors hover:bg-mushaf-emerald/20 dark:text-darkMushaf-emerald"
            title={isMounted && !isOnline ? 'غير متصل — يعمل محليًا' : 'جاهز للعمل بدون إنترنت'}
            aria-label={isMounted && !isOnline ? 'غير متصل — إدارة الموارد المحلية' : 'متصل — إدارة الموارد المحلية'}
          >
            {isMounted && !isOnline ? <WifiOff className="h-4 w-4 text-amber-500" aria-hidden="true" /> : <Wifi className="h-4 w-4" aria-hidden="true" />}
          </button>

          {isMounted && isStoragePersisted && (
            <span className="hidden min-h-11 min-w-11 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 xl:flex" title="التخزين المحلي الدائم مفعل" aria-label="التخزين المحلي الدائم مفعل">
              <HardDrive className="h-4 w-4" aria-hidden="true" />
            </span>
          )}
        </div>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-mushaf-border/80 bg-mushaf-surface/95 px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-2 shadow-[0_-12px_32px_-24px_rgba(24,36,31,0.55)] backdrop-blur-xl lg:hidden dark:border-darkMushaf-border/80 dark:bg-darkMushaf-surface/95" aria-label="التنقل السريع">
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveView(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-12 min-w-[4.5rem] flex-col items-center justify-center gap-1 rounded-xl text-[11px] transition-colors ${isActive ? 'bg-mushaf-emerald/10 font-bold text-mushaf-emerald dark:bg-darkMushaf-emerald/15 dark:text-darkMushaf-emerald' : 'text-mushaf-ink-muted dark:text-darkMushaf-ink-muted'}`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.id === 'heatmap' && isMounted && reviewDuePagesCount > 0 && (
                <span className="absolute right-3 top-1 min-w-4 rounded-full bg-recall-warning px-1 text-[9px] font-bold text-white">{reviewDuePagesCount}</span>
              )}
            </button>
          );
        })}
      </nav>

      <InstallOfflineModal isOpen={isInstallModalOpen} onClose={() => setInstallModalOpen(false)} />
    </header>
  );
};

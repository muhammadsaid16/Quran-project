'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useActiveRecallStore } from '@/stores/active-recall-store';
import { useSessionStore } from '@/stores/session-store';
import { getLocalStorageItem, setLocalStorageItem } from '@/lib/safe-storage';
import { ArrowLeft, BookOpen, CheckCircle2, Download, Mic, Sparkles } from 'lucide-react';

const STORAGE_KEY = 'bab-al-itqan:first-use-tour:v1';

const STEPS = [
  {
    eyebrow: 'أهلًا بك في باب الإتقان',
    title: 'ثبّت حفظك بجلسة قصيرة وواضحة',
    description: 'المنصة تجمع بين المصحف العثماني، التسميع الصوتي، وخطة مراجعة تتعلم من أدائك.',
    icon: Sparkles,
  },
  {
    eyebrow: 'كيف تعمل الجلسة؟',
    title: 'اقرأ، أخفِ النص، ثم سمّع',
    description: 'ابدأ بالورد المستحق، اتلُ الآية بصوتك، وسنحدد موضعك ونظهر لك التعثرات كلمةً كلمة.',
    icon: Mic,
  },
  {
    eyebrow: 'مصمم لخصوصيتك',
    title: 'صوتك وبياناتك يبقيان على جهازك',
    description: 'بعد تثبيت الموارد، يعمل محرك التسميع وخريطة الذاكرة دون إرسال تسجيلاتك إلى خادم خارجي.',
    icon: Download,
  },
];

export const FirstUseTour: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState(0);
  const { startRecallSession } = useActiveRecallStore();
  const { setActiveView } = useSessionStore();

  const finish = useCallback(() => {
    setLocalStorageItem(STORAGE_KEY, 'completed');
    setIsOpen(false);
  }, []);

  useEffect(() => {
    const completed = getLocalStorageItem(STORAGE_KEY) === 'completed';
    setIsOpen(!completed);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') finish();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [finish, isOpen]);

  const startReview = () => {
    startRecallSession('retention');
    setActiveView('mushaf');
    finish();
  };

  if (!isOpen) return null;

  const current = STEPS[step];
  const Icon = current.icon;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#10251e]/70 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) finish();
      }}
      dir="rtl"
    >
      <section
        className="w-full max-w-lg overflow-hidden rounded-[28px] border border-mushaf-gold/30 bg-mushaf-surface shadow-2xl dark:bg-darkMushaf-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="first-use-tour-title"
        aria-describedby="first-use-tour-description"
      >
        <div className="relative overflow-hidden bg-gradient-to-br from-mushaf-emerald to-[#123d31] p-6 text-white sm:p-8">
          <div className="absolute -left-10 -top-12 font-uthmani text-[180px] leading-none text-white/10" aria-hidden="true">۞</div>
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold text-mushaf-gold-light">
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                جولة سريعة
              </span>
              <p className="text-xs font-bold text-emerald-100">{current.eyebrow}</p>
              <h2 id="first-use-tour-title" className="mt-2 font-arabic text-2xl font-extrabold leading-tight sm:text-3xl">{current.title}</h2>
            </div>
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-white/15 bg-white/10 text-mushaf-gold-light">
              <Icon className="h-6 w-6" aria-hidden="true" />
            </div>
          </div>
          <div className="relative mt-6 flex gap-1.5" aria-label={`الخطوة ${step + 1} من ${STEPS.length}`}>
            {STEPS.map((item, index) => (
              <span key={item.title} className={`h-1.5 flex-1 rounded-full ${index <= step ? 'bg-mushaf-gold-light' : 'bg-white/20'}`} />
            ))}
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <p id="first-use-tour-description" className="font-arabic text-sm leading-7 text-mushaf-ink-muted dark:text-darkMushaf-ink-muted">{current.description}</p>

          <div className="mt-5 rounded-2xl border border-mushaf-border bg-mushaf-parchment/70 p-4 dark:border-darkMushaf-border dark:bg-darkMushaf-surface/70">
            <div className="flex items-start gap-3 text-xs leading-6 text-mushaf-ink dark:text-darkMushaf-ink">
              <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-mushaf-emerald dark:text-darkMushaf-emerald" aria-hidden="true" />
              <span>{step === 0 ? 'لا تحتاج إلى إعداد حساب أو إدخال بيانات شخصية.' : step === 1 ? 'يمكنك إيقاف التسميع وإعادة المحاولة أو فتح تفاصيل التقييم في أي وقت.' : 'يمكنك متابعة حالة الحزمة من زر «أوفلاين» في الشريط العلوي.'}</span>
            </div>
          </div>

          <div className="mt-7 flex flex-col-reverse items-stretch gap-2 sm:flex-row sm:items-center sm:justify-between">
            <button type="button" onClick={finish} className="min-h-11 rounded-xl px-4 text-xs font-bold text-mushaf-ink-muted transition-colors hover:bg-mushaf-parchment hover:text-mushaf-ink dark:text-darkMushaf-ink-muted dark:hover:bg-darkMushaf-surface dark:hover:text-darkMushaf-ink">تخطي الجولة</button>
            {step < STEPS.length - 1 ? (
              <button type="button" onClick={() => setStep((value) => value + 1)} className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-mushaf-emerald px-5 text-sm font-bold text-white transition-colors hover:bg-[#124b3b]">
                التالي
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button type="button" onClick={startReview} className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-mushaf-emerald px-5 text-sm font-bold text-white transition-colors hover:bg-[#124b3b]">
                ابدأ مراجعة اليوم
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

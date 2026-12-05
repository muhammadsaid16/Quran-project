'use client';

import React, { useState } from 'react';
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@ui-sdk/react/dialog';
import { ArrowLeft, BookOpen, HelpCircle, RotateCcw, Sparkles, X } from 'lucide-react';
import { useRecitationStore } from '@/stores/recitation-store';
import { SURAHS } from '@/data/surahs';
import { persistEvaluatedSession } from './recitation-persistence';
import { computeReviewStats, deriveSuggestedRating } from './review-stats';

export const VisualReviewPanel: React.FC = () => {
  const { isReviewOpen, setIsReviewOpen, evaluatedWords, recognitionConfidence, resetRecitation } = useRecitationStore();
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  if (!isReviewOpen || evaluatedWords.length === 0) return null;

  const stats = computeReviewStats(evaluatedWords);
  const rating = deriveSuggestedRating(stats).rating;
  const unclear = (recognitionConfidence !== null && recognitionConfidence < 65) || stats.evaluatedWords === 0;
  const incomplete = stats.uncertain + stats.omissions > 0;
  const flawless = !unclear && !incomplete && stats.errorCount === 0;

  const result = unclear
    ? { title: 'نحتاج نسمعك بوضوح أكثر', description: 'الصوت لم يكن واضحًا بما يكفي للحكم على حفظك.', advice: 'جرّب التسميع مرة أخرى في مكان هادئ، وبصوت أقرب إلى الميكروفون.' }
    : flawless
    ? { title: 'حفظك متقن، ما شاء الله', description: 'سمّعت هذا المقطع بسلاسة، دون ملاحظات على النطق.', advice: 'واصل حفظك، وارجع لهذا المقطع في مراجعتك القادمة.' }
    : stats.errorCount === 0
    ? { title: 'تسميعك جيد حتى الآن', description: 'الجزء الذي سمعناه بوضوح كان صحيحًا. نحتاج سماع الباقي لتقييم المقطع كاملًا.', advice: 'أعد تسميع المقطع بصوت واضح لتطمئن على حفظه كاملًا.' }
    : rating === 1
    ? { title: 'هذا المقطع يحتاج مراجعة', description: 'رصدنا عدة تعثرات في التسميع. مراجعة قصيرة تساعدك على تثبيته.', advice: 'اقرأ المقطع بهدوء، واستمع إليه، ثم أعد تسميعه من الذاكرة.' }
    : { title: 'حفظك جيد، ويحتاج تثبيتًا بسيطًا', description: 'سمّعت المقطع مع بعض التعثر في النطق.', advice: 'راجع المواضع المعلّمة بالأصفر في المصحف، ثم جرّب تسميعها مرة أخرى.' };

  const surahNumbers = [...new Set(evaluatedWords.map(word => word.surahNumber).filter(Boolean))];
  const surah = surahNumbers.length === 1 ? SURAHS.find(item => item.number === surahNumbers[0]) : undefined;
  const ayahNumbers = evaluatedWords.map(word => word.ayahNumber).filter((number): number is number => number !== undefined);
  const firstAyah = Math.min(...ayahNumbers);
  const lastAyah = Math.max(...ayahNumbers);
  const subtitle = surah && ayahNumbers.length > 0
    ? `سورة ${surah.nameArabic} · ${firstAyah === lastAyah ? `الآية ${firstAyah}` : `الآيات ${firstAyah}–${lastAyah}`}`
    : 'ملخص جلسة التسميع';
  const ResultIcon = unclear ? HelpCircle : flawless ? Sparkles : BookOpen;

  const close = () => {
    setIsReviewOpen(false);
    setSaveError(null);
  };

  const continueRecitation = async () => {
    if (isSaving) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      await persistEvaluatedSession({ advanceWorkflow: true });
      close();
    } catch {
      setSaveError('تعذر حفظ النتيجة. حاول مرة أخرى.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isReviewOpen} onOpenChange={open => { if (!open) close(); }}>
      <DialogBackdrop className="reader-dialog-backdrop" />
      <DialogContent data-testid="visual-review-panel" className="reader-dialog recitation-result" dir="rtl">
        <div className="reader-dialog-heading">
          <div>
            <DialogTitle>نتيجة التسميع</DialogTitle>
            <DialogDescription>{subtitle}</DialogDescription>
          </div>
          <DialogClose className="reader-icon-button" aria-label="إغلاق النتيجة"><X size={22} aria-hidden="true" /></DialogClose>
        </div>

        <div className="recitation-result-summary" data-result={unclear ? 'unclear' : flawless ? 'flawless' : 'review'}>
          <div className="recitation-result-icon"><ResultIcon size={32} aria-hidden="true" /></div>
          <h3>{result.title}</h3>
          <p>{result.description}</p>
        </div>

        <div className="recitation-result-advice">
          <h4>خطوتك القادمة</h4>
          <p>{result.advice}</p>
        </div>

        {saveError && <p role="alert" className="recitation-result-error">{saveError}</p>}
        <div className="recitation-result-actions">
          <button className="reader-setting-action reader-primary-action" disabled={isSaving} onClick={() => void continueRecitation()}>
            {isSaving ? 'جارٍ حفظ النتيجة…' : 'متابعة'}<ArrowLeft size={18} aria-hidden="true" />
          </button>
          <button className="reader-setting-action" disabled={isSaving} onClick={() => { close(); resetRecitation(); }}>
            <RotateCcw size={18} aria-hidden="true" />تسميع مرة أخرى
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

import { WordAlignmentResult } from '@/alignment/types';
import { ReviewLog, ReviewRating } from '@/db';
import { getPageOfAyah } from '@/data/mushaf-layout';
import { useActiveRecallStore } from '@/stores/active-recall-store';
import { useHeatmapStore, BatchReviewItem } from '@/stores/heatmap-store';
import { FSRSRating, useRecitationStore } from '@/stores/recitation-store';
import { useSessionStore } from '@/stores/session-store';
import { useAchievementStore } from '@/stores/achievement-store';
import { computeReviewStats, deriveSuggestedRating } from './review-stats';

export interface PersistSessionOptions {
  /** Explicit FSRS rating from the user; when omitted, derives per-ayah ratings automatically. */
  explicitRating?: FSRSRating;
  /** Measured recording duration in ms (falls back to store duration or 600ms/word). */
  durationMs?: number;
  /** Whether to advance acquisition / retention workflows after persisting. */
  advanceWorkflow?: boolean;
}

/**
 * Persists a finished recitation session cleanly with per-ayah error attribution:
 * - Each recited ayah gets only its own error_count and error_positions
 * - Batches DB updates and reloads the heatmap once
 * - Avoids duplicating review logs or session counts if the user re-opens
 *   VisualReviewPanel and confirms or overrides the auto-saved rating
 */
export async function persistEvaluatedSession(
  options: PersistSessionOptions = {}
): Promise<void> {
  const recState = useRecitationStore.getState();
  const activeRecall = useActiveRecallStore.getState();
  const session = useSessionStore.getState();
  const heatmap = useHeatmapStore.getState();

  const {
    evaluatedWords,
    alignmentAccuracy,
    recognitionConfidence,
    lastDurationMs,
    sessionPersistence,
  } = recState;
  const { mode, currentAyah } = activeRecall;

  // Group words per distinct verseKey so errors in one ayah never taint another
  const wordsByAyah = new Map<string, WordAlignmentResult[]>();
  const fallbackSurah = currentAyah?.surahNumber ?? session.currentSurah ?? 1;
  const fallbackAyah = currentAyah?.ayahNumber ?? 1;

  for (const word of evaluatedWords) {
    const sNum = word.surahNumber ?? fallbackSurah;
    const aNum = word.ayahNumber ?? fallbackAyah;
    const key = `${sNum}:${aNum}`;
    const list = wordsByAyah.get(key) ?? [];
    list.push(word);
    wordsByAyah.set(key, list);
  }

  if (wordsByAyah.size === 0 && currentAyah) {
    wordsByAyah.set(`${currentAyah.surahNumber}:${currentAyah.ayahNumber}`, []);
  }

  const totalWords = Math.max(1, evaluatedWords.length);
  const effectiveDurationMs =
    options.durationMs && options.durationMs > 0
      ? options.durationMs
      : lastDurationMs > 0
      ? lastDurationMs
      : totalWords * 600;

  const overallStats = computeReviewStats(evaluatedWords);
  const overallAcousticUncertain =
    (recognitionConfidence !== null && recognitionConfidence < 65) ||
    overallStats.evaluatedWords === 0 ||
    overallStats.uncertain === overallStats.totalWords;
  const effectiveOverallRating: FSRSRating =
    options.explicitRating ??
    (overallAcousticUncertain ? 3 : deriveSuggestedRating(overallStats).rating);

  const batchItems: BatchReviewItem[] = [];
  let perfectAyahCount = 0;

  for (const [verseKey, ayahWords] of wordsByAyah.entries()) {
    const stats = computeReviewStats(ayahWords);
    const isAcousticUncertain =
      (recognitionConfidence !== null && recognitionConfidence < 65) ||
      (ayahWords.length > 0 &&
        (stats.evaluatedWords === 0 || stats.uncertain === stats.totalWords));

    const ayahRating: FSRSRating =
      options.explicitRating ??
      (isAcousticUncertain ? 3 : deriveSuggestedRating(stats).rating);

    const isUncertainVerdict = isAcousticUncertain && ayahRating !== 1;
    const errorPositions: ReviewLog['error_positions'] = ayahWords
      .filter((w) => w.status === 'substitution' || w.status === 'repetition')
      .map((w) => ({
        word_index: w.wordIndex,
        expected: w.uthmaniText,
        actual: w.detectedPhonemes || undefined,
        error_type:
          w.status as ReviewLog['error_positions'][number]['error_type'],
      }));

    const ayahDurationMs =
      ayahWords.length > 0
        ? Math.round((effectiveDurationMs * ayahWords.length) / totalWords)
        : effectiveDurationMs;

    const ayahAccuracy =
      ayahWords.length > 0 ? stats.recallAccuracy / 100 : alignmentAccuracy / 100;

    batchItems.push({
      verseKey,
      rating: ayahRating as ReviewRating,
      metadata: {
        recording_duration_ms: ayahDurationMs,
        alignment_confidence: ayahAccuracy,
        error_count: stats.errorCount,
        error_positions: errorPositions,
        result_status: isUncertainVerdict || stats.uncertain + stats.omissions > 0 ? 'needs_review' : undefined,
      },
    });

    const ayahFlawless =
      ayahRating >= 3 &&
      !isAcousticUncertain &&
      stats.recallAccuracy === 100 &&
      stats.errorCount === 0 &&
      stats.uncertain + stats.omissions === 0;
    if (ayahFlawless) {
      perfectAyahCount++;
    }
  }

  const allFlawless =
    batchItems.length > 0 && perfectAyahCount === batchItems.length;

  const recitedPages = Array.from(
    new Set(
      Array.from(wordsByAyah.keys()).map((k) => {
        const [sNum, aNum] = k.split(':').map(Number);
        return getPageOfAyah(sNum, aNum) ?? currentAyah?.pageNumber ?? session.currentPage;
      })
    )
  );

  recState.setLastFsrsRating(effectiveOverallRating);

  if (sessionPersistence) {
    // Already persisted automatically when recording stopped.
    // Only touch IndexedDB if the user explicitly chose a different rating.
    if (
      options.explicitRating !== undefined &&
      options.explicitRating !== sessionPersistence.rating
    ) {
      const updatedEntries = await heatmap.replaceBatchReviewsAndUpdate(
        sessionPersistence.entries,
        batchItems
      );
      useRecitationStore.getState().setSessionPersistence({
        rating: effectiveOverallRating,
        entries: updatedEntries,
      });
      await useAchievementStore.getState().refreshEvaluations();
      if (mode === 'acquisition') {
        activeRecall.recordAcquisitionResult(allFlawless);
      }
    }

    if (options.advanceWorkflow && mode === 'retention') {
      activeRecall.nextRetentionCard();
    }
    return;
  }

  // First persistence for this session
  session.incrementRecitedCount();
  const entries = await heatmap.recordBatchReviewsAndUpdate(batchItems);
  useRecitationStore.getState().setSessionPersistence({
    rating: effectiveOverallRating,
    entries,
  });

  recState.recordRecitationComplete(
    batchItems.length || 1,
    perfectAyahCount,
    effectiveDurationMs,
    recitedPages.length > 0 ? recitedPages : [currentAyah?.pageNumber ?? session.currentPage]
  );

  if (mode === 'acquisition') {
    activeRecall.recordAcquisitionResult(allFlawless);
  } else if (options.advanceWorkflow && mode === 'retention') {
    activeRecall.nextRetentionCard();
  }
}

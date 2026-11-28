import 'fake-indexeddb/auto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { getDatabase } from '../db';
import { persistEvaluatedSession } from '../components/hud/recitation-persistence';
import { useRecitationStore } from '../stores/recitation-store';
import { useActiveRecallStore, AyahTarget } from '../stores/active-recall-store';
import { useSessionStore } from '../stores/session-store';
import { usePWAStore } from '../stores/pwa-store';

function makeAyahTarget(surah: number, ayah: number, page = 1): AyahTarget {
  return {
    surahNumber: surah,
    surahNameArabic: `سورة ${surah}`,
    ayahNumber: ayah,
    globalAyahNumber: ayah,
    pageNumber: page,
    juzNumber: 1,
    textUthmani: 'بِسْمِ ٱللَّهِ',
  };
}

describe('Audit fixes — persistence, retention queue, rendering & PWA/WASM checks', () => {
  beforeEach(async () => {
    const db = getDatabase();
    await db.memory_cards.clear();
    await db.review_logs.clear();
    await db.achievements.clear();

    useRecitationStore.getState().resetRecitation();
    useActiveRecallStore.setState({
      mode: 'acquisition',
      currentAyah: null,
      retentionQueue: [],
      retentionQueueIndex: 0,
      consecutiveFlawlessCount: 0,
    });
    useSessionStore.setState({
      currentPage: 1,
      currentSurah: 1,
      todayRecitedCount: 0,
    });
  });

  it('attributes errors per ayah in multi-ayah sessions and handles rating overrides idempotently', async () => {
    const recStore = useRecitationStore.getState();
    useActiveRecallStore.getState().setCurrentAyah(makeAyahTarget(1, 1, 1));

    recStore.setEvaluatedWords([
      // 1:1 -> flawless (2 words)
      {
        surahNumber: 1,
        ayahNumber: 1,
        wordIndex: 0,
        uthmaniText: 'بِسْمِ',
        expectedPhonemes: 'b i s m i',
        detectedPhonemes: 'b i s m i',
        status: 'correct',
      },
      {
        surahNumber: 1,
        ayahNumber: 1,
        wordIndex: 1,
        uthmaniText: 'ٱللَّهِ',
        expectedPhonemes: 'l l a h i',
        detectedPhonemes: 'l l a h i',
        status: 'correct',
      },
      // 1:2 -> 1 substitution, 1 omission (2 words)
      {
        surahNumber: 1,
        ayahNumber: 2,
        wordIndex: 0,
        uthmaniText: 'ٱلْحَمْدُ',
        expectedPhonemes: 'l h a m d u',
        detectedPhonemes: 'l x a m d u',
        status: 'substitution',
      },
      {
        surahNumber: 1,
        ayahNumber: 2,
        wordIndex: 1,
        uthmaniText: 'لِلَّهِ',
        expectedPhonemes: 'l i l l a h i',
        detectedPhonemes: '',
        status: 'omission',
      },
    ]);

    await persistEvaluatedSession({ durationMs: 4000 });

    const db = getDatabase();
    const logsAfterAuto = await db.review_logs.toArray();
    expect(logsAfterAuto).toHaveLength(2);

    const log1 = logsAfterAuto.find((l) => l.target_id === '1:1')!;
    const log2 = logsAfterAuto.find((l) => l.target_id === '1:2')!;

    // 1:1 has zero errors and Easy (4) rating
    expect(log1.error_count).toBe(0);
    expect(log1.error_positions).toHaveLength(0);
    expect(log1.rating).toBe(4);
    expect(log1.recording_duration_ms).toBe(2000);

    // 1:2 gets ONLY its own errors (not copied onto 1:1)
    expect(log2.error_count).toBe(2);
    expect(log2.error_positions).toHaveLength(2);
    expect(log2.error_positions.map((e) => e.error_type)).toEqual(['substitution', 'omission']);
    expect(log2.rating).toBe(1);
    expect(log2.recording_duration_ms).toBe(2000);

    expect(useSessionStore.getState().todayRecitedCount).toBe(1);
    expect(useRecitationStore.getState().sessionPersistence).not.toBeNull();

    // Override rating from VisualReviewPanel: should replace in-place, not duplicate
    await persistEvaluatedSession({ explicitRating: 3, advanceWorkflow: true });

    const logsAfterOverride = await db.review_logs.toArray();
    expect(logsAfterOverride).toHaveLength(2);
    expect(logsAfterOverride.every((l) => l.rating === 3)).toBe(true);
    expect(useSessionStore.getState().todayRecitedCount).toBe(1);
    expect(useRecitationStore.getState().lastFsrsRating).toBe(3);
  });

  it('setRetentionQueue preserves currentAyah when preserveCurrentAyah is true', () => {
    const store = useActiveRecallStore.getState();
    const chosen = makeAyahTarget(2, 255, 42);
    const queue = [makeAyahTarget(1, 1, 1), makeAyahTarget(112, 1, 604)];

    store.setCurrentAyah(chosen);
    store.setRetentionQueue(queue, { preserveCurrentAyah: true });

    expect(useActiveRecallStore.getState().currentAyah?.surahNumber).toBe(2);
    expect(useActiveRecallStore.getState().currentAyah?.ayahNumber).toBe(255);
    expect(useActiveRecallStore.getState().retentionQueue).toHaveLength(2);

    // Without preserveCurrentAyah, queue[0] becomes currentAyah
    store.setRetentionQueue(queue);
    expect(useActiveRecallStore.getState().currentAyah?.surahNumber).toBe(1);
    expect(useActiveRecallStore.getState().currentAyah?.ayahNumber).toBe(1);
  });

  it('initPWA attaches global listeners idempotently across repeated invocations', () => {
    const addEventListener = vi.fn();
    vi.stubGlobal('window', {
      addEventListener,
      matchMedia: () => ({ matches: false }),
    });

    try {
      usePWAStore.getState().initPWA();
      const firstCount = addEventListener.mock.calls.length;
      usePWAStore.getState().initPWA();
      usePWAStore.getState().initPWA();
      expect(firstCount).toBeGreaterThan(0);
      expect(addEventListener.mock.calls.length).toBe(firstCount);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('verifies static audit fixes for GhostAyah omissions, font preload, Math.random removal & Sherpa WASM OfflineRecognizer', () => {
    const root = process.cwd();

    const ghostCode = fs.readFileSync(path.join(root, 'src/components/mushaf/GhostAyah.tsx'), 'utf-8');
    expect(ghostCode).toContain("evalStatus === 'omission'");
    expect(ghostCode).toContain('كلمة منسية / لم تُقرأ ✗');

    const layoutCode = fs.readFileSync(path.join(root, 'src/app/layout.tsx'), 'utf-8');
    expect(layoutCode).toContain('/fonts/UthmanicHafs1_Ver09_fixed.woff2');
    expect(layoutCode).not.toContain('UthmanicHafs1_Ver09.woff2');

    const hudCode = fs.readFileSync(path.join(root, 'src/components/hud/RecitationHUD.tsx'), 'utf-8');
    expect(hudCode).not.toContain('Math.random()');

    const engineCode = fs.readFileSync(path.join(root, 'src/audio/tasmee-engine.ts'), 'utf-8');
    const browserBranch = engineCode.slice(engineCode.indexOf('// Browser environment'));
    expect(browserBranch).toContain('OfflineRecognizer');
    expect(browserBranch).not.toContain('createOfflineRecognizer');
  });
});

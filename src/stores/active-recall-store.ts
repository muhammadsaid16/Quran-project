import { create } from 'zustand';

export type RecallMode = 'acquisition' | 'retention' | 'transition';

export type GhostTextLevel =
  | 'level1_concealed'
  | 'level2_first_words'
  | 'level3_landmarks'
  | 'visible'
  // Backwards compatibility aliases
  | 'hidden'
  | 'initial_prompt'
  | 'keywords';

export interface AyahTarget {
  surahNumber: number;
  surahNameArabic: string;
  ayahNumber: number;
  globalAyahNumber: number;
  pageNumber: number;
  juzNumber: number;
  textUthmani: string;
  keyWords?: string[];
  firstWord?: string;
  dueReason?: string;
}

export interface TransitionTarget {
  fromAyah: {
    surahNumber: number;
    ayahNumber: number;
    textEnding: string;
    pageNumber: number;
  };
  toAyah: {
    surahNumber: number;
    ayahNumber: number;
    textBeginning: string;
    pageNumber: number;
  };
  isPageBoundary: boolean;
}

export type AcquisitionStep =
  | 'read' // Read & listen to original text
  | 'ghost' // Engage Ghost Text
  | 'recite' // Reciting into microphone
  | 'review' // Reviewing errors
  | 'transition_challenge' // Break-the-melody link challenge
  | 'mastered'; // Full mastery achieved

export interface ActiveRecallState {
  mode: RecallMode;
  ghostTextLevel: GhostTextLevel;
  activeAyahIndex: number;
  revealedAyahIds: number[];
  revealedWordIndices: Record<number, number[]>; // ayahId -> array of revealed word indices
  /**
   * Anchor for "recited up to here": once the reciter locates an ayah by voice
   * (or via the spotter), that ayah and every ayah before it in the same surah
   * stay visible so subsequent ayahs remain concealed for active recall.
   * Encoded with `ayahStateKey` (surah * 1000 + ayah).
   */
  revealFromKey: number | null;
  currentAyah: AyahTarget | null;
  transitionTarget: TransitionTarget | null;
  transitionPauseDetected: boolean;
  isHintRevealed: boolean;
  recallSessionActive: boolean;

  // Acquisition mode specifics
  acquisitionStep: AcquisitionStep;
  consecutiveFlawlessCount: number;

  // Retention mode queue
  retentionQueue: AyahTarget[];
  retentionQueueIndex: number;

  // Page turning animation state
  pageTurnDirection: 'next' | 'prev' | null;

  // Actions
  setMode: (mode: RecallMode) => void;
  setGhostTextLevel: (level: GhostTextLevel) => void;
  cycleGhostTextLevel: () => void;
  setCurrentAyah: (ayah: AyahTarget | null) => void;
  setTransitionTarget: (target: TransitionTarget | null) => void;
  setTransitionPauseDetected: (detected: boolean) => void;
  toggleAyahVisibility: (ayahId: number) => void;
  revealWordHint: (ayahId: number, wordIndex: number) => void;
  setRevealFromKey: (key: number | null) => void;
  clearRevealAnchor: () => void;
  revealFullHint: () => void;
  startRecallSession: (mode: RecallMode) => void;
  stopRecallSession: () => void;
  resetHints: () => void;

  // Acquisition actions
  setAcquisitionStep: (step: AcquisitionStep) => void;
  recordAcquisitionResult: (isFlawless: boolean) => void;
  completeTransitionChallenge: (passed: boolean) => void;
  resetFlawless: () => void;

  // Retention actions
  setRetentionQueue: (
    queue: AyahTarget[],
    options?: { preserveCurrentAyah?: boolean }
  ) => void;
  nextRetentionCard: () => void;
  prevRetentionCard: () => void;

  // Page animation
  setPageTurnDirection: (direction: 'next' | 'prev' | null) => void;
}

export function getGhostTierNumber(level: GhostTextLevel): 1 | 2 | 3 | 0 {
  if (level === 'level1_concealed' || level === 'hidden') return 1;
  if (level === 'level2_first_words' || level === 'initial_prompt') return 2;
  if (level === 'level3_landmarks' || level === 'keywords') return 3;
  return 0; // visible
}

export function getGhostTierLabel(level: GhostTextLevel): string {
  const tier = getGhostTierNumber(level);
  switch (tier) {
    case 1:
      return 'المستوى 1: إخفاء كامل';
    case 2:
      return 'المستوى 2: بدايات الآيات';
    case 3:
      return 'المستوى 3: معالم الآيات';
    default:
      return 'النص الكامل (دراسة)';
  }
}

/**
 * True when an ayah falls at or before the "recited up to here" anchor inside
 * the same surah; ayahs in other surahs stay masked.
 */
export function isAyahAtOrBefore(
  ayahKey: number,
  revealFromKey: number | null
): boolean {
  if (revealFromKey === null) return false;
  const anchorSurah = Math.floor(revealFromKey / 1000);
  const surah = Math.floor(ayahKey / 1000);
  // The anchor reveals ayahs up to the located ayah inside its own surah;
  // other surahs stay masked.
  if (surah !== anchorSurah) return false;
  return ayahKey % 1000 <= revealFromKey % 1000;
}

export const useActiveRecallStore = create<ActiveRecallState>((set, get) => ({
  mode: 'acquisition',
  ghostTextLevel: 'visible',
  activeAyahIndex: 0,
  revealedAyahIds: [],
  revealedWordIndices: {},
  revealFromKey: null,
  currentAyah: null,
  transitionTarget: null,
  transitionPauseDetected: false,
  isHintRevealed: false,
  recallSessionActive: false,

  acquisitionStep: 'read',
  consecutiveFlawlessCount: 0,

  retentionQueue: [],
  retentionQueueIndex: 0,

  pageTurnDirection: null,

  setMode: (mode) =>
    set({
      mode,
      acquisitionStep: mode === 'acquisition' ? 'read' : 'recite',
      ghostTextLevel: mode === 'acquisition' ? 'visible' : 'level1_concealed',
      revealFromKey: null,
    }),
  setGhostTextLevel: (ghostTextLevel) =>
    set((state) => {
      let nextStep = state.acquisitionStep;
      if (state.mode === 'acquisition') {
        if (ghostTextLevel === 'visible') {
          nextStep = 'read';
        } else if (state.acquisitionStep === 'read') {
          nextStep = 'recite';
        }
      }
      return {
        ghostTextLevel,
        acquisitionStep: nextStep,
        // Deliberately no revealFromKey reset here: the HUD re-asserts the
        // concealment level every time the microphone starts, and that used
        // to wipe the "readable from the located ayah onwards" anchor the
        // moment the reader pressed the mic — the ayahs after the located one
        // went straight back to ghost text. Anchors are dropped explicitly
        // through clearRevealAnchor() by the hide controls instead.
      };
    }),
  cycleGhostTextLevel: () => {
    const current = get().ghostTextLevel;
    const tier = getGhostTierNumber(current);
    let next: GhostTextLevel;
    if (tier === 1) next = 'level2_first_words';
    else if (tier === 2) next = 'level3_landmarks';
    else if (tier === 3) next = 'visible';
    else next = 'level1_concealed';
    get().setGhostTextLevel(next);
  },

  setCurrentAyah: (currentAyah) => set({ currentAyah, isHintRevealed: false }),
  setTransitionTarget: (transitionTarget) =>
    set({ transitionTarget, isHintRevealed: false, transitionPauseDetected: false }),
  setTransitionPauseDetected: (transitionPauseDetected) => set({ transitionPauseDetected }),

  toggleAyahVisibility: (ayahId) =>
    set((state) => ({
      revealedAyahIds: state.revealedAyahIds.includes(ayahId)
        ? state.revealedAyahIds.filter((id) => id !== ayahId)
        : [...state.revealedAyahIds, ayahId],
    })),

  revealWordHint: (ayahId, wordIndex) =>
    set((state) => {
      const existing = state.revealedWordIndices[ayahId] || [];
      if (existing.includes(wordIndex)) return state;
      return {
        revealedWordIndices: {
          ...state.revealedWordIndices,
          [ayahId]: [...existing, wordIndex],
        },
      };
    }),

  revealFullHint: () => set({ isHintRevealed: true }),

  setRevealFromKey: (revealFromKey) => set({ revealFromKey }),
  clearRevealAnchor: () =>
    set((state) => (state.revealFromKey === null ? {} : { revealFromKey: null })),

  startRecallSession: (mode) =>
    set({
      mode,
      recallSessionActive: true,
      revealedAyahIds: [],
      revealedWordIndices: {},
      revealFromKey: null,
      isHintRevealed: false,
      consecutiveFlawlessCount: 0,
      acquisitionStep: mode === 'acquisition' ? 'read' : 'recite',
      ghostTextLevel: mode === 'acquisition' ? 'visible' : 'level1_concealed',
    }),

  stopRecallSession: () =>
    set({
      recallSessionActive: false,
      isHintRevealed: false,
    }),

  resetHints: () =>
    set({
      revealedAyahIds: [],
      revealedWordIndices: {},
      isHintRevealed: false,
    }),

  setAcquisitionStep: (acquisitionStep) =>
    set((state) => ({
      acquisitionStep,
      ghostTextLevel:
        acquisitionStep === 'read'
          ? 'visible'
          : acquisitionStep === 'ghost' || acquisitionStep === 'recite'
          ? 'level1_concealed'
          : state.ghostTextLevel,
    })),

  recordAcquisitionResult: (isFlawless) =>
    set((state) => {
      if (isFlawless) {
        const newCount = state.consecutiveFlawlessCount + 1;
        const atEndOfQuran =
          state.currentAyah?.surahNumber === 114 && state.currentAyah?.ayahNumber === 6;
        // Gate: On 2nd flawless recitation, enter Transition Challenge to break the melody lock
        return {
          consecutiveFlawlessCount: newCount,
          acquisitionStep:
            newCount >= 2 ? (atEndOfQuran ? 'mastered' : 'transition_challenge') : 'review',
        };
      }
      return {
        consecutiveFlawlessCount: 0,
        acquisitionStep: 'review',
      };
    }),

  completeTransitionChallenge: (passed: boolean) =>
    set((state) => ({
      acquisitionStep: passed ? 'mastered' : 'review',
      consecutiveFlawlessCount: passed ? state.consecutiveFlawlessCount : 1,
    })),

  resetFlawless: () => set({ consecutiveFlawlessCount: 0 }),

  setRetentionQueue: (queue, options) =>
    set((state) => ({
      retentionQueue: queue,
      retentionQueueIndex: 0,
      currentAyah:
        options?.preserveCurrentAyah && state.currentAyah
          ? state.currentAyah
          : queue.length > 0
          ? queue[0]
          : null,
    })),

  nextRetentionCard: () =>
    set((state) => {
      const nextIdx = state.retentionQueueIndex + 1;
      if (nextIdx < state.retentionQueue.length) {
        return {
          retentionQueueIndex: nextIdx,
          currentAyah: state.retentionQueue[nextIdx],
          isHintRevealed: false,
          // Each due card is an independent active-recall attempt: the previous
          // card's "recited up to here" anchor must not reveal this one.
          revealFromKey: null,
          revealedAyahIds: [],
          revealedWordIndices: {},
        };
      }
      return state;
    }),

  prevRetentionCard: () =>
    set((state) => {
      const prevIdx = state.retentionQueueIndex - 1;
      if (prevIdx >= 0) {
        return {
          retentionQueueIndex: prevIdx,
          currentAyah: state.retentionQueue[prevIdx],
          isHintRevealed: false,
          revealFromKey: null,
          revealedAyahIds: [],
          revealedWordIndices: {},
        };
      }
      return state;
    }),

  setPageTurnDirection: (pageTurnDirection) => set({ pageTurnDirection }),
}));

// Dev-only QA handle: lets a browser console (or Playwright) pin the anchor
// and inspect concealment without waiting for a real microphone match.
if (process.env.NODE_ENV !== 'production' && typeof window !== 'undefined') {
  (window as unknown as Record<string, unknown>).__activeRecallStore =
    useActiveRecallStore;
}

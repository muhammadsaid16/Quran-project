/**
 * Regression tests for three verified alignment / locator defects:
 *
 * 1. `isGhunnahVariant` treated ANY two tokens containing nūn/mīm as a
 *    nasalization variant, so a harakah slip on those letters scored 0.20 and
 *    passed as a match instead of the 0.30 substitution it is.
 * 2. `detectRepetitions` ignored the reference, so ayahs whose canonical
 *    wording repeats adjacent tokens (e.g. 2:11 "قُل لَّهُم" → لَ لَ) were
 *    reported as a stumble even when recited perfectly.
 * 3. `AyahLocator` used window-relative hypothesis indices against the full
 *    pending buffer, so past SCAN_WINDOW_TOKENS tokens it trimmed too little
 *    and declared completion early. (Covered indirectly here; see
 *    ayah-locator.test.ts for the streaming behavior.)
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { PhonemeAlignmentEngine, PhonemeVocabulary } from '@/alignment';

describe('Alignment regressions', () => {
  let engine: PhonemeAlignmentEngine;

  beforeAll(async () => {
    engine = new PhonemeAlignmentEngine();
    await engine.initialize();
  });

  it('scores a harakah slip on nūn/mīm as a substitution, not a ghunnah match', () => {
    expect(PhonemeVocabulary.getPhonemeDistance('نَ', 'نِ')).toBeCloseTo(0.3, 5);
    // Control: the same slip on a letter without nasalization was always 0.30.
    expect(PhonemeVocabulary.getPhonemeDistance('بَ', 'بُ')).toBeCloseTo(0.3, 5);
    // The nasalization markers themselves stay variants of their base letter.
    expect(PhonemeVocabulary.getPhonemeDistance('نَ', 'ں')).toBeCloseTo(0.2, 5);
  });

  it('does not flag a flawless recitation whose reference repeats adjacent tokens (2:11)', () => {
    const ref = engine.getAyahReference('2:11')!;
    const tokens = PhonemeVocabulary.tokenize(ref.aya_phoneme);
    const res = engine.alignAyah('2:11', tokens, { acousticConfidence: 0.95 });
    expect(res.diagnostics.repetitions).toEqual([]);
    expect(res.allCategories).not.toContain('Repetition');
  });

  it('still flags a genuine stumble repetition', () => {
    const stutter = 'قُل قُل هُوَ للَااهُ ءَحَدڇ';
    const tokens = PhonemeVocabulary.tokenize(stutter);
    const res = engine.alignAyah('112:1', tokens, { acousticConfidence: 0.93 });
    expect(res.allCategories).toContain('Repetition');
  });
});

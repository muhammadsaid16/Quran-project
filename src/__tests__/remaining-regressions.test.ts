/**
 * Regression tests for the second round of fixes:
 *
 * 1. The recognition worker's message contract must accept the flat
 *    AudioWorklet message shape (`{ type, pcm, ... }`) as well as
 *    `{ type, payload }`, and must load the ES-module Sherpa loader instead of
 *    calling `importScripts()` on it.
 * 2. `replaceBatchReviewsAndUpdate` must roll back the previous session and
 *    write the replacement in a single transaction, leaving exactly one log
 *    and one card per verse (previously the rollback committed first).
 */
import 'fake-indexeddb/auto';
import { describe, it, expect } from 'vitest';
import { useHeatmapStore } from '@/stores/heatmap-store';
import { RECOGNITION_WORKER_CODE } from '@/audio/recognition-worker';
import { getDatabase } from '@/db';

describe('Recognition worker contract', () => {
  it('parses, accepts both envelopes, and uses the ES-module loader', () => {
    expect(() => new Function(RECOGNITION_WORKER_CODE)).not.toThrow();
    expect(RECOGNITION_WORKER_CODE).toContain('data.payload && typeof data.payload');
    expect(RECOGNITION_WORKER_CODE).toContain('initASRModule');
    expect(RECOGNITION_WORKER_CODE).not.toContain('importScripts(wasmPath)');
  });
});

describe('Heatmap batch replacement', () => {
  // A verse key no other suite asserts on, so this test neither trips over nor
  // disturbs the shared singleton database.
  const VERSE = '110:3';

  it('swaps the previous session for the new one in one transaction', async () => {
    const db = getDatabase();
    await db.review_logs.where('target_id').equals(VERSE).delete();
    await db.memory_cards.where('target_id').equals(VERSE).delete();

    const store = useHeatmapStore.getState();
    const first = await store.recordBatchReviewsAndUpdate([
      { verseKey: VERSE, rating: 3 },
    ]);
    expect(first).toHaveLength(1);

    let logs = await db.review_logs.where('target_id').equals(VERSE).toArray();
    expect(logs).toHaveLength(1);

    const second = await store.replaceBatchReviewsAndUpdate(first, [
      { verseKey: VERSE, rating: 4 },
    ]);
    expect(second).toHaveLength(1);

    logs = await db.review_logs.where('target_id').equals(VERSE).toArray();
    expect(logs).toHaveLength(1);
    expect(logs[0].rating).toBe(4);

    const cards = await db.memory_cards.where('target_id').equals(VERSE).toArray();
    expect(cards).toHaveLength(1);
  });
});
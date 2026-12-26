import { describe, expect, it } from 'vitest';
import { StorageService, type StorageLike } from '../src/core/StorageService';
import { DEFAULT_MM_CHAMPIONS, DEFAULT_MM_HIGH_SCORES } from '../src/tables/medieval-madness/mmConstants';

function createMemStore(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v)
  };
}

describe('StorageService', () => {
  it('persists options and ranks high scores & royal champions accurately', () => {
    const store = new StorageService(createMemStore());
    const opts = store.loadOptions();
    opts.ballsPerGame = 5;
    opts.viewportMode = 'full_table';
    store.saveOptions(opts);

    const reloaded = store.loadOptions();
    expect(reloaded.ballsPerGame).toBe(5);
    expect(reloaded.viewportMode).toBe('full_table');

    let board = store.loadLeaderboard('medieval_madness', DEFAULT_MM_HIGH_SCORES, DEFAULT_MM_CHAMPIONS);
    expect(store.qualifiesForHighScore(board, 99_000_000)).toBe(true);
    const res = store.recordHighScore(board, 'ace', 99_000_000);
    board = res.board;
    expect(res.rank).toBe(0);
    expect(board.highScores[0].initials).toBe('ACE');
    expect(board.highScores.length).toBe(5);

    const champRes = store.updateChampions(board, 'ace', [{ id: 'castle_crusher', value: 7 }]);
    expect(champRes.titlesWon).toContain('CASTLE CRUSHER');
    expect(champRes.board.champions.find((c) => c.id === 'castle_crusher')?.initials).toBe('ACE');
  });
});

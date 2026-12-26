import {
  DEFAULT_KEY_BINDINGS,
  DEFAULT_OPTIONS,
  type ChampionRecord,
  type GameOptions,
  type HighScoreEntry,
  type TableLeaderboard
} from '../types/game';

const OPTIONS_KEY = 'nmp_options_v1';
const LEADERBOARD_PREFIX = 'nmp_leaderboard_v1_';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export class StorageService {
  private readonly store: StorageLike | null;

  constructor(store?: StorageLike | null) {
    if (store !== undefined) {
      this.store = store;
    } else if (typeof window !== 'undefined' && window.localStorage) {
      this.store = window.localStorage;
    } else {
      this.store = null;
    }
  }

  public loadOptions(): GameOptions {
    if (!this.store) return structuredClone(DEFAULT_OPTIONS);
    try {
      const raw = this.store.getItem(OPTIONS_KEY);
      if (!raw) return structuredClone(DEFAULT_OPTIONS);
      const parsed = JSON.parse(raw) as Partial<GameOptions>;
      return {
        ...DEFAULT_OPTIONS,
        ...parsed,
        keyBindings: {
          ...DEFAULT_KEY_BINDINGS,
          ...(parsed.keyBindings ?? {})
        }
      };
    } catch {
      return structuredClone(DEFAULT_OPTIONS);
    }
  }

  public saveOptions(options: GameOptions): void {
    if (!this.store) return;
    try {
      this.store.setItem(OPTIONS_KEY, JSON.stringify(options));
    } catch {
      // ignore storage quota errors
    }
  }

  public loadLeaderboard(
    tableId: string,
    defaultScores: HighScoreEntry[],
    defaultChampions: ChampionRecord[]
  ): TableLeaderboard {
    const fallback: TableLeaderboard = {
      highScores: structuredClone(defaultScores),
      champions: structuredClone(defaultChampions)
    };
    if (!this.store) return fallback;
    try {
      const raw = this.store.getItem(LEADERBOARD_PREFIX + tableId);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<TableLeaderboard>;
      return {
        highScores:
          Array.isArray(parsed.highScores) && parsed.highScores.length > 0
            ? parsed.highScores
            : fallback.highScores,
        champions:
          Array.isArray(parsed.champions) && parsed.champions.length > 0
            ? parsed.champions
            : fallback.champions
      };
    } catch {
      return fallback;
    }
  }

  public saveLeaderboard(tableId: string, board: TableLeaderboard): void {
    if (!this.store) return;
    try {
      this.store.setItem(LEADERBOARD_PREFIX + tableId, JSON.stringify(board));
    } catch {
      // ignore
    }
  }

  public qualifiesForHighScore(board: TableLeaderboard, score: number): boolean {
    if (score <= 0) return false;
    if (board.highScores.length < 5) return true;
    return score > board.highScores[board.highScores.length - 1].score;
  }

  public recordHighScore(
    board: TableLeaderboard,
    initials: string,
    score: number
  ): { board: TableLeaderboard; rank: number } {
    const clean = initials.toUpperCase().replace(/[^A-Z0-9]/g, '').padEnd(3, 'A').slice(0, 3);
    const entry: HighScoreEntry = {
      initials: clean,
      score: Math.floor(score),
      dateIso: new Date().toISOString().slice(0, 10)
    };
    const nextScores = [...board.highScores, entry]
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
    const rank = nextScores.findIndex((e) => e === entry);
    return {
      board: { ...board, highScores: nextScores },
      rank
    };
  }

  public updateChampions(
    board: TableLeaderboard,
    initials: string,
    candidates: Array<{ id: string; value: number }>
  ): { board: TableLeaderboard; titlesWon: string[] } {
    const clean = initials.toUpperCase().replace(/[^A-Z0-9]/g, '').padEnd(3, 'A').slice(0, 3);
    const titlesWon: string[] = [];
    const nextChampions = board.champions.map((champ) => {
      const cand = candidates.find((c) => c.id === champ.id);
      if (cand && cand.value > champ.value) {
        titlesWon.push(champ.title);
        return { ...champ, initials: clean, value: cand.value };
      }
      return champ;
    });
    return {
      board: { ...board, champions: nextChampions },
      titlesWon
    };
  }
}

import type { SupportedLocale } from '../data/narrative';

export interface SaveData {
  version: number;
  introCompleted: boolean;
  epilogueCompleted: boolean;
  chapter02Completed: boolean;
  chapter03Completed: boolean;
  chapter04Completed: boolean;
  pandaBestScore: number;
  activeChapter: string;
  lastScene: string;
  locale: SupportedLocale;
  muted: boolean;
  talkedTo: string[];
  updatedAt: number;
}

const STORAGE_KEY = 'two_floors_up_save_v2';

const DEFAULT_SAVE: SaveData = {
  version: 2,
  introCompleted: false,
  epilogueCompleted: false,
  chapter02Completed: false,
  chapter03Completed: false,
  chapter04Completed: false,
  pandaBestScore: 0,
  activeChapter: 'chapter_01',
  lastScene: 'FirstMeetingScene',
  locale: 'ru',
  muted: false,
  talkedTo: [],
  updatedAt: Date.now(),
};

class SaveSystemManager {
  private cache: SaveData | null = null;

  public load(): SaveData {
    if (this.cache) return this.cache;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        this.cache = { ...DEFAULT_SAVE };
        return this.cache;
      }
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      this.cache = {
        ...DEFAULT_SAVE,
        ...parsed,
        locale: parsed.locale ?? 'ru',
        talkedTo: Array.isArray(parsed.talkedTo) ? parsed.talkedTo : [],
      };
      return this.cache;
    } catch {
      this.cache = { ...DEFAULT_SAVE };
      return this.cache;
    }
  }

  public save(patch: Partial<SaveData>): SaveData {
    const next: SaveData = {
      ...this.load(),
      ...patch,
      updatedAt: Date.now(),
    };
    this.cache = next;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota or private-browsing errors cleanly
    }
    return next;
  }

  public markIntroCompleted(): void {
    this.save({
      introCompleted: true,
      lastScene: 'FirstPlayableScene',
    });
  }

  public markEpilogueCompleted(): void {
    this.save({
      epilogueCompleted: true,
    });
  }

  public markChapter02Completed(): void {
    this.save({
      chapter02Completed: true,
    });
  }

  public markChapter03Completed(): void {
    this.save({
      chapter03Completed: true,
    });
  }

  public markChapter04Completed(): void {
    this.save({
      chapter04Completed: true,
    });
  }

  public recordPandaScore(score: number): number {
    const best = Math.max(this.load().pandaBestScore ?? 0, score);
    this.save({ pandaBestScore: best });
    return best;
  }

  public recordInteraction(id: string): void {
    const current = this.load();
    if (!current.talkedTo.includes(id)) {
      this.save({ talkedTo: [...current.talkedTo, id] });
    }
  }

  public hasCompletedIntro(): boolean {
    return this.load().introCompleted;
  }

  public hasCompletedEpilogue(): boolean {
    return this.load().epilogueCompleted;
  }

  public hasCompletedChapter02(): boolean {
    return this.load().chapter02Completed;
  }

  public hasCompletedChapter03(): boolean {
    return this.load().chapter03Completed;
  }

  public hasCompletedChapter04(): boolean {
    return this.load().chapter04Completed;
  }

  public resetStoryProgress(): void {
    const current = this.load();
    this.save({
      introCompleted: false,
      epilogueCompleted: false,
      chapter02Completed: false,
      chapter03Completed: false,
      chapter04Completed: false,
      pandaBestScore: 0,
      activeChapter: 'chapter_01',
      lastScene: 'FirstMeetingScene',
      talkedTo: [],
      muted: current.muted,
      locale: current.locale,
    });
  }
}

export const saveSystem = new SaveSystemManager();

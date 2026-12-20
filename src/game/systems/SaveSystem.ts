import type { SupportedLocale } from '../data/narrative';

export interface SaveData {
  version: number;
  introCompleted: boolean;
  activeChapter: string;
  lastScene: string;
  locale: SupportedLocale;
  muted: boolean;
  talkedTo: string[];
  updatedAt: number;
}

const STORAGE_KEY = 'two_floors_up_save_v1';

const DEFAULT_SAVE: SaveData = {
  version: 1,
  introCompleted: false,
  activeChapter: 'chapter_01',
  lastScene: 'FirstMeetingScene',
  locale: 'en',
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

  public recordInteraction(id: string): void {
    const current = this.load();
    if (!current.talkedTo.includes(id)) {
      this.save({ talkedTo: [...current.talkedTo, id] });
    }
  }

  public hasCompletedIntro(): boolean {
    return this.load().introCompleted;
  }

  public resetStoryProgress(): void {
    const current = this.load();
    this.save({
      introCompleted: false,
      activeChapter: 'chapter_01',
      lastScene: 'FirstMeetingScene',
      talkedTo: [],
      muted: current.muted,
      locale: current.locale,
    });
  }
}

export const saveSystem = new SaveSystemManager();

import type { HeroClassId } from '@four-zones/shared';

export interface HallOfChampionsEntry {
  id: string;
  tableName: string;
  achievement: 'SUN_CROWN_REFORGED' | 'MOR_KAEL_VANQUISHED' | 'VAEL_RIME_VANQUISHED';
  turnCount: number;
  completedAt: string;
  heroes: Array<{
    name: string;
    classId: HeroClassId;
    level: number;
    portraitId?: string;
  }>;
}

const STORAGE_KEY = 'csc_hall_of_champions_v1';

export function loadHallOfChampions(): HallOfChampionsEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HallOfChampionsEntry[]) : [];
  } catch {
    return [];
  }
}

export function recordChampionVictory(entry: HallOfChampionsEntry): HallOfChampionsEntry[] {
  const list = loadHallOfChampions();
  if (list.some((e) => e.id === entry.id)) return list;
  const next = [entry, ...list].slice(0, 20);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // storage unavailable
  }
  return next;
}

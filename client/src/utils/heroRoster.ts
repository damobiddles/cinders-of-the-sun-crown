import type { Hero, SavedHeroRecord } from '@four-zones/shared';

const ROSTER_STORAGE_KEY = 'csc_my_heroes_v1';

export function loadMyHeroes(): SavedHeroRecord[] {
  try {
    const raw = localStorage.getItem(ROSTER_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedHeroRecord[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((r) => r && r.hero && typeof r.hero.id === 'string')
      .sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  } catch {
    return [];
  }
}

export function upsertMyHero(hero: Hero, roomCode?: string): void {
  if (!hero || hero.isAiCompanion) return;
  try {
    const existing = loadMyHeroes().filter((r) => r.hero.id !== hero.id);
    const record: SavedHeroRecord = {
      version: 1,
      hero: JSON.parse(JSON.stringify(hero)) as Hero,
      savedAt: new Date().toISOString(),
      lastRoomCode: roomCode,
    };
    const next = [record, ...existing].slice(0, 16);
    localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // storage unavailable
  }
}

export function deleteMyHero(heroId: string): SavedHeroRecord[] {
  const next = loadMyHeroes().filter((r) => r.hero.id !== heroId);
  try {
    localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function downloadHeroJson(hero: Hero): void {
  const record: SavedHeroRecord = {
    version: 1,
    hero,
    savedAt: new Date().toISOString(),
  };
  const blob = new Blob([JSON.stringify(record, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = hero.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'hero';
  a.href = url;
  a.download = `${safeName}-lv${hero.level ?? 1}.hero.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function parseHeroJsonText(text: string): Hero | null {
  try {
    const parsed = JSON.parse(text) as { hero?: Hero } & Partial<Hero>;
    const candidate = parsed.hero ?? parsed;
    if (candidate && typeof candidate.classId === 'string' && typeof candidate.name === 'string') {
      return candidate as Hero;
    }
    return null;
  } catch {
    return null;
  }
}

export interface PrivateSavedCampaign {
  roomCode: string;
  hostToken: string;
  partySummary: string;
  avgLevel: number;
  gold: number;
  clearedDungeons: number;
  savedAt: string;
}

const CAMPAIGNS_STORAGE_KEY = 'csc_my_campaigns_v1';

export function loadMyCampaigns(): PrivateSavedCampaign[] {
  try {
    const raw = localStorage.getItem(CAMPAIGNS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PrivateSavedCampaign[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((c) => c && typeof c.roomCode === 'string' && typeof c.hostToken === 'string')
      .sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  } catch {
    return [];
  }
}

export function upsertMyCampaign(entry: PrivateSavedCampaign): void {
  try {
    const existing = loadMyCampaigns().filter((c) => c.roomCode !== entry.roomCode);
    const next = [entry, ...existing].slice(0, 12);
    localStorage.setItem(CAMPAIGNS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function deleteMyCampaign(roomCode: string): PrivateSavedCampaign[] {
  const next = loadMyCampaigns().filter((c) => c.roomCode !== roomCode);
  try {
    localStorage.setItem(CAMPAIGNS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

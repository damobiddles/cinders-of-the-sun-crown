import type { GameRoomState, Hero, SavedHeroRecord } from '@four-zones/shared';

const LEGACY_ROSTER_KEY = 'csc_my_heroes_v1';
const LEGACY_CAMPAIGNS_KEY = 'csc_my_campaigns_v1';
const ROSTER_STORAGE_KEY = 'csc_my_heroes_v2_me';

// One-time Master Edition (1.7) clean-slate wipe of legacy browser-saved characters & tables
try {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(LEGACY_ROSTER_KEY);
    localStorage.removeItem(LEGACY_CAMPAIGNS_KEY);
  }
} catch {
  // ignore storage errors
}

function heroIdentityKey(h: Hero): string {
  return `${(h.name ?? '').trim().toLowerCase()}::${h.classId}`;
}

function deduplicateHeroes(records: SavedHeroRecord[]): SavedHeroRecord[] {
  const byKey = new Map<string, SavedHeroRecord>();
  const sorted = [...records].sort((a, b) => {
    const lvlDiff = (b.hero.level ?? 1) - (a.hero.level ?? 1);
    if (lvlDiff !== 0) return lvlDiff;
    const xpDiff = (b.hero.xp ?? 0) - (a.hero.xp ?? 0);
    if (xpDiff !== 0) return xpDiff;
    return b.savedAt.localeCompare(a.savedAt);
  });
  for (const rec of sorted) {
    const key = heroIdentityKey(rec.hero);
    if (!byKey.has(key)) {
      byKey.set(key, rec);
    }
  }
  return Array.from(byKey.values()).sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

export function loadMyHeroes(): SavedHeroRecord[] {
  try {
    const raw = localStorage.getItem(ROSTER_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedHeroRecord[];
    if (!Array.isArray(parsed)) return [];
    const valid = parsed.filter((r) => r && r.hero && typeof r.hero.id === 'string');
    const deduped = deduplicateHeroes(valid);
    if (deduped.length !== valid.length) {
      localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify(deduped));
    }
    return deduped;
  } catch {
    return [];
  }
}

export function upsertMyHero(hero: Hero, roomCode?: string): void {
  if (!hero || hero.isAiCompanion) return;
  try {
    const all = loadMyHeroes();
    const key = heroIdentityKey(hero);
    const prevSame = all.find((r) => r.hero.id === hero.id || heroIdentityKey(r.hero) === key);
    // Guard: don't let a brand-new Lv 1 starter overwrite a higher-level veteran of the same default name
    if (
      prevSame &&
      prevSame.hero.id !== hero.id &&
      (hero.level ?? 1) === 1 &&
      (hero.xp ?? 0) === 0 &&
      ((prevSame.hero.level ?? 1) > 1 || (prevSame.hero.xp ?? 0) > 0)
    ) {
      return;
    }
    const existing = all.filter((r) => r.hero.id !== hero.id && heroIdentityKey(r.hero) !== key);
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
  tableName?: string;
  role?: 'HOST' | 'GUEST';
  hostToken?: string;
  partySummary: string;
  avgLevel: number;
  gold: number;
  clearedDungeons: number;
  clearedMegaDungeons?: number;
  totalDungeons?: number;
  totalMegaDungeons?: number;
  savedAt: string;
  /** Portable full campaign snapshot stored privately on the host's device so saves survive Render redeploys */
  snapshot?: GameRoomState;
}

const CAMPAIGNS_STORAGE_KEY = 'csc_my_campaigns_v2_me';

export function buildCompactCampaignSnapshot(room: GameRoomState): GameRoomState {
  return {
    ...room,
    combatLog: (room.combatLog ?? []).slice(-25),
    chatMessages: (room.chatMessages ?? []).slice(-20),
    overland: room.overland
      ? {
          ...room.overland,
          overlandLog: (room.overland.overlandLog ?? []).slice(-25),
        }
      : null,
  };
}

export function loadMyCampaigns(): PrivateSavedCampaign[] {
  try {
    const raw = localStorage.getItem(CAMPAIGNS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PrivateSavedCampaign[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((c) => c && typeof c.roomCode === 'string')
      .sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  } catch {
    return [];
  }
}

export function upsertMyCampaign(entry: PrivateSavedCampaign): void {
  const existing = loadMyCampaigns().filter((c) => c.roomCode !== entry.roomCode);
  const next = [entry, ...existing].slice(0, 12);
  try {
    localStorage.setItem(CAMPAIGNS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // If localStorage quota is tight, strip snapshots from older campaigns and retry
    try {
      const trimmed = next.map((c, idx) => (idx === 0 ? c : { ...c, snapshot: undefined }));
      localStorage.setItem(CAMPAIGNS_STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // ignore
    }
  }
}

export function renameMyCampaign(roomCode: string, tableName: string): PrivateSavedCampaign[] {
  const clean = tableName.trim().slice(0, 40);
  const next = loadMyCampaigns().map((c) =>
    c.roomCode === roomCode
      ? {
          ...c,
          tableName: clean || undefined,
          snapshot: c.snapshot ? { ...c.snapshot, tableName: clean || c.snapshot.tableName } : undefined,
        }
      : c
  );
  try {
    localStorage.setItem(CAMPAIGNS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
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

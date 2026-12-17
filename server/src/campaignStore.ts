import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  LEGACY_PATH_LAIR_HEXES,
  MOR_KAEL_DUNGEON,
  SOOTFALL_SETTLEMENT,
  VAEL_RIME_DUNGEON,
  buildInitialPathLairs,
  syncHeroSpellbook,
  syncHeroUtilityRelic,
  type GameRoomState,
} from '@four-zones/shared';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve(__dirname, '../data/campaigns');

export interface SavedCampaignMeta {
  roomCode: string;
  partySummary: string;
  avgLevel: number;
  gold: number;
  clearedDungeons: number;
  savedAt: string;
}

const MASTER_EDITION_SCHEMA_VERSION = 2;

let dirEnsured = false;
function ensureDir(): void {
  if (dirEnsured) return;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  // One-time Master Edition (1.7) clean-slate wipe: remove any legacy pre-v2 tables on server boot
  try {
    for (const file of fs.readdirSync(DATA_DIR)) {
      if (!file.endsWith('.json')) continue;
      const fullPath = path.join(DATA_DIR, file);
      try {
        const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8')) as { _schemaVersion?: number };
        if (parsed._schemaVersion !== MASTER_EDITION_SCHEMA_VERSION) {
          fs.unlinkSync(fullPath);
        }
      } catch {
        fs.unlinkSync(fullPath);
      }
    }
  } catch {
    // ignore cleanup errors
  }
  dirEnsured = true;
}

const pendingSaveTimers = new Map<string, NodeJS.Timeout>();
const pendingSaveRooms = new Map<string, GameRoomState>();

function sanitizeRoomCode(roomCode: string): string {
  return String(roomCode ?? '').toUpperCase().replace(/[^A-Z0-9_-]/g, '');
}

export function saveCampaignToDisk(room: GameRoomState): void {
  if (room.mode !== 'CAMPAIGN') return;
  const code = sanitizeRoomCode(room.roomCode);
  if (!code) return;
  const existing = pendingSaveTimers.get(code);
  if (existing) clearTimeout(existing);
  pendingSaveRooms.set(code, room);
  // Debounced async atomic JSON write so button presses never block on disk I/O
  const timer = setTimeout(() => {
    pendingSaveTimers.delete(code);
    const snapshot = pendingSaveRooms.get(code) ?? room;
    pendingSaveRooms.delete(code);
    ensureDir();
    const filePath = path.join(DATA_DIR, `${code}.json`);
    const tmpPath = `${filePath}.tmp`;
    const payload = JSON.stringify({ ...snapshot, _schemaVersion: MASTER_EDITION_SCHEMA_VERSION });
    void fs.promises
      .writeFile(tmpPath, payload, 'utf8')
      .then(() => fs.promises.rename(tmpPath, filePath))
      .catch(() => {});
  }, 450);
  pendingSaveTimers.set(code, timer);
}

export function flushPendingSavesSync(): void {
  if (pendingSaveTimers.size === 0) return;
  ensureDir();
  for (const [code, timer] of pendingSaveTimers.entries()) {
    clearTimeout(timer);
    const snapshot = pendingSaveRooms.get(code);
    if (!snapshot) continue;
    try {
      const filePath = path.join(DATA_DIR, `${code}.json`);
      const tmpPath = `${filePath}.tmp`;
      const payload = JSON.stringify({ ...snapshot, _schemaVersion: MASTER_EDITION_SCHEMA_VERSION });
      fs.writeFileSync(tmpPath, payload, 'utf8');
      fs.renameSync(tmpPath, filePath);
    } catch {
      // ignore flush error on shutdown
    }
  }
  pendingSaveTimers.clear();
  pendingSaveRooms.clear();
}

export function loadCampaignFromDisk(roomCode: string): GameRoomState | null {
  ensureDir();
  const safeCode = sanitizeRoomCode(roomCode);
  if (!safeCode) return null;
  const filePath = path.join(DATA_DIR, `${safeCode}.json`);
  if (!fs.existsSync(filePath)) return null;
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as GameRoomState;
    // Migrate legacy hub town display name ("Alderhold") -> "Wick (Hub Town)"
    const hub = parsed.overland?.settlements?.alderhold;
    if (hub && hub.name.includes('Alderhold')) {
      hub.name = 'Wick (Hub Town)';
    }
    // Auto-migrate un-cleared legacy Path Lairs to the new frontier biome hexes
    if (parsed.overland?.pathLairs) {
      const freshLairs = buildInitialPathLairs();
      for (const [lairId, legacyHexes] of Object.entries(LEGACY_PATH_LAIR_HEXES)) {
        const existing = parsed.overland.pathLairs[lairId];
        const target = freshLairs[lairId];
        if (existing && target && !existing.cleared && legacyHexes.includes(existing.hexId)) {
          existing.hexId = target.hexId;
          existing.rumorHint = target.rumorHint;
        }
      }
    }
    // Auto-inject Sootfall village (26,15) & The Black Spire of Mor-Kael (29,15) into legacy saved campaigns
    if (parsed.overland?.hexes) {
      if (parsed.overland.settlements && !parsed.overland.settlements.sootfall && parsed.overland.hexes[SOOTFALL_SETTLEMENT.hexId]) {
        parsed.overland.settlements.sootfall = { ...SOOTFALL_SETTLEMENT };
        parsed.overland.hexes[SOOTFALL_SETTLEMENT.hexId].settlementId = SOOTFALL_SETTLEMENT.id;
        parsed.overland.hexes[SOOTFALL_SETTLEMENT.hexId].passable = true;
      }
      if (parsed.overland.dungeons && !parsed.overland.dungeons.mor_kael && parsed.overland.hexes[MOR_KAEL_DUNGEON.hexId]) {
        parsed.overland.dungeons.mor_kael = { ...MOR_KAEL_DUNGEON };
        parsed.overland.hexes[MOR_KAEL_DUNGEON.hexId].dungeonId = MOR_KAEL_DUNGEON.id;
        parsed.overland.hexes[MOR_KAEL_DUNGEON.hexId].terrain = 'VOLCANO';
        parsed.overland.hexes[MOR_KAEL_DUNGEON.hexId].passable = true;
      }
      if (parsed.overland.dungeons && !parsed.overland.dungeons.vael_rime && parsed.overland.hexes[VAEL_RIME_DUNGEON.hexId]) {
        parsed.overland.dungeons.vael_rime = { ...VAEL_RIME_DUNGEON };
        parsed.overland.hexes[VAEL_RIME_DUNGEON.hexId].dungeonId = VAEL_RIME_DUNGEON.id;
        parsed.overland.hexes[VAEL_RIME_DUNGEON.hexId].terrain = 'MOUNTAIN';
        parsed.overland.hexes[VAEL_RIME_DUNGEON.hexId].passable = true;
      }
    }
    if (Array.isArray(parsed.heroes)) {
      for (const h of parsed.heroes) {
        syncHeroSpellbook(h);
        syncHeroUtilityRelic(h);
      }
    }
    return parsed;
  } catch {
    return null;
  }
}

export function listSavedCampaigns(): SavedCampaignMeta[] {
  ensureDir();
  const files = fs.readdirSync(DATA_DIR).filter((f) => f.endsWith('.json'));
  const out: SavedCampaignMeta[] = [];
  for (const file of files) {
    try {
      const state = JSON.parse(
        fs.readFileSync(path.join(DATA_DIR, file), 'utf8')
      ) as GameRoomState;
      const avgLevel =
        state.heroes.length > 0
          ? Math.round(
              state.heroes.reduce((s, h) => s + (h.level ?? 1), 0) / state.heroes.length
            )
          : 1;
      const clearedDungeons = state.overland
        ? Object.values(state.overland.dungeons).filter((d) => d.cleared).length
        : 0;
      const stat = fs.statSync(path.join(DATA_DIR, file));
      out.push({
        roomCode: state.roomCode,
        partySummary: state.heroes.map((h) => `${h.name} (Tier ${h.milestonesEarned ?? 0})`).join(', '),
        avgLevel,
        gold: state.partyGold ?? 0,
        clearedDungeons,
        savedAt: stat.mtime.toISOString(),
      });
    } catch {
      // skip corrupt file
    }
  }
  return out.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

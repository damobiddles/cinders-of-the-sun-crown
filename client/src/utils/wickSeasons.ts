export type WickSeasonId = 'REGULAR' | 'FESTIVE' | 'HALLOWEEN' | 'EASTER';
export type WickSeasonOverride = 'AUTO' | WickSeasonId;

export interface SeasonalSceneMeta {
  id: WickSeasonId;
  label: string;
  icon: string;
  title: string;
  greeting: string;
  wickVideoSrc: string;
  wickImageSrc: string;
  ravenVideoSrc: string;
  ravenImageSrc: string;
  particleKind: 'EMBERS' | 'SNOW' | 'LEAVES' | 'PETALS';
  accentColor: string;
}

export const WICK_SEASONS: Record<WickSeasonId, SeasonalSceneMeta> = {
  REGULAR: {
    id: 'REGULAR',
    label: 'Regular',
    icon: '🔥',
    title: 'Wick — The Sun-Crown Watchfire',
    greeting: 'Warm hearthfire, iron gates, and a safe roof before the wilds.',
    wickVideoSrc: '/assets/art/wick/wick-regular.mp4',
    wickImageSrc: '/assets/art/wick/wick-regular.webp',
    ravenVideoSrc: '/assets/art/crooked-raven-loop.mp4',
    ravenImageSrc: '/assets/art/crooked-raven.webp',
    particleKind: 'EMBERS',
    accentColor: '#b89348',
  },
  FESTIVE: {
    id: 'FESTIVE',
    label: 'Festive',
    icon: '❄️',
    title: 'Wick — Midwinter Solstice',
    greeting: 'Snow blankets the gables as evergreens, candles, and spiced cider warm the square.',
    wickVideoSrc: '/assets/art/wick/wick-festive.mp4',
    wickImageSrc: '/assets/art/wick/wick-festive.webp',
    ravenVideoSrc: '/assets/art/crooked-raven/crooked-raven-festive.mp4',
    ravenImageSrc: '/assets/art/crooked-raven/crooked-raven-festive.webp?v=ghosts2',
    particleKind: 'SNOW',
    accentColor: '#bae6fd',
  },
  HALLOWEEN: {
    id: 'HALLOWEEN',
    label: 'Halloween',
    icon: '🎃',
    title: 'Wick — All Hallows Eve',
    greeting: 'Bleakmoor mist creeps down the cobbles; carved turnip-lanterns and rowan wards guard every door.',
    wickVideoSrc: '/assets/art/wick/wick-halloween.mp4',
    wickImageSrc: '/assets/art/wick/wick-halloween.webp',
    ravenVideoSrc: '/assets/art/crooked-raven/crooked-raven-halloween.mp4',
    ravenImageSrc: '/assets/art/crooked-raven/crooked-raven-halloween.webp?v=ghosts2',
    particleKind: 'LEAVES',
    accentColor: '#c084fc',
  },
  EASTER: {
    id: 'EASTER',
    label: 'Easter',
    icon: '🌸',
    title: 'Wick — Dawn-Bloom Festival',
    greeting: 'Spring sunbeams cut through the mist as hawthorn blossoms and painted lanterns line the eaves.',
    wickVideoSrc: '/assets/art/wick/wick-easter.mp4',
    wickImageSrc: '/assets/art/wick/wick-easter.webp',
    ravenVideoSrc: '/assets/art/crooked-raven/crooked-raven-easter.mp4',
    ravenImageSrc: '/assets/art/crooked-raven/crooked-raven-easter.webp?v=ghosts2',
    particleKind: 'PETALS',
    accentColor: '#fde68a',
  },
};

export const SEASON_OVERRIDE_OPTIONS: Array<{ id: WickSeasonOverride; label: string; icon: string }> = [
  { id: 'AUTO', label: 'Auto', icon: '🗓️' },
  { id: 'REGULAR', label: 'Regular', icon: '🔥' },
  { id: 'FESTIVE', label: 'Festive', icon: '❄️' },
  { id: 'HALLOWEEN', label: 'Halloween', icon: '🎃' },
  { id: 'EASTER', label: 'Easter', icon: '🌸' },
];

/** Anonymous Gregorian algorithm for Easter Sunday (month is 0-indexed for JS Date). */
export function getEasterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31) - 1;
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month, day);
}

/** Detects the current real-world season for Wick & The Crooked Raven. */
export function detectCurrentWickSeason(date: Date = new Date()): WickSeasonId {
  const month = date.getMonth() + 1; // 1..12
  const day = date.getDate();

  // Midwinter Solstice / Festive: Dec 1 – Jan 5
  if (month === 12 || (month === 1 && day <= 5)) {
    return 'FESTIVE';
  }
  // All Hallows / Halloween: Oct 15 – Nov 2
  if ((month === 10 && day >= 15) || (month === 11 && day <= 2)) {
    return 'HALLOWEEN';
  }
  // Dawn-Bloom / Easter: 7 days before through 7 days after Easter Sunday
  const easter = getEasterSunday(date.getFullYear());
  const diffDays = Math.abs(
    Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), day) - Date.UTC(easter.getFullYear(), easter.getMonth(), easter.getDate())) / 86400000)
  );
  if (diffDays <= 7) {
    return 'EASTER';
  }
  return 'REGULAR';
}

const SEASON_STORAGE_KEY = 'csc_season_override_v1';

export function loadSeasonOverride(): WickSeasonOverride {
  if (typeof window === 'undefined') return 'AUTO';
  try {
    const raw = localStorage.getItem(SEASON_STORAGE_KEY);
    if (raw === 'AUTO' || raw === 'REGULAR' || raw === 'FESTIVE' || raw === 'HALLOWEEN' || raw === 'EASTER') {
      return raw;
    }
  } catch {
    // ignore
  }
  return 'AUTO';
}

export function saveSeasonOverride(val: WickSeasonOverride): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SEASON_STORAGE_KEY, val);
  } catch {
    // ignore
  }
}

export function resolveActiveSeason(override: WickSeasonOverride, date: Date = new Date()): SeasonalSceneMeta {
  const id: WickSeasonId = override === 'AUTO' ? detectCurrentWickSeason(date) : override;
  return WICK_SEASONS[id];
}

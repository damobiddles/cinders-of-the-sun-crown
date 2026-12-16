import type { Enemy, Hero, HeroClassId } from '@four-zones/shared';

export interface HeroPortraitOption {
  id: string;
  label: string;
  classHint: HeroClassId;
  src: string;
  clashSrc?: string;
}

export const HERO_PORTRAIT_GALLERY: HeroPortraitOption[] = [
  { id: 'warrior-5', label: 'Crimson Shield-Maiden', classHint: 'WARRIOR', src: '/assets/art/hero-warrior-5.webp' },
  { id: 'warrior-6', label: 'Veteran Templar', classHint: 'WARRIOR', src: '/assets/art/hero-warrior-6.webp' },
  { id: 'warrior-7', label: 'Ironbound Vanguard', classHint: 'WARRIOR', src: '/assets/art/hero-warrior-7.webp' },
  { id: 'warrior-8', label: 'Northern Huskarl', classHint: 'WARRIOR', src: '/assets/art/hero-warrior-8.webp' },
  { id: 'warrior-default', label: 'Vanguard Knight', classHint: 'WARRIOR', src: '/assets/art/hero-warrior.webp' },
  { id: 'warrior-1', label: 'Steel Paladin', classHint: 'WARRIOR', src: '/assets/art/hero-warrior-1.webp' },
  { id: 'warrior-2', label: 'Iron Samurai', classHint: 'WARRIOR', src: '/assets/art/hero-warrior-2.webp' },
  { id: 'warrior-3', label: 'Nordic Shieldmaiden', classHint: 'WARRIOR', src: '/assets/art/hero-warrior-3.webp' },
  { id: 'warrior-4', label: 'Desert Sentinel', classHint: 'WARRIOR', src: '/assets/art/hero-warrior-4.webp' },

  { id: 'ranger-5', label: 'Moorland Tracker', classHint: 'RANGER', src: '/assets/art/hero-ranger-5.webp' },
  { id: 'ranger-6', label: 'Night-Watch Archer', classHint: 'RANGER', src: '/assets/art/hero-ranger-6.webp' },
  { id: 'ranger-7', label: 'Moorland Scout', classHint: 'RANGER', src: '/assets/art/hero-ranger-7.webp' },
  { id: 'ranger-8', label: 'Relic-Hunter Lockpick', classHint: 'RANGER', src: '/assets/art/hero-ranger-8.webp' },
  { id: 'ranger-0', label: 'Patched-Hood Scavenger', classHint: 'RANGER', src: '/assets/art/hero-ranger-0.webp', clashSrc: '/assets/art/hero-ranger-0-clash.webp' },
  { id: 'ranger-default', label: 'Woodland Ranger', classHint: 'RANGER', src: '/assets/art/hero-ranger.webp' },
  { id: 'ranger-1', label: 'Mist-Hood Thief', classHint: 'RANGER', src: '/assets/art/hero-ranger-1.webp' },
  { id: 'ranger-2', label: 'Twilight Scout', classHint: 'RANGER', src: '/assets/art/hero-ranger-2.webp' },
  { id: 'ranger-3', label: 'Shadow Rogue', classHint: 'RANGER', src: '/assets/art/hero-ranger-3.webp' },
  { id: 'ranger-4', label: 'Campfire Tracker', classHint: 'RANGER', src: '/assets/art/hero-ranger-4.webp' },

  { id: 'mage-5', label: 'Eldritch Runecaster', classHint: 'MAGE', src: '/assets/art/hero-mage-5.webp' },
  { id: 'mage-6', label: 'Star-Seer Astrologer', classHint: 'MAGE', src: '/assets/art/hero-mage-6.webp' },
  { id: 'mage-7', label: 'Astral Occultist', classHint: 'MAGE', src: '/assets/art/hero-mage-7.webp' },
  { id: 'mage-8', label: 'Cinder-Scribe', classHint: 'MAGE', src: '/assets/art/hero-mage-8.webp' },
  { id: 'mage-default', label: 'Arcane Scholar', classHint: 'MAGE', src: '/assets/art/hero-mage.webp' },

  { id: 'cleric-5', label: 'Dawn Confessor', classHint: 'CLERIC', src: '/assets/art/hero-cleric-5.webp' },
  { id: 'cleric-6', label: 'Crypt-Warden Priest', classHint: 'CLERIC', src: '/assets/art/hero-cleric-6.webp' },
  { id: 'cleric-7', label: 'Abbey Hospitaller', classHint: 'CLERIC', src: '/assets/art/hero-cleric-7.webp' },
  { id: 'cleric-8', label: 'Grave-Lantern Exorcist', classHint: 'CLERIC', src: '/assets/art/hero-cleric-8.webp' },
  { id: 'cleric-default', label: 'Dawn Cleric', classHint: 'CLERIC', src: '/assets/art/hero-cleric.webp' },
  { id: 'cleric-1', label: 'Sun-Temple Priestess', classHint: 'CLERIC', src: '/assets/art/hero-cleric-1.webp' },
  { id: 'cleric-2', label: 'Dawn-Monk', classHint: 'CLERIC', src: '/assets/art/hero-cleric-2.webp' },
  { id: 'cleric-3', label: 'Storm Cleric', classHint: 'CLERIC', src: '/assets/art/hero-cleric-3.webp' },
];

export function getHeroPortrait(
  classId: HeroClassId,
  portraitId?: string,
  expression: 'normal' | 'clash' = 'normal'
): string {
  if (portraitId) {
    const match = HERO_PORTRAIT_GALLERY.find((p) => p.id === portraitId);
    if (match) {
      return expression === 'clash' ? (match.clashSrc ?? match.src) : match.src;
    }
  }
  const fallback = HERO_PORTRAIT_GALLERY.find((p) => p.id === `${classId.toLowerCase()}-default`);
  if (fallback) {
    return expression === 'clash' ? (fallback.clashSrc ?? fallback.src) : fallback.src;
  }
  switch (classId) {
    case 'WARRIOR':
      return '/assets/art/hero-warrior.webp';
    case 'RANGER':
      return '/assets/art/hero-ranger.webp';
    case 'MAGE':
      return '/assets/art/hero-mage.webp';
    case 'CLERIC':
      return '/assets/art/hero-cleric.webp';
  }
}

const PORTRAIT_KEY_ALIASES: Record<string, string> = {
  'enemy-sylvan-shade': 'enemy-wraith',
  'enemy-moon-arch-sentinel': 'enemy-gargoyle',
  'enemy-crystal-broodmother': 'enemy-spider',
  'enemy-ash-spectre': 'enemy-wraith',
  'enemy-lantern-wraith': 'enemy-wraith',
  'enemy-dread-stalker': 'enemy-cavern-stalker',
  'enemy-spire-revenant': 'enemy-bone-knight',
  'enemy-mor-kael': 'boss-valkor',
  'enemy-rime-wraith': 'enemy-wraith',
  'enemy-glacier-stalker': 'enemy-cavern-stalker',
  'enemy-frost-juggernaut': 'enemy-deepstone-ettin',
  'enemy-vael-rime': 'boss-valkor',
};

export function getPortraitByKey(portraitKey: string): string {
  const resolved = PORTRAIT_KEY_ALIASES[portraitKey] ?? portraitKey;
  return `/assets/art/${resolved}.webp`;
}

export function getEnemyPortrait(
  enemy: Pick<Enemy, 'name' | 'isBoss' | 'attackKind' | 'portraitKey'>
): string {
  if (enemy.portraitKey) {
    return getPortraitByKey(enemy.portraitKey);
  }
  const n = enemy.name.toLowerCase();
  if (enemy.isBoss || n.includes('valkor')) {
    return '/assets/art/boss-valkor.webp';
  }
  if (n.includes('thorn-crown') || n.includes('dryad')) {
    return '/assets/art/enemy-thorn-crown-dryad.webp';
  }
  if (n.includes('cavern stalker')) {
    return '/assets/art/enemy-cavern-stalker.webp';
  }
  if (n.includes('deepstone ettin') || n.includes('ettin')) {
    return '/assets/art/enemy-deepstone-ettin.webp';
  }
  if (n.includes('sylvan shade')) {
    return '/assets/art/enemy-wraith.webp';
  }
  if (n.includes('moon-arch') || n.includes('sentinel')) {
    return '/assets/art/enemy-gargoyle.webp';
  }
  if (n.includes('broodmother')) {
    return '/assets/art/enemy-spider.webp';
  }
  if (n.includes('wolf') || n.includes('winterfang') || n.includes('boar')) {
    return '/assets/art/enemy-dire-wolf.webp';
  }
  if (n.includes('ghoul')) {
    return '/assets/art/enemy-ghoul.webp';
  }
  if (n.includes('wraith') || n.includes('raven')) {
    return '/assets/art/enemy-wraith.webp';
  }
  if (n.includes('bone knight') || n.includes('shieldbearer')) {
    return '/assets/art/enemy-bone-knight.webp';
  }
  if (n.includes('necromancer') || n.includes('necro-')) {
    return '/assets/art/enemy-necromancer.webp';
  }
  if (n.includes('spider') || n.includes('venom')) {
    return '/assets/art/enemy-spider.webp';
  }
  if (n.includes('troll')) {
    return '/assets/art/enemy-cave-troll.webp';
  }
  if (n.includes('orc')) {
    return '/assets/art/enemy-orc-brute.webp';
  }
  if (n.includes('sapper')) {
    return '/assets/art/enemy-goblin-sapper.webp';
  }
  if (n.includes('shaman')) {
    return '/assets/art/enemy-goblin-shaman.webp';
  }
  if (n.includes('gargoyle') || n.includes('golem')) {
    return '/assets/art/enemy-gargoyle.webp';
  }
  if (n.includes('griselda')) {
    return '/assets/art/boss-mother-griselda.webp';
  }
  if (n.includes('blood-jar') || n.includes('blood jar')) {
    return '/assets/art/enemy-blood-witch.webp';
  }
  if (n.includes('malkin') || n.includes('crone')) {
    return '/assets/art/enemy-malkin-crone.webp';
  }
  if (n.includes('boggart')) {
    return '/assets/art/enemy-boggart.webp';
  }
  if (n.includes('shear-sister') || n.includes('witch-assassin')) {
    return '/assets/art/enemy-witch-assassin.webp';
  }
  if (n.includes('hag') || n.includes('bog lurker')) {
    return '/assets/art/enemy-swamp-hag.webp';
  }
  if (n.includes('dwarf') || n.includes('kragos') || n.includes('berserker')) {
    return '/assets/art/enemy-dwarf.webp';
  }
  if (n.includes('halfling') || n.includes('cutthroat') || n.includes('bandit') || n.includes('rogue')) {
    return '/assets/art/enemy-halfling.webp';
  }
  if (n.includes('goblin') || n.includes('skitter')) {
    return '/assets/art/enemy-goblin.webp';
  }
  if (n.includes('mor-kael') || n.includes('hollow sovereign')) {
    return '/assets/art/boss-valkor.webp';
  }
  if (n.includes('revenant')) {
    return '/assets/art/enemy-bone-knight.webp';
  }
  if (n.includes('spectre') || n.includes('lantern wraith')) {
    return '/assets/art/enemy-wraith.webp';
  }
  if (n.includes('dread stalker')) {
    return '/assets/art/enemy-cavern-stalker.webp';
  }
  if (n.includes('bone') || n.includes('grave') || n.includes('risen') || n.includes('skeleton')) {
    return '/assets/art/enemy-skeleton.webp';
  }
  return '/assets/art/enemy-cultist.webp';
}

export function getRoomBackdrop(roomIndex: number): string {
  if (roomIndex === 0) return '/assets/art/room-gate.webp';
  if (roomIndex === 1) return '/assets/art/room-bridge.webp';
  return '/assets/art/room-sanctum.webp';
}

const preloadedUrls = new Set<string>();

/** Pre-decodes active hero & enemy portraits into GPU memory before Duel Clash opens */
export function preloadCombatPortraits(heroes: Hero[], enemies: Enemy[]): void {
  if (typeof Image === 'undefined') return;
  const urls: string[] = [];
  for (const h of heroes) {
    urls.push(getHeroPortrait(h.classId, h.portraitId, 'normal'));
    urls.push(getHeroPortrait(h.classId, h.portraitId, 'clash'));
  }
  for (const e of enemies) {
    urls.push(getEnemyPortrait(e));
  }
  for (const url of urls) {
    if (preloadedUrls.has(url)) continue;
    preloadedUrls.add(url);
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
  }
}

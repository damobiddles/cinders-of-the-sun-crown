import type { Hero, HeroClassId, UtilityRelicId } from './types.js';

export interface UtilityRelicDef {
  id: UtilityRelicId;
  name: string;
  icon: string;
  maxCharges: number;
  targetMode: 'SELF' | 'ENEMY' | 'ENEMY_LANE';
  cost: number;
  shortTag: string;
  description: string;
}

export const UTILITY_RELIC_CATALOG: Record<UtilityRelicId, UtilityRelicDef> = {
  grave_bell: {
    id: 'grave_bell',
    name: 'Grave Bell',
    icon: '🔔',
    maxCharges: 2,
    targetMode: 'SELF',
    cost: 45,
    shortTag: 'Taunt +2 AC',
    description: 'Free Action (2/trip): Ring a resonant iron bell — all enemies focus you for 1 round & you gain +2 temp AC.',
  },
  chain_hook: {
    id: 'chain_hook',
    name: 'Chain Hook',
    icon: '🪝',
    maxCharges: 2,
    targetMode: 'ENEMY',
    cost: 45,
    shortTag: 'Yank Backline',
    description: 'Free Action (2/trip): Yank any Backline enemy straight into Enemy Frontline, dealing 3 DMG & applying EXPOSED (-3 TN)!',
  },
  oil_flask: {
    id: 'oil_flask',
    name: 'Oil Flask',
    icon: '🫙',
    maxCharges: 2,
    targetMode: 'ENEMY_LANE',
    cost: 45,
    shortTag: 'Oil Lane (+6 Fire)',
    description: 'Free Action (2/trip): Drench an enemy lane in Oil (2r). Any Fire spell or Ember Censer ignites all oiled foes for +6 Fire Splash!',
  },
  witch_lantern: {
    id: 'witch_lantern',
    name: 'Witch Lantern',
    icon: '🏮',
    maxCharges: 2,
    targetMode: 'SELF',
    cost: 45,
    shortTag: 'Banish Dark +2 Atk',
    description: 'Free Action (2/trip): Banishes Darkness for the whole fight and grants +2 Attack on your next roll!',
  },
  frost_salt: {
    id: 'frost_salt',
    name: 'Frost Salt',
    icon: '❄️',
    maxCharges: 2,
    targetMode: 'ENEMY',
    cost: 45,
    shortTag: 'Freeze & Shatter',
    description: 'Free Action (2/trip): Freeze a foe (cancels telegraph & skips its next turn). Next hit Shatters the ice for +5 DMG & EXPOSED!',
  },
  ember_censer: {
    id: 'ember_censer',
    name: 'Ember Censer',
    icon: '🔥',
    maxCharges: 2,
    targetMode: 'ENEMY',
    cost: 45,
    shortTag: '4 Fire / Ignite Oil',
    description: 'Free Action (2/trip): Scorches a target for 4 Fire DMG — and if the lane is Oiled, detonates EVERY oiled foe for +6 Fire Splash!',
  },
};

export const ALL_UTILITY_RELIC_IDS: UtilityRelicId[] = [
  'grave_bell',
  'chain_hook',
  'oil_flask',
  'witch_lantern',
  'frost_salt',
  'ember_censer',
];

export function getStarterRelicForClass(classId: HeroClassId): UtilityRelicId {
  switch (classId) {
    case 'WARRIOR':
      return 'grave_bell';
    case 'RANGER':
      return 'chain_hook';
    case 'MAGE':
      return 'oil_flask';
    case 'CLERIC':
      return 'witch_lantern';
  }
}

/** Ensures a hero (new or legacy save) has their class starter Utility Relic equipped and owned. */
export function syncHeroUtilityRelic(hero: Hero): void {
  const starter = getStarterRelicForClass(hero.classId);
  if (!hero.ownedRelics) hero.ownedRelics = [];
  if (!hero.ownedRelics.includes(starter)) {
    hero.ownedRelics.push(starter);
  }
  const trapExpertBonus = hero.classId === 'RANGER' && (hero.nat20Count ?? 0) >= 60 ? 1 : 0;
  if (!hero.utilityRelic) {
    const def = UTILITY_RELIC_CATALOG[starter];
    const maxC = def.maxCharges + trapExpertBonus;
    hero.utilityRelic = { id: starter, charges: maxC, maxCharges: maxC };
  } else {
    const def = UTILITY_RELIC_CATALOG[hero.utilityRelic.id];
    if (def) {
      const targetMax = def.maxCharges + trapExpertBonus;
      if (hero.utilityRelic.maxCharges < targetMax) {
        hero.utilityRelic.charges += targetMax - hero.utilityRelic.maxCharges;
        hero.utilityRelic.maxCharges = targetMax;
      }
    }
  }
}

/** Recharges all living heroes' equipped Utility Relics to full (called on Town Rest & Wild Camp). */
export function rechargeHeroUtilityRelics(heroes: Hero[]): number {
  let restored = 0;
  for (const h of heroes) {
    if (h.isDead) continue;
    syncHeroUtilityRelic(h);
    if (h.utilityRelic && h.utilityRelic.charges < h.utilityRelic.maxCharges) {
      restored += h.utilityRelic.maxCharges - h.utilityRelic.charges;
      h.utilityRelic.charges = h.utilityRelic.maxCharges;
    }
  }
  return restored;
}

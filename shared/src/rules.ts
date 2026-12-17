import type {
  Ability,
  AbilityKind,
  AilmentType,
  CombatEvent,
  DeathBoon,
  DeathMoveChoice,
  EffortDie,
  Enemy,
  FallenHeroMemorial,
  Hero,
  LootCard,
  PlayerZone,
  PotionItem,
  StatKey,
  TerrainType,
  TradeOfferSide,
  ZoneMeta,
} from './types.js';
import { getHeroPerks, type ActiveRealmBlessings } from './progression.js';
import { getAbilitySpellTier, getHeroSlotUsage, isRollToCastAbility, isSpellEquipped, rollMercurialMishap } from './spellbook.js';
import { UTILITY_RELIC_CATALOG } from './utilityRelics.js';
import { evaluateDuoPerkModifiers } from './duoPerks.js';

export const AILMENT_META: Record<
  AilmentType,
  { id: AilmentType; label: string; penaltyText: string; origin: string }
> = {
  ASH_BLIGHT: {
    id: 'ASH_BLIGHT',
    label: 'Ash Blight',
    penaltyText: '-1 Attack',
    origin: 'Scorched ash & volcanic fumes',
  },
  MIRE_ROT: {
    id: 'MIRE_ROT',
    label: 'Mire Rot',
    penaltyText: '-1 AC',
    origin: 'Fetid swamp waters',
  },
  FROST_CHILL: {
    id: 'FROST_CHILL',
    label: 'Frost Chill',
    penaltyText: '-1 Effort',
    origin: 'Biting mountain gales',
  },
};

export function inflictHeroAilment(hero: Hero, ailment: AilmentType): boolean {
  if (!hero.ailments) hero.ailments = [];
  if (hero.ailments.includes(ailment)) return false;
  hero.ailments.push(ailment);
  return true;
}

export function tickDarkCursesOnHexMove(heroes: Hero[]): string[] {
  const notes: string[] = [];
  for (const h of heroes) {
    if (!h.darkCurse || h.darkCurse.stage !== 'BITTEN') continue;
    h.darkCurse.hexesLeft = Math.max(0, h.darkCurse.hexesLeft - 1);
    if (h.darkCurse.hexesLeft <= 0) {
      h.darkCurse.stage = 'TRANSFORMED';
      if (h.darkCurse.kind === 'WEREWOLF') {
        notes.push(
          `🐺 TRANSFORMATION! ${h.name} howls under the moon and becomes a WEREWOLF (+2 STR, +2 Melee DMG, -1 AC, Savage Claws)! Visit any Town Temple to lift the curse.`
        );
      } else {
        notes.push(
          `🦇 TRANSFORMATION! ${h.name}'s pulse stills as they become a VAMPIRE (+2 DEX, +2 Lifesteal on hit)! Visit any Town Temple to lift the curse.`
        );
      }
    } else if (h.darkCurse.hexesLeft <= 2) {
      const icon = h.darkCurse.kind === 'WEREWOLF' ? '🐺' : '🦇';
      notes.push(
        `${icon} ${h.name}'s ${h.darkCurse.kind.toLowerCase()} bite burns! Reach a Town Temple within ${h.darkCurse.hexesLeft} hex${h.darkCurse.hexesLeft === 1 ? '' : 'es'} or transform!`
      );
    }
  }
  return notes;
}

export function cureHeroDarkCurse(hero: Hero): boolean {
  if (!hero.darkCurse) return false;
  hero.darkCurse = null;
  return true;
}

export function cleanseHeroAilments(heroes: Hero[]): number {
  let count = 0;
  for (const h of heroes) {
    if (h.ailments && h.ailments.length > 0) {
      count += h.ailments.length;
      h.ailments = [];
    }
  }
  return count;
}

export type RngFn = () => number;

export const defaultRng: RngFn = () => Math.random();

export const BATTLEFIELD_TERRAIN_RULES: Partial<
  Record<TerrainType, { title: string; badge: string; summary: string; color: string }>
> = {
  ELVEN_WOODS: {
    title: 'Starlit Canopy',
    badge: 'Elven Woods',
    summary: '+1 Magic Atk • +1 AC in Ranged',
    color: '#34d399',
  },
  CAVE_PEAKS: {
    title: 'Echoing Cavern',
    badge: 'Cave Peaks',
    summary: '+1 Melee Effort for close-quarters strikes',
    color: '#c084fc',
  },
  RIVER: {
    title: 'Flooded Shallows',
    badge: 'Riverbank',
    summary: '+2 Spell Effort (water conducts arcane energy)',
    color: '#38bdf8',
  },
  LAKE: {
    title: 'Mist-Swept Shore',
    badge: 'Lakeside',
    summary: '+2 Spell Effort (water conducts arcane energy)',
    color: '#38bdf8',
  },
  FOREST: {
    title: 'Dense Timber',
    badge: 'Forest',
    summary: '+1 Ballistic Atk • +1 AC in Ranged',
    color: '#86efac',
  },
  MOUNTAIN: {
    title: 'High Pass',
    badge: 'Mountain',
    summary: '+1 Ballistic Atk • +1 Melee Effort',
    color: '#cbd5e1',
  },
  SWAMP: {
    title: 'Sunken Mire',
    badge: 'Swamp',
    summary: '+1 AC in Defensive • Poison foes deal +1 DMG',
    color: '#a3e635',
  },
  WITCHMOOR: {
    title: 'Cursed Moor-Fog',
    badge: 'The Bleakmoor',
    summary: '-1 Healing (min 1) • Enemy Spells +1 Atk',
    color: '#e879f9',
  },
  VOLCANO: {
    title: 'Blistering Ash',
    badge: 'Caldera',
    summary: '+2 Fire Effort when attacking from Forward',
    color: '#fb923c',
  },
};

export interface ExpeditionStreakMeta {
  streak: number;
  label: string;
  rewardMult: number;
  enemyAtkBonus: number;
  enemyDmgBonus: number;
  epicPityBonus: number;
  color: string;
}

export const EXPEDITION_STREAK_META: Record<number, ExpeditionStreakMeta> = {
  0: { streak: 0, label: 'Fresh Departure', rewardMult: 1.0, enemyAtkBonus: 0, enemyDmgBonus: 0, epicPityBonus: 0, color: '#94a3b8' },
  1: { streak: 1, label: 'Trail-Hardened', rewardMult: 1.15, enemyAtkBonus: 0, enemyDmgBonus: 0, epicPityBonus: 0, color: '#86efac' },
  2: { streak: 2, label: 'Deep Push', rewardMult: 1.3, enemyAtkBonus: 1, enemyDmgBonus: 0, epicPityBonus: 0, color: '#fde047' },
  3: { streak: 3, label: 'Bloodied Vanguard', rewardMult: 1.5, enemyAtkBonus: 1, enemyDmgBonus: 0, epicPityBonus: 1, color: '#fb923c' },
  4: { streak: 4, label: 'Sun-Crown Reckoning', rewardMult: 1.75, enemyAtkBonus: 2, enemyDmgBonus: 1, epicPityBonus: 1, color: '#f87171' },
  5: { streak: 5, label: 'Mythic Extraction', rewardMult: 2.0, enemyAtkBonus: 2, enemyDmgBonus: 2, epicPityBonus: 2, color: '#e879f9' },
};

export function getExpeditionStreakMeta(streak = 0): ExpeditionStreakMeta {
  const s = Math.max(0, Math.min(5, Math.floor(streak)));
  return EXPEDITION_STREAK_META[s] ?? EXPEDITION_STREAK_META[0];
}

export const PLAYER_ZONE_ORDER: PlayerZone[] = ['RANGED', 'DEFENSIVE', 'FORWARD'];

export const ZONE_META: Record<PlayerZone, ZoneMeta> = {
  RANGED: {
    id: 'RANGED',
    label: 'Ranged',
    acMod: 0,
    dmgMod: 0,
    description:
      'Ballistic weapons, ranged spells (Mage), or prayers (Cleric) only. Protected from enemy melee while any standing hero holds Defensive.',
    allowedKinds: ['BALLISTIC', 'RANGED_SPELL', 'PRAYER', 'HEAL_PRAYER'],
  },
  DEFENSIVE: {
    id: 'DEFENSIVE',
    label: 'Defensive',
    acMod: 2,
    dmgMod: -2,
    description: '+2 to Armour Class / -2 to Damage. Shields heroes in the Ranged zone from enemy melee.',
    allowedKinds: 'ALL',
  },
  FORWARD: {
    id: 'FORWARD',
    label: 'Forward',
    acMod: -2,
    dmgMod: 2,
    description: '-2 to Armour Class / +2 to Damage. High-risk vanguard (+1 Atk Momentum when charging in!).',
    allowedKinds: 'ALL',
  },
};

export function rollDie(sides: number, rng: RngFn = defaultRng): number {
  return Math.floor(rng() * sides) + 1;
}

export function uid(prefix: string, rng: RngFn = defaultRng): string {
  return `${prefix}_${Math.floor(rng() * 1e9).toString(36)}`;
}

function inferWeaponAttackKind(weapon: LootCard): { kind: AbilityKind; stat: StatKey } {
  const n = weapon.name.toLowerCase();
  if (weapon.ballisticAttackBonus || n.includes('bow') || n.includes('crossbow') || n.includes('sling')) {
    return { kind: 'BALLISTIC', stat: 'DEX' };
  }
  if (weapon.magicAttackBonus || n.includes('grimoire') || n.includes('staff') || n.includes('wand') || n.includes('tome')) {
    return { kind: 'RANGED_SPELL', stat: 'INT' };
  }
  return { kind: 'MELEE', stat: 'STR' };
}

function getActionVerbs(kind: AbilityKind, name = ''): { hit: string; miss: string } {
  const n = name.toLowerCase();
  if (kind === 'BALLISTIC') {
    if (n.includes('crossbow') || n.includes('bolt') || n.includes('fire') || n.includes('bomb')) {
      return { hit: 'fires at', miss: 'fires at' };
    }
    if (n.includes('javelin') || n.includes('spear') || n.includes('dagger') || n.includes('throw')) {
      return { hit: 'hurls at', miss: 'hurls at' };
    }
    return { hit: 'shoots', miss: 'shoots at' };
  }
  if (kind === 'RANGED_SPELL') {
    return { hit: 'casts a spell at', miss: 'casts a spell at' };
  }
  if (kind === 'PRAYER') {
    return { hit: 'smites', miss: 'calls down a prayer on' };
  }
  if (n.includes('sword') || n.includes('blade') || n.includes('axe') || n.includes('claw') || n.includes('shears')) {
    return { hit: 'slashes', miss: 'swings at' };
  }
  if (n.includes('spear') || n.includes('lance') || n.includes('dirk') || n.includes('bite') || n.includes('fang')) {
    return { hit: 'pierces', miss: 'lunges at' };
  }
  if (n.includes('hammer') || n.includes('mace') || n.includes('maul') || n.includes('club') || n.includes('slam')) {
    return { hit: 'smashes', miss: 'swings at' };
  }
  return { hit: 'strikes', miss: 'strikes at' };
}

export function getHeroAllAbilities(hero: Hero): Ability[] {
  const equippedWeapon = hero.loot.find((i) => i.slot === 'WEAPON');
  const baseAbilities = hero.abilities.map((ab) => ({ ...ab }));

  let extraWeaponStrike: Ability | null = null;
  if (equippedWeapon) {
    const inferred = inferWeaponAttackKind(equippedWeapon);
    const classPrimaryStat: Record<Hero['classId'], StatKey> = {
      WARRIOR: 'STR',
      RANGER: 'DEX',
      MAGE: 'INT',
      CLERIC: 'WIS',
    };
    const isMagicalRarity =
      equippedWeapon.rarity === 'PURPLE' || equippedWeapon.rarity === 'GOLD';
    const altStat = classPrimaryStat[hero.classId];
    const chosenStat: StatKey =
      isMagicalRarity && getHeroStat(hero, altStat) > getHeroStat(hero, inferred.stat)
        ? altStat
        : inferred.stat;

    const weaponDie: EffortDie = isMagicalRarity ? 8 : 6;
    const matchingStarterIdx = baseAbilities.findIndex(
      (a) => a.kind === inferred.kind && a.cooldownMax === 0
    );
    const steal = getHeroLifesteal(hero);
    const crit = getHeroCritThreshold(hero);
    const extras: string[] = [];
    if (equippedWeapon.effortBonus) extras.push(`+${equippedWeapon.effortBonus} DMG`);
    if (steal > 0) extras.push(`Lifesteal +${steal} HP`);
    if (crit < 20) extras.push(`Crit ${crit}+`);
    const bonusNote = extras.length > 0 ? ` (${extras.join(' • ')})` : '';

    if (matchingStarterIdx !== -1) {
      const base = baseAbilities[matchingStarterIdx];
      baseAbilities[matchingStarterIdx] = {
        ...base,
        name: equippedWeapon.name,
        stat: chosenStat,
        effortDie: weaponDie > base.effortDie ? weaponDie : base.effortDie,
        description: `${equippedWeapon.description}${bonusNote}`,
      };
    } else {
      extraWeaponStrike = {
        id: `equipped_weapon_${equippedWeapon.id}`,
        name: equippedWeapon.name,
        kind: inferred.kind,
        stat: chosenStat,
        effortDie: weaponDie,
        targetScope: 'ENEMY',
        difficultyOffset: 0,
        bonusDamage: 0,
        cooldownMax: 0,
        cooldownRemaining: 0,
        description: `Strike with equipped ${equippedWeapon.name}${bonusNote}.`,
      };
    }
  }

  const grantedLoot = hero.loot
    .map((item) => item.grantedAbility)
    .filter((ab): ab is Ability => Boolean(ab));
  const grantedPath = (hero.pathItems ?? [])
    .map((item) => item.grantedAbility)
    .filter((ab): ab is Ability => Boolean(ab));
  const curseAbilities: Ability[] =
    hero.darkCurse?.stage === 'TRANSFORMED' && hero.darkCurse.kind === 'WEREWOLF'
      ? [
          {
            id: 'werewolf_savage_claws',
            name: 'Savage Claws',
            kind: 'MELEE',
            stat: 'STR',
            effortDie: 8,
            targetScope: 'ENEMY',
            difficultyOffset: 0,
            bonusDamage: 2,
            cooldownMax: 0,
            cooldownRemaining: 0,
            description: 'Lycanthrope fury: rend a foe with razor claws (d8+2 STR Melee).',
          },
        ]
      : [];
  return [
    ...(extraWeaponStrike ? [extraWeaponStrike] : []),
    ...baseAbilities,
    ...curseAbilities,
    ...grantedLoot,
    ...grantedPath,
  ];
}

/** ICRPG Master Edition Bounded Math Ceilings */
export const MAX_STAT_CAP = 10;
export const MAX_ATTEMPT_BONUS_CAP = 10;
export const MAX_PASSIVE_EFFORT_CAP = 8;
export const MAX_TACTICAL_COMBO_DMG_CAP = 6;
export const MAX_HERO_HP_CAP = 40; // 4 ICRPG Hearts (1 Heart = 10 HP)
export const MAX_HERO_COINS = 1; // ICRPG Master Edition p. 18: 1 Hero Coin max (spend or gift!)
export const MASTERY_THRESHOLDS = [20, 40, 60] as const; // ICRPG Master Edition p. 27 (tunable)
export const NAT20_PER_MASTERY_TIER = 20;

export interface ClassMasteryAbilityDef {
  tier: 1 | 2 | 3;
  name: string;
  summary: string;
}

export const CLASS_MASTERY_ABILITIES: Record<Hero['classId'], readonly ClassMasteryAbilityDef[]> = {
  WARRIOR: [
    { tier: 1, name: 'Slayer', summary: 'Killing a foe chains a free 1d6 cleave to another frontline enemy.' },
    { tier: 2, name: 'Defender', summary: 'Whenever an enemy misses against your Defense, regain +1d4 HP.' },
    { tier: 3, name: 'Pit Fighter', summary: 'Add your STR stat directly to Weapon Effort rolls.' },
  ],
  RANGER: [
    { tier: 1, name: 'Quick Draw', summary: 'Modified ranged attack rolls of 18+ fire an instant +1d6 bonus shot.' },
    { tier: 2, name: 'Dead Eye', summary: 'Ranged strikes from Ranged ignore Armor Plate & deal +1d8 Precision Effort.' },
    { tier: 3, name: 'Trap Expert', summary: 'Utility Relics gain +1 charge & free activation.' },
  ],
  MAGE: [
    { tier: 1, name: 'Spell Scholar', summary: 'Equipped INT Spells occupy 0 Inventory Slots (ICRPG p. 42).' },
    { tier: 2, name: 'Wild Power', summary: 'Spell Effort dice treat rolls of 1–3 as 6.' },
    { tier: 3, name: 'Dark Pact', summary: 'Landing 8+ Spell Effort siphons +3 HP.' },
  ],
  CLERIC: [
    { tier: 1, name: "Healer's Aura", summary: 'Evil & Undead melee attackers suffer 1d6 Radiant Retribution.' },
    { tier: 2, name: 'Elemental Vessel', summary: 'WIS Prayers & Heals echo +3 HP to the lowest-HP living ally.' },
    { tier: 3, name: 'Far-Sighted Monk', summary: 'Touch Prayers & Stabilize work across any zone & +2 Room Saves.' },
  ],
};

export interface HeroMasteryInfo {
  nat20Count: number;
  tier: 0 | 1 | 2 | 3;
  nextTierAt: number | null;
  progressInTier: number;
  effortBonus: number;
  crit19: boolean;
  saveBonus: number;
  unlockedAbilities: ClassMasteryAbilityDef[];
  label: string;
}

export function getHeroMasteryInfo(hero: Hero): HeroMasteryInfo {
  const nat20Count = Math.max(0, hero.nat20Count ?? 0);
  const tier = (
    nat20Count >= MASTERY_THRESHOLDS[2]
      ? 3
      : nat20Count >= MASTERY_THRESHOLDS[1]
        ? 2
        : nat20Count >= MASTERY_THRESHOLDS[0]
          ? 1
          : 0
  ) as 0 | 1 | 2 | 3;
  const nextTierAt: number | null =
    tier === 0 ? MASTERY_THRESHOLDS[0] : tier === 1 ? MASTERY_THRESHOLDS[1] : tier === 2 ? MASTERY_THRESHOLDS[2] : null;
  const prevThreshold =
    tier === 1 ? MASTERY_THRESHOLDS[0] : tier === 2 ? MASTERY_THRESHOLDS[1] : tier === 3 ? MASTERY_THRESHOLDS[2] : 0;
  const progressInTier = tier < 3 ? nat20Count - prevThreshold : NAT20_PER_MASTERY_TIER;
  const allClassAbilities = CLASS_MASTERY_ABILITIES[hero.classId] ?? [];
  const unlockedAbilities = allClassAbilities.filter((a) => a.tier <= tier);
  const latestName = unlockedAbilities[unlockedAbilities.length - 1]?.name;
  const label =
    tier === 0
      ? 'Initiate'
      : `Master ${tier === 1 ? 'I' : tier === 2 ? 'II' : 'III'} (${latestName})`;
  return {
    nat20Count,
    tier,
    nextTierAt,
    progressInTier,
    effortBonus: 0,
    crit19: false,
    saveBonus: hero.classId === 'CLERIC' && tier >= 3 ? 2 : 0,
    unlockedAbilities,
    label,
  };
}

/** ICRPG Horror Mode: Sanity Heart (10 pts = 1 Heart, pp. 112–113) */
export interface HeroSanityState {
  sanity: number;
  maxSanity: number;
  stage: 'STEADY' | 'SHAKEN' | 'TERRIFIED' | 'BROKEN';
  label: string;
  allRollsHard: boolean;
  mentalRollsHard: boolean;
}

export function getHeroSanityState(hero: Hero): HeroSanityState {
  const maxSanity = hero.maxSanity ?? 10;
  const sanity = Math.max(0, Math.min(maxSanity, hero.sanity ?? maxSanity));
  if (sanity <= 0) {
    return { sanity, maxSanity, stage: 'BROKEN', label: 'Broken (All Rolls HARD +3 TN)', allRollsHard: true, mentalRollsHard: true };
  }
  if (sanity <= 3) {
    return { sanity, maxSanity, stage: 'TERRIFIED', label: 'Terrified (All Rolls HARD +3 TN)', allRollsHard: true, mentalRollsHard: true };
  }
  if (sanity <= 6) {
    return { sanity, maxSanity, stage: 'SHAKEN', label: 'Shaken (CHA/WIS HARD +3 TN)', allRollsHard: false, mentalRollsHard: true };
  }
  return { sanity, maxSanity, stage: 'STEADY', label: 'Steady', allRollsHard: false, mentalRollsHard: false };
}

export function applySanityDamage(hero: Hero, amount: number): { sanity: number; stage: HeroSanityState['stage'] } {
  const maxSanity = hero.maxSanity ?? 10;
  const current = hero.sanity ?? maxSanity;
  const hasWard = hero.loot.some((i) => i.sanityWard);
  const reduced = Math.max(0, amount - (hasWard ? 1 : 0));
  hero.maxSanity = maxSanity;
  hero.sanity = Math.max(0, current - reduced);
  const state = getHeroSanityState(hero);
  return { sanity: state.sanity, stage: state.stage };
}

export function restorePartySanity(heroes: Hero[]): number {
  let restored = 0;
  for (const h of heroes) {
    const maxSanity = h.maxSanity ?? 10;
    if ((h.sanity ?? maxSanity) < maxSanity) {
      h.sanity = maxSanity;
      h.maxSanity = maxSanity;
      restored += 1;
    }
  }
  return restored;
}

export function repairHeroCrackedArmor(heroes: Hero[]): number {
  let repaired = 0;
  for (const h of heroes) {
    if (h.crackedArmor) {
      h.crackedArmor = false;
      repaired += 1;
    }
  }
  return repaired;
}

export function getHeroCritThreshold(hero: Hero, realmBlessings?: ActiveRealmBlessings): number {
  const allGear = [...hero.loot, ...(hero.pathItems ?? [])];
  const gearMin = allGear.reduce((min, item) => Math.min(min, item.critThreshold ?? 20), 20);
  const perkMin = getHeroPerks(hero).reduce((min, p) => Math.min(min, p.critThreshold ?? 20), 20);
  const realmMin = realmBlessings?.crit19 ? 19 : 20;
  const masteryMin = getHeroMasteryInfo(hero).crit19 ? 19 : 20;
  return Math.min(gearMin, perkMin, realmMin, masteryMin);
}

export function getHeroLifesteal(hero: Hero): number {
  const allGear = [...hero.loot, ...(hero.pathItems ?? [])];
  const gearSteal = allGear.reduce((sum, item) => sum + (item.lifestealOnHit ?? 0), 0);
  const perkSteal = getHeroPerks(hero).reduce((sum, p) => sum + (p.lifestealBonus ?? 0), 0);
  const vampSteal =
    hero.darkCurse?.stage === 'TRANSFORMED' && hero.darkCurse.kind === 'VAMPIRE' ? 2 : 0;
  return gearSteal + perkSteal + vampSteal;
}

export function getHeroStat(hero: Hero, stat: StatKey): number {
  const allGear = [...hero.loot, ...(hero.pathItems ?? [])];
  const lootBonus = allGear.reduce((sum, item) => sum + (item.statBonus?.[stat] ?? 0), 0);
  const perkBonus = getHeroPerks(hero).reduce((sum, p) => sum + (p.statBonus?.[stat] ?? 0), 0);
  const curseBonus =
    hero.darkCurse?.stage === 'TRANSFORMED'
      ? (hero.darkCurse.kind === 'WEREWOLF' && stat === 'STR' ? 2 : 0) +
        (hero.darkCurse.kind === 'VAMPIRE' && stat === 'DEX' ? 2 : 0)
      : 0;
  const boonBonus = (hero.boons ?? []).reduce((sum, b) => sum + (b.statBonuses?.[stat] ?? 0), 0);
  const raw = hero.stats[stat] + lootBonus + perkBonus + curseBonus + boonBonus;
  return Math.min(MAX_STAT_CAP, raw);
}

export function getActiveZoneSynergy(hero: Hero): string | null {
  if (hero.classId === 'WARRIOR' && hero.zone === 'DEFENSIVE') return 'Bulwark (+1 AC)';
  if (hero.classId === 'RANGER' && hero.zone === 'RANGED') return 'Vantage (+1 Effort)';
  if (hero.classId === 'MAGE' && hero.zone === 'RANGED') return 'Focused (+1 Spell Atk)';
  if (hero.classId === 'CLERIC' && (hero.zone === 'DEFENSIVE' || hero.zone === 'RANGED')) {
    return 'Beacon (+1 Heal)';
  }
  return null;
}

export function isLastStandActive(hero: Hero, heroes: Hero[]): boolean {
  if (hero.hp <= 0 || heroes.length <= 1) return false;
  const standingCount = heroes.filter((h) => h.hp > 0).length;
  const dyingCount = heroes.filter((h) => h.hp <= 0).length;
  return standingCount === 1 && dyingCount >= 1;
}

export const PERMANENT_AC_CAP = 20;
export const TEMP_AC_CAP = 22;

export interface HeroAcBreakdown {
  rawPermanentAc: number;
  cappedPermanentAc: number;
  overflowAc: number;
  overflowHpBonus: number;
  effectiveAc: number;
}

export function getHeroACBreakdown(
  hero: Hero,
  allHeroes?: Hero[],
  terrain?: TerrainType,
  realmBlessings?: ActiveRealmBlessings
): HeroAcBreakdown {
  const allGear = [...hero.loot, ...(hero.pathItems ?? [])];
  const lootAc = allGear.reduce((sum, item) => sum + (item.acBonus ?? 0), 0);
  const perks = getHeroPerks(hero);
  const perkAc = perks.reduce(
    (sum, p) => sum + (p.acBonus ?? 0) + (hero.zone === 'DEFENSIVE' ? p.defensiveAcBonus ?? 0 : 0),
    0
  );
  const realmAc = realmBlessings?.acBonus ?? 0;
  const boonAc = (hero.boons ?? []).reduce((sum, b) => sum + (b.acBonus ?? 0), 0);
  const con = getHeroStat(hero, 'CON');
  const synergyAc = hero.classId === 'WARRIOR' && hero.zone === 'DEFENSIVE' ? 1 : 0;
  const lastStandAc = allHeroes && isLastStandActive(hero, allHeroes) ? 2 : 0;
  const terrainAc =
    (terrain === 'ELVEN_WOODS' || terrain === 'FOREST') && hero.zone === 'RANGED'
      ? 1
      : terrain === 'SWAMP' && hero.zone === 'DEFENSIVE'
        ? 1
        : 0;
  const mirePenalty = hero.ailments?.includes('MIRE_ROT') ? 1 : 0;
  const werewolfPenalty =
    hero.darkCurse?.stage === 'TRANSFORMED' && hero.darkCurse.kind === 'WEREWOLF' ? 1 : 0;

  const rawPermanentAc =
    10 +
    con +
    hero.armorBonus +
    lootAc +
    perkAc +
    realmAc +
    boonAc +
    ZONE_META[hero.zone].acMod +
    synergyAc +
    lastStandAc +
    terrainAc -
    mirePenalty -
    werewolfPenalty;

  const cappedPermanentAc = Math.min(PERMANENT_AC_CAP, rawPermanentAc);
  const overflowAc = Math.max(0, rawPermanentAc - PERMANENT_AC_CAP);
  const overflowHpBonus = overflowAc * 2;
  const withTemp = Math.min(TEMP_AC_CAP, cappedPermanentAc + (hero.tempAcBonus ?? 0));
  const armorBreakPenalty = (hero.armorBreakRounds ?? 0) > 0 ? 2 : 0;
  const crackedArmorPenalty = hero.crackedArmor ? 3 : 0;
  const effectiveAc = Math.max(5, withTemp - armorBreakPenalty - crackedArmorPenalty);

  return {
    rawPermanentAc,
    cappedPermanentAc,
    overflowAc,
    overflowHpBonus,
    effectiveAc,
  };
}

/**
 * Keeps hero.maxHp synced with any permanent AC overflow above 20 (+2 Max HP per +1 AC over cap).
 * Idempotent: tracks `hero.appliedAcOverflowHp` so calling it repeatedly never double-counts.
 */
export function syncHeroAcOverflowHp(hero: Hero, realmBlessings?: ActiveRealmBlessings): number {
  const { overflowHpBonus } = getHeroACBreakdown(hero, undefined, undefined, realmBlessings);
  const prev = hero.appliedAcOverflowHp ?? 0;
  const delta = overflowHpBonus - prev;
  if (delta !== 0) {
    hero.maxHp = Math.min(MAX_HERO_HP_CAP, Math.max(6, hero.maxHp + delta));
    if (delta > 0 && !hero.isDead && hero.hp > 0) {
      hero.hp = Math.min(hero.maxHp, hero.hp + delta);
    } else if (hero.hp > hero.maxHp) {
      hero.hp = hero.maxHp;
    }
    hero.appliedAcOverflowHp = overflowHpBonus;
  } else if (hero.maxHp > MAX_HERO_HP_CAP) {
    hero.maxHp = MAX_HERO_HP_CAP;
    hero.hp = Math.min(hero.hp, hero.maxHp);
  }
  return overflowHpBonus;
}

export function getEffectiveAC(
  hero: Hero,
  allHeroes?: Hero[],
  terrain?: TerrainType,
  realmBlessings?: ActiveRealmBlessings
): number {
  return getHeroACBreakdown(hero, allHeroes, terrain, realmBlessings).effectiveAc;
}

export function isRangedProtected(heroes: Hero[]): boolean {
  return heroes.some(
    (h) => h.zone === 'DEFENSIVE' && h.hp > 0 && !h.isUnconscious && !h.isDead && h.dyingTimer === null
  );
}

export function canHeroUseAbility(
  hero: Hero,
  ability: Ability
): { ok: true } | { ok: false; reason: string } {
  if (hero.hp <= 0) {
    return { ok: false, reason: `${hero.name} is Dying and cannot act.` };
  }
  if (hero.actionRemaining <= 0) {
    return { ok: false, reason: 'No Action remaining this turn.' };
  }
  if (ability.cooldownRemaining > 0) {
    return { ok: false, reason: `${ability.name} is on cooldown (${ability.cooldownRemaining}t).` };
  }
  if (!isSpellEquipped(hero, ability)) {
    return { ok: false, reason: `${ability.name} is stowed in your Carried pack — equip it in your 10 Equipped Slots outside combat to cast.` };
  }
  const allowed = ZONE_META[hero.zone].allowedKinds;
  if (allowed !== 'ALL' && !allowed.includes(ability.kind)) {
    return {
      ok: false,
      reason: `${ability.name} (${ability.kind}) cannot be used in the Ranged zone. Only ballistic weapons, ranged spells, or prayers are allowed.`,
    };
  }
  return { ok: true };
}

export function getValidEnemyTargetsForHero(
  _hero: Hero,
  ability: Ability,
  enemies: Enemy[]
): Enemy[] {
  const living = enemies.filter((e) => e.hp > 0);
  if (ability.kind === 'MELEE') {
    const frontline = living.filter((e) => e.zone === 'ENEMY_FRONTLINE');
    return frontline.length > 0 ? frontline : living;
  }
  return living;
}

export function getValidHeroTargetsForEnemy(
  attackKind: Enemy['attackKind'],
  heroes: Hero[]
): Hero[] {
  const living = heroes.filter(
    (h) => h.hp > 0 && !h.isUnconscious && !h.isDead && h.dyingTimer === null
  );
  if (attackKind === 'MELEE' && isRangedProtected(heroes)) {
    return living.filter((h) => h.zone !== 'RANGED');
  }
  return living;
}

export function getBattleEscalation(round: number): number {
  return Math.max(0, Math.min(4, Math.floor(round) - 1));
}

export function getZoneDistance(from: PlayerZone, to: PlayerZone): number {
  return Math.abs(PLAYER_ZONE_ORDER.indexOf(from) - PLAYER_ZONE_ORDER.indexOf(to));
}

export function canMoveHeroToZone(
  hero: Hero,
  targetZone: PlayerZone
): { ok: true; isSprint: boolean } | { ok: false; reason: string } {
  if (hero.hp <= 0) {
    return { ok: false, reason: 'Dying heroes cannot move.' };
  }
  const dist = getZoneDistance(hero.zone, targetZone);
  if (dist === 0) {
    return { ok: false, reason: 'Already in that zone.' };
  }
  if (dist === 1) {
    if (hero.moveRemaining < 1) {
      return { ok: false, reason: 'No Move remaining this turn.' };
    }
    return { ok: true, isSprint: false };
  }
  if (dist === 2) {
    if (hero.moveRemaining < 1 || hero.actionRemaining < 1) {
      return { ok: false, reason: 'Sprinting 2 zones requires both Move and Action.' };
    }
    return { ok: true, isSprint: true };
  }
  return { ok: false, reason: 'Cannot move 3 zones in a single turn (max 2 via Sprint).' };
}

export function moveHeroToZone(
  hero: Hero,
  targetZone: PlayerZone,
  round: number,
  rng: RngFn = defaultRng
): { ok: true; event: CombatEvent } | { ok: false; reason: string } {
  const check = canMoveHeroToZone(hero, targetZone);
  if (!check.ok) return check;
  const fromLabel = ZONE_META[hero.zone].label;
  const toLabel = ZONE_META[targetZone].label;
  hero.zone = targetZone;
  hero.moveRemaining -= 1;
  hero.momentumActive = targetZone === 'FORWARD';
  if (check.isSprint) {
    hero.actionRemaining -= 1;
  }
  const momentumNote = targetZone === 'FORWARD' ? ' — gains Momentum (+1 Atk this turn)!' : '';
  return {
    ok: true,
    event: {
      id: uid('evt', rng),
      timestamp: Date.now(),
      round,
      actorId: hero.id,
      actorName: hero.name,
      actorSide: 'HERO',
      vfxKind: 'MOVE',
      summary: check.isSprint
        ? `${hero.name} sprints from ${fromLabel} to ${toLabel} (used Move + Action)${momentumNote}.`
        : `${hero.name} moves from ${fromLabel} to ${toLabel}${momentumNote}.`,
    },
  };
}

function getAbilityGearAttackBonus(hero: Hero, kind: AbilityKind): number {
  const allGear = [...hero.loot, ...(hero.pathItems ?? [])];
  const gear = allGear.reduce((sum, item) => {
    if (kind === 'MELEE') return sum + (item.meleeAttackBonus ?? 0);
    if (kind === 'BALLISTIC') return sum + (item.ballisticAttackBonus ?? 0);
    if (kind === 'RANGED_SPELL' || kind === 'PRAYER' || kind === 'HEAL_PRAYER') {
      return sum + (item.magicAttackBonus ?? 0);
    }
    return sum;
  }, 0);
  const perkAtk = getHeroPerks(hero).reduce((sum, p) => {
    if (kind === 'MELEE') return sum + (p.meleeAtkBonus ?? 0);
    if (kind === 'BALLISTIC') return sum + (p.ballisticAtkBonus ?? 0);
    if (kind === 'RANGED_SPELL' || kind === 'PRAYER' || kind === 'HEAL_PRAYER') {
      return sum + (p.magicAtkBonus ?? 0);
    }
    return sum;
  }, 0);
  const synergyAtk = hero.classId === 'MAGE' && hero.zone === 'RANGED' && kind === 'RANGED_SPELL' ? 1 : 0;
  const ashPenalty = hero.ailments?.includes('ASH_BLIGHT') ? 1 : 0;
  return gear + perkAtk + synergyAtk - ashPenalty;
}

export function getHeroEffortBonus(
  hero: Hero,
  kind: AbilityKind,
  realmBlessings?: ActiveRealmBlessings
): number {
  const allGear = [...hero.loot, ...(hero.pathItems ?? [])];
  const lootSum = allGear.reduce((sum, item) => {
    let b = item.effortBonus ?? 0;
    if (kind === 'HEAL_PRAYER') b += item.healBonus ?? 0;
    return sum + b;
  }, 0);
  const perkSum = getHeroPerks(hero).reduce((sum, p) => {
    let b = p.effortBonus ?? 0;
    if (kind === 'HEAL_PRAYER') b += p.healBonus ?? 0;
    return sum + b;
  }, 0);
  const realmEffort =
    (kind === 'MELEE' ? realmBlessings?.meleeEffort ?? 0 : 0) +
    (kind === 'BALLISTIC' || kind === 'RANGED_SPELL' ? realmBlessings?.rangedSpellEffort ?? 0 : 0);
  const pathMastery = (hero.pathItems?.length ?? 0) >= 6 ? 2 : 0;
  const boonEffort = (hero.boons ?? []).reduce((sum, b) => sum + (b.effortBonus ?? 0), 0);
  const werewolfMelee =
    hero.darkCurse?.stage === 'TRANSFORMED' &&
    hero.darkCurse.kind === 'WEREWOLF' &&
    kind === 'MELEE'
      ? 2
      : 0;
  const rangerSynergy = hero.classId === 'RANGER' && hero.zone === 'RANGED' && kind === 'BALLISTIC' ? 1 : 0;
  const clericSynergy =
    hero.classId === 'CLERIC' &&
    (hero.zone === 'DEFENSIVE' || hero.zone === 'RANGED') &&
    kind === 'HEAL_PRAYER'
      ? 1
      : 0;
  const frostPenalty = hero.ailments?.includes('FROST_CHILL') ? 1 : 0;
  const masteryEffort = getHeroMasteryInfo(hero).effortBonus;
  const raw =
    lootSum +
    perkSum +
    realmEffort +
    pathMastery +
    boonEffort +
    werewolfMelee +
    (hero.effortBonusLevel ?? 0) +
    rangerSynergy +
    clericSynergy +
    masteryEffort -
    frostPenalty;
  return Math.min(MAX_PASSIVE_EFFORT_CAP, raw);
}

export interface BestiaryMasteryInfo {
  tier: 0 | 1 | 2 | 3;
  kills: number;
  label: string;
  shortBadge: string;
  traitsRevealed: boolean;
  atkBonus: number;
  dmgBonus: number;
  color: string;
}

export function getBestiaryMastery(kills: number): BestiaryMasteryInfo {
  const k = Math.max(0, Math.floor(kills || 0));
  if (k >= 6) {
    return {
      tier: 3,
      kills: k,
      label: 'Master Slayer (+1 Atk, +1 DMG)',
      shortBadge: 'Master Slayer +1/+1',
      traitsRevealed: true,
      atkBonus: 1,
      dmgBonus: 1,
      color: '#34d399',
    };
  }
  if (k >= 3) {
    return {
      tier: 2,
      kills: k,
      label: "Hunter's Lore (+1 Atk)",
      shortBadge: "Hunter's Lore +1 Atk",
      traitsRevealed: true,
      atkBonus: 1,
      dmgBonus: 0,
      color: '#fbbf24',
    };
  }
  if (k >= 1) {
    return {
      tier: 1,
      kills: k,
      label: 'Studied (Traits Revealed)',
      shortBadge: 'Studied',
      traitsRevealed: true,
      atkBonus: 0,
      dmgBonus: 0,
      color: '#38bdf8',
    };
  }
  return {
    tier: 0,
    kills: 0,
    label: 'Unstudied (Defeat 1 to reveal traits)',
    shortBadge: '??? Unstudied',
    traitsRevealed: false,
    atkBonus: 0,
    dmgBonus: 0,
    color: '#94a3b8',
  };
}

export function resolveHeroAbility(params: {
  hero: Hero;
  abilityId: string;
  targetId?: string;
  targetChunkId?: string;
  hardPush?: boolean;
  heroes: Hero[];
  enemies: Enemy[];
  roomTarget: number;
  round: number;
  bonusEffort?: number;
  terrain?: TerrainType;
  inTheDark?: boolean;
  bestiaryKills?: Record<string, number>;
  realmBlessings?: ActiveRealmBlessings;
  rng?: RngFn;
}): { ok: true; events: CombatEvent[] } | { ok: false; reason: string } {
  const { hero, abilityId, targetId, targetChunkId, hardPush, heroes, enemies, roomTarget, round, terrain, inTheDark, bestiaryKills, realmBlessings } = params;
  const rng = params.rng ?? defaultRng;
  const lastStandDmg = isLastStandActive(hero, heroes) ? 2 : 0;
  const extraEffort = (params.bonusEffort ?? 0) + lastStandDmg;

  const ability = getHeroAllAbilities(hero).find((a) => a.id === abilityId);
  if (!ability) return { ok: false, reason: 'Ability not found.' };

  const usable = canHeroUseAbility(hero, ability);
  if (!usable.ok) return usable;

  const events: CombatEvent[] = [];
  const isOffensive = ability.targetScope === 'ENEMY' || ability.targetScope === 'ENEMY_LANE';
  const escalationBonus = isOffensive ? getBattleEscalation(round) : 0;
  const momentumBonus = isOffensive && hero.momentumActive ? 1 : 0;
  const terrainAtkBonus =
    (terrain === 'ELVEN_WOODS' && ability.kind === 'RANGED_SPELL' ? 1 : 0) +
    ((terrain === 'FOREST' || terrain === 'MOUNTAIN') && ability.kind === 'BALLISTIC' ? 1 : 0);
  const darkPenalty = isOffensive && inTheDark ? -2 : 0;
  const hexPenalty = (hero.hexedPenaltyRounds ?? 0) > 0 ? -2 : 0;
  const lanternBonus = hero.lanternFocusBonus ?? 0;
  if (lanternBonus > 0) hero.lanternFocusBonus = 0;
  const terrainEffortBonus =
    ((terrain === 'CAVE_PEAKS' || terrain === 'MOUNTAIN') && ability.kind === 'MELEE' ? 1 : 0) +
    ((terrain === 'RIVER' || terrain === 'LAKE') && ability.kind === 'RANGED_SPELL' ? 2 : 0) +
    (terrain === 'VOLCANO' && hero.zone === 'FORWARD' && isOffensive ? 2 : 0);
  const statBonus =
    getHeroStat(hero, ability.stat) +
    getAbilityGearAttackBonus(hero, ability.kind) +
    escalationBonus +
    momentumBonus +
    terrainAtkBonus +
    darkPenalty +
    hexPenalty +
    lanternBonus;
  const isRtc = isRollToCastAbility(ability);
  const tierOffset = isRtc ? (getAbilitySpellTier(ability) ?? 1) - 1 : 0;
  const isEasyRetry = hero.lastMissedAbilityId === ability.id;
  const sanityState = getHeroSanityState(hero);
  const sanityHardOffset =
    sanityState.allRollsHard ||
    (sanityState.mentalRollsHard && (ability.stat === 'WIS' || ability.stat === 'CHA'))
      ? 3
      : 0;
  const hardPushOffset = hardPush && isOffensive ? 3 : 0;
  const tn = Math.max(
    5,
    roomTarget +
      ability.difficultyOffset +
      tierOffset +
      (isEasyRetry ? -3 : 0) +
      hardPushOffset +
      sanityHardOffset
  );
  // ICRPG Master Edition (pp. 29, 47): Spells occupy Equipped Inventory Slots instead of burning out on miss
  const burnSpellOnFail = (): boolean => false;
  const lostLabel = '';

  // SELF SUPPORT / SELF HEAL (e.g., Brace / Guard / Iron Grit / Mirror Ward / Sanctuary Ward)
  if (ability.targetScope === 'SELF') {
    hero.actionRemaining -= 1;
    hero.momentumActive = false;
    if (!isRtc && ability.cooldownMax > 0) ability.cooldownRemaining = ability.cooldownMax;
    if (isRtc) {
      const d20 = rollDie(20, rng);
      const isCrit = d20 >= getHeroCritThreshold(hero, realmBlessings);
      const total = d20 + statBonus;
      const isHit = isCrit || (d20 !== 1 && total >= tn);
      if (!isHit) {
        hero.lastMissedAbilityId = ability.id;
        hero.lastAttempt = {
          abilityId: ability.id,
          targetId: hero.id,
          isHit: false,
          isCrit: false,
          d20Roll: d20,
          totalRoll: total,
          targetNumber: tn,
          damageDealt: 0,
          rerolled: false,
          ultimateAdded: false,
        };
        events.push({
          id: uid('evt', rng),
          timestamp: Date.now(),
          round,
          actorId: hero.id,
          actorName: hero.name,
          actorSide: 'HERO',
          targetId: hero.id,
          vfxKind: ability.kind,
          abilityName: ability.name,
          spellLost: false,
          summary: `${hero.name} tries to cast ${ability.name}, but misses (${total} vs TN ${tn}) — next retry is EASY (-3 TN)!`,
          d20Roll: d20,
          statBonus,
          targetNumber: tn,
          isCrit: false,
          isHit: false,
        });
        return { ok: true, events };
      }
    }
    if (ability.kind === 'HEAL_PRAYER') {
      const roll = rollDie(ability.effortDie, rng);
      const healAmt = Math.max(1, roll + (ability.bonusDamage ?? 0) + getHeroEffortBonus(hero, 'HEAL_PRAYER'));
      hero.hp = Math.min(hero.maxHp, hero.hp + healAmt);
      hero.bleedRounds = 0;
      hero.poisonRounds = 0;
      events.push({
        id: uid('evt', rng),
        timestamp: Date.now(),
        round,
        actorId: hero.id,
        actorName: hero.name,
        actorSide: 'HERO',
        targetId: hero.id,
        vfxKind: 'HEAL_PRAYER',
        effortRoll: roll,
        effortDie: ability.effortDie,
        finalValue: healAmt,
        isHit: true,
        summary: `${hero.name} uses ${ability.name}, recovering +${healAmt} HP!`,
      });
      return { ok: true, events };
    }
    if (ability.tempAcSelf) hero.tempAcBonus += ability.tempAcSelf;
    events.push({
      id: uid('evt', rng),
      timestamp: Date.now(),
      round,
      actorId: hero.id,
      actorName: hero.name,
      actorSide: 'HERO',
      vfxKind: 'SUPPORT',
      summary: `${hero.name} uses ${ability.name}, gaining +${ability.tempAcSelf ?? 0} AC until next turn.`,
    });
    return { ok: true, events };
  }

  // PARTY-WIDE HEAL PRAYER (e.g., Mass Mend, Sunburst Revival, Aegis of Dawn)
  if (ability.kind === 'HEAL_PRAYER' && ability.targetScope === 'ALL_ALLIES') {
    hero.actionRemaining -= 1;
    hero.momentumActive = false;
    if (!isRtc && ability.cooldownMax > 0) ability.cooldownRemaining = ability.cooldownMax;

    const d20 = rollDie(20, rng);
    const isCrit = d20 >= getHeroCritThreshold(hero, realmBlessings);
    const total = d20 + statBonus;
    const isHit = isCrit || (d20 !== 1 && total >= tn);

    if (!isHit) {
      const lost = burnSpellOnFail();
      hero.lastAttempt = {
        abilityId: ability.id,
        targetId: hero.id,
        isHit: false,
        isCrit: false,
        d20Roll: d20,
        totalRoll: total,
        targetNumber: tn,
        damageDealt: 0,
        rerolled: false,
        ultimateAdded: false,
      };
      events.push({
        id: uid('evt', rng),
        timestamp: Date.now(),
        round,
        actorId: hero.id,
        actorName: hero.name,
        actorSide: 'HERO',
        targetId: hero.id,
        vfxKind: 'HEAL_PRAYER',
        abilityName: ability.name,
        spellLost: lost,
        summary: `${hero.name} chants ${ability.name}, but misses (${total} vs TN ${tn})${lost ? lostLabel : '.'}`,
        d20Roll: d20,
        statBonus,
        targetNumber: tn,
        isCrit: false,
        isHit: false,
      });
      return { ok: true, events };
    }

    const effDie: EffortDie = isCrit ? 12 : ability.effortDie;
    const effortRoll = rollDie(effDie, rng);
    const healAmount = Math.max(
      1,
      effortRoll +
        getHeroStat(hero, ability.stat) +
        (ability.bonusDamage ?? 0) +
        getHeroEffortBonus(hero, ability.kind) -
        (terrain === 'WITCHMOOR' ? 1 : 0)
    );
    const recipients = heroes.filter((h) => !h.isDead);
    let revivedCount = 0;
    for (const ally of recipients) {
      if (ally.hp <= 0 || ally.isUnconscious) revivedCount += 1;
      ally.hp = Math.min(ally.maxHp, Math.max(0, ally.hp) + healAmount);
      ally.dyingTimer = null;
      ally.isUnconscious = false;
      if (ability.cleansesAilments && ally.ailments?.length) {
        ally.ailments = [];
      }
    }
    if (isCrit && hero.heroCoins < MAX_HERO_COINS) hero.heroCoins += 1;
    events.push({
      id: uid('evt', rng),
      timestamp: Date.now(),
      round,
      actorId: hero.id,
      actorName: hero.name,
      actorSide: 'HERO',
      targetId: hero.id,
      targetIds: recipients.map((r) => r.id),
      vfxKind: 'HEAL_PRAYER',
      abilityName: ability.name,
      summary: `✦ ${hero.name} casts ${ability.name}, restoring +${healAmount} HP to all ${recipients.length} heroes${revivedCount > 0 ? ` (REVIVED ${revivedCount}!)` : ''}${ability.cleansesAilments ? ' & cleansing ailments' : ''}!`,
      d20Roll: d20,
      statBonus,
      targetNumber: tn,
      isCrit,
      isHit: true,
      effortRoll,
      effortDie: effDie,
      finalValue: healAmount,
    });
    return { ok: true, events };
  }

  // HEAL PRAYER
  if (ability.kind === 'HEAL_PRAYER' && ability.targetScope === 'ALLY') {
    // Clerics can channel Healing Prayers offensively to sear/turn UNDEAD enemies!
    const undeadTarget =
      hero.classId === 'CLERIC'
        ? enemies.find((e) => e.id === targetId && e.hp > 0 && e.family === 'UNDEAD')
        : undefined;
    if (undeadTarget) {
      hero.actionRemaining -= 1;
      if (!isRtc && ability.cooldownMax > 0) ability.cooldownRemaining = ability.cooldownMax;
      const d20 = rollDie(20, rng);
      const isCrit = d20 >= getHeroCritThreshold(hero, realmBlessings);
      const radiantStat = statBonus + 2;
      const total = d20 + radiantStat;
      const isHit = isCrit || (d20 !== 1 && total >= tn);
      if (!isHit) {
        const lost = burnSpellOnFail();
        hero.lastAttempt = {
          abilityId: ability.id,
          targetId: undeadTarget.id,
          isHit: false,
          isCrit: false,
          d20Roll: d20,
          totalRoll: total,
          targetNumber: tn,
          damageDealt: 0,
          rerolled: false,
          ultimateAdded: false,
        };
        events.push({
          id: uid('evt', rng),
          timestamp: Date.now(),
          round,
          actorId: hero.id,
          actorName: hero.name,
          actorSide: 'HERO',
          targetId: undeadTarget.id,
          vfxKind: 'PRAYER',
          abilityName: ability.name,
          spellLost: lost,
          summary: `${hero.name} channels ${ability.name} to turn ${undeadTarget.name}, but the shadow resists (${total} vs TN ${tn})${lost ? lostLabel : '.'}`,
          d20Roll: d20,
          statBonus: radiantStat,
          targetNumber: tn,
          isCrit: false,
          isHit: false,
        });
        return { ok: true, events };
      }
      const effDie: EffortDie = isCrit ? 12 : ability.effortDie;
      const effortRoll = rollDie(effDie, rng);
      const dmg = Math.max(1, effortRoll + getHeroStat(hero, ability.stat) + getHeroEffortBonus(hero, 'PRAYER', realmBlessings) + 3);
      undeadTarget.hp = Math.max(0, undeadTarget.hp - dmg);
      events.push({
        id: uid('evt', rng),
        timestamp: Date.now(),
        round,
        actorId: hero.id,
        actorName: hero.name,
        actorSide: 'HERO',
        targetId: undeadTarget.id,
        vfxKind: 'PRAYER',
        summary: `✦ TURN UNDEAD! ${hero.name} sears ${undeadTarget.name} with ${ability.name} for ${dmg} Radiant DMG (${undeadTarget.hp}/${undeadTarget.maxHp} HP)!`,
        d20Roll: d20,
        statBonus: radiantStat,
        targetNumber: tn,
        isCrit,
        isHit: true,
        effortRoll,
        effortDie: effDie,
        finalValue: dmg,
      });
      return { ok: true, events };
    }
    const ally = heroes.find((h) => h.id === targetId);
    if (!ally) return { ok: false, reason: 'Select an ally to heal.' };
    if (ally.isDead) {
      return { ok: false, reason: `${ally.name} has already crossed through the veil of death.` };
    }

    hero.actionRemaining -= 1;
    hero.momentumActive = false;
    if (!isRtc && ability.cooldownMax > 0) ability.cooldownRemaining = ability.cooldownMax;

    const d20 = rollDie(20, rng);
    if (d20 === 20) hero.nat20Count = (hero.nat20Count ?? 0) + 1;
    const isCrit = d20 >= getHeroCritThreshold(hero, realmBlessings);
    const total = d20 + statBonus;
    const isHit = isCrit || (d20 !== 1 && total >= tn);

    if (!isHit) {
      const lost = burnSpellOnFail();
      hero.lastAttempt = {
        abilityId: ability.id,
        targetId: ally.id,
        isHit: false,
        isCrit: false,
        d20Roll: d20,
        totalRoll: total,
        targetNumber: tn,
        damageDealt: 0,
        rerolled: false,
        ultimateAdded: false,
      };
      events.push({
        id: uid('evt', rng),
        timestamp: Date.now(),
        round,
        actorId: hero.id,
        actorName: hero.name,
        actorSide: 'HERO',
        targetId: ally.id,
        vfxKind: 'HEAL_PRAYER',
        abilityName: ability.name,
        spellLost: lost,
        summary: `${hero.name} chants ${ability.name} for ${ally.name}, but misses the Target (${total} vs TN ${tn})${lost ? lostLabel : '.'}`,
        d20Roll: d20,
        statBonus,
        targetNumber: tn,
        isCrit: false,
        isHit: false,
      });
      return { ok: true, events };
    }

    const effDie: EffortDie = isCrit ? 12 : ability.effortDie;
    const effortRoll = rollDie(effDie, rng);
    // Cleric Mastery II (Elemental Vessel, 40 Nat 20s): WIS Prayers & Heals echo +3 HP!
    const vesselBonus =
      hero.classId === 'CLERIC' && getHeroMasteryInfo(hero).tier >= 2 && ability.stat === 'WIS' ? 3 : 0;
    const healAmount = Math.max(
      1,
      effortRoll +
        getHeroStat(hero, ability.stat) +
        (ability.bonusDamage ?? 0) +
        getHeroEffortBonus(hero, ability.kind, realmBlessings) +
        vesselBonus -
        (terrain === 'WITCHMOOR' ? 1 : 0)
    );
    const wasDying = ally.hp <= 0 || Boolean(ally.isUnconscious);
    if (ability.cleansesAilments && ally.ailments?.length) {
      ally.ailments = [];
    }
    ally.hp = Math.min(ally.maxHp, Math.max(0, ally.hp) + healAmount);
    ally.bleedRounds = 0;
    ally.poisonRounds = 0;
    if (wasDying && ally.hp > 0) {
      ally.dyingTimer = null;
      ally.isUnconscious = false;
      ally.isStabilized = false;
    }
    if (isCrit && hero.heroCoins < MAX_HERO_COINS) {
      hero.heroCoins += 1;
    }
    hero.lastAttempt = {
      abilityId: ability.id,
      targetId: ally.id,
      isHit: true,
      isCrit,
      d20Roll: d20,
      totalRoll: total,
      targetNumber: tn,
      damageDealt: healAmount,
      rerolled: false,
      ultimateAdded: false,
    };

    events.push({
      id: uid('evt', rng),
      timestamp: Date.now(),
      round,
      actorId: hero.id,
      actorName: hero.name,
      actorSide: 'HERO',
      targetId: ally.id,
      vfxKind: 'HEAL_PRAYER',
      summary: `${hero.name}'s ${ability.name} heals ${ally.name} for ${healAmount} HP${wasDying ? ' (Revived from Dying!)' : ''}${isCrit ? ' [NAT 20 ULTIMATE +1 Hero Coin!]' : ''}.`,
      d20Roll: d20,
      statBonus,
      targetNumber: tn,
      isCrit,
      isHit: true,
      effortRoll,
      effortDie: effDie,
      zoneDmgMod: 0,
      finalValue: healAmount,
    });
    return { ok: true, events };
  }

  // ENEMY LANE AoE (e.g., Ember Storm)
  if (ability.targetScope === 'ENEMY_LANE') {
    const chosen = enemies.find((e) => e.id === targetId && e.hp > 0);
    if (!chosen) return { ok: false, reason: 'Select an enemy in the target lane.' };
    const laneTargets = enemies.filter((e) => e.zone === chosen.zone && e.hp > 0).slice(0, 2);

    hero.actionRemaining -= 1;
    hero.momentumActive = false;
    if (!isRtc && ability.cooldownMax > 0) ability.cooldownRemaining = ability.cooldownMax;

    const laneMastery = chosen.bestiaryId
      ? getBestiaryMastery(bestiaryKills?.[chosen.bestiaryId] ?? 0)
      : null;
    const clericUndeadLane = hero.classId === 'CLERIC' && laneTargets.some((t) => t.family === 'UNDEAD');
    const laneStatBonus = statBonus + (laneMastery?.atkBonus ?? 0) + (clericUndeadLane ? 2 : 0);
    const d20 = rollDie(20, rng);
    const isCrit = d20 >= getHeroCritThreshold(hero);
    const total = d20 + laneStatBonus;
    const isHit = isCrit || (d20 !== 1 && total >= tn);

    if (!isHit) {
      const lost = burnSpellOnFail();
      hero.lastMissedAbilityId = ability.id;
      hero.lastAttempt = {
        abilityId: ability.id,
        targetId: chosen.id,
        isHit: false,
        isCrit: false,
        d20Roll: d20,
        totalRoll: total,
        targetNumber: tn,
        damageDealt: 0,
        rerolled: false,
        ultimateAdded: false,
      };
      events.push({
        id: uid('evt', rng),
        timestamp: Date.now(),
        round,
        actorId: hero.id,
        actorName: hero.name,
        actorSide: 'HERO',
        targetId: chosen.id,
        targetIds: laneTargets.map((t) => t.id),
        vfxKind: ability.kind,
        abilityName: ability.name,
        spellLost: lost,
        summary: `${hero.name} unleashes ${ability.name}, but misses (${total} vs TN ${tn})${lost ? lostLabel : '.'}`,
        d20Roll: d20,
        statBonus: laneStatBonus,
        targetNumber: tn,
        isCrit: false,
        isHit: false,
      });
      return { ok: true, events };
    }

    const effDie: EffortDie = isCrit ? 12 : ability.effortDie;
    const effortRoll = rollDie(effDie, rng);
    const zoneDmgMod = ZONE_META[hero.zone].dmgMod;
    const dmg = Math.max(
      1,
      effortRoll +
        getHeroEffortBonus(hero, ability.kind) +
        (ability.bonusDamage ?? 0) +
        terrainEffortBonus +
        (laneMastery?.dmgBonus ?? 0) +
        zoneDmgMod +
        extraEffort
    );

    const isFireAbility = /\b(ember|cinder|fire|flame|solar|supernova|dawnfire|sunburst|burn)\b/i.test(ability.name);
    let oilIgnitedCount = 0;
    for (const enemy of laneTargets) {
      const clericUndeadBonus = hero.classId === 'CLERIC' && enemy.family === 'UNDEAD' ? 3 : 0;
      const frostShatter = (enemy.frozenRounds ?? 0) > 0 ? 5 : 0;
      if (frostShatter > 0) {
        enemy.frozenRounds = 0;
        enemy.exposedRounds = 1;
      }
      const actualDmg = Math.max(1, dmg + clericUndeadBonus + frostShatter - (enemy.affix === 'ARMORED' ? 1 : 0));
      enemy.hp = Math.max(0, enemy.hp - actualDmg);
      if (ability.appliesExposed && enemy.hp > 0) {
        enemy.exposedRounds = 1;
        enemy.telegraphedStrike = undefined;
      }
      if (isFireAbility && (enemy.oiledRounds ?? 0) > 0) {
        enemy.oiledRounds = 0;
        enemy.hp = Math.max(0, enemy.hp - 6);
        oilIgnitedCount += 1;
      }
    }
    if (oilIgnitedCount > 0) {
      events.push({
        id: uid('evt', rng),
        timestamp: Date.now(),
        round,
        actorId: hero.id,
        actorName: hero.name,
        actorSide: 'HERO',
        vfxKind: 'RANGED_SPELL',
        finalValue: 6,
        isHit: true,
        summary: `🔥 OIL DETONATION! ${ability.name} ignites ${oilIgnitedCount} oiled foe${oilIgnitedCount > 1 ? 's' : ''} for +6 Fire Splash DMG!`,
      });
    }
    const steal = getHeroLifesteal(hero) + (ability.selfHeal ?? 0);
    if (steal > 0) {
      hero.hp = Math.min(hero.maxHp, hero.hp + steal);
    }
    if (isCrit && hero.heroCoins < MAX_HERO_COINS) {
      hero.heroCoins += 1;
    }
    hero.lastAttempt = {
      abilityId: ability.id,
      targetId: chosen.id,
      isHit: true,
      isCrit,
      d20Roll: d20,
      totalRoll: total,
      targetNumber: tn,
      damageDealt: dmg,
      rerolled: false,
      ultimateAdded: false,
    };

    events.push({
      id: uid('evt', rng),
      timestamp: Date.now(),
      round,
      actorId: hero.id,
      actorName: hero.name,
      actorSide: 'HERO',
      targetId: chosen.id,
      targetIds: laneTargets.map((t) => t.id),
      vfxKind: ability.kind,
      summary: `${hero.name} ${getActionVerbs(ability.kind, ability.name).hit} ${laneTargets.map((t) => t.name).join(' & ')} with ${ability.name} for ${dmg} damage each${steal > 0 ? ` (+${steal} HP Lifesteal)` : ''}${isCrit ? ' [NAT 20 ULTIMATE!]' : ''}.`,
      d20Roll: d20,
      statBonus,
      targetNumber: tn,
      isCrit,
      isHit: true,
      effortRoll,
      effortDie: effDie,
      zoneDmgMod,
      finalValue: dmg,
    });
    return { ok: true, events };
  }

  // SINGLE TARGET ENEMY ATTACK
  const validTargets = getValidEnemyTargetsForHero(hero, ability, enemies);
  const target = validTargets.find((e) => e.id === targetId);
  if (!target) {
    return {
      ok: false,
      reason:
        ability.kind === 'MELEE'
          ? 'Melee attacks must target standing Enemy Frontline foes first.'
          : 'Invalid or defeated target.',
    };
  }

  hero.actionRemaining -= 1;
  hero.momentumActive = false;
  if (!isRtc && ability.cooldownMax > 0) ability.cooldownRemaining = ability.cooldownMax;
  if (ability.tempAcSelf) hero.tempAcBonus += ability.tempAcSelf;

  const wasExposed = (target.exposedRounds ?? 0) > 0;
  const effectiveTn = wasExposed ? Math.max(5, tn - 3) : tn;
  const targetMastery = target.bestiaryId
    ? getBestiaryMastery(bestiaryKills?.[target.bestiaryId] ?? 0)
    : null;
  const clericVsUndead = hero.classId === 'CLERIC' && target.family === 'UNDEAD';
  const huntedPayoff = (target.huntedRounds ?? 0) > 0 && hero.classId !== 'RANGER';
  const duoMods = evaluateDuoPerkModifiers(hero, ability, target, heroes);
  const cappedPassiveAtk = Math.min(MAX_ATTEMPT_BONUS_CAP, statBonus + (targetMastery?.atkBonus ?? 0));
  const effectiveStatBonus =
    cappedPassiveAtk +
    (clericVsUndead ? 2 : 0) +
    (huntedPayoff ? 2 : 0) +
    duoMods.atkBonus;

  const d20 = rollDie(20, rng);
  if (d20 === 20) {
    hero.nat20Count = (hero.nat20Count ?? 0) + 1;
  }
  const baseCritThresh = getHeroCritThreshold(hero, realmBlessings);
  const effectiveCritThresh = duoMods.critThresholdOverride
    ? Math.min(baseCritThresh, duoMods.critThresholdOverride)
    : baseCritThresh;
  const isCrit = d20 >= effectiveCritThresh;
  const total = d20 + effectiveStatBonus;
  const isHit = isCrit || (d20 !== 1 && total >= effectiveTn);

  if (!isHit) {
    const lost = burnSpellOnFail();
    hero.lastMissedAbilityId = ability.id;
    hero.lastAttempt = {
      abilityId: ability.id,
      targetId: target.id,
      targetChunkId,
      hardPush: Boolean(hardPush),
      isHit: false,
      isCrit: false,
      d20Roll: d20,
      totalRoll: total,
      targetNumber: effectiveTn,
      damageDealt: 0,
      rerolled: false,
      ultimateAdded: false,
    };
    const missMods: string[] = [];
    if (isEasyRetry) missMods.push('EASY Retry -3');
    if (hardPush) missMods.push('HARD Push +3');
    if (sanityHardOffset > 0) missMods.push(`${sanityState.stage} +3`);
    const modNote = missMods.length > 0 ? ` [${missMods.join(', ')}]` : '';
    const mishap = d20 === 1 && isRtc ? rollMercurialMishap(hero, heroes, enemies, rng) : null;
    events.push({
      id: uid('evt', rng),
      timestamp: Date.now(),
      round,
      actorId: hero.id,
      actorName: hero.name,
      actorSide: 'HERO',
      targetId: target.id,
      vfxKind: ability.kind,
      abilityName: ability.name,
      spellLost: lost,
      mishapText: mishap?.summary,
      summary: `${hero.name} ${getActionVerbs(ability.kind, ability.name).miss} ${target.name} with ${ability.name} and misses (${total} vs TN ${effectiveTn}${modNote})${mishap ? ` ${mishap.summary}` : ' — next retry is EASY (-3 TN)!'}`,
      d20Roll: d20,
      statBonus: effectiveStatBonus,
      targetNumber: effectiveTn,
      isCrit: false,
      isHit: false,
    });
    return { ok: true, events };
  }

  // Hit! Clear failed-retry tracker
  hero.lastMissedAbilityId = null;

  const mastery = getHeroMasteryInfo(hero);
  const effDie: EffortDie = isCrit ? 12 : ability.effortDie;
  let effortRoll = rollDie(effDie, rng);
  // Mage Mastery II (Wild Power, 40 Nat 20s): Spell Effort dice treat 1-3 as 6!
  if (hero.classId === 'MAGE' && mastery.tier >= 2 && isRtc && effortRoll <= 3) {
    effortRoll = 6;
  }
  const hardPushBonus = hardPush ? rollDie(6, rng) : 0;
  const pitFighterBonus =
    hero.classId === 'WARRIOR' && mastery.tier >= 3 && ability.kind === 'MELEE'
      ? getHeroStat(hero, 'STR')
      : 0;
  const deadEyeActive =
    hero.classId === 'RANGER' && mastery.tier >= 2 && ability.kind === 'BALLISTIC' && hero.zone === 'RANGED';
  const deadEyeBonus = deadEyeActive ? rollDie(8, rng) : 0;
  const quickDrawBonus =
    hero.classId === 'RANGER' && mastery.tier >= 1 && ability.kind === 'BALLISTIC' && total >= 18
      ? rollDie(6, rng)
      : 0;
  const zoneDmgMod = ZONE_META[hero.zone].dmgMod;
  const isWoundedPayoff = target.hp <= Math.floor(target.maxHp * 0.5);
  const exposedPayoff =
    ability.exposedBonusDamage && (wasExposed || isWoundedPayoff) ? ability.exposedBonusDamage : 0;
  const perks = getHeroPerks(hero);
  const perkZoneDmg =
    (hero.zone === 'FORWARD' ? perks.reduce((s, p) => s + (p.forwardDmgBonus ?? 0), 0) : 0) +
    (hero.zone === 'RANGED' ? perks.reduce((s, p) => s + (p.rangedDmgBonus ?? 0), 0) : 0);
  const perkExecDmg =
    wasExposed || isWoundedPayoff
      ? perks.reduce((s, p) => s + (p.executionerDmg ?? 0), 0)
      : 0;
  const sunderShatter =
    (target.sunderedRounds ?? 0) > 0 && (hero.classId === 'RANGER' || hero.classId === 'MAGE');
  const hexConsecrate = (target.hexedRounds ?? 0) > 0 && hero.classId === 'CLERIC';
  const comboBonusDmg = (sunderShatter ? 4 : 0) + (hexConsecrate ? 4 : 0);

  // Two-Bucket ICRPG Effort Cap: Passive <= +8, Active Tactical Combos <= +6
  const passiveEffortTotal = Math.min(
    MAX_PASSIVE_EFFORT_CAP,
    getHeroEffortBonus(hero, ability.kind, realmBlessings) +
      (ability.bonusDamage ?? 0) +
      perkZoneDmg +
      terrainEffortBonus +
      (targetMastery?.dmgBonus ?? 0) +
      zoneDmgMod
  );
  const tacticalComboTotal = Math.min(
    MAX_TACTICAL_COMBO_DMG_CAP,
    exposedPayoff + perkExecDmg + comboBonusDmg + duoMods.dmgBonus + (clericVsUndead ? 3 : 0)
  );

  // Boss ARMOR_PLATE Chunk grants -2 incoming damage unless destroyed or ignored by Dead Eye
  const hasIntactArmorChunk = Boolean(
    target.chunks?.some((c) => !c.destroyed && c.effect === 'ARMOR_PLATE')
  );
  const armorMitigation = deadEyeActive ? 0 : (target.affix === 'ARMORED' ? 1 : 0) + (hasIntactArmorChunk ? 2 : 0);

  const dmg = Math.max(
    1,
    effortRoll +
      passiveEffortTotal +
      tacticalComboTotal +
      extraEffort +
      hardPushBonus +
      pitFighterBonus +
      deadEyeBonus +
      quickDrawBonus -
      armorMitigation
  );

  if (duoMods.tempAcOnHit > 0) {
    hero.tempAcBonus += duoMods.tempAcOnHit;
  }

  const statusTags: string[] = [...duoMods.tags];
  if (isEasyRetry) statusTags.push('EASY Retry -3 TN');
  if (hardPushBonus > 0) statusTags.push(`HARD Push +${hardPushBonus} Effort`);
  if (quickDrawBonus > 0) statusTags.push(`🏹 Quick Draw +${quickDrawBonus}`);
  if (deadEyeBonus > 0) statusTags.push(`🎯 Dead Eye +${deadEyeBonus}`);
  if (pitFighterBonus > 0) statusTags.push(`⚔ Pit Fighter +${pitFighterBonus}`);

  // ICRPG Master Edition Destructible Boss Chunks (p. 110)
  const aimedChunk = targetChunkId
    ? target.chunks?.find((c) => c.id === targetChunkId && !c.destroyed)
    : undefined;
  if (aimedChunk) {
    aimedChunk.hp = Math.max(0, aimedChunk.hp - dmg);
    const coreSpill = Math.max(1, Math.floor(dmg / 2));
    target.hp = Math.max(0, target.hp - coreSpill);
    if (aimedChunk.hp === 0) {
      aimedChunk.destroyed = true;
      if (aimedChunk.effect === 'TELEGRAPH_SLAM') target.telegraphedStrike = undefined;
      if (aimedChunk.effect === 'SUNDER_CLAW') target.attackBonus = Math.max(1, target.attackBonus - 2);
      statusTags.push(`💥 CHUNK SHATTERED: ${aimedChunk.icon} ${aimedChunk.name}! (${aimedChunk.effectSummary})`);
    } else {
      statusTags.push(`🎯 Hit ${aimedChunk.icon} ${aimedChunk.name} (${aimedChunk.hp}/${aimedChunk.maxHp} HP)`);
    }
  } else {
    target.hp = Math.max(0, target.hp - dmg);
  }
  if (wasExposed) target.exposedRounds = 0;
  if (clericVsUndead) statusTags.push('✦ Radiant +3 vs Undead');
  if (huntedPayoff) {
    target.huntedRounds = 0;
    hero.moveRemaining = Math.min(2, hero.moveRemaining + 1);
    statusTags.push('🏹 HUNTED COMBO (+2 Atk, +1 Move!)');
  }
  if (sunderShatter) {
    target.sunderedRounds = 0;
    const splashPeer = enemies.find((e) => e.id !== target.id && e.hp > 0 && e.zone === target.zone);
    if (splashPeer) {
      splashPeer.hp = Math.max(0, splashPeer.hp - 2);
      statusTags.push(`💥 SHATTER COMBO (+4 DMG & 2 splash → ${splashPeer.name}!)`);
    } else {
      statusTags.push('💥 SHATTER COMBO (+4 DMG!)');
    }
  }
  if (hexConsecrate) {
    target.hexedRounds = 0;
    const hurtAlly = [...heroes]
      .filter((h) => !h.isDead && h.hp > 0 && h.hp < h.maxHp)
      .sort((a, b) => a.hp - b.hp)[0];
    if (hurtAlly) {
      hurtAlly.hp = Math.min(hurtAlly.maxHp, hurtAlly.hp + 2);
      statusTags.push(`✦ CONSECRATE COMBO (+4 Radiant & +2 HP → ${hurtAlly.name}!)`);
    } else {
      statusTags.push('✦ CONSECRATE COMBO (+4 Radiant!)');
    }
  }
  // Apply Co-Op Combo Primers on living targets for teammates to detonate!
  if (target.hp > 0) {
    if (hero.classId === 'WARRIOR' && ability.kind === 'MELEE' && !sunderShatter) {
      target.sunderedRounds = 2;
      statusTags.push('⚔ Primed: SUNDERED');
    } else if (hero.classId === 'MAGE' && ability.kind === 'RANGED_SPELL' && !hexConsecrate) {
      target.hexedRounds = 2;
      statusTags.push('🔮 Primed: HEXED');
    } else if (hero.classId === 'RANGER' && ability.kind === 'BALLISTIC' && !huntedPayoff) {
      target.huntedRounds = 2;
      statusTags.push('🏹 Primed: HUNTED');
    }
  } else {
    target.sunderedRounds = 0;
    target.hexedRounds = 0;
    target.huntedRounds = 0;
  }
  if (exposedPayoff > 0) statusTags.push(`Payoff +${exposedPayoff} DMG`);
  if (target.hp > 0 && ability.appliesExposed) {
    target.exposedRounds = 1;
    if (target.telegraphedStrike) {
      const brokenName = target.telegraphedStrike.name;
      target.telegraphedStrike = undefined;
      statusTags.push(`INTERRUPTED ${brokenName}!`);
    }
    statusTags.push('EXPOSED -3 TN');
  } else if (target.hp === 0) {
    target.telegraphedStrike = undefined;
    target.exposedRounds = 0;
  }

  // ICRPG Crit / Ultimate Stun (restricted to Crits or Ultimate strikes so normal hits never perma-stun foes!)
  if (
    ability.kind === 'MELEE' &&
    !target.isBoss &&
    target.hp > 0 &&
    (isCrit || (params.bonusEffort ?? 0) >= 6) &&
    (target.stunImmuneRounds ?? 0) <= 0
  ) {
    target.stunnedRounds = 1;
    target.stunImmuneRounds = 2;
    statusTags.push('💫 STUNNED (Crit/Ultimate!)');
  }

  // Warrior Mastery I (Slayer, 20 Nat 20s): Destroying a foe chains a free 1d6 cleave to another frontline enemy!
  if (hero.classId === 'WARRIOR' && mastery.tier >= 1 && target.hp === 0) {
    const chainTarget = enemies.find((e) => e.id !== target.id && e.hp > 0 && e.zone === target.zone);
    if (chainTarget) {
      const cleaveDmg = rollDie(6, rng);
      chainTarget.hp = Math.max(0, chainTarget.hp - cleaveDmg);
      statusTags.push(`⚔ SLAYER CHAIN → ${chainTarget.name} (-${cleaveDmg} HP)`);
    }
  }
  // Mage Mastery III (Dark Pact, 60 Nat 20s): Landing 8+ Spell Effort siphons +3 HP!
  if (hero.classId === 'MAGE' && mastery.tier >= 3 && isRtc && dmg >= 8) {
    hero.hp = Math.min(hero.maxHp, hero.hp + 3);
    statusTags.push('🔮 Dark Pact +3 HP');
  }
  // Cleric Mastery II (Elemental Vessel, 40 Nat 20s): WIS Prayers echo +3 HP to lowest-HP ally!
  if (hero.classId === 'CLERIC' && mastery.tier >= 2 && (ability.kind === 'PRAYER' || ability.kind === 'HEAL_PRAYER')) {
    const lowestAlly = [...heroes]
      .filter((h) => !h.isDead && h.hp > 0 && h.hp < h.maxHp)
      .sort((a, b) => a.hp - b.hp)[0];
    if (lowestAlly) {
      lowestAlly.hp = Math.min(lowestAlly.maxHp, lowestAlly.hp + 3);
      statusTags.push(`✦ Elemental Vessel +3 HP → ${lowestAlly.name}`);
    }
  }

  const isFireStrike =
    duoMods.ignitesOil ||
    /\b(ember|cinder|fire|flame|solar|supernova|dawnfire|sunburst|burn)\b/i.test(ability.name);
  const frostShatterBonus = (target.frozenRounds ?? 0) > 0 ? 5 : 0;
  if (frostShatterBonus > 0) {
    target.frozenRounds = 0;
    target.exposedRounds = 1;
    statusTags.push('❄️ ICE SHATTER +5 DMG');
  }
  if (frostShatterBonus > 0 && target.hp > 0) {
    target.hp = Math.max(0, target.hp - frostShatterBonus);
  }
  if (isFireStrike && (target.oiledRounds ?? 0) > 0) {
    const oiledLane = enemies.filter((e) => e.zone === target.zone && (e.oiledRounds ?? 0) > 0);
    for (const oe of oiledLane) {
      oe.oiledRounds = 0;
      oe.hp = Math.max(0, oe.hp - 6);
    }
    statusTags.push(`🔥 OIL IGNITED (+6 Fire ×${oiledLane.length})`);
  }
  const steal = getHeroLifesteal(hero) + (ability.selfHeal ?? 0);
  if (steal > 0) {
    hero.hp = Math.min(hero.maxHp, hero.hp + steal);
  }
  if (target.affix === 'THORNS' && ability.kind === 'MELEE' && target.hp > 0) {
    hero.hp = Math.max(1, hero.hp - 1);
  }
  if (isCrit && hero.heroCoins < MAX_HERO_COINS) {
    hero.heroCoins += 1;
  }

  hero.lastAttempt = {
    abilityId: ability.id,
    targetId: target.id,
    isHit: true,
    isCrit,
    d20Roll: d20,
    totalRoll: total,
    targetNumber: effectiveTn,
    damageDealt: dmg,
    rerolled: false,
    ultimateAdded: false,
  };

  const tagSuffix = statusTags.length > 0 ? ` [${statusTags.join(' • ')}]` : '';
  events.push({
    id: uid('evt', rng),
    timestamp: Date.now(),
    round,
    actorId: hero.id,
    actorName: hero.name,
    actorSide: 'HERO',
    targetId: target.id,
    vfxKind: ability.kind,
    summary: `${hero.name} ${getActionVerbs(ability.kind, ability.name).hit} ${target.name} with ${ability.name} for ${dmg} damage${steal > 0 ? ` (+${steal} HP Lifesteal)` : ''}${tagSuffix}${target.hp === 0 ? ' (DEFEATED!)' : ''}${isCrit ? ' [NAT 20 ULTIMATE +1 Hero Coin!]' : ''}.`,
    d20Roll: d20,
    statBonus,
    targetNumber: effectiveTn,
    isCrit,
    isHit: true,
    effortRoll,
    effortDie: effDie,
    zoneDmgMod,
    finalValue: dmg,
  });

  return { ok: true, events };
}

export function spendHeroCoin(params: {
  hero: Hero;
  mode: 'REROLL' | 'ULTIMATE';
  enemies: Enemy[];
  heroes: Hero[];
  roomTarget: number;
  round: number;
  rng?: RngFn;
}): { ok: true; event: CombatEvent } | { ok: false; reason: string } {
  const { hero, mode, enemies, heroes, roomTarget, round } = params;
  const rng = params.rng ?? defaultRng;

  if (hero.heroCoins <= 0) return { ok: false, reason: 'No Hero Coins remaining.' };
  const last = hero.lastAttempt;
  if (!last) return { ok: false, reason: 'Perform an action this turn first.' };

  const ability = getHeroAllAbilities(hero).find((a) => a.id === last.abilityId);
  if (!ability) return { ok: false, reason: 'Previous ability unavailable.' };

  if (mode === 'REROLL') {
    if (last.isHit || last.rerolled) {
      return { ok: false, reason: 'Can only reroll a missed attempt once.' };
    }
    hero.heroCoins -= 1;
    last.rerolled = true;

    const rawStatBonus = getHeroStat(hero, ability.stat) + getAbilityGearAttackBonus(hero, ability.kind);
    const statBonus = Math.min(MAX_ATTEMPT_BONUS_CAP, rawStatBonus);
    // Preserve exact Target Number from the original attempt (EASY Retry, HARD Push, Tier offset, Sanity, Exposed)
    const tn = last.targetNumber > 0 ? last.targetNumber : roomTarget + ability.difficultyOffset;
    const d20 = rollDie(20, rng);
    if (d20 === 20) hero.nat20Count = (hero.nat20Count ?? 0) + 1;
    const isCrit = d20 >= getHeroCritThreshold(hero);
    const total = d20 + statBonus;
    const isHit = isCrit || (d20 !== 1 && total >= tn);

    if (!isHit) {
      return {
        ok: true,
        event: {
          id: uid('evt', rng),
          timestamp: Date.now(),
          round,
          actorId: hero.id,
          actorName: hero.name,
          actorSide: 'HERO',
          targetId: last.targetId,
          vfxKind: ability.kind,
          summary: `${hero.name} spends a Hero Coin to reroll ${ability.name} — still misses (${total} vs TN ${tn}).`,
          d20Roll: d20,
          statBonus,
          targetNumber: tn,
          isHit: false,
          isCrit: false,
        },
      };
    }

    hero.lastMissedAbilityId = null;
    const effDie: EffortDie = isCrit ? 12 : ability.effortDie;
    const effortRoll = rollDie(effDie, rng);
    const hardPushBonus = last.hardPush ? rollDie(6, rng) : 0;
    const zoneDmgMod = ability.kind === 'HEAL_PRAYER' ? 0 : ZONE_META[hero.zone].dmgMod;
    const val = Math.max(
      1,
      effortRoll +
        hardPushBonus +
        (ability.kind === 'HEAL_PRAYER'
          ? getHeroStat(hero, ability.stat)
          : ability.bonusDamage ?? 0) +
        getHeroEffortBonus(hero, ability.kind) +
        zoneDmgMod
    );

    if (ability.kind === 'HEAL_PRAYER' && ability.targetScope === 'ALL_ALLIES') {
      for (const ally of heroes) {
        if (ally.isDead) continue;
        ally.hp = Math.min(ally.maxHp, Math.max(0, ally.hp) + val);
        ally.dyingTimer = null;
        ally.isUnconscious = false;
        ally.isStabilized = false;
        if (ability.cleansesAilments && ally.ailments?.length) ally.ailments = [];
      }
    } else if (ability.kind === 'HEAL_PRAYER') {
      const ally = heroes.find((h) => h.id === last.targetId);
      if (ally && !ally.isDead) {
        ally.hp = Math.min(ally.maxHp, ally.hp + val);
        if (ally.hp > 0) {
          ally.dyingTimer = null;
          ally.isUnconscious = false;
          ally.isStabilized = false;
        }
        if (ability.cleansesAilments && ally.ailments?.length) ally.ailments = [];
      } else {
        // Turn Undead offensive HEAL_PRAYER reroll against an Undead enemy!
        const undeadFoe = enemies.find((e) => e.id === last.targetId && e.hp > 0);
        if (undeadFoe) {
          undeadFoe.hp = Math.max(0, undeadFoe.hp - val);
        }
      }
    } else if (ability.targetScope === 'SELF') {
      if (ability.tempAcSelf) hero.tempAcBonus += ability.tempAcSelf;
    } else if (ability.targetScope === 'ENEMY_LANE') {
      const anchor = enemies.find((e) => e.id === last.targetId);
      const targetZone = last.targetEnemyZone ?? anchor?.zone ?? 'ENEMY_FRONTLINE';
      const laneTargets = enemies.filter((e) => e.hp > 0 && e.zone === targetZone).slice(0, 2);
      const fallbackTargets = laneTargets.length > 0 ? laneTargets : enemies.filter((e) => e.hp > 0).slice(0, 2);
      for (const foe of fallbackTargets) foe.hp = Math.max(0, foe.hp - val);
      const lifesteal = getHeroLifesteal(hero);
      if (fallbackTargets.length > 0 && lifesteal > 0 && hero.hp > 0 && hero.hp < hero.maxHp) {
        hero.hp = Math.min(hero.maxHp, hero.hp + lifesteal);
      }
    } else {
      const enemy = enemies.find((e) => e.id === last.targetId && e.hp > 0);
      if (enemy) {
        const aimedChunk = last.targetChunkId
          ? enemy.chunks?.find((c) => c.id === last.targetChunkId && !c.destroyed)
          : undefined;
        if (aimedChunk) {
          aimedChunk.hp = Math.max(0, aimedChunk.hp - val);
          if (aimedChunk.hp === 0) aimedChunk.destroyed = true;
        } else {
          const hasArmorPlate = Boolean(enemy.chunks?.some((c) => !c.destroyed && c.effect === 'ARMOR_PLATE'));
          const effectiveDmg = Math.max(1, val - (hasArmorPlate ? 2 : 0));
          enemy.hp = Math.max(0, enemy.hp - effectiveDmg);
        }
        const lifesteal = getHeroLifesteal(hero);
        if (lifesteal > 0 && hero.hp > 0 && hero.hp < hero.maxHp) {
          hero.hp = Math.min(hero.maxHp, hero.hp + lifesteal);
        }
      }
    }

    // Hero Coin Rescue: if this spell/prayer had just burned out on the failed roll, restore it!
    let spellRescued = false;
    if (hero.lostSpells && hero.lostSpells.includes(ability.id)) {
      hero.lostSpells = hero.lostSpells.filter((id) => id !== ability.id);
      spellRescued = true;
    }

    last.isHit = true;
    last.isCrit = isCrit;
    last.damageDealt = val;

    return {
      ok: true,
      event: {
        id: uid('evt', rng),
        timestamp: Date.now(),
        round,
        actorId: hero.id,
        actorName: hero.name,
        actorSide: 'HERO',
        targetId: last.targetId,
        vfxKind: ability.kind,
        abilityName: ability.name,
        spellRescued,
        summary: `${hero.name} spends a Hero Coin to reroll ${ability.name} and ${ability.targetScope === 'SELF' ? 'SUCCEEDS' : `HITS for ${val}`}!${spellRescued ? ' [SPELL SAVED!]' : ''}`,
        d20Roll: d20,
        statBonus,
        targetNumber: tn,
        isHit: true,
        isCrit,
        effortRoll,
        effortDie: effDie,
        zoneDmgMod,
        finalValue: val,
      },
    };
  }

  // ULTIMATE (+1d12 bonus damage on hit)
  if (!last.isHit || last.ultimateAdded || ability.kind === 'HEAL_PRAYER') {
    return { ok: false, reason: 'Ultimate Coin can only boost a damaging hit once per action.' };
  }
  const target =
    enemies.find((e) => e.id === last.targetId && e.hp > 0) ??
    (ability.targetScope === 'ENEMY_LANE' ? enemies.find((e) => e.hp > 0) : undefined);
  if (!target) return { ok: false, reason: 'Target is already defeated.' };

  hero.heroCoins -= 1;
  last.ultimateAdded = true;
  const ultRoll = rollDie(12, rng);
  target.hp = Math.max(0, target.hp - ultRoll);
  last.damageDealt += ultRoll;

  return {
    ok: true,
    event: {
      id: uid('evt', rng),
      timestamp: Date.now(),
      round,
      actorId: hero.id,
      actorName: hero.name,
      actorSide: 'HERO',
      targetId: target.id,
      vfxKind: ability.kind,
      summary: `${hero.name} spends a Hero Coin for +1d12 ULTIMATE Effort: +${ultRoll} damage to ${target.name}${target.hp === 0 ? ' (DEFEATED!)' : ''}!`,
      isHit: true,
      effortRoll: ultRoll,
      effortDie: 12,
      finalValue: ultRoll,
    },
  };
}

export function attemptRecovery(
  hero: Hero,
  roomTarget: number,
  round: number,
  rng: RngFn = defaultRng
): { ok: true; event: CombatEvent } | { ok: false; reason: string } {
  if (hero.hp <= 0) return { ok: false, reason: 'Dying heroes cannot use Recovery.' };
  if (hero.actionRemaining <= 0) return { ok: false, reason: 'No Action remaining.' };

  hero.actionRemaining -= 1;
  const con = getHeroStat(hero, 'CON');
  const d20 = rollDie(20, rng);
  const total = d20 + con;
  const isCrit = d20 === 20;
  const isHit = isCrit || (d20 !== 1 && total >= roomTarget);

  if (!isHit) {
    return {
      ok: true,
      event: {
        id: uid('evt', rng),
        timestamp: Date.now(),
        round,
        actorId: hero.id,
        actorName: hero.name,
        actorSide: 'HERO',
        targetId: hero.id,
        vfxKind: 'RECOVERY',
        summary: `${hero.name} attempts Recovery (CON) and fails (${total} vs TN ${roomTarget}).`,
        d20Roll: d20,
        statBonus: con,
        targetNumber: roomTarget,
        isHit: false,
      },
    };
  }

  const heal = Math.max(2, con + 1);
  hero.hp = Math.min(hero.maxHp, hero.hp + heal);
  hero.bleedRounds = 0;
  hero.poisonRounds = 0;
  return {
    ok: true,
    event: {
      id: uid('evt', rng),
      timestamp: Date.now(),
      round,
      actorId: hero.id,
      actorName: hero.name,
      actorSide: 'HERO',
      targetId: hero.id,
      vfxKind: 'RECOVERY',
      summary: `${hero.name} catches their breath and recovers ${heal} HP (CON+1; ${total} vs TN ${roomTarget}).`,
      d20Roll: d20,
      statBonus: con,
      targetNumber: roomTarget,
      isHit: true,
      finalValue: heal,
    },
  };
}

/**
 * ICRPG Master Edition (p. 18): Give your Hero Coin to any ally at any time (free action).
 */
export function giveHeroCoin(params: {
  fromHero: Hero;
  toHero: Hero;
  round: number;
  rng?: RngFn;
}): { ok: true; event: CombatEvent } | { ok: false; reason: string } {
  const { fromHero, toHero, round } = params;
  const rng = params.rng ?? defaultRng;
  if (fromHero.id === toHero.id) return { ok: false, reason: 'Cannot give a Hero Coin to yourself.' };
  if (fromHero.isDead) return { ok: false, reason: `${fromHero.name} has fallen and cannot gift a Hero Coin.` };
  if (toHero.isDead) return { ok: false, reason: `${toHero.name} has fallen.` };
  if ((fromHero.heroCoins ?? 0) <= 0) return { ok: false, reason: `${fromHero.name} has no Hero Coin to give.` };
  if ((toHero.heroCoins ?? 0) >= MAX_HERO_COINS) {
    return { ok: false, reason: `${toHero.name} already holds the maximum (${MAX_HERO_COINS}) Hero Coin!` };
  }
  fromHero.heroCoins -= 1;
  toHero.heroCoins = Math.min(MAX_HERO_COINS, (toHero.heroCoins ?? 0) + 1);
  return {
    ok: true,
    event: {
      id: uid('evt', rng),
      timestamp: Date.now(),
      round,
      actorId: fromHero.id,
      actorName: fromHero.name,
      actorSide: 'HERO',
      targetId: toHero.id,
      vfxKind: 'SUPPORT',
      summary: `🪙 ${fromHero.name} tosses their Hero Coin to ${toHero.name}!`,
    },
  };
}

/**
 * ICRPG Master Edition (p. 17): Ally Stabilize — roll INT or WIS vs Room Target to freeze a downed ally's Dying timer!
 */
export function stabilizeAllyHero(params: {
  hero: Hero;
  targetAlly: Hero;
  roomTarget: number;
  round: number;
  rng?: RngFn;
}): { ok: true; event: CombatEvent } | { ok: false; reason: string } {
  const { hero, targetAlly, roomTarget, round } = params;
  const rng = params.rng ?? defaultRng;
  if (hero.hp <= 0 || hero.isDead) return { ok: false, reason: 'Downed heroes cannot stabilize allies.' };
  if (hero.actionRemaining <= 0) return { ok: false, reason: 'No Action remaining.' };
  if (targetAlly.isDead) return { ok: false, reason: `${targetAlly.name} is already dead.` };
  if (targetAlly.hp > 0 || targetAlly.dyingTimer === null) {
    return { ok: false, reason: `${targetAlly.name} is not currently Dying.` };
  }
  if (targetAlly.isStabilized) {
    return { ok: false, reason: `${targetAlly.name} is already stabilized!` };
  }

  hero.actionRemaining -= 1;
  const intStat = getHeroStat(hero, 'INT');
  const wisStat = getHeroStat(hero, 'WIS');
  const bestStat: StatKey = wisStat >= intStat ? 'WIS' : 'INT';
  const statBonus = Math.max(intStat, wisStat);
  const d20 = rollDie(20, rng);
  if (d20 === 20) hero.nat20Count = (hero.nat20Count ?? 0) + 1;
  const total = d20 + statBonus;
  const isCrit = d20 === 20;
  const isHit = isCrit || (d20 !== 1 && total >= roomTarget);

  if (!isHit) {
    return {
      ok: true,
      event: {
        id: uid('evt', rng),
        timestamp: Date.now(),
        round,
        actorId: hero.id,
        actorName: hero.name,
        actorSide: 'HERO',
        targetId: targetAlly.id,
        vfxKind: 'RECOVERY',
        summary: `🩹 ${hero.name} tries to stabilize ${targetAlly.name} (${bestStat}) and fails (${total} vs TN ${roomTarget}).`,
        d20Roll: d20,
        statBonus,
        targetNumber: roomTarget,
        isHit: false,
      },
    };
  }

  targetAlly.isStabilized = true;
  if (isCrit) {
    targetAlly.hp = 1;
    targetAlly.dyingTimer = null;
    targetAlly.isStabilized = false;
  }
  return {
    ok: true,
    event: {
      id: uid('evt', rng),
      timestamp: Date.now(),
      round,
      actorId: hero.id,
      actorName: hero.name,
      actorSide: 'HERO',
      targetId: targetAlly.id,
      vfxKind: 'RECOVERY',
      summary: isCrit
        ? `✨ CRITICAL STABILIZE! ${hero.name} revives ${targetAlly.name} to 1 HP (${total} vs TN ${roomTarget})!`
        : `🩹 ${hero.name} stabilizes ${targetAlly.name} (${bestStat} ${total} vs TN ${roomTarget}) — Dying timer FROZEN!`,
      d20Roll: d20,
      statBonus,
      targetNumber: roomTarget,
      isCrit,
      isHit: true,
    },
  };
}

export function attemptFleeCombat(params: {
  hero: Hero;
  enemies: Enemy[];
  roomTarget: number;
  round: number;
  rng?: RngFn;
}): { ok: true; fled: boolean; event: CombatEvent } | { ok: false; reason: string } {
  const { hero, enemies, roomTarget, round } = params;
  const rng = params.rng ?? defaultRng;

  if (hero.hp <= 0) return { ok: false, reason: 'Dying heroes cannot flee.' };
  if (hero.actionRemaining <= 0) return { ok: false, reason: 'No Action remaining to flee.' };
  if (enemies.some((e) => e.isBoss && e.hp > 0)) {
    return { ok: false, reason: 'Cannot flee from a Dungeon Boss fight!' };
  }

  hero.actionRemaining -= 1;
  const dex = getHeroStat(hero, 'DEX');
  const tn = roomTarget + (hero.zone === 'RANGED' ? -3 : 0);
  const d20 = rollDie(20, rng);
  const total = d20 + dex;
  const isCrit = d20 === 20;
  const fled = isCrit || (d20 !== 1 && total >= tn);

  return {
    ok: true,
    fled,
    event: {
      id: uid('evt', rng),
      timestamp: Date.now(),
      round,
      actorId: hero.id,
      actorName: hero.name,
      actorSide: 'HERO',
      vfxKind: 'MOVE',
      d20Roll: d20,
      statBonus: dex,
      targetNumber: tn,
      isHit: fled,
      isCrit,
      summary: fled
        ? `${hero.name} breaks away (${total} vs TN ${tn}) — the party flees safely!`
        : `${hero.name} tries to flee (${total} vs TN ${tn}) and is cut off!`,
    },
  };
}

export const SUN_CROWN_BOONS: DeathBoon[] = [
  {
    id: 'boon_phoenix_heart',
    name: 'Phoenix Heart',
    description: '+2 Max HP permanently — cinder-fire refuses to die.',
    maxHpBonus: 2,
  },
  {
    id: 'boon_veil_walker',
    name: 'Veil-Walker',
    description: '+1 AC permanently — death’s chill turns blades aside.',
    acBonus: 1,
  },
  {
    id: 'boon_death_defier',
    name: 'Death-Defier',
    description: '+1 Effort permanently — strikes with borrowed destiny.',
    effortBonus: 1,
  },
  {
    id: 'boon_sun_might',
    name: 'Sun-Touched Might',
    description: '+1 STR & +1 CON permanently — forged in the Sun-Crown’s glare.',
    statBonuses: { STR: 1, CON: 1 },
  },
  {
    id: 'boon_star_reflex',
    name: 'Star-Blessed Reflex',
    description: '+1 DEX & +1 WIS permanently — guided by the pale crescent.',
    statBonuses: { DEX: 1, WIS: 1 },
  },
  {
    id: 'boon_aether_spark',
    name: 'Aether-Born Spark',
    description: '+1 INT permanently & +1 Hero Coin — touched by arcane fate.',
    statBonuses: { INT: 1 },
    heroCoinBonus: 1,
  },
];

export interface FateDieResult {
  roll: number;
  outcome: 'PERMADEATH' | 'SURVIVED_HALF' | 'BOON_FULL';
  boon?: DeathBoon | null;
  memorial?: FallenHeroMemorial;
  summary: string;
}

/**
 * Dramatic d12 Fate Roll for any hero still Downed at the end of combat (or on a Party Wipe):
 * - 1–3 (25%): Permadeath — crosses through the veil & immortalized in The Crooked Raven Memorial Hall.
 * - 4–11 (67%): Barely Survived — wakes battered at 50% Max HP until healed.
 * - 12 (8%): Sun-Crown Boon — surges to FULL HP and gains a permanent mythic Boon!
 */
export function rollFateDieForHero(
  hero: Hero,
  killerName: string,
  rng: RngFn = defaultRng
): FateDieResult {
  const roll = rollDie(12, rng);

  if (roll <= 3) {
    hero.hp = 0;
    hero.isDead = true;
    hero.isUnconscious = false;
    hero.dyingTimer = null;
    const memorial: FallenHeroMemorial = {
      id: uid('mem', rng),
      heroName: hero.name,
      classId: hero.classId,
      level: hero.level ?? 1,
      portraitId: hero.portraitId,
      cause: `Fell to ${killerName} (Fate d12 = ${roll})`,
      finalDeed: `Fought bravely against ${killerName} before crossing through the veil.`,
      fallenAt: new Date().toISOString(),
    };
    return {
      roll,
      outcome: 'PERMADEATH',
      memorial,
      summary: `☠ FATE DIE = ${roll}: ${hero.name} crosses through the veil of death and is immortalized in The Crooked Raven Memorial Hall.`,
    };
  }

  if (roll === 12) {
    if (!hero.boons) hero.boons = [];
    const ownedIds = new Set(hero.boons.map((b) => b.id));
    const available = SUN_CROWN_BOONS.filter((b) => !ownedIds.has(b.id));
    const pool = available.length > 0 ? available : SUN_CROWN_BOONS;
    const boon = pool[Math.floor(rng() * pool.length) % pool.length];
    hero.boons.push({ ...boon });
    if (boon.maxHpBonus) hero.maxHp += boon.maxHpBonus;
    if (boon.heroCoinBonus) hero.heroCoins = Math.min(MAX_HERO_COINS, hero.heroCoins + boon.heroCoinBonus);
    hero.hp = hero.maxHp;
    hero.isUnconscious = false;
    hero.isDead = false;
    hero.dyingTimer = null;
    hero.bleedRounds = 0;
    hero.poisonRounds = 0;
    return {
      roll,
      outcome: 'BOON_FULL',
      boon,
      summary: `✦ NATURAL 12 — SUN-CROWN BOON! ${hero.name} rises at FULL HP (${hero.maxHp}/${hero.maxHp}) blessed with "${boon.name}" (${boon.description})!`,
    };
  }

  // 4–11: Survives battered at 50% Max HP until healed
  const halfHp = Math.max(1, Math.floor(hero.maxHp / 2));
  hero.hp = halfHp;
  hero.isUnconscious = false;
  hero.isDead = false;
  hero.dyingTimer = null;
  hero.bleedRounds = 0;
  hero.poisonRounds = 0;
  return {
    roll,
    outcome: 'SURVIVED_HALF',
    summary: `🛡 FATE DIE = ${roll}: ${hero.name} clings to life — wakes battered at half HP (${halfHp}/${hero.maxHp}) until healed.`,
  };
}

export const BATTLE_SCAR_NAMES: string[] = [
  'Ashen Brand',
  'Shattered Rib',
  'Hollow Gaze',
  'Cold-Iron Welt',
  'Grave-Chill',
  'Witch-Burn',
  'Cinder-Lash',
  'Barrow Mark',
  'Silver-Split',
  'Black-Vein',
];

export interface DeathMoveResult {
  ok: true;
  outcome: 'BLAZE_OF_GLORY' | 'UNCONSCIOUS' | 'SURVIVED' | 'CRITICAL_REVIVE' | 'DIED';
  event: CombatEvent;
  hopeDie?: number;
  fearDie?: number;
  scarGained?: string | null;
  roomTargetDelta?: number;
  memorial?: FallenHeroMemorial;
}

/**
 * Daggerheart-inspired Death Moves triggered when a hero drops to 0 HP:
 * - BLAZE_OF_GLORY: Perform one final ability that automatically critically succeeds, then cross the veil (permadeath).
 * - AVOID_DEATH: Drop unconscious (untargetable), Room TN +1, roll d12 Hope Die (<= level -> permanent Battle Scar, -1 Max HP).
 * - RISK_IT_ALL: Roll Duality Dice (d12 Hope vs d12 Fear). Hope > Fear -> stay up & heal Hope Die; Fear > Hope -> cross the veil; Match -> FULL HP + 1 Hero Coin!
 */
export function resolveDeathMove(params: {
  hero: Hero;
  choice: DeathMoveChoice;
  killerName: string;
  heroes: Hero[];
  enemies: Enemy[];
  round: number;
  abilityId?: string;
  targetId?: string;
  rng?: RngFn;
}): DeathMoveResult | { ok: false; reason: string } {
  const { hero, choice, killerName, heroes, enemies, round, abilityId, targetId } = params;
  const rng = params.rng ?? defaultRng;

  if (hero.isDead) {
    return { ok: false, reason: `${hero.name} has already crossed through the veil.` };
  }

  if (choice === 'AVOID_DEATH') {
    hero.hp = 0;
    hero.isUnconscious = true;
    hero.dyingTimer = null;
    hero.bleedRounds = 0;
    hero.poisonRounds = 0;

    const hopeDie = rollDie(12, rng);
    const heroLevel = hero.level ?? 1;
    let scarGained: string | null = null;
    if (hopeDie <= heroLevel) {
      if (!hero.scars) hero.scars = [];
      const unused = BATTLE_SCAR_NAMES.filter((s) => !hero.scars!.includes(s));
      scarGained = unused.length > 0
        ? unused[Math.floor(rng() * unused.length) % unused.length]
        : `Deep Scar #${hero.scars.length + 1}`;
      hero.scars.push(scarGained);
      hero.maxHp = Math.max(4, hero.maxHp - 1);
    }

    const scarNote = scarGained
      ? ` Hope Die ${hopeDie} ≤ Lv${heroLevel} → gained Battle Scar "${scarGained}" (-1 Max HP, now ${hero.maxHp}).`
      : ` Hope Die ${hopeDie} > Lv${heroLevel} → spared a permanent Scar.`;

    return {
      ok: true,
      outcome: 'UNCONSCIOUS',
      hopeDie,
      scarGained,
      roomTargetDelta: 1,
      event: {
        id: uid('evt', rng),
        timestamp: Date.now(),
        round,
        actorId: hero.id,
        actorName: hero.name,
        actorSide: 'HERO',
        vfxKind: 'DYING',
        summary: `🛡 AVOID DEATH: ${hero.name} drops unconscious out of harm’s way as dread thickens (Room TN +1).${scarNote}`,
        d20Roll: hopeDie,
      },
    };
  }

  if (choice === 'RISK_IT_ALL') {
    const hopeDie = rollDie(12, rng);
    const fearDie = rollDie(12, rng);

    if (hopeDie === fearDie) {
      hero.hp = hero.maxHp;
      hero.isUnconscious = false;
      hero.dyingTimer = null;
      hero.bleedRounds = 0;
      hero.poisonRounds = 0;
      if (hero.heroCoins < MAX_HERO_COINS) hero.heroCoins += 1;
      return {
        ok: true,
        outcome: 'CRITICAL_REVIVE',
        hopeDie,
        fearDie,
        event: {
          id: uid('evt', rng),
          timestamp: Date.now(),
          round,
          actorId: hero.id,
          actorName: hero.name,
          actorSide: 'HERO',
          vfxKind: 'RECOVERY',
          summary: `✦ RISK IT ALL — CRITICAL MATCH (Hope ${hopeDie} = Fear ${fearDie})! ${hero.name} defies death itself, surging back to FULL HP (${hero.maxHp}/${hero.maxHp}) and +1 Hero Coin!`,
          finalValue: hero.maxHp,
        },
      };
    }

    if (hopeDie > fearDie) {
      hero.hp = Math.min(hero.maxHp, Math.max(1, hopeDie));
      hero.isUnconscious = false;
      hero.dyingTimer = null;
      hero.bleedRounds = 0;
      hero.poisonRounds = 0;
      return {
        ok: true,
        outcome: 'SURVIVED',
        hopeDie,
        fearDie,
        event: {
          id: uid('evt', rng),
          timestamp: Date.now(),
          round,
          actorId: hero.id,
          actorName: hero.name,
          actorSide: 'HERO',
          vfxKind: 'RECOVERY',
          summary: `🎲 RISK IT ALL — HOPE PREVAILS (Hope ${hopeDie} vs Fear ${fearDie})! ${hero.name} refuses to fall and recovers +${hero.hp} HP!`,
          finalValue: hero.hp,
        },
      };
    }

    // Fear > Hope -> Cross through the veil of death
    hero.hp = 0;
    hero.isDead = true;
    hero.isUnconscious = false;
    hero.dyingTimer = null;
    const memorial: FallenHeroMemorial = {
      id: uid('mem', rng),
      heroName: hero.name,
      classId: hero.classId,
      level: hero.level ?? 1,
      portraitId: hero.portraitId,
      cause: `Fell to ${killerName} (Risk It All: Hope ${hopeDie} vs Fear ${fearDie})`,
      finalDeed: `Gambled everything against ${killerName} and crossed through the veil.`,
      fallenAt: new Date().toISOString(),
    };
    return {
      ok: true,
      outcome: 'DIED',
      hopeDie,
      fearDie,
      memorial,
      event: {
        id: uid('evt', rng),
        timestamp: Date.now(),
        round,
        actorId: hero.id,
        actorName: hero.name,
        actorSide: 'HERO',
        vfxKind: 'DYING',
        summary: `💀 RISK IT ALL — FEAR CLAIMS THE ROLL (Hope ${hopeDie} vs Fear ${fearDie}). ${hero.name} crosses through the veil of death and will be remembered in The Crooked Raven.`,
      },
    };
  }

  // BLAZE_OF_GLORY: Guaranteed Automatic Critical Success on one final action, then cross the veil!
  const allAb = getHeroAllAbilities(hero);
  const chosenAb =
    allAb.find((a) => a.id === abilityId) ??
    allAb.find((a) => a.kind !== 'HEAL_PRAYER') ??
    allAb[0];
  const ultRoll = rollDie(12, rng);
  let deedSummary = '';
  let resolvedTargetId: string | undefined;

  if (chosenAb && chosenAb.kind === 'HEAL_PRAYER') {
    const ally =
      heroes.find((h) => h.id === targetId && h.id !== hero.id && !h.isDead) ??
      heroes.find((h) => h.id !== hero.id && !h.isDead) ??
      hero;
    const healAmt = Math.max(6, ultRoll + getHeroStat(hero, chosenAb.stat) + getHeroEffortBonus(hero, 'HEAL_PRAYER') + 4);
    ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
    ally.isUnconscious = false;
    ally.dyingTimer = null;
    resolvedTargetId = ally.id;
    deedSummary = `Unleashed a final critical ${chosenAb.name} to restore +${healAmt} HP to ${ally.name}!`;
  } else {
    const dmg = Math.max(
      8,
      ultRoll +
        (chosenAb?.bonusDamage ?? 0) +
        getHeroEffortBonus(hero, chosenAb?.kind ?? 'MELEE') +
        Math.max(0, ZONE_META[hero.zone].dmgMod) +
        4
    );
    const livingEnemies = enemies.filter((e) => e.hp > 0);
    if (chosenAb?.targetScope === 'ENEMY_LANE' && livingEnemies.length > 0) {
      for (const foe of livingEnemies) {
        foe.hp = Math.max(0, foe.hp - dmg);
      }
      resolvedTargetId = livingEnemies[0].id;
      deedSummary = `Unleashed a glorious critical ${chosenAb.name} across all foes for ${dmg} Ultimate damage!`;
    } else {
      const target =
        livingEnemies.find((e) => e.id === targetId) ??
        livingEnemies[0];
      if (target) {
        target.hp = Math.max(0, target.hp - dmg);
        resolvedTargetId = target.id;
        deedSummary = `Struck ${target.name} with a final critical ${chosenAb?.name ?? 'Last Stand'} for ${dmg} Ultimate damage${target.hp === 0 ? ' — SLAIN!' : ''}!`;
      } else {
        deedSummary = `Blazed with solar fury in their final breath against ${killerName}!`;
      }
    }
  }

  hero.hp = 0;
  hero.isDead = true;
  hero.isUnconscious = false;
  hero.dyingTimer = null;

  const memorial: FallenHeroMemorial = {
    id: uid('mem', rng),
    heroName: hero.name,
    classId: hero.classId,
    level: hero.level ?? 1,
    portraitId: hero.portraitId,
    cause: `Blaze of Glory against ${killerName}`,
    finalDeed: deedSummary,
    fallenAt: new Date().toISOString(),
  };

  return {
    ok: true,
    outcome: 'BLAZE_OF_GLORY',
    memorial,
    event: {
      id: uid('evt', rng),
      timestamp: Date.now(),
      round,
      actorId: hero.id,
      actorName: hero.name,
      actorSide: 'HERO',
      targetId: resolvedTargetId,
      vfxKind: chosenAb?.kind ?? 'MELEE',
      summary: `🔥 BLAZE OF GLORY! ${hero.name} ${deedSummary} Then crosses peacefully through the veil of death.`,
      d20Roll: 20,
      isHit: true,
      isCrit: true,
      effortRoll: ultRoll,
      effortDie: 12,
      finalValue: ultRoll + 4,
    },
  };
}

export function tickDyingHero(
  hero: Hero,
  round: number,
  rng: RngFn = defaultRng
): CombatEvent {
  if (hero.dyingTimer === null) {
    hero.dyingTimer = rollDie(4, rng);
  }
  if (hero.isStabilized) {
    return {
      id: uid('evt', rng),
      timestamp: Date.now(),
      round,
      actorId: hero.id,
      actorName: hero.name,
      actorSide: 'HERO',
      targetId: hero.id,
      vfxKind: 'DYING',
      summary: `🩹 ${hero.name} is STABILIZED at 0 HP — Dying timer paused (${hero.dyingTimer}r left).`,
    };
  }
  const d20 = rollDie(20, rng);
  if (d20 === 20) {
    hero.hp = 1;
    hero.dyingTimer = null;
    hero.isStabilized = false;
    if (hero.heroCoins < MAX_HERO_COINS) hero.heroCoins += 1;
    return {
      id: uid('evt', rng),
      timestamp: Date.now(),
      round,
      actorId: hero.id,
      actorName: hero.name,
      actorSide: 'HERO',
      targetId: hero.id,
      vfxKind: 'DYING',
      summary: `✨ IT'S A MIRACLE! ${hero.name} rolls a NATURAL 20 on death's door and springs back with 1 HP!`,
      d20Roll: 20,
      isCrit: true,
      isHit: true,
    };
  }

  hero.dyingTimer = Math.max(0, hero.dyingTimer - 1);
  if (hero.dyingTimer === 0) {
    // Pure ICRPG Master Edition (p. 16): Dying timer reaching 0 = instant permadeath!
    hero.isDead = true;
    hero.dyingTimer = null;
    hero.isUnconscious = false;
    hero.isStabilized = false;
    return {
      id: uid('evt', rng),
      timestamp: Date.now(),
      round,
      actorId: hero.id,
      actorName: hero.name,
      actorSide: 'HERO',
      targetId: hero.id,
      vfxKind: 'DYING',
      summary: `💀 ${hero.name}'s Dying timer reached 0 — DEAD FOR REAL!`,
      d20Roll: d20,
    };
  }
  return {
    id: uid('evt', rng),
    timestamp: Date.now(),
    round,
    actorId: hero.id,
    actorName: hero.name,
    actorSide: 'HERO',
    targetId: hero.id,
    vfxKind: 'DYING',
    summary: `💀 ${hero.name} is Dying — ${hero.dyingTimer} round${hero.dyingTimer === 1 ? '' : 's'} remaining before Permadeath!`,
    d20Roll: d20,
  };
}

export function clearHeroCombatStatuses(heroes: Hero[]): void {
  for (const h of heroes) {
    h.bleedRounds = 0;
    h.poisonRounds = 0;
    h.webbedRounds = 0;
    h.armorBreakRounds = 0;
    h.hexedPenaltyRounds = 0;
    h.tauntingRounds = 0;
    h.lanternFocusBonus = 0;
    h.lastMissedAbilityId = null;
    h.isStabilized = false;
  }
}

export function tickHeroCombatStatuses(
  hero: Hero,
  round: number,
  rng: RngFn = defaultRng
): CombatEvent | null {
  if (hero.hp <= 0) return null;
  const notes: string[] = [];
  let totalDot = 0;

  if ((hero.bleedRounds ?? 0) > 0) {
    totalDot += 2;
    hero.bleedRounds = (hero.bleedRounds ?? 1) - 1;
    notes.push('Bleed -2 HP');
  }
  if ((hero.poisonRounds ?? 0) > 0) {
    totalDot += 2;
    hero.poisonRounds = (hero.poisonRounds ?? 1) - 1;
    notes.push('Poison -2 HP');
  }
  if ((hero.webbedRounds ?? 0) > 0) {
    hero.moveRemaining = 0;
    hero.webbedRounds = (hero.webbedRounds ?? 1) - 1;
    notes.push('Webbed (0 Move)');
  }
  if ((hero.armorBreakRounds ?? 0) > 0) {
    hero.armorBreakRounds = Math.max(0, (hero.armorBreakRounds ?? 1) - 1);
  }
  if ((hero.hexedPenaltyRounds ?? 0) > 0) {
    hero.hexedPenaltyRounds = Math.max(0, (hero.hexedPenaltyRounds ?? 1) - 1);
  }
  if ((hero.tauntingRounds ?? 0) > 0) {
    hero.tauntingRounds = Math.max(0, (hero.tauntingRounds ?? 1) - 1);
  }

  if (notes.length === 0) return null;
  if (totalDot > 0) {
    hero.hp = Math.max(0, hero.hp - totalDot);
    if (hero.hp === 0 && hero.dyingTimer === null) {
      hero.dyingTimer = rollDie(4, rng);
    }
  }
  return {
    id: uid('evt', rng),
    timestamp: Date.now(),
    round,
    actorId: hero.id,
    actorName: hero.name,
    actorSide: 'GM',
    targetId: hero.id,
    vfxKind: 'HAZARD',
    summary: `${hero.name} suffers ${notes.join(', ')}${hero.hp === 0 ? ' — HERO DOWN!' : ''}.`,
    finalValue: totalDot > 0 ? totalDot : undefined,
  };
}

export function tickEnemyStartOfTurn(
  enemy: Enemy,
  round: number,
  rng: RngFn = defaultRng
): CombatEvent | null {
  if (enemy.hp <= 0) return null;
  if (enemy.traits?.includes('REGENERATE') && enemy.hp < enemy.maxHp) {
    const healed = Math.min(3, enemy.maxHp - enemy.hp);
    enemy.hp += healed;
    return {
      id: uid('evt', rng),
      timestamp: Date.now(),
      round,
      actorId: enemy.id,
      actorName: enemy.name,
      actorSide: 'ENEMY',
      targetId: enemy.id,
      vfxKind: 'RECOVERY',
      summary: `${enemy.name} regenerates +${healed} HP (${enemy.hp}/${enemy.maxHp}).`,
      finalValue: healed,
    };
  }
  return null;
}

export function resolveEnemyAttack(params: {
  enemy: Enemy;
  targetHero: Hero;
  heroes: Hero[];
  allEnemies?: Enemy[];
  round: number;
  terrain?: TerrainType;
  realmBlessings?: ActiveRealmBlessings;
  rng?: RngFn;
}): { ok: true; event: CombatEvent } | { ok: false; reason: string } {
  const { enemy, targetHero, heroes, allEnemies, round, terrain, realmBlessings } = params;
  const rng = params.rng ?? defaultRng;

  const valid = getValidHeroTargetsForEnemy(enemy.attackKind, heroes);
  if (!valid.some((h) => h.id === targetHero.id)) {
    return {
      ok: false,
      reason: `Cannot target ${targetHero.name} in ${targetHero.zone} with ${enemy.attackKind}.`,
    };
  }

  const traits = enemy.traits ?? [];
  const packFrenzyActive =
    traits.includes('PACK_FRENZY') &&
    Boolean(
      enemy.family &&
        allEnemies?.some((e) => e.id !== enemy.id && e.hp > 0 && e.family === enemy.family)
    );
  const bossEscalation = enemy.isBoss ? getBattleEscalation(round) : 0;
  const terrainEnemyAtk = terrain === 'WITCHMOOR' && enemy.attackKind === 'RANGED_SPELL' ? 1 : 0;
  const effectiveAtkBonus = enemy.attackBonus + (packFrenzyActive ? 2 : 0) + bossEscalation + terrainEnemyAtk;

  const ac = getEffectiveAC(targetHero, heroes, terrain, realmBlessings);
  const d20 = rollDie(20, rng);
  const isCrit = d20 === 20;
  const total = d20 + effectiveAtkBonus;
  const isHit = isCrit || (d20 !== 1 && total >= ac);

  const enemyVerbs = getActionVerbs(enemy.attackKind, enemy.intent);
  const intentLabel = enemy.intent ? ` (${enemy.intent.replace(/\s*\([^)]*\)$/, '')})` : '';

  if (!isHit) {
    const missNotes: string[] = [];
    // Warrior Mastery II (Defender, 40 Nat 20s): Whenever an enemy misses against your Defense, regain +1d4 HP!
    if (targetHero.classId === 'WARRIOR' && getHeroMasteryInfo(targetHero).tier >= 2 && targetHero.hp > 0 && targetHero.hp < targetHero.maxHp) {
      const defHeal = rollDie(4, rng);
      targetHero.hp = Math.min(targetHero.maxHp, targetHero.hp + defHeal);
      missNotes.push(`🛡 Defender Mastery +${defHeal} HP!`);
    }
    return {
      ok: true,
      event: {
        id: uid('evt', rng),
        timestamp: Date.now(),
        round,
        actorId: enemy.id,
        actorName: enemy.name,
        actorSide: 'ENEMY',
        targetId: targetHero.id,
        vfxKind: enemy.attackKind,
        summary: `${enemy.name} ${enemyVerbs.miss} ${targetHero.name}${intentLabel} and misses (${total} vs AC ${ac})${missNotes.length > 0 ? ` [${missNotes.join(' • ')}]` : ''}.`,
        d20Roll: d20,
        statBonus: effectiveAtkBonus,
        targetNumber: ac,
        isHit: false,
      },
    };
  }

  const effDie: EffortDie = isCrit ? 12 : enemy.effortDie;
  const effortRoll = rollDie(effDie, rng);
  const enragedBonus =
    enemy.affix === 'ENRAGED' && enemy.hp <= Math.floor(enemy.maxHp / 2) ? 2 : 0;
  const packDmgBonus = packFrenzyActive ? 2 : 0;
  const terrainEnemyDmg = terrain === 'SWAMP' && traits.includes('POISON') ? 1 : 0;
  const dmg = Math.max(1, effortRoll + enemy.damageBonus + enragedBonus + packDmgBonus + terrainEnemyDmg);
  const traitNotes: string[] = [];

  // Cleric Mastery I (Healer's Aura, 20 Nat 20s): Undead/evil melee attackers take 1d6 Radiant Retribution!
  if (
    targetHero.classId === 'CLERIC' &&
    getHeroMasteryInfo(targetHero).tier >= 1 &&
    enemy.attackKind === 'MELEE' &&
    (enemy.family === 'UNDEAD' || enemy.family === 'FELL_KIN' || enemy.family === 'WITCHCRAFT')
  ) {
    const auraDmg = rollDie(6, rng);
    enemy.hp = Math.max(0, enemy.hp - auraDmg);
    traitNotes.push(`✦ Healer's Aura smites ${enemy.name} for ${auraDmg} Radiant!`);
  }

  // ICRPG Master Edition Sacrifice Shield / Armor (p. 44) & BLOWN TO BITS (-20 HP, p. 16)!
  const equippedArmorLootIdx = targetHero.loot.findIndex(
    (i) => i.slot === 'ARMOR' || (i.acBonus ?? 0) > 0
  );
  const hasBaseIntactArmor = !targetHero.crackedArmor && targetHero.armorBonus > 0;
  const wouldDropToZero = targetHero.hp > 0 && targetHero.hp - dmg <= 0;

  if (wouldDropToZero && equippedArmorLootIdx >= 0 && targetHero.hp - dmg > -20) {
    const candidate = targetHero.loot[equippedArmorLootIdx];
    if (candidate.reinforced && !targetHero.crackedArmor) {
      // Reinforced armor cracks first instead of shattering permanently!
      targetHero.crackedArmor = true;
      targetHero.hp = 1;
      traitNotes.push(`🛡 REINFORCED ${candidate.name} CRACKED (-3 AC) — SURVIVED AT 1 HP!`);
    } else {
      // Permanently shatter the equipped Shield/Armor item to absorb the lethal blow and survive at 1 HP!
      const [sacrificed] = targetHero.loot.splice(equippedArmorLootIdx, 1);
      removeItemMaxHp(targetHero, sacrificed);
      targetHero.hp = 1;
      traitNotes.push(`💥 SACRIFICED ${sacrificed.name} (DESTROYED!) — SURVIVED AT 1 HP!`);
    }
  } else if (wouldDropToZero && hasBaseIntactArmor && targetHero.hp - dmg > -20) {
    targetHero.crackedArmor = true;
    targetHero.hp = 1;
    traitNotes.push('🛡 ARMOR CRACKED (-3 AC) — SURVIVED AT 1 HP!');
  } else if (targetHero.hp - dmg <= -20) {
    // ICRPG Master Edition p. 16: BLOWN TO BITS! Instant permadeath — mist and memories!
    targetHero.hp = 0;
    targetHero.dyingTimer = null;
    targetHero.isUnconscious = false;
    targetHero.isDead = true;
    traitNotes.push('💀 BLOWN TO BITS (-20 HP OVERKILL) — MIST AND MEMORIES!');
  } else {
    targetHero.hp = Math.max(0, targetHero.hp - dmg);
    if (targetHero.hp === 0) {
      targetHero.tauntingRounds = 0;
      if (targetHero.dyingTimer === null) {
        targetHero.dyingTimer = rollDie(4, rng);
      }
    }
  }

  // ICRPG Master Edition Permanent Gear Destruction (p. 109): Nat 20 Crit or Massive Damage (20+) by Corrosive/Armored/Undead/Boss shatters equipped armor!
  // If a Boss has a SUNDER_CLAW chunk, breaking that chunk explicitly disables its Gear Sunder power.
  const hasSunderClawChunk = Boolean(enemy.chunks?.some((c) => c.effect === 'SUNDER_CLAW'));
  const activeSunderClaw = Boolean(enemy.chunks?.some((c) => !c.destroyed && c.effect === 'SUNDER_CLAW'));
  const canSunderGear = hasSunderClawChunk
    ? activeSunderClaw
    : traits.includes('CORROSIVE') ||
      enemy.affix === 'ARMORED' ||
      enemy.family === 'UNDEAD' ||
      Boolean(enemy.isBoss);
  if (targetHero.hp > 0 && canSunderGear) {
    if ((isCrit || dmg >= 20) && targetHero.loot.some((i) => i.slot === 'ARMOR' || (i.acBonus ?? 0) > 0)) {
      const shatterIdx = targetHero.loot.findIndex((i) => i.slot === 'ARMOR' || (i.acBonus ?? 0) > 0);
      if (shatterIdx >= 0) {
        const [broken] = targetHero.loot.splice(shatterIdx, 1);
        removeItemMaxHp(targetHero, broken);
        traitNotes.push(`💥 GEAR SHATTERED! ${enemy.name} permanently destroys ${broken.name}!`);
      }
    } else if (total >= ac + 4) {
      targetHero.armorBreakRounds = Math.max(targetHero.armorBreakRounds ?? 0, 2);
      traitNotes.push('🛡 SUNDERED (-2 AC, 2r)');
    }
  }
  if (packFrenzyActive) traitNotes.push('Pack Frenzy');
  if (traits.includes('BLEED') && targetHero.hp > 0) {
    targetHero.bleedRounds = Math.max(targetHero.bleedRounds ?? 0, 2);
    traitNotes.push('Bleeding');
  }
  if (traits.includes('POISON') && targetHero.hp > 0) {
    targetHero.poisonRounds = Math.max(targetHero.poisonRounds ?? 0, 2);
    traitNotes.push('Poisoned');
  }
  if (traits.includes('WEB_PIN') && targetHero.hp > 0) {
    targetHero.webbedRounds = Math.max(targetHero.webbedRounds ?? 0, 1);
    traitNotes.push('Webbed');
  }
  if (traits.includes('LIFE_DRAIN') && enemy.hp > 0) {
    const drained = Math.max(2, Math.floor(dmg / 2));
    const before = enemy.hp;
    enemy.hp = Math.min(enemy.maxHp, enemy.hp + drained);
    if (enemy.hp > before) traitNotes.push(`Drained +${enemy.hp - before} HP`);
  }
  const struckZone = targetHero.zone;
  const affectedTargetIds: string[] = [targetHero.id];

  if (traits.includes('SPLASH_BOMB')) {
    const splashTargets = heroes.filter(
      (h) => h.id !== targetHero.id && h.hp > 0 && !h.isUnconscious && !h.isDead && h.dyingTimer === null && h.zone === struckZone
    );
    if (splashTargets.length > 0) {
      for (const ally of splashTargets) {
        ally.hp = Math.max(0, ally.hp - 2);
        if (ally.hp === 0 && ally.dyingTimer === null) {
          ally.dyingTimer = rollDie(4, rng);
        }
        if (!affectedTargetIds.includes(ally.id)) affectedTargetIds.push(ally.id);
      }
      traitNotes.push(
        `Splashed ${splashTargets.map((h) => h.name).join(', ')} in ${struckZone} for 2`
      );
    }
  }

  if (traits.includes('ZONE_SWEEP')) {
    const sweepDmg = Math.max(2, Math.floor(dmg / 2));
    const sweepTargets = heroes.filter(
      (h) => h.id !== targetHero.id && h.hp > 0 && !h.isUnconscious && !h.isDead && h.dyingTimer === null && h.zone === struckZone
    );
    if (sweepTargets.length > 0) {
      for (const ally of sweepTargets) {
        ally.hp = Math.max(0, ally.hp - sweepDmg);
        if (ally.hp === 0 && ally.dyingTimer === null) {
          ally.dyingTimer = rollDie(4, rng);
        }
        if (traits.includes('POISON') && ally.hp > 0) {
          ally.poisonRounds = Math.max(ally.poisonRounds ?? 0, 2);
        }
        if (!affectedTargetIds.includes(ally.id)) affectedTargetIds.push(ally.id);
      }
      traitNotes.push(
        `Zone Sweep hit ${sweepTargets.map((h) => h.name).join(', ')} in ${struckZone} for ${sweepDmg}`
      );
    }
  }

  if (traits.includes('KNOCKBACK') && targetHero.hp > 0) {
    const idx = PLAYER_ZONE_ORDER.indexOf(targetHero.zone);
    if (idx > 0) {
      const nextZone = PLAYER_ZONE_ORDER[idx - 1];
      targetHero.zone = nextZone;
      traitNotes.push(`Knocked back → ${nextZone}`);
    }
  }

  if (traits.includes('PULL_IN') && targetHero.hp > 0) {
    const idx = PLAYER_ZONE_ORDER.indexOf(targetHero.zone);
    if (idx >= 0 && idx < PLAYER_ZONE_ORDER.length - 1) {
      const nextZone = PLAYER_ZONE_ORDER[idx + 1];
      targetHero.zone = nextZone;
      traitNotes.push(`Pulled in → ${nextZone}`);
    }
  }

  // Lateral Lv 5+ Tactical Threats (bypass passive AC without HP sponges!)
  let snuffedTorch = false;
  if (
    targetHero.hp > 0 &&
    enemy.attackKind === 'MELEE' &&
    (enemy.effortDie >= 10 || enemy.isBoss || enemy.affix === 'ARMORED' || enemy.affix === 'ENRAGED') &&
    rng() < 0.35
  ) {
    targetHero.armorBreakRounds = Math.max(targetHero.armorBreakRounds ?? 0, 2);
    traitNotes.push('GUARD BROKEN -2 AC (2r)');
  }
  if (targetHero.hp > 0 && enemy.attackKind === 'RANGED_SPELL' && enemy.attackBonus >= 5 && rng() < 0.3) {
    targetHero.hexedPenaltyRounds = Math.max(targetHero.hexedPenaltyRounds ?? 0, 1);
    traitNotes.push('HEXED -2 Atk (1r)');
  }
  if (
    targetHero.hp > 0 &&
    (enemy.family === 'UNDEAD' || enemy.family === 'WITCHCRAFT') &&
    (enemy.isBoss || Boolean(enemy.affix)) &&
    enemy.attackBonus >= 6 &&
    rng() < 0.25
  ) {
    snuffedTorch = true;
    traitNotes.push('🕯 TORCH SNUFFED (-1 Supply)');
  }

  const traitSuffix = traitNotes.length > 0 ? ` [${traitNotes.join(' • ')}]` : '';

  return {
    ok: true,
    event: {
      id: uid('evt', rng),
      timestamp: Date.now(),
      round,
      actorId: enemy.id,
      actorName: enemy.name,
      actorSide: 'ENEMY',
      targetId: targetHero.id,
      targetIds: affectedTargetIds.length > 1 ? affectedTargetIds : undefined,
      vfxKind: enemy.attackKind,
      summary: `${enemy.name} ${enemyVerbs.hit} ${targetHero.name}${intentLabel} for ${dmg} damage (${total} vs AC ${ac})${traitSuffix}${targetHero.hp === 0 ? ' — HERO DOWN (DYING)!' : ''}${isCrit ? ' [CRIT!]' : ''}.`,
      d20Roll: d20,
      statBonus: effectiveAtkBonus,
      targetNumber: ac,
      isHit: true,
      isCrit,
      snuffedTorch: snuffedTorch || undefined,
      effortRoll,
      effortDie: effDie,
      finalValue: dmg,
    },
  };
}

const SLOT_LIMITS: Record<LootCard['slot'], number> = {
  WEAPON: 1,
  ARMOR: 1,
  TRINKET: 2,
};

function canEquipInSlot(hero: Hero, slot: LootCard['slot']): boolean {
  const count = hero.loot.filter((item) => item.slot === slot).length;
  return count < SLOT_LIMITS[slot];
}

function addItemMaxHp(hero: Hero, item: LootCard): void {
  if (item.maxHpBonus) {
    const prevMax = hero.maxHp;
    hero.maxHp = Math.min(MAX_HERO_HP_CAP, hero.maxHp + item.maxHpBonus);
    const delta = hero.maxHp - prevMax;
    if (delta > 0) hero.hp = Math.min(hero.maxHp, hero.hp + delta);
  }
}

function removeItemMaxHp(hero: Hero, item: LootCard): void {
  if (item.maxHpBonus) {
    hero.maxHp = Math.max(1, hero.maxHp - item.maxHpBonus);
    hero.hp = Math.min(hero.hp, hero.maxHp);
  }
}

export const MAX_HERO_POTIONS = 5;

export function addPotionToHero(
  hero: Hero,
  potion: Omit<PotionItem, 'id'>,
  rng: RngFn = defaultRng
): { ok: true; potion: PotionItem } | { ok: false; reason: string } {
  if (!hero.potions) hero.potions = [];
  if (hero.potions.length === 0) {
    const usage = getHeroSlotUsage(hero);
    if (usage.equippedUsed >= usage.equippedMax) {
      return {
        ok: false,
        reason: `${hero.name}'s Equipped Slots are full (${usage.equippedUsed}/${usage.equippedMax}). Stow an item or spell before carrying a potion pouch!`,
      };
    }
  }
  if (hero.potions.length >= MAX_HERO_POTIONS) {
    return {
      ok: false,
      reason: `${hero.name}'s potion pouch is full (${MAX_HERO_POTIONS}/${MAX_HERO_POTIONS}). Drink one first!`,
    };
  }
  const item: PotionItem = {
    ...potion,
    id: uid('pot', rng),
  };
  hero.potions.push(item);
  return { ok: true, potion: item };
}

export function useHeroUtilityRelic(params: {
  hero: Hero;
  targetId?: string;
  enemies: Enemy[];
  room?: { inTheDark?: boolean } | null;
  round: number;
  rng?: RngFn;
}): { ok: true; event: CombatEvent } | { ok: false; reason: string } {
  const { hero, targetId, enemies, room, round, rng = defaultRng } = params;
  if (hero.hp <= 0 || hero.isDead || hero.isUnconscious) {
    return { ok: false, reason: `${hero.name} is Downed and cannot use a Utility Relic.` };
  }
  const isTrapExpert = hero.classId === 'RANGER' && getHeroMasteryInfo(hero).tier >= 3;
  if (hero.relicUsedThisTurn && !isTrapExpert) {
    return { ok: false, reason: `${hero.name} already used a Utility Relic this turn (1 Free Action/turn).` };
  }
  const state = hero.utilityRelic;
  if (!state) return { ok: false, reason: `${hero.name} has no Utility Relic equipped.` };
  if (state.charges <= 0) {
    return { ok: false, reason: `${UTILITY_RELIC_CATALOG[state.id].name} has 0 charges — Rest at Town or Camp to recharge!` };
  }

  const def = UTILITY_RELIC_CATALOG[state.id];
  const livingEnemies = enemies.filter((e) => e.hp > 0);

  if (state.id === 'grave_bell') {
    state.charges -= 1;
    hero.relicUsedThisTurn = true;
    hero.tauntingRounds = 1;
    hero.tempAcBonus += 2;
    return {
      ok: true,
      event: {
        id: uid('evt', rng),
        timestamp: Date.now(),
        round,
        actorId: hero.id,
        actorName: hero.name,
        actorSide: 'HERO',
        targetId: hero.id,
        vfxKind: 'SUPPORT',
        isHit: true,
        summary: `🔔 ${hero.name} rings the Grave Bell! Every enemy focuses ${hero.name} for 1 round (+2 temp AC)!`,
      },
    };
  }

  if (state.id === 'witch_lantern') {
    state.charges -= 1;
    hero.relicUsedThisTurn = true;
    if (room) room.inTheDark = false;
    hero.lanternFocusBonus = 2;
    return {
      ok: true,
      event: {
        id: uid('evt', rng),
        timestamp: Date.now(),
        round,
        actorId: hero.id,
        actorName: hero.name,
        actorSide: 'HERO',
        targetId: hero.id,
        vfxKind: 'SUPPORT',
        isHit: true,
        summary: `🏮 ${hero.name} raises the Witch Lantern — Darkness banished & +2 Attack on next strike!`,
      },
    };
  }

  const target =
    livingEnemies.find((e) => e.id === targetId) ??
    (state.id === 'chain_hook'
      ? livingEnemies.find((e) => e.zone === 'ENEMY_BACKLINE') ?? livingEnemies[0]
      : livingEnemies[0]);
  if (!target) return { ok: false, reason: 'No living enemy target.' };

  if (state.id === 'chain_hook') {
    state.charges -= 1;
    hero.relicUsedThisTurn = true;
    const wasBackline = target.zone === 'ENEMY_BACKLINE';
    target.zone = 'ENEMY_FRONTLINE';
    target.hp = Math.max(0, target.hp - 3);
    if (target.hp > 0) {
      target.exposedRounds = 1;
      target.telegraphedStrike = undefined;
    }
    return {
      ok: true,
      event: {
        id: uid('evt', rng),
        timestamp: Date.now(),
        round,
        actorId: hero.id,
        actorName: hero.name,
        actorSide: 'HERO',
        targetId: target.id,
        vfxKind: 'BALLISTIC',
        finalValue: 3,
        isHit: true,
        summary: `🪝 ${hero.name} fires the Chain Hook at ${target.name}${wasBackline ? ' — YANKED to Enemy Frontline' : ''}, dealing 3 DMG & EXPOSED (-3 TN)!`,
      },
    };
  }

  if (state.id === 'oil_flask') {
    state.charges -= 1;
    hero.relicUsedThisTurn = true;
    const laneEnemies = livingEnemies.filter((e) => e.zone === target.zone);
    for (const foe of laneEnemies) {
      foe.oiledRounds = 2;
    }
    return {
      ok: true,
      event: {
        id: uid('evt', rng),
        timestamp: Date.now(),
        round,
        actorId: hero.id,
        actorName: hero.name,
        actorSide: 'HERO',
        targetId: target.id,
        targetIds: laneEnemies.map((e) => e.id),
        vfxKind: 'RANGED_SPELL',
        isHit: true,
        summary: `🫙 ${hero.name} hurls an Oil Flask across ${laneEnemies.map((e) => e.name).join(' & ')} — drenched in Oil! Any Fire spell or Ember Censer deals +6 Fire Splash!`,
      },
    };
  }

  if (state.id === 'frost_salt') {
    state.charges -= 1;
    hero.relicUsedThisTurn = true;
    target.frozenRounds = 1;
    target.telegraphedStrike = undefined;
    return {
      ok: true,
      event: {
        id: uid('evt', rng),
        timestamp: Date.now(),
        round,
        actorId: hero.id,
        actorName: hero.name,
        actorSide: 'HERO',
        targetId: target.id,
        vfxKind: 'RANGED_SPELL',
        isHit: true,
        summary: `❄️ ${hero.name} scatters Frost Salt on ${target.name} — FROZEN! Next hit shatters the ice for +5 DMG & EXPOSED!`,
      },
    };
  }

  // Ember Censer
  state.charges -= 1;
  hero.relicUsedThisTurn = true;
  const wasOiled = (target.oiledRounds ?? 0) > 0;
  target.hp = Math.max(0, target.hp - 4);
  let ignitedCount = 0;
  if (wasOiled) {
    const oiledLane = enemies.filter((e) => e.zone === target.zone && (e.oiledRounds ?? 0) > 0);
    for (const oe of oiledLane) {
      oe.oiledRounds = 0;
      oe.hp = Math.max(0, oe.hp - 6);
      ignitedCount += 1;
    }
  }
  return {
    ok: true,
    event: {
      id: uid('evt', rng),
      timestamp: Date.now(),
      round,
      actorId: hero.id,
      actorName: hero.name,
      actorSide: 'HERO',
      targetId: target.id,
      vfxKind: 'RANGED_SPELL',
      finalValue: 4 + (wasOiled ? 6 : 0),
      isHit: true,
      summary: `🔥 ${hero.name} swings the ${def.name} at ${target.name} for 4 Fire DMG${ignitedCount > 0 ? ` — OIL DETONATION (+6 Fire Splash ×${ignitedCount})!` : '!'}`,
    },
  };
}

export function drinkHeroPotion(
  hero: Hero,
  potionId: string | undefined,
  inCombat: boolean,
  targetHero?: Hero | null
): { ok: true; potion: PotionItem; healed: number; cleansed: number; revived: boolean; summary: string } | { ok: false; reason: string } {
  if (hero.isDead || hero.hp <= 0 || hero.isUnconscious || hero.dyingTimer !== null) {
    return { ok: false, reason: `${hero.name} is incapacitated and cannot drink or pour a potion.` };
  }
  if (!hero.potions || hero.potions.length === 0) {
    return { ok: false, reason: `${hero.name} has no potions in their backpack.` };
  }
  if (inCombat && hero.potionUsedThisTurn) {
    return { ok: false, reason: `${hero.name} already used a potion this turn (1 Free Action/turn).` };
  }
  const recipient = targetHero && targetHero.id !== hero.id ? targetHero : hero;
  if (recipient.isDead) {
    return { ok: false, reason: `${recipient.name} has fallen permanently and cannot be revived by a potion.` };
  }
  if (recipient.id !== hero.id && inCombat && recipient.zone !== hero.zone) {
    return { ok: false, reason: `You must be in the same combat zone (${recipient.zone}) to pour a potion for ${recipient.name}.` };
  }
  const idx = potionId
    ? hero.potions.findIndex((p) => p.id === potionId)
    : 0;
  if (idx === -1) {
    return { ok: false, reason: 'Potion not found in backpack.' };
  }
  const [potion] = hero.potions.splice(idx, 1);
  const wasDowned = recipient.hp <= 0 || Boolean(recipient.isUnconscious) || recipient.dyingTimer !== null;
  const beforeHp = Math.max(0, recipient.hp);
  recipient.hp = Math.min(recipient.maxHp, beforeHp + potion.healAmount);
  recipient.dyingTimer = null;
  recipient.isUnconscious = false;
  recipient.isStabilized = false;
  const healed = recipient.hp - beforeHp;
  let cleansed = 0;
  if (potion.cleansesAilments && recipient.ailments && recipient.ailments.length > 0) {
    cleansed = recipient.ailments.length;
    recipient.ailments = [];
  }
  if (potion.grantsHeroCoin) {
    recipient.heroCoins = Math.min(MAX_HERO_COINS, recipient.heroCoins + 1);
  }
  if (inCombat) {
    hero.potionUsedThisTurn = true;
  }
  const parts: string[] = [];
  parts.push(healed > 0 ? `+${healed} HP` : 'Full HP');
  if (cleansed > 0) parts.push(`cured ${cleansed} ailment${cleansed > 1 ? 's' : ''}`);
  if (potion.grantsHeroCoin) parts.push('+1 Hero Coin');
  const summary =
    recipient.id === hero.id
      ? `${hero.name} drinks ${potion.name} (${parts.join(', ')})!`
      : wasDowned
        ? `${hero.name} pours ${potion.name} to REVIVE ${recipient.name} (${parts.join(', ')})!`
        : `${hero.name} pours ${potion.name} for ${recipient.name} (${parts.join(', ')})!`;
  return {
    ok: true,
    potion,
    healed,
    cleansed,
    revived: wasDowned && recipient.hp > 0,
    summary,
  };
}

export function applyLootToHero(
  hero: Hero,
  loot: LootCard,
  autoEquipWeapon = false
): 'EQUIPPED' | 'BACKPACK' {
  if (!hero.backpack) hero.backpack = [];
  const slots = getHeroSlotUsage(hero);
  if (canEquipInSlot(hero, loot.slot) && slots.equippedUsed < slots.equippedMax) {
    hero.loot.push(loot);
    addItemMaxHp(hero, loot);
    return 'EQUIPPED';
  }
  if (autoEquipWeapon && loot.slot === 'WEAPON') {
    const oldIdx = hero.loot.findIndex((i) => i.slot === 'WEAPON');
    if (oldIdx !== -1) {
      const [oldWeapon] = hero.loot.splice(oldIdx, 1);
      removeItemMaxHp(hero, oldWeapon);
      hero.backpack.push(oldWeapon);
      hero.loot.push(loot);
      addItemMaxHp(hero, loot);
      return 'EQUIPPED';
    }
    if (slots.equippedUsed < slots.equippedMax) {
      hero.loot.push(loot);
      addItemMaxHp(hero, loot);
      return 'EQUIPPED';
    }
  }
  hero.backpack.push(loot);
  return 'BACKPACK';
}

export function equipFromBackpack(
  hero: Hero,
  backpackIndex: number
): { ok: true; swappedOut?: LootCard } | { ok: false; reason: string } {
  if (!hero.backpack) hero.backpack = [];
  if (backpackIndex < 0 || backpackIndex >= hero.backpack.length) {
    return { ok: false, reason: 'Item not found in backpack.' };
  }
  const candidate = hero.backpack[backpackIndex];
  const willSwap = !canEquipInSlot(hero, candidate.slot);
  if (!willSwap) {
    const slots = getHeroSlotUsage(hero);
    if (slots.equippedUsed >= slots.equippedMax) {
      return {
        ok: false,
        reason: `Equipped slots full (${slots.equippedUsed}/${slots.equippedMax}). Stow a spell or unequip an item first!`,
      };
    }
  }
  const [item] = hero.backpack.splice(backpackIndex, 1);
  let swappedOut: LootCard | undefined;

  if (willSwap) {
    const idx = hero.loot.findIndex((i) => i.slot === item.slot);
    if (idx !== -1) {
      [swappedOut] = hero.loot.splice(idx, 1);
      removeItemMaxHp(hero, swappedOut);
      hero.backpack.push(swappedOut);
    }
  }

  hero.loot.push(item);
  addItemMaxHp(hero, item);
  return { ok: true, swappedOut };
}

export function unequipToBackpack(
  hero: Hero,
  equippedIndex: number
): { ok: true; item: LootCard } | { ok: false; reason: string } {
  if (!hero.backpack) hero.backpack = [];
  if (equippedIndex < 0 || equippedIndex >= hero.loot.length) {
    return { ok: false, reason: 'Equipped item not found.' };
  }
  const slots = getHeroSlotUsage(hero);
  if (slots.carriedUsed >= slots.carriedMax) {
    return {
      ok: false,
      reason: `Carried pack is full (${slots.carriedUsed}/${slots.carriedMax}). Sell or salvage an item first!`,
    };
  }
  const [item] = hero.loot.splice(equippedIndex, 1);
  removeItemMaxHp(hero, item);
  hero.backpack.push(item);
  return { ok: true, item };
}

export function givePotionToAlly(
  fromHero: Hero,
  toHero: Hero,
  potionId: string
): { ok: true; potionName: string } | { ok: false; reason: string } {
  if (fromHero.id === toHero.id) return { ok: false, reason: 'Cannot give a potion to yourself.' };
  if (toHero.isDead) return { ok: false, reason: `${toHero.name} has fallen.` };
  if (!fromHero.potions || fromHero.potions.length === 0) {
    return { ok: false, reason: `${fromHero.name} has no potions to give.` };
  }
  const idx = fromHero.potions.findIndex((p) => p.id === potionId);
  if (idx < 0) return { ok: false, reason: 'Potion not found.' };
  if (!toHero.potions) toHero.potions = [];
  if (toHero.potions.length >= 5) {
    return { ok: false, reason: `${toHero.name}'s potion pouch is full (5/5).` };
  }
  // If recipient doesn't yet have a potion pouch slot, ensure they have 1 free Equipped Slot!
  if (toHero.potions.length === 0) {
    const slots = getHeroSlotUsage(toHero);
    if (slots.equippedUsed >= slots.equippedMax) {
      return {
        ok: false,
        reason: `${toHero.name}'s 10 Equipped Slots are full (${slots.equippedUsed}/${slots.equippedMax}). Free a slot first!`,
      };
    }
  }
  const [pot] = fromHero.potions.splice(idx, 1);
  toHero.potions.push(pot);
  return { ok: true, potionName: pot.name };
}

export function giveItemToAlly(params: {
  fromHero: Hero;
  toHero: Hero;
  source: 'BACKPACK' | 'EQUIPPED';
  index: number;
  inCombat: boolean;
}): { ok: true; item: LootCard; placement: 'EQUIPPED' | 'BACKPACK' } | { ok: false; reason: string } {
  const { fromHero, toHero, source, index, inCombat } = params;
  if (fromHero.id === toHero.id) {
    return { ok: false, reason: 'Cannot trade an item to yourself.' };
  }
  if (!fromHero.backpack) fromHero.backpack = [];
  if (!toHero.backpack) toHero.backpack = [];

  if (inCombat) {
    if (fromHero.hp <= 0) return { ok: false, reason: 'Dying heroes cannot pass items.' };
    if (fromHero.actionRemaining <= 0) return { ok: false, reason: 'Passing an item in combat costs 1 Action.' };
    if (getZoneDistance(fromHero.zone, toHero.zone) > 1) {
      return { ok: false, reason: `${toHero.name} must be in the same or an adjacent zone to receive an item in combat.` };
    }
  }

  const list = source === 'EQUIPPED' ? fromHero.loot : fromHero.backpack;
  if (index < 0 || index >= list.length) {
    return { ok: false, reason: 'Item not found.' };
  }
  const [item] = list.splice(index, 1);
  if (source === 'EQUIPPED') {
    removeItemMaxHp(fromHero, item);
  }
  if (inCombat) {
    fromHero.actionRemaining -= 1;
  }

  const placement = applyLootToHero(toHero, item);
  return { ok: true, item, placement };
}

function scoreLootForHero(hero: Hero, item: LootCard): number {
  let score = 0;
  score += (item.acBonus ?? 0) * 3;
  score += (item.maxHpBonus ?? 0) * 0.6;
  score += (item.effortBonus ?? 0) * 2.5;
  score += (item.statBonus?.CON ?? 0) * 2;

  if (hero.classId === 'WARRIOR') {
    score += (item.meleeAttackBonus ?? 0) * 4 + (item.statBonus?.STR ?? 0) * 3 + (item.acBonus ?? 0) * 2;
  } else if (hero.classId === 'RANGER') {
    score += (item.ballisticAttackBonus ?? 0) * 4 + (item.statBonus?.DEX ?? 0) * 3;
  } else if (hero.classId === 'MAGE') {
    score += (item.magicAttackBonus ?? 0) * 4 + (item.statBonus?.INT ?? 0) * 3;
  } else if (hero.classId === 'CLERIC') {
    score += (item.magicAttackBonus ?? 0) * 3 + (item.healBonus ?? 0) * 3 + (item.statBonus?.WIS ?? 0) * 3 + (item.acBonus ?? 0) * 1.5;
  }
  return score;
}

export function autoOptimizeLoadout(hero: Hero): void {
  if (!hero.backpack) hero.backpack = [];
  for (const item of hero.loot) {
    removeItemMaxHp(hero, item);
  }
  const pool = [...hero.loot, ...hero.backpack].sort(
    (a, b) => scoreLootForHero(hero, b) - scoreLootForHero(hero, a)
  );

  hero.loot = [];
  hero.backpack = [];

  for (const item of pool) {
    applyLootToHero(hero, item);
  }
}

export function syncPartyGoldTotal(heroes: Hero[]): number {
  return heroes.reduce((sum, h) => sum + Math.max(0, Math.floor(h.gold ?? 0)), 0);
}

export function splitGoldAcrossParty(heroes: Hero[], amount: number): void {
  if (heroes.length === 0 || amount <= 0) return;
  const base = Math.floor(amount / heroes.length);
  let rem = amount % heroes.length;
  for (const h of heroes) {
    const share = base + (rem > 0 ? 1 : 0);
    if (rem > 0) rem -= 1;
    h.gold = Math.max(0, (h.gold ?? 0) + share);
  }
}

export function chargePartyServiceGold(
  heroes: Hero[],
  payerHero: Hero | null,
  cost: number
): { ok: true; totalRemaining: number } | { ok: false; reason: string } {
  if (cost <= 0) return { ok: true, totalRemaining: syncPartyGoldTotal(heroes) };
  const total = syncPartyGoldTotal(heroes);
  if (total < cost) {
    return { ok: false, reason: `Party needs ${cost}g total (have ${total}g).` };
  }
  if (payerHero && (payerHero.gold ?? 0) >= cost && heroes.length === 1) {
    payerHero.gold -= cost;
    return { ok: true, totalRemaining: syncPartyGoldTotal(heroes) };
  }
  let remaining = cost;
  const share = Math.floor(cost / heroes.length);
  for (const h of heroes) {
    const take = Math.min(h.gold ?? 0, share);
    h.gold = (h.gold ?? 0) - take;
    remaining -= take;
  }
  if (remaining > 0 && payerHero) {
    const take = Math.min(payerHero.gold ?? 0, remaining);
    payerHero.gold = (payerHero.gold ?? 0) - take;
    remaining -= take;
  }
  for (const h of heroes) {
    if (remaining <= 0) break;
    const take = Math.min(h.gold ?? 0, remaining);
    h.gold = (h.gold ?? 0) - take;
    remaining -= take;
  }
  return { ok: true, totalRemaining: syncPartyGoldTotal(heroes) };
}

export function transferGoldBetweenHeroes(
  fromHero: Hero,
  toHero: Hero,
  amount: number
): { ok: true; summary: string } | { ok: false; reason: string } {
  const clean = Math.floor(amount);
  if (fromHero.id === toHero.id) {
    return { ok: false, reason: 'Cannot gift gold to yourself.' };
  }
  if (!Number.isFinite(clean) || clean <= 0) {
    return { ok: false, reason: 'Enter a positive gold amount.' };
  }
  if ((fromHero.gold ?? 0) < clean) {
    return { ok: false, reason: `${fromHero.name} only has ${fromHero.gold ?? 0}g.` };
  }
  fromHero.gold -= clean;
  toHero.gold = (toHero.gold ?? 0) + clean;
  return {
    ok: true,
    summary: `${fromHero.name} gifted ${clean}g to ${toHero.name}!`,
  };
}

export function executeTwoWayTrade(
  fromHero: Hero,
  toHero: Hero,
  fromSide: TradeOfferSide,
  toSide: TradeOfferSide
): { ok: true; summary: string } | { ok: false; reason: string } {
  if (fromHero.id === toHero.id) {
    return { ok: false, reason: 'Cannot trade with yourself.' };
  }
  if (!fromHero.backpack) fromHero.backpack = [];
  if (!toHero.backpack) toHero.backpack = [];

  const fromGold = Math.max(0, Math.floor(fromSide.gold));
  const toGold = Math.max(0, Math.floor(toSide.gold));

  if ((fromHero.gold ?? 0) < fromGold) {
    return { ok: false, reason: `${fromHero.name} does not have ${fromGold}g.` };
  }
  if ((toHero.gold ?? 0) < toGold) {
    return { ok: false, reason: `${toHero.name} does not have ${toGold}g.` };
  }

  const uniqueFromIdx = [...new Set(fromSide.backpackIndices)].sort((a, b) => b - a);
  const uniqueToIdx = [...new Set(toSide.backpackIndices)].sort((a, b) => b - a);
  const uniqueFromEq = [...new Set(fromSide.equippedIndices ?? [])].sort((a, b) => b - a);
  const uniqueToEq = [...new Set(toSide.equippedIndices ?? [])].sort((a, b) => b - a);

  for (const idx of uniqueFromIdx) {
    if (idx < 0 || idx >= fromHero.backpack.length) {
      return { ok: false, reason: `${fromHero.name}'s offered item is no longer available.` };
    }
  }
  for (const idx of uniqueToIdx) {
    if (idx < 0 || idx >= toHero.backpack.length) {
      return { ok: false, reason: `${toHero.name}'s offered item is no longer available.` };
    }
  }
  for (const idx of uniqueFromEq) {
    if (idx < 0 || idx >= fromHero.loot.length) {
      return { ok: false, reason: `${fromHero.name}'s equipped item is no longer available.` };
    }
  }
  for (const idx of uniqueToEq) {
    if (idx < 0 || idx >= toHero.loot.length) {
      return { ok: false, reason: `${toHero.name}'s equipped item is no longer available.` };
    }
  }

  const fromItems: LootCard[] = [];
  for (const idx of uniqueFromIdx) {
    const [item] = fromHero.backpack.splice(idx, 1);
    fromItems.push(item);
  }
  for (const idx of uniqueFromEq) {
    const [item] = fromHero.loot.splice(idx, 1);
    removeItemMaxHp(fromHero, item);
    fromItems.push(item);
  }

  const toItems: LootCard[] = [];
  for (const idx of uniqueToIdx) {
    const [item] = toHero.backpack.splice(idx, 1);
    toItems.push(item);
  }
  for (const idx of uniqueToEq) {
    const [item] = toHero.loot.splice(idx, 1);
    removeItemMaxHp(toHero, item);
    toItems.push(item);
  }

  for (const item of fromItems) applyLootToHero(toHero, item);
  for (const item of toItems) applyLootToHero(fromHero, item);

  fromHero.gold = (fromHero.gold ?? 0) - fromGold + toGold;
  toHero.gold = (toHero.gold ?? 0) - toGold + fromGold;

  const fromDesc = [
    ...fromItems.map((i) => i.name),
    ...(fromGold > 0 ? [`${fromGold}g`] : []),
  ].join(', ') || 'nothing';
  const toDesc = [
    ...toItems.map((i) => i.name),
    ...(toGold > 0 ? [`${toGold}g`] : []),
  ].join(', ') || 'nothing';

  return {
    ok: true,
    summary: `Trade Complete: ${fromHero.name} gave ${fromDesc} ↔ ${toHero.name} gave ${toDesc}.`,
  };
}

/**
 * Bosses, Elites, and Zone-Specialist foes can telegraph a heavy zone-targeted attack
 * for their NEXT turn — breaking static Ranged + Defensive turtle formations.
 */
export function tryWindUpTelegraphedStrike(params: {
  enemy: Enemy;
  heroes: Hero[];
  round: number;
  rng?: RngFn;
}): CombatEvent | null {
  const { enemy, heroes, round } = params;
  const rng = params.rng ?? defaultRng;
  if (enemy.hp <= 0 || enemy.telegraphedStrike || round < 2) return null;

  const isZoneSpecialist = Boolean(
    enemy.traits?.some(
      (t) => t === 'SPLASH_BOMB' || t === 'ZONE_SWEEP' || t === 'KNOCKBACK' || t === 'PULL_IN'
    )
  );
  if (!enemy.isBoss && !enemy.affix && !isZoneSpecialist) return null;

  // ~45% chance to wind up a telegraphed zone strike instead of a routine swing
  if (rng() > 0.45) return null;

  const standing = heroes.filter(
    (h) => h.hp > 0 && !h.isUnconscious && !h.isDead && h.dyingTimer === null
  );
  if (standing.length === 0) return null;

  // Target the zone with the most standing heroes (tie-break: Defensive -> Ranged -> Forward)
  const counts: Record<PlayerZone, number> = { RANGED: 0, DEFENSIVE: 0, FORWARD: 0 };
  for (const h of standing) counts[h.zone] += 1;
  const tieOrder: PlayerZone[] = ['DEFENSIVE', 'RANGED', 'FORWARD'];
  const targetZone = tieOrder.reduce((best, z) => (counts[z] > counts[best] ? z : best), tieOrder[0]);
  if (counts[targetZone] === 0) return null;

  const baseIntent = enemy.intent ? enemy.intent.replace(/\s*\([^)]*\)$/, '') : 'Crushing Blow';
  const strikeName = enemy.isBoss ? `Cataclysmic ${baseIntent}` : `Charged ${baseIntent}`;
  enemy.telegraphedStrike = {
    targetZone,
    name: strikeName,
    bonusDamage: enemy.isBoss ? 4 : 3,
  };

  return {
    id: uid('evt', rng),
    timestamp: Date.now(),
    round,
    actorId: enemy.id,
    actorName: enemy.name,
    actorSide: 'ENEMY',
    vfxKind: 'HAZARD',
    summary: `⚡ ${enemy.name} winds up ${strikeName} on ${ZONE_META[targetZone].label}! Move out or Stagger to interrupt!`,
  };
}

/**
 * Unleash an enemy's telegraphed zone strike on its next turn.
 * If all heroes moved out of the telegraphed zone, it whiffs harmlessly!
 */
export function resolveTelegraphedStrike(params: {
  enemy: Enemy;
  heroes: Hero[];
  round: number;
  rng?: RngFn;
}): CombatEvent | null {
  const { enemy, heroes, round } = params;
  const rng = params.rng ?? defaultRng;
  const strike = enemy.telegraphedStrike;
  if (!strike || enemy.hp <= 0) return null;
  enemy.telegraphedStrike = undefined;

  const zoneLabel = ZONE_META[strike.targetZone].label;
  const victims = heroes.filter(
    (h) => h.hp > 0 && !h.isUnconscious && !h.isDead && h.dyingTimer === null && h.zone === strike.targetZone
  );

  if (victims.length === 0) {
    return {
      id: uid('evt', rng),
      timestamp: Date.now(),
      round,
      actorId: enemy.id,
      actorName: enemy.name,
      actorSide: 'ENEMY',
      vfxKind: 'HAZARD',
      isHit: false,
      summary: `💨 ${enemy.name} unleashes ${strike.name} into empty ${zoneLabel} — the party dodged clear!`,
    };
  }

  const effortRoll = rollDie(enemy.effortDie, rng);
  const dmg = Math.max(2, effortRoll + enemy.damageBonus + strike.bonusDamage);
  for (const v of victims) {
    v.hp = Math.max(0, v.hp - dmg);
    if (v.hp === 0 && v.dyingTimer === null) {
      v.dyingTimer = rollDie(4, rng);
    }
  }

  return {
    id: uid('evt', rng),
    timestamp: Date.now(),
    round,
    actorId: enemy.id,
    actorName: enemy.name,
    actorSide: 'ENEMY',
    targetId: victims[0].id,
    targetIds: victims.map((v) => v.id),
    vfxKind: enemy.attackKind,
    isHit: true,
    effortRoll,
    effortDie: enemy.effortDie,
    finalValue: dmg,
    summary: `💥 ${enemy.name} unleashes ${strike.name} across ${zoneLabel}, blasting ${victims.map((v) => v.name).join(' & ')} for ${dmg} damage!`,
  };
}

/**
 * Eliminates slow cleanup rounds: if a multi-enemy fight is down to 1 regular (non-Boss, non-Elite)
 * minion at <=35% HP, it panics and routs from the battlefield — granting full XP & loot immediately!
 */
export function checkMinionRout(
  enemies: Enemy[],
  round: number,
  rng: RngFn = defaultRng
): CombatEvent | null {
  if (round < 2) return null;
  if (enemies.length < 2) return null;
  const living = enemies.filter((e) => e.hp > 0);
  if (living.length !== 1) return null;
  const lone = living[0];
  if (lone.isBoss || lone.affix) return null;
  if (lone.hp > Math.ceil(lone.maxHp * 0.35)) return null;

  lone.hp = 0;
  lone.telegraphedStrike = undefined;
  lone.exposedRounds = 0;
  return {
    id: uid('evt', rng),
    timestamp: Date.now(),
    round,
    actorId: lone.id,
    actorName: lone.name,
    actorSide: 'ENEMY',
    vfxKind: 'MOVE',
    summary: `🏃 ${lone.name} breaks morale at the slaughter and flees the battlefield! (Routed)`,
  };
}

const ATTACK_VFX_KINDS = new Set<CombatEvent['vfxKind']>(['MELEE', 'BALLISTIC', 'RANGED_SPELL', 'PRAYER']);

/**
 * Classifies a d20 roll outcome as HIT!/MISS! for offensive attacks vs
 * SUCCESS!/FAIL! for Healing Prayers, Recovery, Flee, Buffs, Dungeon/Overland
 * Skill Checks, Scouting, and Dying stabilization rolls.
 */
export function normalizeHeroVitals(heroes: Hero[]): void {
  for (const h of heroes) {
    if (!h.isDead && h.hp > 0) {
      h.isUnconscious = false;
      h.dyingTimer = null;
    }
  }
}

export function getRollOutcomeLabel(
  event: Pick<CombatEvent, 'vfxKind' | 'isHit' | 'summary'>
): 'HIT!' | 'MISS!' | 'SUCCESS!' | 'FAIL!' | null {
  if (event.isHit === undefined) return null;
  const isAttack =
    ATTACK_VFX_KINDS.has(event.vfxKind) &&
    !/\b(recover|recovery|flee|fleeing|scout|dying|stabiliz|room check)\b/i.test(event.summary ?? '');
  if (isAttack) {
    return event.isHit ? 'HIT!' : 'MISS!';
  }
  return event.isHit ? 'SUCCESS!' : 'FAIL!';
}

/**
 * ICRPG Master Edition Player-Facing Active Defense (p. 108):
 * The targeted hero rolls d20 + Defense Mod (effectiveAC - 10, capped +10) vs Room Target (+ Elite/Boss bonus).
 * On a lethal non-overkill hit when wearing armor, returns `pendingArmorSacrifice` so the player can consciously choose
 * whether to shatter/crack their armor to survive at 1 HP or drop to 0 HP & roll 1d4 Dying!
 */
export function resolveEnemyAttackWithDefenseRoll(params: {
  enemy: Enemy;
  targetHero: Hero;
  heroes: Hero[];
  allEnemies?: Enemy[];
  roomTarget: number;
  round: number;
  terrain?: TerrainType;
  realmBlessings?: ActiveRealmBlessings;
  allowArmorChoice?: boolean;
  rng?: RngFn;
}): {
  ok: true;
  event: CombatEvent;
  defenseSucceeded: boolean;
  pendingArmorSacrifice?: {
    incomingDamage: number;
    armorItemName: string;
    armorWillDestroy: boolean;
  };
} {
  const {
    enemy,
    targetHero,
    heroes,
    allEnemies = [],
    roomTarget,
    round,
    terrain,
    realmBlessings,
    allowArmorChoice = true,
    rng = defaultRng,
  } = params;

  const ac = getEffectiveAC(targetHero, heroes, terrain, realmBlessings);
  const defenseMod = Math.min(10, Math.max(0, ac - 10));
  const traits = enemy.traits ?? [];
  const enemyAtkExtra = Math.max(0, Math.min(4, Math.floor((enemy.attackBonus ?? 0) / 2)));
  const brokenSunder = Boolean(enemy.chunks?.some((c) => c.destroyed && c.effect === 'SUNDER_CLAW'));
  const defenseTn = Math.min(20, Math.max(10, roomTarget + enemyAtkExtra - (brokenSunder ? 2 : 0)));

  const d20 = rollDie(20, rng);
  if (d20 === 20) targetHero.nat20Count = (targetHero.nat20Count ?? 0) + 1;
  const total = d20 + defenseMod;
  const defenseSucceeded = d20 === 20 || (d20 !== 1 && total >= defenseTn);

  if (defenseSucceeded) {
    const notes: string[] = [];
    if (
      targetHero.classId === 'WARRIOR' &&
      getHeroMasteryInfo(targetHero).tier >= 2 &&
      targetHero.hp > 0 &&
      targetHero.hp < targetHero.maxHp
    ) {
      const defHeal = rollDie(4, rng);
      targetHero.hp = Math.min(targetHero.maxHp, targetHero.hp + defHeal);
      notes.push(`🛡 Defender Mastery +${defHeal} HP!`);
    }
    return {
      ok: true,
      defenseSucceeded: true,
      event: {
        id: uid('evt', rng),
        timestamp: Date.now(),
        round,
        actorId: enemy.id,
        actorName: enemy.name,
        actorSide: 'ENEMY',
        targetId: targetHero.id,
        vfxKind: enemy.attackKind,
        d20Roll: d20,
        statBonus: defenseMod,
        targetNumber: defenseTn,
        isCrit: d20 === 20,
        isHit: false,
        summary: `🛡️ ${targetHero.name} ROLLS DEFENSE (${total} vs TN ${defenseTn}) and DEFLECTS ${enemy.name}'s ${enemy.attackKind === 'RANGED_SPELL' ? 'spell' : enemy.attackKind === 'BALLISTIC' ? 'shot' : 'strike'}!${notes.length > 0 ? ` [${notes.join(' • ')}]` : ''}`,
      },
    };
  }

  // Defense failed — calculate incoming damage
  const isFumble = d20 === 1;
  const effDie: EffortDie = isFumble ? 12 : enemy.effortDie;
  const effortRoll = rollDie(effDie, rng);
  const packFrenzyActive =
    traits.includes('PACK_FRENZY') &&
    allEnemies.some((e) => e.id !== enemy.id && e.hp > 0 && e.zone === enemy.zone);
  const enragedBonus =
    enemy.affix === 'ENRAGED' && enemy.hp <= Math.floor(enemy.maxHp / 2) ? 2 : 0;
  const dmg = Math.max(
    1,
    effortRoll + enemy.damageBonus + enragedBonus + (packFrenzyActive ? 2 : 0)
  );
  const traitNotes: string[] = [];

  // Cleric Mastery I (Healer's Aura)
  if (
    targetHero.classId === 'CLERIC' &&
    getHeroMasteryInfo(targetHero).tier >= 1 &&
    enemy.attackKind === 'MELEE' &&
    (enemy.family === 'UNDEAD' || enemy.family === 'FELL_KIN' || enemy.family === 'WITCHCRAFT')
  ) {
    const auraDmg = rollDie(6, rng);
    enemy.hp = Math.max(0, enemy.hp - auraDmg);
    traitNotes.push(`✦ Healer's Aura smites ${enemy.name} for ${auraDmg} Radiant!`);
  }

  const equippedArmorLootIdx = targetHero.loot.findIndex(
    (i) => i.slot === 'ARMOR' || (i.acBonus ?? 0) > 0
  );
  const hasBaseIntactArmor = !targetHero.crackedArmor && targetHero.armorBonus > 0;
  const wouldDropToZero = targetHero.hp > 0 && targetHero.hp - dmg <= 0;
  const isBlownToBits = targetHero.hp - dmg <= -20;

  if (allowArmorChoice && wouldDropToZero && !isBlownToBits && (equippedArmorLootIdx >= 0 || hasBaseIntactArmor)) {
    const candidate = equippedArmorLootIdx >= 0 ? targetHero.loot[equippedArmorLootIdx] : null;
    const armorItemName = candidate ? candidate.name : 'Worn Armor';
    const armorWillDestroy = Boolean(candidate && !(candidate.reinforced && !targetHero.crackedArmor));
    return {
      ok: true,
      defenseSucceeded: false,
      pendingArmorSacrifice: {
        incomingDamage: dmg,
        armorItemName,
        armorWillDestroy,
      },
      event: {
        id: uid('evt', rng),
        timestamp: Date.now(),
        round,
        actorId: enemy.id,
        actorName: enemy.name,
        actorSide: 'ENEMY',
        targetId: targetHero.id,
        vfxKind: enemy.attackKind,
        d20Roll: d20,
        statBonus: defenseMod,
        targetNumber: defenseTn,
        isHit: true,
        effortRoll,
        effortDie: effDie,
        finalValue: dmg,
        summary: `⚔️ ${targetHero.name} FAILED DEFENSE (${total} vs TN ${defenseTn}) — ${enemy.name}'s ${enemy.attackKind === 'RANGED_SPELL' ? 'spell' : enemy.attackKind === 'BALLISTIC' ? 'shot' : 'strike'} lands a LETHAL ${dmg} DMG! Choose: Sacrifice ${armorItemName} or fall to 0 HP!`,
      },
    };
  }

  if (isBlownToBits) {
    targetHero.hp = 0;
    targetHero.dyingTimer = null;
    targetHero.isUnconscious = false;
    targetHero.isDead = true;
    traitNotes.push('💀 BLOWN TO BITS (-20 HP OVERKILL) — MIST AND MEMORIES!');
  } else {
    targetHero.hp = Math.max(0, targetHero.hp - dmg);
    if (targetHero.hp === 0) {
      targetHero.tauntingRounds = 0;
      if (targetHero.dyingTimer === null) {
        targetHero.dyingTimer = rollDie(4, rng);
      }
    }
  }

  // Permanent Gear Destruction & Sundered (-2 AC) on Crit/Fumble/20+ DMG (respecting SUNDER_CLAW chunk)
  const hasSunderClawChunk = Boolean(enemy.chunks?.some((c) => c.effect === 'SUNDER_CLAW'));
  const activeSunderClaw = Boolean(enemy.chunks?.some((c) => !c.destroyed && c.effect === 'SUNDER_CLAW'));
  const canSunderGear = hasSunderClawChunk
    ? activeSunderClaw
    : traits.includes('CORROSIVE') ||
      enemy.affix === 'ARMORED' ||
      enemy.family === 'UNDEAD' ||
      Boolean(enemy.isBoss);
  if (targetHero.hp > 0 && canSunderGear) {
    if ((isFumble || dmg >= 20) && targetHero.loot.some((i) => i.slot === 'ARMOR' || (i.acBonus ?? 0) > 0)) {
      const shatterIdx = targetHero.loot.findIndex((i) => i.slot === 'ARMOR' || (i.acBonus ?? 0) > 0);
      if (shatterIdx >= 0) {
        const [broken] = targetHero.loot.splice(shatterIdx, 1);
        removeItemMaxHp(targetHero, broken);
        traitNotes.push(`💥 GEAR SHATTERED! ${enemy.name} permanently destroys ${broken.name}!`);
      }
    } else if (defenseTn - total >= 4) {
      targetHero.armorBreakRounds = Math.max(targetHero.armorBreakRounds ?? 0, 2);
      traitNotes.push('🛡 SUNDERED (-2 AC, 2r)');
    }
  }
  if (traits.includes('BLEED') && targetHero.hp > 0) {
    targetHero.bleedRounds = Math.max(targetHero.bleedRounds ?? 0, 2);
    traitNotes.push('Bleeding');
  }
  if (traits.includes('POISON') && targetHero.hp > 0) {
    targetHero.poisonRounds = Math.max(targetHero.poisonRounds ?? 0, 2);
    traitNotes.push('Poisoned');
  }
  if (traits.includes('WEB_PIN') && targetHero.hp > 0) {
    targetHero.webbedRounds = Math.max(targetHero.webbedRounds ?? 0, 1);
    traitNotes.push('Webbed');
  }
  if (traits.includes('LIFE_DRAIN') && enemy.hp > 0) {
    const drained = Math.max(2, Math.floor(dmg / 2));
    const before = enemy.hp;
    enemy.hp = Math.min(enemy.maxHp, enemy.hp + drained);
    if (enemy.hp > before) traitNotes.push(`Drained +${enemy.hp - before} HP`);
  }

  const struckZone = targetHero.zone;
  const affectedTargetIds: string[] = [targetHero.id];
  if (traits.includes('SPLASH_BOMB')) {
    const splashTargets = heroes.filter(
      (h) => h.id !== targetHero.id && h.hp > 0 && !h.isUnconscious && !h.isDead && h.dyingTimer === null && h.zone === struckZone
    );
    if (splashTargets.length > 0) {
      const splashDmg = Math.max(2, Math.floor(dmg * 0.6));
      for (const sh of splashTargets) {
        sh.hp = Math.max(0, sh.hp - splashDmg);
        if (sh.hp === 0) {
          sh.tauntingRounds = 0;
          if (sh.dyingTimer === null) sh.dyingTimer = rollDie(4, rng);
        }
        affectedTargetIds.push(sh.id);
      }
      traitNotes.push(`Splash ${splashDmg} DMG to ${splashTargets.map((h) => h.name).join(', ')}`);
    }
  }
  if (traits.includes('ZONE_SWEEP')) {
    const sweepTargets = heroes.filter(
      (h) => h.id !== targetHero.id && h.hp > 0 && !h.isUnconscious && !h.isDead && h.dyingTimer === null && h.zone === struckZone
    );
    if (sweepTargets.length > 0) {
      const sweepDmg = Math.max(2, Math.floor(dmg * 0.7));
      for (const sh of sweepTargets) {
        sh.hp = Math.max(0, sh.hp - sweepDmg);
        if (sh.hp === 0) {
          sh.tauntingRounds = 0;
          if (sh.dyingTimer === null) sh.dyingTimer = rollDie(4, rng);
        }
        affectedTargetIds.push(sh.id);
      }
      traitNotes.push(`Zone Sweep ${sweepDmg} DMG to ${sweepTargets.map((h) => h.name).join(', ')}`);
    }
  }
  if (traits.includes('KNOCKBACK') && targetHero.hp > 0 && targetHero.zone !== 'RANGED') {
    const curIdx = PLAYER_ZONE_ORDER.indexOf(targetHero.zone);
    if (curIdx > 0) {
      targetHero.zone = PLAYER_ZONE_ORDER[curIdx - 1];
      traitNotes.push(`Knocked back → ${targetHero.zone}`);
    }
  }
  if (traits.includes('PULL_IN') && targetHero.hp > 0 && targetHero.zone !== 'FORWARD') {
    const curIdx = PLAYER_ZONE_ORDER.indexOf(targetHero.zone);
    if (curIdx < PLAYER_ZONE_ORDER.length - 1) {
      targetHero.zone = PLAYER_ZONE_ORDER[curIdx + 1];
      traitNotes.push(`Pulled → ${targetHero.zone}`);
    }
  }
  const canSnuffTorch =
    (enemy.family === 'UNDEAD' || enemy.family === 'WITCHCRAFT') &&
    (Boolean(enemy.isBoss) || Boolean(enemy.affix));
  const snuffedTorch = canSnuffTorch && (isFumble || rng() < 0.25);
  if (snuffedTorch) traitNotes.push('🕯️ Torch Snuffed!');

  return {
    ok: true,
    defenseSucceeded: false,
    event: {
      id: uid('evt', rng),
      timestamp: Date.now(),
      round,
      actorId: enemy.id,
      actorName: enemy.name,
      actorSide: 'ENEMY',
      targetId: targetHero.id,
      targetIds: affectedTargetIds.length > 1 ? affectedTargetIds : undefined,
      vfxKind: enemy.attackKind,
      d20Roll: d20,
      statBonus: defenseMod,
      targetNumber: defenseTn,
      isHit: true,
      effortRoll,
      effortDie: effDie,
      finalValue: dmg,
      snuffedTorch,
      summary: `⚔️ ${targetHero.name} FAILED DEFENSE (${total} vs TN ${defenseTn}) — ${enemy.name}'s ${enemy.attackKind === 'RANGED_SPELL' ? 'spell' : enemy.attackKind === 'BALLISTIC' ? 'shot' : 'strike'} hits for ${dmg} DMG!${traitNotes.length > 0 ? ` [${traitNotes.join(' • ')}]` : ''}`,
    },
  };
}

/**
 * Resolves the player's conscious SACRIFICE_ARMOR choice on a lethal blow (ICRPG Master Edition p. 44).
 */
export function resolveArmorSacrificeChoice(params: {
  hero: Hero;
  choice: 'SACRIFICE' | 'TAKE_HIT';
  incomingDamage: number;
  attackerName: string;
  round: number;
  rng?: RngFn;
}): CombatEvent {
  const { hero, choice, incomingDamage, attackerName, round, rng = defaultRng } = params;
  const equippedArmorLootIdx = hero.loot.findIndex(
    (i) => i.slot === 'ARMOR' || (i.acBonus ?? 0) > 0
  );
  const hasBaseIntactArmor = !hero.crackedArmor && hero.armorBonus > 0;

  if (choice === 'SACRIFICE' && (equippedArmorLootIdx >= 0 || hasBaseIntactArmor)) {
    if (equippedArmorLootIdx >= 0) {
      const candidate = hero.loot[equippedArmorLootIdx];
      if (candidate.reinforced && !hero.crackedArmor) {
        hero.crackedArmor = true;
        hero.hp = 1;
        return {
          id: uid('evt', rng),
          timestamp: Date.now(),
          round,
          actorId: hero.id,
          actorName: hero.name,
          actorSide: 'HERO',
          vfxKind: 'SUPPORT',
          isHit: true,
          summary: `🛡 ${hero.name} CRACKS Reinforced ${candidate.name} (-3 AC) to absorb ${attackerName}'s ${incomingDamage} DMG blow — SURVIVES AT 1 HP!`,
        };
      }
      const [sacrificed] = hero.loot.splice(equippedArmorLootIdx, 1);
      removeItemMaxHp(hero, sacrificed);
      hero.hp = 1;
      return {
        id: uid('evt', rng),
        timestamp: Date.now(),
        round,
        actorId: hero.id,
        actorName: hero.name,
        actorSide: 'HERO',
        vfxKind: 'SUPPORT',
        isHit: true,
        summary: `💥 ${hero.name} SACRIFICES ${sacrificed.name} (DESTROYED!) to deflect ${attackerName}'s lethal ${incomingDamage} DMG blow — SURVIVES AT 1 HP!`,
      };
    }
    hero.crackedArmor = true;
    hero.hp = 1;
    return {
      id: uid('evt', rng),
      timestamp: Date.now(),
      round,
      actorId: hero.id,
      actorName: hero.name,
      actorSide: 'HERO',
      vfxKind: 'SUPPORT',
      isHit: true,
      summary: `🛡 ${hero.name} CRACKS their armor (-3 AC) to survive ${attackerName}'s lethal blow at 1 HP!`,
    };
  }

  // Player chose TAKE_HIT (keep prized armor intact, drop to 0 HP & roll 1d4 Dying!)
  hero.hp = 0;
  hero.tauntingRounds = 0;
  hero.dyingTimer = rollDie(4, rng);
  hero.isUnconscious = true;
  return {
    id: uid('evt', rng),
    timestamp: Date.now(),
    round,
    actorId: hero.id,
    actorName: hero.name,
    actorSide: 'HERO',
    vfxKind: 'DYING',
    isHit: false,
    summary: `💀 ${hero.name} keeps their armor intact and takes ${attackerName}'s ${incomingDamage} DMG blow — DOWNED (Dying Timer: ${hero.dyingTimer}r)!`,
  };
}

/**
 * Tabletop Hero Coin Assist: Any living teammate holding a Hero Coin can slide it across the table
 * to immediately re-roll a friend's failed attack/spell roll!
 */
export function tossHeroCoinForAlly(params: {
  donorHero: Hero;
  targetHero: Hero;
  heroes: Hero[];
  enemies: Enemy[];
  roomTarget: number;
  round: number;
  rng?: RngFn;
}): { ok: true; event: CombatEvent } | { ok: false; reason: string } {
  const { donorHero, targetHero, heroes, enemies, roomTarget, round, rng = defaultRng } = params;
  if (donorHero.id === targetHero.id) {
    return { ok: false, reason: 'Use your own Hero Coin button directly.' };
  }
  if (donorHero.isDead || donorHero.hp <= 0 || donorHero.isUnconscious) {
    return { ok: false, reason: `${donorHero.name} is incapacitated and cannot toss a Hero Coin.` };
  }
  if ((donorHero.heroCoins ?? 0) <= 0) {
    return { ok: false, reason: `${donorHero.name} has no Hero Coin to toss.` };
  }
  if (!targetHero.lastAttempt || targetHero.lastAttempt.isHit || targetHero.lastAttempt.rerolled) {
    return { ok: false, reason: `${targetHero.name} does not have an eligible failed roll to rescue.` };
  }
  // Temporarily grant the donor's coin to targetHero and spend it on REROLL
  donorHero.heroCoins -= 1;
  const prevCoins = targetHero.heroCoins;
  targetHero.heroCoins = Math.min(MAX_HERO_COINS, targetHero.heroCoins + 1);
  const res = spendHeroCoin({
    hero: targetHero,
    mode: 'REROLL',
    heroes,
    enemies,
    roomTarget,
    round,
    rng,
  });
  if (!res.ok) {
    donorHero.heroCoins += 1;
    targetHero.heroCoins = prevCoins;
    return res;
  }
  res.event.summary = `🪙 ${donorHero.name} TOSSES A HERO COIN TO ${targetHero.name}! ${res.event.summary}`;
  return { ok: true, event: res.event };
}

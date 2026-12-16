import type { Ability, Enemy, Hero, HeroClassId } from './types.js';

export interface PartyDuoPerk {
  id:
    | 'duo_cinder_steel'
    | 'duo_bastion_dawn'
    | 'duo_hammer_feather'
    | 'duo_twilight_conduit'
    | 'duo_runed_volley'
    | 'duo_silvered_hunt';
  name: string;
  icon: string;
  classes: [HeroClassId, HeroClassId];
  summary: string;
  triggerHint: string;
}

export const PARTY_DUO_PERKS: readonly PartyDuoPerk[] = [
  {
    id: 'duo_cinder_steel',
    name: 'Cinder-Tempered Steel',
    icon: '🔥',
    classes: ['WARRIOR', 'MAGE'],
    summary: 'Warrior melee strikes vs Hexed, Oiled, or Frosted foes gain +2 Atk & +3 Fire DMG (and ignite Oil!).',
    triggerHint: 'Mage primes Hex/Oil/Frost → Warrior strikes',
  },
  {
    id: 'duo_bastion_dawn',
    name: 'Bastion of the Dawn',
    icon: '🛡️',
    classes: ['WARRIOR', 'CLERIC'],
    summary: 'While a Cleric stands conscious, Warrior melee strikes gain +2 Radiant DMG & +1 Temp AC on hit.',
    triggerHint: 'Warrior + Cleric standing together',
  },
  {
    id: 'duo_hammer_feather',
    name: 'Hammer & Feather',
    icon: '⚔️',
    classes: ['WARRIOR', 'RANGER'],
    summary: 'Warrior deals +3 DMG vs Hunted foes; Ranger gains +2 Atk vs Sundered foes.',
    triggerHint: 'Cross-prime Sundered & Hunted',
  },
  {
    id: 'duo_twilight_conduit',
    name: 'Twilight Conduit',
    icon: '✨',
    classes: ['MAGE', 'CLERIC'],
    summary: 'While both stand conscious, Mage Roll-to-Cast spells gain +2 to cast & Cleric Prayers deal +2 Radiant DMG.',
    triggerHint: 'Mage + Cleric standing together',
  },
  {
    id: 'duo_runed_volley',
    name: 'Runed Volley',
    icon: '🏹',
    classes: ['MAGE', 'RANGER'],
    summary: 'Ranger ballistic shots vs Hexed, Oiled, or Frosted foes gain +3 Arcane DMG & Crit on 19+.',
    triggerHint: 'Mage primes Hex/Oil/Frost → Ranger shoots',
  },
  {
    id: 'duo_silvered_hunt',
    name: 'Silvered Hunt',
    icon: '🌙',
    classes: ['CLERIC', 'RANGER'],
    summary: 'Cleric Prayers deal +3 Radiant DMG vs Hunted foes; Ranger deals +2 Silvered DMG vs Undead.',
    triggerHint: 'Ranger hunts or faces Undead with Cleric',
  },
] as const;

/**
 * Returns all Hades-style Party Duo Boons currently active for the party.
 * A Duo Boon activates automatically whenever at least one conscious Character
 * of each required class is present in the party.
 */
export function getActivePartyDuoPerks(heroes: Hero[]): PartyDuoPerk[] {
  const consciousClasses = new Set<HeroClassId>(
    heroes.filter((h) => !h.isDead && h.hp > 0).map((h) => h.classId)
  );
  return PARTY_DUO_PERKS.filter(
    (duo) => consciousClasses.has(duo.classes[0]) && consciousClasses.has(duo.classes[1])
  );
}

export interface DuoCombatModifiers {
  atkBonus: number;
  dmgBonus: number;
  critThresholdOverride?: number;
  tempAcOnHit: number;
  ignitesOil: boolean;
  tags: string[];
}

export function evaluateDuoPerkModifiers(
  hero: Hero,
  ability: Ability,
  target: Enemy,
  heroes: Hero[]
): DuoCombatModifiers {
  const active = getActivePartyDuoPerks(heroes);
  if (active.length === 0) {
    return { atkBonus: 0, dmgBonus: 0, tempAcOnHit: 0, ignitesOil: false, tags: [] };
  }
  const activeIds = new Set(active.map((d) => d.id));
  const out: DuoCombatModifiers = {
    atkBonus: 0,
    dmgBonus: 0,
    tempAcOnHit: 0,
    ignitesOil: false,
    tags: [],
  };

  const targetHasArcanePrimer =
    (target.hexedRounds ?? 0) > 0 || (target.oiledRounds ?? 0) > 0 || (target.frozenRounds ?? 0) > 0;

  // 1. Warrior + Mage: Cinder-Tempered Steel
  if (
    activeIds.has('duo_cinder_steel') &&
    hero.classId === 'WARRIOR' &&
    ability.kind === 'MELEE' &&
    targetHasArcanePrimer
  ) {
    out.atkBonus += 2;
    out.dmgBonus += 3;
    out.ignitesOil = true;
    out.tags.push('🔥 Duo: Cinder-Tempered Steel (+2 Atk, +3 Fire)');
  }

  // 2. Warrior + Cleric: Bastion of the Dawn
  if (
    activeIds.has('duo_bastion_dawn') &&
    hero.classId === 'WARRIOR' &&
    ability.kind === 'MELEE'
  ) {
    out.dmgBonus += 2;
    out.tempAcOnHit += 1;
    out.tags.push('🛡️ Duo: Bastion of the Dawn (+2 Radiant, +1 AC)');
  }

  // 3. Warrior + Ranger: Hammer & Feather
  if (activeIds.has('duo_hammer_feather')) {
    if (hero.classId === 'WARRIOR' && ability.kind === 'MELEE' && (target.huntedRounds ?? 0) > 0) {
      out.dmgBonus += 3;
      out.tags.push('⚔️ Duo: Hammer & Feather (+3 DMG vs Hunted)');
    } else if (hero.classId === 'RANGER' && ability.kind === 'BALLISTIC' && (target.sunderedRounds ?? 0) > 0) {
      out.atkBonus += 2;
      out.tags.push('⚔️ Duo: Hammer & Feather (+2 Atk vs Sundered)');
    }
  }

  // 4. Mage + Cleric: Twilight Conduit
  if (activeIds.has('duo_twilight_conduit')) {
    if (hero.classId === 'MAGE' && ability.kind === 'RANGED_SPELL') {
      out.atkBonus += 2;
      out.tags.push('✨ Duo: Twilight Conduit (+2 Cast)');
    } else if (hero.classId === 'CLERIC' && ability.kind === 'PRAYER') {
      out.dmgBonus += 2;
      out.tags.push('✨ Duo: Twilight Conduit (+2 Radiant)');
    }
  }

  // 5. Mage + Ranger: Runed Volley
  if (
    activeIds.has('duo_runed_volley') &&
    hero.classId === 'RANGER' &&
    ability.kind === 'BALLISTIC' &&
    targetHasArcanePrimer
  ) {
    out.dmgBonus += 3;
    out.critThresholdOverride = 19;
    out.tags.push('🏹 Duo: Runed Volley (+3 Arcane, Crit 19+)');
  }

  // 6. Cleric + Ranger: Silvered Hunt
  if (activeIds.has('duo_silvered_hunt')) {
    if (hero.classId === 'CLERIC' && ability.kind === 'PRAYER' && (target.huntedRounds ?? 0) > 0) {
      out.dmgBonus += 3;
      out.tags.push('🌙 Duo: Silvered Hunt (+3 Radiant vs Hunted)');
    } else if (hero.classId === 'RANGER' && ability.kind === 'BALLISTIC' && target.family === 'UNDEAD') {
      out.dmgBonus += 2;
      out.tags.push('🌙 Duo: Silvered Hunt (+2 Silvered vs Undead)');
    }
  }

  return out;
}

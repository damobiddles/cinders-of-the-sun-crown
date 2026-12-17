import type { Hero, ShopItem } from './types.js';
import { addPotionToHero, applyLootToHero } from './rules.js';
import { getHeroSlotUsage } from './spellbook.js';
import { ALL_UTILITY_RELIC_IDS, UTILITY_RELIC_CATALOG } from './utilityRelics.js';

export const PUB_RUMORS: string[] = [
  '“Watchtower Ashenfell lies northeast of Wick—Valkor’s dead still guard the Shattered Gate.”',
  '“Smugglers say the Sunken Vault of Mirehold hides an ancient Tide-Crown beneath the southern swamp.”',
  '“Miners fled Frostpeak Caverns in the north after waking the Crystal Wyrm.”',
  '“Only seasoned heroes (Lv 8+) survive the Caldera of the Ember Lord in the eastern volcano!”',
  '“In the western pines near (5,8), the Thorn-Mother guards relics of the Druid Path.”',
  '“Along the eastern lakeshore near (14,10), an undying knight tests seekers of the Paladin Path.”',
  '“Deep in the southern mire near (14,13), Marrow-Lord Vex hoards relics of the Necromancer Path.”',
  '“Up in the northern crags near (7,2), a fierce champion guards the Barbarian Path cairn.”',
  '“Out in the eastern badlands near (19,10), blue lightning crowns the Sorcerer Path spire.”',
  '“Near the western cliffs around (4,8), Mist-Hollow hides relics of the Shadowblade Path.”',
];

export const SHOP_ITEMS: ShopItem[] = [
  // POTIONS
  {
    id: 'shop_potion',
    name: 'Crimson Healing Draught',
    category: 'POTION',
    cost: 15,
    minLevel: 1,
    description: 'Stows in Backpack (+8 HP & Cleanse) — drink as a 1/turn Free Action in combat or anytime!',
    healAmount: 8,
  },
  {
    id: 'shop_sunflare_tonic',
    name: 'Sun-Flare Tonic',
    category: 'POTION',
    cost: 35,
    minLevel: 2,
    description: 'Stows in Backpack (+6 HP, Cleanse & +1 Hero Coin) — tactical prep for boss fights!',
    healAmount: 6,
  },
  {
    id: 'shop_supplies_pack',
    name: 'Torch & Ration Pack',
    category: 'POTION',
    cost: 20,
    minLevel: 1,
    description: 'Party Expedition Supplies (+4 Torches & Rations, max 8) — fuels Warm Camps & dark frontier marches!',
  },
  {
    id: 'shop_waystone_return',
    name: 'Waystone of Return',
    category: 'TRINKET',
    cost: 120,
    minLevel: 1,
    description: 'Party Escape Relic (max 3): Use on the Overland map to teleport instantly to the nearest settlement! Cannot be used in Combat or Dungeons.',
  },
  // TACTICAL UTILITY RELICS (2 charges/trip, Free Tactical Action 1/turn)
  ...ALL_UTILITY_RELIC_IDS.map((relicId): ShopItem => {
    const r = UTILITY_RELIC_CATALOG[relicId];
    return {
      id: `shop_relic_${relicId}`,
      name: `${r.icon} ${r.name} (Utility Relic)`,
      category: 'TRINKET',
      cost: r.cost,
      minLevel: 1,
      description: r.description,
      utilityRelicId: relicId,
    };
  }),
  // MERCHANT WEAPONS & ARMOR
  {
    id: 'shop_steel_blade',
    name: 'Tempered Steel Blade',
    category: 'WEAPON',
    cost: 40,
    minLevel: 1,
    description: '+2 Melee Attack & +2 Effort.',
    loot: {
      id: 'shop_steel_blade',
      name: 'Tempered Steel Blade',
      slot: 'WEAPON',
      rarity: 'GREEN',
      description: '+2 Melee Attack & +2 Effort',
      lore: 'Standard Dawnwatch officer steel, freshly honed.',
      meleeAttackBonus: 2,
      effortBonus: 2,
    },
  },
  {
    id: 'shop_oak_longbow',
    name: 'Heartwood Recurve Bow',
    category: 'WEAPON',
    cost: 45,
    minLevel: 1,
    description: '+2 Ballistic Attack & +2 Effort.',
    loot: {
      id: 'shop_oak_longbow',
      name: 'Heartwood Recurve Bow',
      slot: 'WEAPON',
      rarity: 'GREEN',
      description: '+2 Ballistic Attack & +2 Effort',
      ballisticAttackBonus: 2,
      effortBonus: 2,
    },
  },
  {
    id: 'shop_tower_shield',
    name: 'Dawnwatch Tower Shield',
    category: 'ARMOR',
    cost: 55,
    minLevel: 2,
    description: '+2 Armour Class & +1 CON.',
    loot: {
      id: 'shop_tower_shield',
      name: 'Dawnwatch Tower Shield',
      slot: 'ARMOR',
      rarity: 'BLUE',
      description: '+2 AC & +1 CON',
      acBonus: 2,
      statBonus: { CON: 1 },
    },
  },
  {
    id: 'shop_mithril_mail',
    name: 'Silver-Weave Hauberk',
    category: 'ARMOR',
    cost: 120,
    minLevel: 4,
    description: '+3 Armour Class & +10 Max HP (Tier 2+).',
    loot: {
      id: 'shop_mithril_mail',
      name: 'Silver-Weave Hauberk',
      slot: 'ARMOR',
      rarity: 'PURPLE',
      description: '+3 AC & +10 Max HP',
      acBonus: 3,
      maxHpBonus: 10,
    },
  },
  {
    id: 'shop_dragonslayer',
    name: 'Ashbane Greatsword',
    category: 'WEAPON',
    cost: 180,
    minLevel: 6,
    description: '+3 Melee/Ballistic Attack & +4 Effort (Tier 3+).',
    loot: {
      id: 'shop_dragonslayer',
      name: 'Ashbane Greatsword',
      slot: 'WEAPON',
      rarity: 'PURPLE',
      description: '+3 Attack & +4 Effort',
      lore: 'Quenched in Caldera ash during the First Siege.',
      meleeAttackBonus: 3,
      ballisticAttackBonus: 3,
      effortBonus: 4,
    },
  },
  // HEDGE WIZARD SPELLS (MAGE)
  {
    id: 'spell_chain_lightning',
    name: 'Spell: Chain Lightning',
    category: 'SPELL',
    cost: 55,
    minLevel: 1,
    classRestriction: 'MAGE',
    description: 'Teaches Mage: Ranged spell hitting up to 2 foes in a lane (d10+3 Effort, 1t CD).',
    ability: {
      id: 'chain_lightning',
      name: 'Chain Lightning',
      kind: 'RANGED_SPELL',
      stat: 'INT',
      effortDie: 10,
      targetScope: 'ENEMY_LANE',
      difficultyOffset: 0,
      bonusDamage: 3,
      cooldownMax: 1,
      cooldownRemaining: 0,
      description: 'Arcing lightning hitting up to 2 foes in chosen lane (d10+3 Effort).',
    },
  },
  {
    id: 'spell_arcane_ward',
    name: 'Spell: Arcane Ward',
    category: 'SPELL',
    cost: 45,
    minLevel: 1,
    classRestriction: 'MAGE',
    description: 'Teaches Mage: Conjure a shimmering barrier (+4 AC until next turn).',
    ability: {
      id: 'arcane_ward',
      name: 'Arcane Ward',
      kind: 'SUPPORT',
      stat: 'INT',
      effortDie: 4,
      targetScope: 'SELF',
      difficultyOffset: 0,
      tempAcSelf: 4,
      cooldownMax: 1,
      cooldownRemaining: 0,
      description: 'Gain +4 AC until your next turn.',
    },
  },
  {
    id: 'spell_meteor_shard',
    name: 'Spell: Meteor Shard',
    category: 'SPELL',
    cost: 130,
    minLevel: 4,
    classRestriction: 'MAGE',
    description: 'Teaches Mage: Ultimate d12 single-target ranged spell (+4 bonus damage, 2t CD).',
    ability: {
      id: 'meteor_shard',
      name: 'Meteor Shard',
      kind: 'RANGED_SPELL',
      stat: 'INT',
      effortDie: 12,
      targetScope: 'ENEMY',
      difficultyOffset: 0,
      bonusDamage: 4,
      cooldownMax: 2,
      cooldownRemaining: 0,
      description: 'Call down a blazing shard (d12+4 Ultimate Magic Effort).',
      lore: 'Echoes the sky-fire that cracked the Sun-Crown.',
    },
  },
  {
    id: 'trinket_archmage_ring',
    name: 'Signet of the Hedge Sage',
    category: 'TRINKET',
    cost: 85,
    minLevel: 2,
    description: '+2 Spell/Prayer Attack & +2 INT.',
    loot: {
      id: 'trinket_archmage_ring',
      name: 'Signet of the Hedge Sage',
      slot: 'TRINKET',
      rarity: 'BLUE',
      description: '+2 Spell/Prayer Attack & +2 INT',
      magicAttackBonus: 2,
      statBonus: { INT: 2 },
    },
  },
  // TEMPLE PRAYERS (CLERIC)
  {
    id: 'prayer_judgment_bolt',
    name: 'Prayer: Judgment Bolt',
    category: 'PRAYER',
    cost: 55,
    minLevel: 1,
    classRestriction: 'CLERIC',
    description: 'Teaches Cleric: Seering divine prayer (d10+3 Effort, usable from Ranged).',
    ability: {
      id: 'judgment_bolt',
      name: 'Judgment Bolt',
      kind: 'PRAYER',
      stat: 'WIS',
      effortDie: 10,
      targetScope: 'ENEMY',
      difficultyOffset: 0,
      bonusDamage: 3,
      cooldownMax: 1,
      cooldownRemaining: 0,
      description: 'Divine bolt (d10+3 Magic Effort). Usable from Ranged.',
    },
  },
  {
    id: 'prayer_aegis_blessing',
    name: 'Prayer: Aegis Blessing',
    category: 'PRAYER',
    cost: 45,
    minLevel: 1,
    classRestriction: 'CLERIC',
    description: 'Teaches Cleric: Gain +4 AC until your next turn.',
    ability: {
      id: 'aegis_blessing',
      name: 'Aegis Blessing',
      kind: 'SUPPORT',
      stat: 'WIS',
      effortDie: 4,
      targetScope: 'SELF',
      difficultyOffset: 0,
      tempAcSelf: 4,
      cooldownMax: 1,
      cooldownRemaining: 0,
      description: 'Holy ward granting +4 AC until next turn.',
    },
  },
  {
    id: 'prayer_solar_flare',
    name: 'Prayer: Solar Flare',
    category: 'PRAYER',
    cost: 120,
    minLevel: 4,
    classRestriction: 'CLERIC',
    description: 'Teaches Cleric: Radiant lane-wide prayer hitting up to 2 foes (d10+3 Effort).',
    ability: {
      id: 'solar_flare',
      name: 'Solar Flare',
      kind: 'PRAYER',
      stat: 'WIS',
      effortDie: 10,
      targetScope: 'ENEMY_LANE',
      difficultyOffset: 0,
      bonusDamage: 3,
      cooldownMax: 2,
      cooldownRemaining: 0,
      description: 'Holy sunburst hitting up to 2 foes in chosen lane (d10+3 Effort).',
    },
  },
];

export function buyShopItemForHero(
  hero: Hero,
  itemId: string,
  partyGold: number
): { ok: true; newGold: number; summary: string } | { ok: false; reason: string } {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) return { ok: false, reason: 'Item not found.' };
  if (partyGold < item.cost) return { ok: false, reason: `Need ${item.cost}g (have ${partyGold}g).` };
  if (hero.level < item.minLevel) {
    return { ok: false, reason: `Requires Level ${item.minLevel}.` };
  }
  if (item.classRestriction && hero.classId !== item.classRestriction) {
    return { ok: false, reason: `Only ${item.classRestriction} can learn ${item.name}.` };
  }

  if (item.utilityRelicId) {
    const def = UTILITY_RELIC_CATALOG[item.utilityRelicId];
    if (!hero.ownedRelics) hero.ownedRelics = [];
    if (hero.ownedRelics.includes(item.utilityRelicId)) {
      return { ok: false, reason: `${hero.name} already owns ${def.name}.` };
    }
    hero.ownedRelics.push(item.utilityRelicId);
    hero.utilityRelic = { id: item.utilityRelicId, charges: def.maxCharges, maxCharges: def.maxCharges };
    return {
      ok: true,
      newGold: partyGold - item.cost,
      summary: `${hero.name} bought & equipped ${def.icon} ${def.name} (${def.maxCharges}/${def.maxCharges} charges)!`,
    };
  }

  if (item.ability) {
    if (hero.abilities.some((a) => a.id === item.ability!.id)) {
      return { ok: false, reason: `${hero.name} already knows ${item.ability.name}.` };
    }
    hero.abilities.push({ ...item.ability });
    return {
      ok: true,
      newGold: partyGold - item.cost,
      summary: `${hero.name} learned ${item.ability.name}!`,
    };
  }

  if (item.loot) {
    const slots = getHeroSlotUsage(hero);
    const canEquipDirectly =
      slots.equippedUsed < slots.equippedMax &&
      hero.loot.filter((i) => i.slot === item.loot!.slot).length < (item.loot.slot === 'TRINKET' ? 2 : 1);
    if (!canEquipDirectly && slots.carriedUsed >= slots.carriedMax) {
      return {
        ok: false,
        reason: `${hero.name}'s Carried pack is full (${slots.carriedUsed}/${slots.carriedMax}). Sell or salvage an item first!`,
      };
    }
    const placement = applyLootToHero(hero, { ...item.loot }, item.loot.slot === 'WEAPON');
    return {
      ok: true,
      newGold: partyGold - item.cost,
      summary: `${hero.name} bought ${item.loot.name} (${placement === 'EQUIPPED' ? 'Equipped!' : 'Placed in Backpack'})!`,
    };
  }

  if (item.healAmount) {
    const stored = addPotionToHero(hero, {
      name: item.name,
      healAmount: item.healAmount,
      cleansesAilments: true,
      grantsHeroCoin: item.id === 'shop_sunflare_tonic',
      description: item.description,
    });
    if (!stored.ok) return stored;
    return {
      ok: true,
      newGold: partyGold - item.cost,
      summary: `${hero.name} stowed ${item.name} in Backpack (${hero.potions?.length ?? 1}/5) — drink in combat or anytime!`,
    };
  }

  return { ok: false, reason: 'Invalid shop item.' };
}

export function getSellValue(itemId: string): number {
  const match = SHOP_ITEMS.find((i) => i.id === itemId);
  return Math.max(10, Math.floor((match?.cost ?? 40) * 0.5));
}

export function sellBackpackItem(
  hero: Hero,
  backpackIndex: number,
  partyGold: number
): { ok: true; newGold: number; summary: string } | { ok: false; reason: string } {
  if (!hero.backpack || backpackIndex < 0 || backpackIndex >= hero.backpack.length) {
    return { ok: false, reason: 'Item not found in backpack.' };
  }
  const [item] = hero.backpack.splice(backpackIndex, 1);
  const value = getSellValue(item.id);
  return {
    ok: true,
    newGold: partyGold + value,
    summary: `Sold ${item.name} from ${hero.name}'s backpack for +${value}g.`,
  };
}

import type {
  BleakmoorNpcId,
  BleakmoorState,
  BleakmoorStoryStage,
  Enemy,
  Hero,
  LootCard,
} from './types.js';
import { createEnemyFromBestiary } from './bestiary.js';
import { scaleEncounterForParty } from './scaling.js';
import { defaultRng, type RngFn } from './rules.js';

export interface BleakmoorNpcShopOffer {
  id: string;
  name: string;
  cost: number;
  kind: 'LOOT' | 'TONIC';
  description: string;
  loot?: LootCard;
}

export interface BleakmoorNpcDefinition {
  id: BleakmoorNpcId;
  name: string;
  title: string;
  locationName: string;
  portraitKey: string;
  accentColor: string;
  dialogueByStage: Record<BleakmoorStoryStage, string>;
  shopOffers: BleakmoorNpcShopOffer[];
}

export const WITCH_HUNTER_ITEM_IDS = new Set([
  'bleakmoor_salt_iron_pouch',
  'bleakmoor_rowan_staff',
  'bleakmoor_silver_chain',
  'bleakmoor_ward_signet',
]);

export const WARD_MASTER_SIGNET: LootCard = {
  id: 'bleakmoor_ward_signet',
  name: "Ward-Master's Iron Signet",
  slot: 'TRINKET',
  rarity: 'GOLD',
  description: '+2 AC, +2 WIS, +2 Effort, and +2 Lifesteal on hit. Proof you bound Mother Griselda in iron.',
  lore: 'Stamped with the thirteen-ring seal of Bleakmoor; witches cannot bear to look upon it.',
  acBonus: 2,
  statBonus: { WIS: 2 },
  effortBonus: 2,
  lifestealOnHit: 2,
};

export const BLEAKMOOR_NPCS: Record<BleakmoorNpcId, BleakmoorNpcDefinition> = {
  alden_grime: {
    id: 'alden_grime',
    name: 'Master Alden Grime',
    title: 'The Bleakmoor Ward-Master',
    locationName: 'Rowan-Hedge Cottage',
    portraitKey: 'npc-alden-grime',
    accentColor: '#d4a84b',
    dialogueByStage: {
      0: 'Keep your boots inside the rowan hedge, traveller. Last midnight the thirteenth iron-bound pit in my orchard cracked right down the flagstone. Mother Griselda is loose on the fells — take salt and iron before you step east to the Cracked Witch-Pit.',
      1: 'The Cracked Witch-Pit lies east across the heather. A Stone-Ripper Boggart and a Blood-Jar Witch have claimed the broken lid. Put them down before the coven finishes digging up her bones.',
      2: 'Good steel, well swung. Morwenna Blackshoe waits by the Malkin Standing Stones to the east — she walks too close to the dark for my liking, but she knows where the coven hid their Blood-Altar.',
      3: 'The Blood-Altar is shattered, and Griselda has fled north into the Pendle Witch-Well. Bring Salt, Rowan, or my Silver Binding Chain — iron weakens her foul wards before the first blow falls.',
      4: 'Thirteen iron bars sealed over the well once more. The Bleakmoor owes you a quiet winter, friends. Keep the Ward-Master’s Signet — you’ve earned the right to walk the fells unharmed.',
    },
    shopOffers: [
      {
        id: 'offer_salt_iron',
        name: 'Salt & Iron Pouch',
        cost: 28,
        kind: 'LOOT',
        description: 'Trinket: +1 AC, +2 Effort, and weakens Mother Griselda in the Pendle Witch-Well.',
        loot: {
          id: 'bleakmoor_salt_iron_pouch',
          name: 'Salt & Iron Pouch',
          slot: 'TRINKET',
          rarity: 'BLUE',
          description: '+1 AC, +2 Effort. Weakens Mother Griselda when worn into the Pendle Witch-Well.',
          lore: 'Coarse rock-salt and cold-forged nails — the first lesson of every Ward-Master.',
          acBonus: 1,
          effortBonus: 2,
        },
      },
      {
        id: 'offer_rowan_staff',
        name: 'Rowan-Wood Ward Staff',
        cost: 48,
        kind: 'LOOT',
        description: 'Weapon: +2 INT, +2 WIS, +2 Effort. Weakens Mother Griselda in the Witch-Well.',
        loot: {
          id: 'bleakmoor_rowan_staff',
          name: 'Rowan-Wood Ward Staff',
          slot: 'WEAPON',
          rarity: 'PURPLE',
          description: '+2 INT, +2 WIS, +2 Effort. Grants Rowan Ward Bolt (d8 Ranged Spell). Witches recoil from living rowan.',
          lore: 'Cut at dusk from Alden Grime’s own warded hedge.',
          statBonus: { INT: 2, WIS: 2 },
          effortBonus: 2,
          grantedAbility: {
            id: 'bleakmoor_rowan_bolt',
            name: 'Rowan Ward Bolt',
            description: 'Hurl a searing bolt of warded rowan-fire at any foe (1d8+WIS/INT).',
            kind: 'RANGED_SPELL',
            stat: 'WIS',
            effortDie: 8,
            difficultyOffset: 0,
            bonusDamage: 1,
            cooldownMax: 1,
            cooldownRemaining: 0,
            targetScope: 'ENEMY',
          },
        },
      },
      {
        id: 'offer_silver_chain',
        name: 'Silver Binding Chain',
        cost: 55,
        kind: 'LOOT',
        description: 'Weapon: +2 STR, +2 Effort, Crit on 19–20. Weakens Mother Griselda in the Witch-Well.',
        loot: {
          id: 'bleakmoor_silver_chain',
          name: 'Silver Binding Chain',
          slot: 'WEAPON',
          rarity: 'PURPLE',
          description: '+2 STR, +2 Effort, Crits on 19–20. Grants Silver Chain Snare (d8 Melee).',
          lore: 'Heavy links of blessed silver that burn dark flesh on contact.',
          statBonus: { STR: 2 },
          effortBonus: 2,
          critThreshold: 19,
          grantedAbility: {
            id: 'bleakmoor_silver_snare',
            name: 'Silver Chain Snare',
            description: 'Lash a foe with blessed silver links (1d8+2 STR Melee).',
            kind: 'MELEE',
            stat: 'STR',
            effortDie: 8,
            difficultyOffset: 0,
            bonusDamage: 2,
            cooldownMax: 1,
            cooldownRemaining: 0,
            targetScope: 'ENEMY',
          },
        },
      },
    ],
  },
  morwenna_blackshoe: {
    id: 'morwenna_blackshoe',
    name: 'Morwenna Blackshoe',
    title: 'Half-Witch of the Standing Stones',
    locationName: 'Malkin Standing Stones',
    portraitKey: 'npc-morwenna',
    accentColor: '#a78bfa',
    dialogueByStage: {
      0: 'Don’t stare at my pointed shoes, southern folk. Old Grime thinks every girl born on the moor serves the dark — yet I’m the one warning you. Speak to Alden first, or let me mark the hidden witch-sites on your parchment.',
      1: 'I heard the thirteenth pit crack from three hills away. The boggart at the Cracked Pit is only a watchdog — clear it, then come back to me and I’ll show you where the Malkin coven keeps its Blood-Altar.',
      2: 'Listen closely: east of these stones sits the Malkin Blood-Altar. The Shear-Sister guards it with twin iron shears, and two Malkin Crones weave binding-knots behind her. Shatter that altar and Griselda loses half her strength.',
      3: 'You broke the altar! Griselda’s shrieks rattled every gravestone on the fell. She’s holed up north in the Pendle Witch-Well. Take a Dark-Sight Tonic before you go down — you’ll need every drop of luck.',
      4: 'Even the wind over Malkin Stones feels lighter now. Maybe the old man was wrong about me — and maybe the fells will remember your names long after the heather turns grey.',
    },
    shopOffers: [
      {
        id: 'offer_dark_sight_tonic',
        name: 'Dark-Sight Tonic',
        cost: 30,
        kind: 'TONIC',
        description: 'Restores full HP, cleanses all ailments, and grants +1 Hero Coin to the chosen hero.',
      },
      {
        id: 'offer_bone_charm',
        name: 'Morwenna’s Moon-Glass Charm',
        cost: 42,
        kind: 'LOOT',
        description: 'Trinket: +2 DEX, +1 AC, +1 Lifesteal on hit.',
        loot: {
          id: 'bleakmoor_moon_charm',
          name: "Morwenna's Moon-Glass Charm",
          slot: 'TRINKET',
          rarity: 'PURPLE',
          description: '+2 DEX, +1 AC, +1 Lifesteal on hit. Glows pale blue when witches draw near.',
          lore: 'A sliver of moon-chilled bog glass hung on braided horsehair.',
          acBonus: 1,
          statBonus: { DEX: 2 },
          lifestealOnHit: 1,
        },
      },
    ],
  },
};

export function buildInitialBleakmoorState(): BleakmoorState {
  return {
    storyStage: 0,
    metAlden: false,
    metMorwenna: false,
    pitCleared: false,
    altarCleared: false,
    griseldaBound: false,
    activeNpcId: null,
    npcHexes: {
      alden_grime: '6,2',
      morwenna_blackshoe: '12,2',
    },
    siteHexes: {
      crackedPit: '10,1',
      bloodAltar: '15,2',
      witchWell: '13,0',
    },
    pendingBleakmoorSite: null,
  };
}

export function partyHasWitchHunterGear(heroes: Hero[]): boolean {
  return heroes.some((h) =>
    [...h.loot, ...h.backpack].some((item) => WITCH_HUNTER_ITEM_IDS.has(item.id))
  );
}

export function buildCrackedPitEncounter(
  partyLevel: number,
  partySize: number,
  gearScore = 0,
  rng: RngFn = defaultRng
): { title: string; targetNumber: number; enemies: Enemy[] } {
  const raw: Enemy[] = [
    createEnemyFromBestiary('stone_ripper_boggart', rng),
    createEnemyFromBestiary('blood_jar_witch', rng),
  ];
  if (partySize >= 3) {
    raw.push(createEnemyFromBestiary('stone_ripper_boggart', rng));
  }
  const scaled = scaleEncounterForParty(raw, 12, Math.max(2, partyLevel), partySize, gearScore);
  return {
    title: 'Act I: The Cracked Witch-Pit',
    targetNumber: scaled.targetNumber,
    enemies: scaled.enemies,
  };
}

export function buildBloodAltarEncounter(
  partyLevel: number,
  partySize: number,
  gearScore = 0,
  rng: RngFn = defaultRng
): { title: string; targetNumber: number; enemies: Enemy[] } {
  const raw: Enemy[] = [
    createEnemyFromBestiary('shear_sister', rng),
    createEnemyFromBestiary('malkin_crone', rng),
  ];
  if (partySize >= 3) {
    raw.push(createEnemyFromBestiary('malkin_crone', rng));
  }
  const scaled = scaleEncounterForParty(raw, 13, Math.max(3, partyLevel), partySize, gearScore);
  return {
    title: 'Act II: The Malkin Blood-Altar',
    targetNumber: scaled.targetNumber,
    enemies: scaled.enemies,
  };
}

export function buildWitchWellBossEncounter(
  partyLevel: number,
  partySize: number,
  gearScore = 0,
  saltWeakened = false,
  rng: RngFn = defaultRng
): { title: string; targetNumber: number; enemies: Enemy[] } {
  const boss = createEnemyFromBestiary('mother_griselda', rng, {
    isBoss: true,
    maxHp: saltWeakened ? 22 : 28,
    hp: saltWeakened ? 22 : 28,
  });
  const raw: Enemy[] = [
    boss,
    createEnemyFromBestiary('blood_jar_witch', rng),
    createEnemyFromBestiary('stone_ripper_boggart', rng),
  ];
  const scaled = scaleEncounterForParty(raw, saltWeakened ? 13 : 14, Math.max(4, partyLevel), partySize, gearScore);
  return {
    title: saltWeakened
      ? 'Act III: Pendle Witch-Well (Salt-Weakened!)'
      : 'Act III: The Pendle Witch-Well',
    targetNumber: scaled.targetNumber,
    enemies: scaled.enemies,
  };
}

import type {
  CombatEvent,
  GhostQuestState,
  Hero,
  HexTile,
  OverlandState,
} from './types.js';
import { applyLootToHero, defaultRng, rollDie, uid, type RngFn } from './rules.js';

export interface GhostPatron {
  id: string;
  name: string;
  title: string;
  bio: string;
  voiceClips: string[];
  quotes: string[];
}

export const BLUE_FEATHER_GHOSTS: GhostPatron[] = [
  {
    id: 'stefan',
    name: 'Stefan Strongblade',
    title: 'Spectral Human Warrior',
    bio: 'Died holding a breached gate with half a broadsword. Still polishes an invisible shield.',
    voiceClips: ['/assets/audio/voices/voice-sean-1.mp3', '/assets/audio/voices/voice-sean-2.mp3'],
    quotes: [
      '“Hold the Defensive line, and your mages will live to cast another round!”',
      '“A true warrior never lets a goblin slip past to the Ranged lane.”',
    ],
  },
  {
    id: 'banjo',
    name: 'Banjo Bobbynocker',
    title: 'Eccentric Necromancer Ghost',
    bio: 'Raised three skeletons to play cards with him—and accidentally raised himself.',
    voiceClips: ['/assets/audio/voices/voice-dwight.mp3'],
    quotes: [
      '“I’m not dead, I’m just... energetically tax-exempt!”',
      '“If you find any swamp-bones out there, tell them Banjo says hello.”',
    ],
  },
  {
    id: 'mellion',
    name: 'Mellion',
    title: 'Elven Druid Spirit',
    bio: 'Once tended the ancient western pines; her cloak still smells of rain and pine needles.',
    voiceClips: ['/assets/audio/voices/voice-diana-1.mp3', '/assets/audio/voices/voice-diana-2.mp3'],
    quotes: [
      '“The forests remember every footstep. Tread kindly beneath the boughs.”',
      '“Moon-herbs bloom only where the ancient oaks still stand.”',
    ],
  },
  {
    id: 'liblo',
    name: 'Liblo',
    title: 'The Lying Halfling',
    bio: 'Claims he single-handedly slew three dragons before breakfast. Definitely cheats at dice.',
    voiceClips: ['/assets/audio/voices/voice-jeremy.mp3'],
    quotes: [
      '“Wait, wait—that tie doesn’t count! My sleeve brushed the table!”',
      '“I left a totally real chest of platinum in Briarwood. Honest!”',
    ],
  },
  {
    id: 'stink',
    name: 'Stink Tabooga',
    title: 'Bog-Alchemist Apparition',
    bio: 'Brews spectral toadstool tonic that smells terrible and somehow heals bruised ribs.',
    voiceClips: ['/assets/audio/voices/voice-benjamin.mp3'],
    quotes: [
      '“Don’t mind the fumes—that means the potion is working!”',
      '“Swamp water’s good for the complexion. Well, mostly.”',
    ],
  },
  {
    id: 'kagool',
    name: 'Kagool',
    title: 'Mountain Berserker Ghost',
    bio: 'Laughs loudest in the Forward zone. Refuses to wear armor even in the afterlife.',
    voiceClips: ['/assets/audio/voices/voice-sean-2.mp3'],
    quotes: [
      '“Forward zone or nothing! +2 Damage is worth every bruise!”',
      '“Bring me a trophy from the northern peaks and we’ll drink till dawn!”',
    ],
  },
  {
    id: 'seraphina',
    name: 'Lady Seraphina',
    title: 'Phantom Tavern Bard',
    bio: 'Strums an ethereal lute in the corner booth, singing of forgotten dungeon delves.',
    voiceClips: ['/assets/audio/voices/voice-marie-1.mp3', '/assets/audio/voices/voice-marie-2.mp3'],
    quotes: [
      '“Every Nat 20 deserves a ballad—and a round on the house!”',
      '“Care for a friendly roll of the bones, travelers?”',
    ],
  },
  {
    id: 'greta',
    name: 'Old Greta',
    title: 'Spectral Innkeeper',
    bio: 'Has wiped down The Crooked Raven’s bar for two hundred years without missing a shift.',
    voiceClips: [
      '/assets/audio/voices/voice-helen-1.mp3',
      '/assets/audio/voices/voice-helen-2.mp3',
      '/assets/audio/voices/voice-mia.mp3',
    ],
    quotes: [
      '“Welcome to The Crooked Raven! Mind the ghosts—they tip better than the living.”',
      '“Hot stew’s 10 gold, and yes, the ale is still cold.”',
    ],
  },
];

export function buildInitialGhostQuests(): GhostQuestState[] {
  return [
    {
      id: 'q_stefan',
      ghostId: 'stefan',
      title: "Stefan's Honor Debt",
      description: 'Clear Watchtower Ashenfell to lay Stefan’s fallen garrison to rest.',
      kind: 'DUNGEON_CLEAR',
      targetKey: 'ashenfell',
      progress: 0,
      goal: 1,
      rewardGold: 80,
      rewardXp: 120,
      rewardLoot: {
        id: 'loot_stefan_buckler',
        name: "Strongblade's Spectral Buckler",
        slot: 'ARMOR',
        rarity: 'BLUE',
        description: '+2 Armour Class & +1 STR',
        lore: 'Held the shattered gate until Stefan’s final breath.',
        acBonus: 2,
        statBonus: { STR: 1 },
      },
      status: 'AVAILABLE',
    },
    {
      id: 'q_banjo',
      ghostId: 'banjo',
      title: "Banjo's Missing Grimoire",
      description: 'Explore 2 Swamp hexes to recover Banjo’s soggy spell-notes.',
      kind: 'TERRAIN_VISIT',
      targetKey: 'SWAMP',
      progress: 0,
      goal: 2,
      rewardGold: 75,
      rewardXp: 100,
      rewardLoot: {
        id: 'loot_banjo_focus',
        name: "Bobbynocker's Soul-Focus",
        slot: 'TRINKET',
        rarity: 'BLUE',
        description: '+2 Spell/Prayer Attack & +2 Effort',
        lore: 'Hums faintly with Banjo’s botched immortality charm.',
        magicAttackBonus: 2,
        effortBonus: 2,
      },
      status: 'AVAILABLE',
    },
    {
      id: 'q_mellion',
      ghostId: 'mellion',
      title: "Mellion's Moon-Herb",
      description: 'Explore 2 Forest hexes to gather silver moon-herbs.',
      kind: 'TERRAIN_VISIT',
      targetKey: 'FOREST',
      progress: 0,
      goal: 2,
      rewardGold: 65,
      rewardXp: 90,
      rewardLoot: {
        id: 'loot_mellion_wreath',
        name: "Druid's Living Wreath",
        slot: 'TRINKET',
        rarity: 'BLUE',
        description: '+5 Max HP & +2 Healing Prayer',
        lore: 'Woven from Briarwood’s oldest moon-blossoms.',
        maxHpBonus: 5,
        healBonus: 2,
      },
      status: 'AVAILABLE',
    },
    {
      id: 'q_liblo',
      ghostId: 'liblo',
      title: "Liblo's 'Totally Real' Stash",
      description: 'Visit Briarwood Hamlet to check on Liblo’s hidden pouch.',
      kind: 'SETTLEMENT_VISIT',
      targetKey: 'briarwood',
      progress: 0,
      goal: 1,
      rewardGold: 60,
      rewardXp: 80,
      rewardLoot: {
        id: 'loot_liblo_die',
        name: "Liblo's Loaded Die",
        slot: 'TRINKET',
        rarity: 'BLUE',
        description: '+2 Ballistic Attack & +1 DEX',
        lore: 'Slightly weighted—never ask where Liblo found it.',
        ballisticAttackBonus: 2,
        statBonus: { DEX: 1 },
      },
      status: 'AVAILABLE',
    },
    {
      id: 'q_kagool',
      ghostId: 'kagool',
      title: "Kagool's Crag-Trophy",
      description: 'Explore 2 Mountain hexes to claim a crag-beast horn for Kagool.',
      kind: 'TERRAIN_VISIT',
      targetKey: 'MOUNTAIN',
      progress: 0,
      goal: 2,
      rewardGold: 85,
      rewardXp: 110,
      rewardLoot: {
        id: 'loot_kagool_cleaver',
        name: "Kagool's Spectral Cleaver",
        slot: 'WEAPON',
        rarity: 'BLUE',
        description: '+2 Melee Attack & +2 Effort',
        lore: 'Notched against Frostpeak’s crystal trolls.',
        meleeAttackBonus: 2,
        effortBonus: 2,
      },
      status: 'AVAILABLE',
    },
  ];
}

export function advanceQuestsOnHexMove(overland: OverlandState, hex: HexTile): string[] {
  const completedMessages: string[] = [];
  for (const q of overland.quests ?? []) {
    if (q.status !== 'ACTIVE') continue;
    if (q.kind === 'TERRAIN_VISIT' && hex.terrain === q.targetKey) {
      q.progress = Math.min(q.goal, q.progress + 1);
    } else if (q.kind === 'SETTLEMENT_VISIT' && hex.settlementId === q.targetKey) {
      q.progress = q.goal;
    }
    if (q.progress >= q.goal) {
      q.status = 'READY';
      completedMessages.push(`Quest Ready: "${q.title}" — return to The Crooked Raven!`);
    }
  }
  return completedMessages;
}

export function advanceQuestsOnDungeonClear(
  overland: OverlandState,
  dungeonId: string
): string[] {
  const completedMessages: string[] = [];
  for (const q of overland.quests ?? []) {
    if (q.status !== 'ACTIVE') continue;
    if (q.kind === 'DUNGEON_CLEAR' && q.targetKey === dungeonId) {
      q.progress = q.goal;
      q.status = 'READY';
      completedMessages.push(`Quest Ready: "${q.title}" — return to The Crooked Raven!`);
    }
  }
  return completedMessages;
}

export function playGhostDiceGame(params: {
  ghostId: string;
  hero: Hero;
  wager: number;
  partyGold: number;
  rng?: RngFn;
}):
  | { ok: true; newGold: number; won: boolean; event: CombatEvent }
  | { ok: false; reason: string } {
  const { ghostId, hero, wager, partyGold } = params;
  const rng = params.rng ?? defaultRng;

  if (wager !== 10 && wager !== 25) {
    return { ok: false, reason: 'Wager must be 10g or 25g.' };
  }
  if (partyGold < wager) {
    return { ok: false, reason: `Need ${wager}g to wager (have ${partyGold}g).` };
  }

  const ghost = BLUE_FEATHER_GHOSTS.find((g) => g.id === ghostId) ?? BLUE_FEATHER_GHOSTS[0];
  const p1 = rollDie(6, rng);
  const p2 = rollDie(6, rng);
  const playerTotal = p1 + p2;

  let g1 = rollDie(6, rng);
  let g2 = rollDie(6, rng);
  let ghostTotal = g1 + g2;
  let libloCheated = false;

  if (ghost.id === 'liblo' && ghostTotal === playerTotal) {
    libloCheated = true;
    g1 = rollDie(6, rng);
    g2 = rollDie(6, rng);
    ghostTotal = g1 + g2;
  }

  const won = playerTotal > ghostTotal;
  const tied = playerTotal === ghostTotal;
  let newGold = partyGold;
  let bonusCoin = false;

  if (won) {
    newGold += wager;
    if (playerTotal === 12 && hero.heroCoins < 3) {
      hero.heroCoins += 1;
      bonusCoin = true;
    }
  } else if (!tied) {
    newGold -= wager;
  }

  const summary = won
    ? `${hero.name} rolls ${playerTotal} (${p1}+${p2}) vs ${ghost.name}'s ${ghostTotal} — WON +${wager}g!${bonusCoin ? ' [Boxcars +1 Hero Coin!]' : ''}`
    : tied
      ? `${hero.name} rolls ${playerTotal} vs ${ghost.name}'s ${ghostTotal} — TIE (wager returned).`
      : `${hero.name} rolls ${playerTotal} (${p1}+${p2}) vs ${ghost.name}'s ${ghostTotal}${libloCheated ? ' (Liblo rerolled the tie!)' : ''} — Lost ${wager}g.`;

  return {
    ok: true,
    newGold,
    won,
    event: {
      id: uid('evt', rng),
      timestamp: Date.now(),
      round: 1,
      actorId: hero.id,
      actorName: hero.name,
      actorSide: 'HERO',
      effortRoll: p1,
      effortDie: 6,
      isHit: won,
      isCrit: playerTotal === 12,
      summary,
    },
  };
}

export function turnInGhostQuest(
  quest: GhostQuestState,
  hero: Hero
): { gold: number; xp: number; summary: string } {
  quest.status = 'COMPLETED';
  if (quest.rewardLoot) {
    applyLootToHero(hero, { ...quest.rewardLoot });
  }
  return {
    gold: quest.rewardGold,
    xp: quest.rewardXp,
    summary: `Turned in "${quest.title}"! +${quest.rewardGold}g, +${quest.rewardXp} XP${
      quest.rewardLoot ? `, & ${quest.rewardLoot.name}` : ''
    }!`,
  };
}

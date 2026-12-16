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
  /** Special golden tribute highlight (e.g. Xian) */
  isMemorial?: boolean;
}

export const BLUE_FEATHER_GHOSTS: GhostPatron[] = [
  {
    id: 'xian',
    name: 'Xian',
    title: 'Enigmatic, Beneficent Dungeon Master',
    bio: 'Seated beside the hearth behind a weathered oak screen, smiling softly as the dice tumble. Forever guiding weary adventurers toward wonder, courage, and one more roll at the table.',
    voiceClips: ['/assets/audio/voices/crooked-raven/voice-sean-1.mp3', '/assets/audio/voices/crooked-raven/voice-dwight.mp3'],
    quotes: [
      '“Every road looks dark until your friends raise their lanterns beside you. Roll well, traveler.”',
      '“The dice decide the twist, never the heart. Pull up a chair—there is always room at this table.”',
      '“May your crits be loud, your narrow escapes legendary, and your company unforgettable.”',
    ],
    isMemorial: true,
  },
  {
    id: 'banjo',
    name: 'Banjo Bobbyknocker',
    title: 'Vicious Dark Wizard',
    bio: 'Cackles over smoking inkwells and forbidden grimoires. Never touch his tankard unless you enjoy glowing purple for a fortnight.',
    voiceClips: ['/assets/audio/voices/crooked-raven/voice-dwight.mp3'],
    quotes: [
      '“Mercy is terribly overrated—try a well-placed curse instead!”',
      '“If you find any swamp-bones out there, tell them Banjo Bobbyknocker still owns their mortgages.”',
    ],
  },
  {
    id: 'stink',
    name: 'Stink Tabooger',
    title: 'Foolish Warrior',
    bio: 'Charges headfirst into every closed door before checking for hinges, traps, or dragons. Somehow still grinning with a bent helm.',
    voiceClips: ['/assets/audio/voices/crooked-raven/voice-sean-2.mp3'],
    quotes: [
      '“Plans are just fancy words for waiting around! Hit it till it stops moving!”',
      '“Who needs a shield when your forehead’s already dented?”',
    ],
  },
  {
    id: 'liblo',
    name: 'Liblo',
    title: 'The Fibbing Halfling',
    bio: 'Claims he single-handedly slew three dragons before breakfast. Definitely cheats at 2d6 dice and swears on his mother’s pie tin he doesn’t.',
    voiceClips: ['/assets/audio/voices/crooked-raven/voice-jeremy.mp3'],
    quotes: [
      '“Wait, wait—that tie doesn’t count! My sleeve brushed the table!”',
      '“I left a totally real chest of platinum in Briarwood. Honest!”',
    ],
  },
  {
    id: 'stefan',
    name: 'Stephan Strongblade',
    title: 'Mighty, Stoic Warrior',
    bio: 'Unshakable pillar of steel who held a breached gate with half a broadsword. Speaks few words, and every one carries the weight of iron.',
    voiceClips: ['/assets/audio/voices/crooked-raven/voice-sean-1.mp3', '/assets/audio/voices/crooked-raven/voice-sean-2.mp3'],
    quotes: [
      '“Hold the Defensive line, and your mages will live to cast another round.”',
      '“Stand firm. Let the enemy break upon your shield.”',
    ],
  },
  {
    id: 'joe',
    name: 'Joe Blackmagic',
    title: 'Fun-Loving Young Mage',
    bio: 'Juggles arcane sparks between sips of spiced cider, turning every tavern evening into a miniature fireworks show.',
    voiceClips: ['/assets/audio/voices/crooked-raven/voice-jeremy.mp3', '/assets/audio/voices/crooked-raven/voice-dwight.mp3'],
    quotes: [
      '“Watch this—one flick of the wrist and boom, instant campfire! …Mostly controlled!”',
      '“Adventure’s too short to cast boring spells. Go big or go home!”',
    ],
  },
  {
    id: 'kagool',
    name: 'Caghoooul',
    title: 'The Boy Necromancer',
    bio: 'Barely tall enough to see over the bar, yet casually flanked by two polite skeletal ravens that fetch his snacks.',
    voiceClips: ['/assets/audio/voices/crooked-raven/voice-mia.mp3', '/assets/audio/voices/crooked-raven/voice-jeremy.mp3'],
    quotes: [
      '“They’re not creepy, they’re just… recycled friends! Want to see one do a flip?”',
      '“The dark arts aren’t so scary once you name all your skeletons.”',
    ],
  },
  {
    id: 'rat',
    name: 'Rat Malarion',
    title: 'Pink-Haired Gnome Thief',
    bio: 'A flash of bright pink hair in the rafters and suddenly everyone’s coin purse feels suspiciously lighter—though she always buys the next round.',
    voiceClips: ['/assets/audio/voices/crooked-raven/voice-marie-1.mp3', '/assets/audio/voices/crooked-raven/voice-marie-2.mp3'],
    quotes: [
      '“Relax, I only borrowed your compass to polish it! …Mostly!”',
      '“Never walk through the front gate when there’s a perfectly good chimney.”',
    ],
  },
  {
    id: 'merad',
    name: 'Merad Rogmoth',
    title: 'Hairy Northern Warrior',
    bio: 'Half beard, half fur cloak, and all thunder. Laughs off blizzards in Frostpeak like a light spring drizzle.',
    voiceClips: ['/assets/audio/voices/crooked-raven/voice-sean-2.mp3', '/assets/audio/voices/crooked-raven/voice-sean-1.mp3'],
    quotes: [
      '“Call this cold? Up north the ale freezes before it hits your moustache!”',
      '“Step into the Forward zone and swing with both shoulders—that’s the northern way!”',
    ],
  },
  {
    id: 'mellion',
    name: 'Mellion',
    title: 'Lovely Elven Druid',
    bio: 'Graceful keeper of the ancient western boughs; wherever she rests, faint silver blossoms and the scent of pine rain linger.',
    voiceClips: ['/assets/audio/voices/crooked-raven/voice-diana-1.mp3', '/assets/audio/voices/crooked-raven/voice-diana-2.mp3'],
    quotes: [
      '“The forests remember every footstep. Tread kindly beneath the boughs.”',
      '“Moon-herbs bloom only where the ancient oaks still stand.”',
    ],
  },
  {
    id: 'nowhere',
    name: 'Nowhere Jones',
    title: 'Friendly Paladin',
    bio: 'Warm-hearted oath-knight who always has a spare bandage, a bright smile, and a hearty toast for every stranger who wanders in from the storm.',
    voiceClips: ['/assets/audio/voices/crooked-raven/voice-helen-2.mp3', '/assets/audio/voices/crooked-raven/voice-diana-1.mp3'],
    quotes: [
      '“Pull up a stool, friend! No oath is too heavy when shared over a warm hearth.”',
      '“Keep your chin up and your prayers ready—brighter dawns are always ahead!”',
    ],
  },
];

export function buildInitialGhostQuests(): GhostQuestState[] {
  return [
    {
      id: 'q_stefan',
      ghostId: 'stefan',
      title: "Stephan's Honor Debt",
      description: 'Clear Watchtower Ashenfell to lay Stephan’s fallen garrison to rest.',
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
        lore: 'Held the shattered gate until Stephan’s final breath.',
        acBonus: 2,
        statBonus: { STR: 1 },
      },
      status: 'AVAILABLE',
    },
    {
      id: 'q_banjo',
      ghostId: 'banjo',
      title: "Banjo's Missing Grimoire",
      description: 'Explore 2 Swamp hexes to recover Banjo Bobbyknocker’s dark spell-notes.',
      kind: 'TERRAIN_VISIT',
      targetKey: 'SWAMP',
      progress: 0,
      goal: 2,
      rewardGold: 75,
      rewardXp: 100,
      rewardLoot: {
        id: 'loot_banjo_focus',
        name: "Bobbyknocker's Dark Focus",
        slot: 'TRINKET',
        rarity: 'BLUE',
        description: '+2 Spell/Prayer Attack & +2 Effort',
        lore: 'Hums faintly with Banjo Bobbyknocker’s wicked incantations.',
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
      title: "Caghoooul's Bone-Chime",
      description: 'Explore 2 Mountain hexes to gather grave-bells for Caghoooul’s skeletal ravens.',
      kind: 'TERRAIN_VISIT',
      targetKey: 'MOUNTAIN',
      progress: 0,
      goal: 2,
      rewardGold: 85,
      rewardXp: 110,
      rewardLoot: {
        id: 'loot_kagool_cleaver',
        name: "Caghoooul's Whispering Bell",
        slot: 'WEAPON',
        rarity: 'BLUE',
        description: '+2 Melee Attack & +2 Effort',
        lore: 'Rung gently by the boy necromancer whenever his skeletal ravens take flight.',
        meleeAttackBonus: 2,
        effortBonus: 2,
      },
      status: 'AVAILABLE',
    },
    {
      id: 'q_xian',
      ghostId: 'xian',
      title: "Xian's Endless Table",
      description: 'Explore 2 Forest hexes and carry Xian’s guiding warmth back to The Crooked Raven.',
      kind: 'TERRAIN_VISIT',
      targetKey: 'FOREST',
      progress: 0,
      goal: 2,
      rewardGold: 100,
      rewardXp: 140,
      rewardLoot: {
        id: 'loot_xian_lantern',
        name: "Xian's Guiding Lantern",
        slot: 'TRINKET',
        rarity: 'PURPLE',
        description: '+1 All Stats, +1 Effort & +4 Max HP',
        lore: 'In loving memory of Xian — forever the kindest voice behind the Dungeon Master’s screen.',
        effortBonus: 1,
        maxHpBonus: 4,
        statBonus: { STR: 1, DEX: 1, CON: 1, INT: 1, WIS: 1, CHA: 1 },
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

export interface GhostDiceResult {
  playerDice: [number, number];
  ghostDice: [number, number];
  playerTotal: number;
  ghostTotal: number;
  won: boolean;
  tied: boolean;
  wager: number;
  ghostName: string;
  boxcarsPrize?: string;
  banter: string;
  summary: string;
}

export function playGhostDiceGame(params: {
  ghostId: string;
  hero: Hero;
  wager: number;
  partyGold: number;
  rng?: RngFn;
}):
  | { ok: true; newGold: number; won: boolean; diceResult: GhostDiceResult; event: CombatEvent }
  | { ok: false; reason: string } {
  const { ghostId, hero, wager, partyGold } = params;
  const rng = params.rng ?? defaultRng;

  if (wager !== 5 && wager !== 10 && wager !== 15 && wager !== 25 && wager !== 30) {
    return { ok: false, reason: 'Wager must be 5g, 15g, or 30g.' };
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
  let boxcarsPrize: string | undefined;

  if (won) {
    newGold += wager;
    if (playerTotal === 12) {
      if (hero.heroCoins < 1) {
        hero.heroCoins += 1;
        bonusCoin = true;
      }
      const alreadyHasDie =
        hero.loot.some((i) => i.id === 'crooked_raven_lucky_die') ||
        (hero.backpack ?? []).some((i) => i.id === 'crooked_raven_lucky_die');
      if (!alreadyHasDie) {
        if (!hero.backpack) hero.backpack = [];
        hero.backpack.push({
          id: 'crooked_raven_lucky_die',
          name: 'Crooked Raven Lucky Die',
          slot: 'TRINKET',
          rarity: 'BLUE',
          description: 'Carved from raven-bone at the Crooked Raven table. +1 CHA & +1 Effort on every roll.',
          statBonus: { CHA: 1 },
          effortBonus: 1,
        });
        boxcarsPrize = 'Rare Trinket: Crooked Raven Lucky Die (+1 CHA, +1 Effort)!';
      } else {
        newGold += 25;
        boxcarsPrize = '+25g Boxcars House Jackpot!';
      }
    }
  } else if (!tied) {
    newGold -= wager;
  }

  const banter = won
    ? playerTotal === 12
      ? `${ghost.name} whistles low: “Double sixes! The table remembers a roll like that.”`
      : `${ghost.name} pushes the coins across: “Fair tumble. Pour another mug and let’s go again.”`
    : tied
      ? `${ghost.name} grins over the wooden cup: “Dead even! Nobody leaves empty-handed on a tie.”`
      : libloCheated
        ? `Liblo sleights the cup with a wink: “Tie goes to the house, friend—my mother’s pie tin swears it!”`
        : `${ghost.name} scoops the pot: “The dice favour the hearth tonight. Care to win it back?”`;

  const summary = won
    ? `${hero.name} rolls ${playerTotal} (${p1}+${p2}) vs ${ghost.name}'s ${ghostTotal} — WON +${wager}g!${bonusCoin ? ' [Boxcars +1 Hero Coin!]' : ''}${boxcarsPrize ? ` [${boxcarsPrize}]` : ''}`
    : tied
      ? `${hero.name} rolls ${playerTotal} vs ${ghost.name}'s ${ghostTotal} — TIE (wager returned).`
      : `${hero.name} rolls ${playerTotal} (${p1}+${p2}) vs ${ghost.name}'s ${ghostTotal}${libloCheated ? ' (Liblo rerolled the tie!)' : ''} — Lost ${wager}g.`;

  return {
    ok: true,
    newGold,
    won,
    diceResult: {
      playerDice: [p1, p2],
      ghostDice: [g1, g2],
      playerTotal,
      ghostTotal,
      won,
      tied,
      wager,
      ghostName: ghost.name,
      boxcarsPrize,
      banter,
      summary,
    },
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

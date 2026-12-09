import type {
  Enemy,
  Hero,
  LandmarkNode,
  OverlandEventState,
  OverlandState,
  RoamingBossNode,
  StatKey,
  TerrainType,
  TravellingMerchantOffer,
} from './types.js';
import {
  applyLootToHero,
  cleanseHeroAilments,
  defaultRng,
  getHeroStat,
  inflictHeroAilment,
  rollDie,
  uid,
  type RngFn,
} from './rules.js';
import { generateProceduralLoot, rollExplodingRarity } from './lootGenerator.js';

export function buildInitialLandmarks(): Record<string, LandmarkNode> {
  const list: LandmarkNode[] = [
    {
      id: 'weeping_colossus',
      name: 'The Weeping Colossus',
      subtitle: 'Ancient Dawnwatch Titan Statue',
      hexId: '6,6',
      history:
        'Carved before the Sundering, this moss-draped stone sentinel still weeps rainwater from its visor. Dawnwatch recruits once swore their oaths at its feet.',
      rewardKind: 'HERO_COINS',
      discovered: false,
    },
    {
      id: 'sunken_dawn_arch',
      name: 'Sunken Dawn-Arch',
      subtitle: 'Half-Submerged Sun-Crown Waygate',
      hexId: '11,9',
      history:
        'Golden runes still shimmer beneath the clear lake shallows. Pilgrims say the Sun-Crown itself was carried through this arch on the eve of the Sundering.',
      rewardKind: 'FULL_HEAL_CLEANSE',
      discovered: false,
    },
    {
      id: 'whispering_stones',
      name: 'Whispering Standing Stones',
      subtitle: 'Ring of Pre-Sundering Monoliths',
      hexId: '11,5',
      history:
        'Seven basalt monoliths hum in the prairie wind, echoing fragments of forgotten human ballads from the First Age.',
      rewardKind: 'STAT_BLESSING',
      discovered: false,
    },
    {
      id: 'giants_ribcage',
      name: "Giant's Ribcage",
      subtitle: 'Fossilized Titan Bones in the High Pass',
      hexId: '11,2',
      history:
        'Towering ivory ribs arch over the mountain trail—remains of a primordial beast felled when the Four Wardens first claimed the peaks.',
      rewardKind: 'EXPLODING_LOOT',
      discovered: false,
    },
    {
      id: 'drowned_belltower',
      name: 'The Drowned Belltower',
      subtitle: 'Sinking Spire of the Old Marsh Abbey',
      hexId: '10,13',
      history:
        'Only the bronze belfry breaks the bog’s surface. Its tolling once warned travelers away from Mirehold’s rising waters.',
      rewardKind: 'GOLD_XP',
      discovered: false,
    },
    {
      id: 'cinder_glass_crater',
      name: 'Cinder-Glass Crater',
      subtitle: 'Vitrified Impact Basin of the Fourth Seal',
      hexId: '18,7',
      history:
        'A shard of the shattered Sun-Crown struck the eastern barrens here, fusing the sand into black mirror-glass that still radiates faint warmth.',
      rewardKind: 'STAT_BLESSING',
      discovered: false,
    },
    {
      id: 'sea_kings_cairn',
      name: "Sea-King's Cairn",
      subtitle: 'Salt-Crusted Barrow on the Western Cliffs',
      hexId: '4,10',
      history:
        'Human mariners raised this cairn for the last admiral who broke the elven blockade of Saltwatch Port.',
      rewardKind: 'EXPLODING_LOOT',
      discovered: false,
    },
    {
      id: 'forgotten_watchfire',
      name: 'Forgotten Watchfire',
      subtitle: 'Undying Beacon of the Northern Crags',
      hexId: '16,3',
      history:
        'Though its garrison vanished a century ago, the oil-soaked brazier still burns pale gold against the eastern ash-wind.',
      rewardKind: 'HERO_COINS',
      discovered: false,
    },
  ];
  const map: Record<string, LandmarkNode> = {};
  for (const lm of list) map[lm.id] = lm;
  return map;
}

export function buildInitialRoamingBosses(): Record<string, RoamingBossNode> {
  const list: RoamingBossNode[] = [
    {
      id: 'grimfang',
      name: 'Grimfang',
      title: 'The Dire Bear of the Western Pines',
      hexId: '5,7',
      homeTerrains: ['FOREST', 'GRASSLAND'],
      defeated: false,
    },
    {
      id: 'mire_hydra',
      name: 'Silt-Back Hydra',
      title: 'Three-Headed Terror of the Southern Mire',
      hexId: '11,13',
      homeTerrains: ['SWAMP', 'RIVER'],
      defeated: false,
    },
    {
      id: 'cinder_drake',
      name: 'Cinder-Wing Drake',
      title: 'Ash-Breathing Scourge of the Eastern Wastes',
      hexId: '19,6',
      homeTerrains: ['BARREN', 'VOLCANO', 'MOUNTAIN'],
      defeated: false,
    },
  ];
  const map: Record<string, RoamingBossNode> = {};
  for (const b of list) map[b.id] = b;
  return map;
}

export function buildRoamingBossEnemies(
  boss: RoamingBossNode,
  partyLevel: number,
  partySize: number
): { title: string; targetNumber: number; enemies: Enemy[] } {
  const hpScale = Math.max(1, partySize);
  const bossHp = Math.round((16 + partyLevel * 5) * (0.75 + hpScale * 0.25));
  const minionHp = Math.max(6, Math.round(7 + partyLevel * 2));
  const tn = Math.min(18, 12 + Math.floor(partyLevel / 3));

  const main: Enemy = {
    id: uid('rboss'),
    name: boss.name,
    zone: 'ENEMY_FRONTLINE',
    hearts: Math.max(2, Math.ceil(bossHp / 10)),
    maxHp: bossHp,
    hp: bossHp,
    attackBonus: 3 + Math.floor(partyLevel / 2),
    attackKind: boss.id === 'cinder_drake' ? 'RANGED_SPELL' : 'MELEE',
    effortDie: 10,
    damageBonus: 2 + Math.floor(partyLevel / 4),
    isBoss: true,
    affix: boss.id === 'grimfang' ? 'ENRAGED' : boss.id === 'mire_hydra' ? 'THORNS' : 'ARMORED',
    intent: boss.title,
  };

  const enemies: Enemy[] = [main];
  if (partySize >= 2) {
    enemies.push({
      id: uid('rmin'),
      name:
        boss.id === 'grimfang'
          ? 'Briar Wolf'
          : boss.id === 'mire_hydra'
            ? 'Bog Stalker'
            : 'Ash Imp',
      zone: boss.id === 'cinder_drake' ? 'ENEMY_BACKLINE' : 'ENEMY_FRONTLINE',
      hearts: 1,
      maxHp: minionHp,
      hp: minionHp,
      attackBonus: 1 + Math.floor(partyLevel / 3),
      attackKind: boss.id === 'cinder_drake' ? 'RANGED_SPELL' : 'MELEE',
      effortDie: 6,
      damageBonus: Math.floor(partyLevel / 5),
      intent: 'Flanking',
    });
  }

  return {
    title: `Roaming Terror: ${boss.name}`,
    targetNumber: tn,
    enemies,
  };
}

export function grantTreasureMap(
  overland: OverlandState,
  rng: RngFn = defaultRng
): string | null {
  if (!overland.treasureHexIds) overland.treasureHexIds = [];
  const cur = overland.hexes[overland.currentHexId];
  const candidates = Object.values(overland.hexes).filter((h) => {
    if (!h.passable || h.settlementId || h.dungeonId || h.landmarkId) return false;
    if (h.id === overland.currentHexId || h.id === overland.crookedRavenHexId) return false;
    if (overland.treasureHexIds.includes(h.id)) return false;
    const dist = cur ? Math.abs(h.col - cur.col) + Math.abs(h.row - cur.row) : 5;
    return dist >= 3 && dist <= 9;
  });
  if (candidates.length === 0) return null;
  const pick = candidates[Math.floor(rng() * candidates.length)];
  overland.treasureHexIds.push(pick.id);
  pick.visited = true; // Reveal the X on the map!
  return pick.id;
}

export function digBuriedTreasure(params: {
  overland: OverlandState;
  hexId: string;
  heroes: Hero[];
  partyLevel: number;
  rng?: RngFn;
}): { event: OverlandEventState; goldGain: number; xpGain: number; logSummary: string } {
  const { overland, hexId, heroes, partyLevel, rng = defaultRng } = params;
  overland.treasureHexIds = (overland.treasureHexIds ?? []).filter((id) => id !== hexId);

  const goldGain = 40 + partyLevel * 10;
  const xpGain = 45;
  const recipient = heroes[Math.floor(rng() * Math.max(1, heroes.length))];
  const { rarity, exploded } = rollExplodingRarity(partyLevel + 2, true, rng);
  const relic = generateProceduralLoot(rarity, exploded, rng);
  const placement = recipient ? applyLootToHero(recipient, relic) : 'BACKPACK';

  const outcomeText = `Unearthed ${relic.name} (${relic.rarity ?? 'BLUE'}${exploded ? ' • EXPLODED!' : ''}) for ${recipient?.name ?? 'party'} (${placement === 'EQUIPPED' ? 'Equipped' : 'Backpack'}), plus +${goldGain}g & +${xpGain} XP!`;

  return {
    event: {
      id: uid('tr', rng),
      kind: 'LANDMARK',
      title: 'Buried Treasure Unearthed!',
      subtitle: 'X Marks the Spot',
      prose:
        'Your spades strike an ironbound Dawnwatch strongbox wrapped in oiled canvas. Inside gleams old realm coin and a finely forged relic!',
      outcomeText,
      resolved: true,
    },
    goldGain,
    xpGain,
    logSummary: `Buried Treasure! ${outcomeText}`,
  };
}

const CAMPFIRE_BANTER = [
  'Around the crackling embers, the party shares dried rations and swaps tales of Alderhold.',
  'Sparks drift into the violet night sky as blades are whetted and wounds bound.',
  'Someone hums a tavern tune from The Crooked Raven; even the wilds seem to quiet for an hour.',
  'The night watch passes peacefully under a pale crescent moon. Dawn breaks crisp and clear.',
];

export function scoutWildHex(params: {
  overland: OverlandState;
  heroes: Hero[];
  revealFn: (hexId: string, radius: number) => void;
  rng?: RngFn;
}): { ok: true; success: boolean; xpGain: number; summary: string } | { ok: false; reason: string } {
  const { overland, heroes, revealFn, rng = defaultRng } = params;
  if (overland.scoutedHexId === overland.currentHexId) {
    return { ok: false, reason: 'Already scouted this area.' };
  }
  const scout = [...heroes].sort(
    (a, b) =>
      Math.max(getHeroStat(b, 'WIS'), getHeroStat(b, 'DEX')) -
      Math.max(getHeroStat(a, 'WIS'), getHeroStat(a, 'DEX'))
  )[0];
  const bonus = scout ? Math.max(getHeroStat(scout, 'WIS'), getHeroStat(scout, 'DEX')) : 1;
  const roll = rollDie(20, rng);
  const total = roll + bonus;
  const success = total >= 11;

  overland.scoutedHexId = overland.currentHexId;
  revealFn(overland.currentHexId, success ? 2 : 1);

  const summary = success
    ? `${scout?.name ?? 'Scout'} surveys the ridge (d20 ${roll}+${bonus}=${total} vs TN 11): 2-hex radius charted & camp secured against night ambushes (+15 XP)!`
    : `${scout?.name ?? 'Scout'} checks the perimeter (d20 ${roll}+${bonus}=${total} vs TN 11): local tracks spotted & camp secured (+5 XP).`;

  overland.overlandLog.push(summary);
  return { ok: true, success, xpGain: success ? 15 : 5, summary };
}

export function makeWildCamp(params: {
  overland: OverlandState;
  heroes: Hero[];
  rng?: RngFn;
}): { ambushed: boolean; summary: string } {
  const { overland, heroes, rng = defaultRng } = params;
  const isSecured = overland.scoutedHexId === overland.currentHexId;
  const ambushRoll = rng();

  if (!isSecured && ambushRoll < 0.25) {
    const summary = 'NIGHT-WATCH AMBUSH! Shadows burst from the treeline while the party tries to make camp!';
    overland.overlandLog.push(summary);
    return { ambushed: true, summary };
  }

  for (const h of heroes) {
    h.hp = Math.min(h.maxHp, h.hp + 5);
    h.dyingTimer = null;
  }
  overland.timeOfDay = 'DAWN';
  overland.scoutedHexId = null;
  const banter = CAMPFIRE_BANTER[overland.turnCount % CAMPFIRE_BANTER.length];
  const summary = `Made Camp: ${banter} (+5 HP to all heroes, Dawn breaks!)`;
  overland.overlandLog.push(summary);
  return { ambushed: false, summary };
}

export function triggerLandmarkDiscovery(params: {
  landmark: LandmarkNode;
  heroes: Hero[];
  partyLevel: number;
  rng?: RngFn;
}): { event: OverlandEventState; goldGain: number; xpGain: number; logSummary: string } {
  const { landmark, heroes, partyLevel, rng = defaultRng } = params;
  landmark.discovered = true;

  let goldGain = 0;
  let xpGain = 35;
  let outcomeText = '';

  if (landmark.rewardKind === 'HERO_COINS') {
    for (const h of heroes) {
      h.heroCoins = Math.min(3, h.heroCoins + 1);
    }
    outcomeText = 'Inspired by the monument, every hero gains +1 Hero Coin and +35 XP!';
  } else if (landmark.rewardKind === 'FULL_HEAL_CLEANSE') {
    for (const h of heroes) {
      h.hp = h.maxHp;
      h.dyingTimer = null;
    }
    const cleansed = cleanseHeroAilments(heroes);
    outcomeText = `Radiant waters restore every hero to Full HP${cleansed > 0 ? ` and cleanse ${cleansed} Wild Ailment(s)` : ''} (+35 XP)!`;
  } else if (landmark.rewardKind === 'STAT_BLESSING') {
    const blessed = heroes[Math.floor(rng() * Math.max(1, heroes.length))];
    const stats: StatKey[] = ['STR', 'DEX', 'CON', 'INT', 'WIS'];
    const stat = stats[Math.floor(rng() * stats.length)];
    if (blessed) {
      blessed.stats[stat] = Math.min(10, blessed.stats[stat] + 1);
      outcomeText = `Ancient power infuses ${blessed.name}: +1 ${stat} permanently (+35 XP)!`;
    }
  } else if (landmark.rewardKind === 'EXPLODING_LOOT') {
    const recipient = heroes[Math.floor(rng() * Math.max(1, heroes.length))];
    const { rarity, exploded } = rollExplodingRarity(partyLevel, false, rng);
    const relic = generateProceduralLoot(rarity, exploded, rng);
    if (recipient) {
      const placement = applyLootToHero(recipient, relic);
      outcomeText = `${recipient.name} unearths ${relic.name} (${relic.rarity ?? 'GREEN'}) — placed in ${placement === 'EQUIPPED' ? 'Equipped Gear' : 'Backpack'} (+35 XP)!`;
    }
  } else {
    goldGain = 45 + partyLevel * 5;
    xpGain = 40;
    outcomeText = `Among the weathered stones you recover an antique coffer: +${goldGain}g & +${xpGain} XP!`;
  }

  const event: OverlandEventState = {
    id: uid('lm', rng),
    kind: 'LANDMARK',
    title: `Landmark Discovered: ${landmark.name}`,
    subtitle: landmark.subtitle,
    prose: landmark.history,
    outcomeText,
    resolved: true,
  };

  return {
    event,
    goldGain,
    xpGain,
    logSummary: `Discovered ${landmark.name}! ${outcomeText}`,
  };
}

function buildTravellingMerchantEvent(
  partyLevel: number,
  roll: number,
  rng: RngFn
): OverlandEventState {
  const r1 = rollExplodingRarity(partyLevel, false, rng);
  const r2 = rollExplodingRarity(partyLevel + 2, false, rng);
  const relic1 = generateProceduralLoot(r1.rarity, r1.exploded, rng);
  const relic2 = generateProceduralLoot(r2.rarity, r2.exploded, rng);
  const price1 = Math.max(25, 28 + partyLevel * 8);
  const price2 = Math.max(40, 44 + partyLevel * 10);

  const offers: TravellingMerchantOffer[] = [
    {
      id: uid('mo', rng),
      name: 'Roadside Vitality Tonic',
      cost: 15,
      description: 'Restores +6 HP and cleanses all Wild Ailments for one hero.',
      kind: 'POTION',
      healAmount: 6,
    },
    {
      id: uid('mo', rng),
      name: 'Torn Treasure Map (Marks ✕)',
      cost: 20,
      description: 'Reveals a hidden Buried Treasure hex (✕) with guaranteed Exploding Loot & Gold!',
      kind: 'TREASURE_MAP',
    },
    {
      id: uid('mo', rng),
      name: relic1.name,
      cost: price1,
      description: `[${relic1.rarity ?? 'GREEN'}] ${relic1.description}`,
      kind: 'LOOT',
      loot: relic1,
    },
    {
      id: uid('mo', rng),
      name: relic2.name,
      cost: price2,
      description: `[${relic2.rarity ?? 'BLUE'}] ${relic2.description}`,
      kind: 'LOOT',
      loot: relic2,
    },
  ];

  return {
    id: uid('oe', rng),
    kind: 'MERCHANT',
    d100Roll: roll,
    title: "Barnaby's Wandering Caravan",
    subtitle: 'Travelling Merchant on the Road',
    prose:
      'A lantern-hung mule cart creaks out of the mist. "Humans! Still breathing, too!" grins Barnaby, flipping open velvet-lined chests. "Fresh salvage from the border ruins—even got a treasure map!"',
    merchantOffers: offers,
    resolved: false,
  };
}

const STORY_BEATS = [
  {
    id: 'dawnwatch_cairn',
    title: 'Fallen Dawnwatch Standard',
    subtitle: 'History of the First Seal',
    prose:
      'A tattered gold-and-slate pennant clings to a broken lance. Scratched into the steel are twelve human names—the rearguard who held this pass so refugees could reach Alderhold.',
    choices: [
      { id: 'salute', label: 'Salute & Tend the Cairn', hint: 'Every hero gains +1 Hero Coin' },
      { id: 'salvage', label: 'Salvage Their War-Chest', hint: 'Gain Gold & +25 XP' },
    ],
  },
  {
    id: 'elder_banner',
    title: 'Cursed Elven Way-Marker',
    subtitle: 'Lore of the Elder Pact',
    prose:
      'Pale silver script glows along a carved birch trunk—an elven boundary oath binding the forest to the Ash-Warden. The air smells of ozone and old frost.',
    choices: [
      { id: 'study', label: 'Decipher the Oath', hint: '+35 XP & +2 HP to all heroes' },
      { id: 'shatter', label: 'Shatter the Rune-Stone', hint: 'Gain Gold & +1 Hero Coin to leader' },
    ],
  },
  {
    id: 'wandering_chronicler',
    title: 'The Blind Chronicler',
    subtitle: 'Living History of the Realm',
    prose:
      'An old human storyteller warms his hands over a smokeless brazier. "Share a crust of bread, travelers, and I will mark a buried cache on your map."',
    choices: [
      { id: 'listen', label: 'Share Camp & Listen', hint: 'Heal +4 HP party-wide & +30 XP' },
      { id: 'tip_map', label: 'Toss 10g for His Treasure Map', hint: 'Spend 10g → Reveals ✕ Treasure + 35 XP!' },
    ],
  },
  {
    id: 'ghostly_procession',
    title: 'Ghostly Dawnwatch Procession',
    subtitle: 'Echoes of the Sundering',
    prose:
      'Translucent blue-lit horsemen ride silently through the mist without disturbing a blade of grass. Their captain dips his banner toward your party.',
    choices: [
      { id: 'salute', label: 'Kneel in Honor', hint: '+1 Hero Coin to all heroes & +20 XP' },
      { id: 'study', label: 'Follow Their Trail Briefly', hint: '+35 XP & +2 HP all' },
    ],
  },
  {
    id: 'sunken_longship',
    title: 'Beached Human Longship',
    subtitle: 'Relic of the Coast Guard',
    prose:
      'Half-buried in reeds sits an ancient clinker-built warship, its mast snapped by some forgotten sea-storm during the Elder War.',
    choices: [
      { id: 'salvage', label: 'Search the Captain’s Cabin', hint: 'Gain Gold & +25 XP' },
      { id: 'map_free', label: 'Inspect the Chart Table', hint: 'Reveals a Buried Treasure ✕ on your map!' },
    ],
  },
  {
    id: 'dwarven_tunnel',
    title: 'Collapsed Dwarven Smuggler Bore',
    subtitle: 'Lore of the Iron Roots',
    prose:
      'Runic iron braces prop up a half-caved hillside tunnel. Fresh bootprints show dwarven raiders still slip beneath the valleys at night.',
    choices: [
      { id: 'shatter', label: 'Collapse the Support Beam', hint: 'Gain Gold & +1 Hero Coin' },
      { id: 'study', label: 'Chart Their Patrol Marks', hint: '+35 XP & +2 HP all' },
    ],
  },
  {
    id: 'elven_moonglade',
    title: 'Withered Elven Moon-Glade',
    subtitle: 'Before the Corruption',
    prose:
      'A circle of white-barked trees stands dead and silent. At its center lies a cracked silver basin still holding a thimble of untainted dew.',
    choices: [
      { id: 'drink', label: 'Share the Silver Dew', hint: 'Heal +3 HP all & cleanse Wild Ailments' },
      { id: 'salvage', label: 'Collect the Silver Basin', hint: 'Gain Gold & +25 XP' },
    ],
  },
  {
    id: 'broken_sun_bell',
    title: 'The Cracked Sun-Bell',
    subtitle: 'Relic of Alderhold',
    prose:
      'A bronze abbey bell lies half-sunk in clover. Its inscription reads: "Ring when the Fourth Seal wakes."',
    choices: [
      { id: 'salute', label: 'Strike the Bell Once', hint: 'Its golden chime grants +1 Hero Coin all!' },
      { id: 'listen', label: 'Rest Beside the Abbey Ruins', hint: '+4 HP to all heroes & +30 XP' },
    ],
  },
  {
    id: 'hermit_observatory',
    title: 'The Star-Gazer’s Tower',
    subtitle: 'Forgotten Astronomy',
    prose:
      'A brass astrolabe still spins atop a crumbling stone spire, pointing toward the Caldera’s crimson plume.',
    choices: [
      { id: 'study', label: 'Read the Star Charts', hint: '+35 XP & +2 HP all' },
      { id: 'map_free', label: 'Take the Folded Survey Map', hint: 'Reveals a Buried Treasure ✕ on your map!' },
    ],
  },
  {
    id: 'ash_roadsign',
    title: 'Ash-Stained Crossroads Sign',
    subtitle: 'Traveler’s Warning',
    prose:
      'Charred arrows point toward Alderhold, Stonehelm, and an unmarked trail scratched with a tiny crooked raven.',
    choices: [
      { id: 'leave_safe', label: 'Pocket a Traveler’s Offering', hint: 'Safe +20g & +15 XP' },
      { id: 'salute', label: 'Carve Your Party’s Mark', hint: '+1 Hero Coin all & +20 XP' },
    ],
  },
];

const DILEMMAS = [
  {
    id: 'trapped_strongbox',
    title: 'Ironbound Strongbox in the Mud',
    subtitle: 'Risk vs. Reward',
    prose:
      'Half-buried beside an overturned dwarven wagon lies a rune-latched strongbox. Its lock ticks faintly like a coiled spring.',
    choices: [
      { id: 'pry_bold', label: 'Force the Latch (Bold)', hint: 'Chance for Exploding Loot—or 2 HP trap!' },
      { id: 'leave_safe', label: 'Pocket Loose Coins & Move On', hint: 'Safe +20g & +15 XP' },
    ],
  },
  {
    id: 'smoldering_shrine',
    title: 'Flickering Roadside Shrine',
    subtitle: 'Wayfarer Dilemma',
    prose:
      'An overgrown basin of dawn-water still glows softly beneath ivy. A tarnished offering bowl sits at its base.',
    choices: [
      { id: 'drink', label: 'Drink & Cleanse Ailments', hint: 'Heal +3 HP all & cure Wild Ailments' },
      { id: 'offer', label: 'Offer 10g for a Blessing', hint: 'Spend 10g → +1 random Stat permanently!' },
    ],
  },
  {
    id: 'hollow_oak_map',
    title: 'Smuggler’s Hollow Oak',
    subtitle: 'Hidden Stash',
    prose:
      'Stuffed inside a lightning-split oak is a wax-sealed scroll tube and a leather coin-pouch.',
    choices: [
      { id: 'map_free', label: 'Unroll the Wax-Sealed Map', hint: 'Marks a Buried Treasure ✕ on your map!' },
      { id: 'salvage', label: 'Take the Heavy Coin-Pouch', hint: 'Gain Gold & +25 XP' },
    ],
  },
  {
    id: 'stranded_pilgrim',
    title: 'Stranded Dawn-Pilgrim',
    subtitle: 'Mercy on the Road',
    prose:
      'A limping human courier clutches a satchel of temple herbs, begging for water and a moment’s escort past the ridge.',
    choices: [
      { id: 'tip', label: 'Share 10g & Provisions', hint: 'Spend 10g → +50 XP & +1 Hero Coin all!' },
      { id: 'listen', label: 'Tend His Wounds Together', hint: '+4 HP to all heroes & +30 XP' },
    ],
  },
  {
    id: 'alchemist_cart',
    title: 'Abandoned Alchemist Cart',
    subtitle: 'Volatile Discovery',
    prose:
      'Cracked glass vials hiss with violet vapor inside an overturned wagon. One intact chest gleams beneath the canvas.',
    choices: [
      { id: 'pry_bold', label: 'Reach for the Intact Chest (Bold)', hint: 'Chance for Exploding Loot—or 2 HP burn!' },
      { id: 'drink', label: 'Grab Safe Cleansing Tonics', hint: 'Heal +3 HP all & cure Wild Ailments' },
    ],
  },
  {
    id: 'whispering_well',
    title: 'The Whispering Well',
    subtitle: 'Ancient Gamble',
    prose:
      'Echoing voices drift up from a mossy stone well: "Drop bright gold, mortals, and claim strength beyond steel."',
    choices: [
      { id: 'offer', label: 'Toss 10g Down the Well', hint: 'Spend 10g → +1 random Stat permanently!' },
      { id: 'leave_safe', label: 'Keep Your Coin & Move On', hint: 'Safe +20g found nearby & +15 XP' },
    ],
  },
  {
    id: 'cursed_toll_bridge',
    title: 'Halfling Toll-Snare',
    subtitle: 'Roadside Trap',
    prose:
      'A tripwire strung with brass bells blocks a narrow stone bridge—no cutthroats are in sight yet, just their hidden stash.',
    choices: [
      { id: 'pry_bold', label: 'Disarm & Raid the Stash (Bold)', hint: 'Chance for Exploding Loot—or 2 HP snare!' },
      { id: 'shatter', label: 'Cut the Wire & Sprint Across', hint: 'Gain Gold & +1 Hero Coin' },
    ],
  },
  {
    id: 'sleeping_wolf_den',
    title: 'Abandoned Hunter’s Blind',
    subtitle: 'Quiet Boon',
    prose:
      'High in the boughs sits an old human ranger’s lookout stocked with dry firewood and a notched map-board.',
    choices: [
      { id: 'listen', label: 'Catch Your Breath in Safety', hint: 'Heal +4 HP party-wide & +30 XP' },
      { id: 'map_free', label: 'Copy the Notched Treasure Trail', hint: 'Reveals a Buried Treasure ✕ on your map!' },
    ],
  },
];

function pickUnseen<T extends { id: string }>(
  pool: T[],
  seen: string[],
  seed: number
): T {
  const unseen = pool.filter((item) => !seen.includes(item.id));
  const list = unseen.length > 0 ? unseen : pool;
  const chosen = list[seed % list.length];
  if (!seen.includes(chosen.id)) seen.push(chosen.id);
  return chosen;
}

export function rollOverlandD100(params: {
  terrain: TerrainType;
  partyLevel: number;
  heroes: Hero[];
  turnCount: number;
  seenEventIds?: string[];
  scouted?: boolean;
  rng?: RngFn;
}): {
  roll: number;
  isAmbush: boolean;
  xpGain: number;
  goldGain: number;
  summary: string;
  pendingEvent: OverlandEventState | null;
} {
  const {
    terrain,
    partyLevel,
    heroes,
    turnCount,
    seenEventIds = [],
    scouted = false,
    rng = defaultRng,
  } = params;
  const roll = rollDie(100, rng);
  const isRoad = terrain === 'ROAD' || terrain === 'GRASSLAND';
  const ambushStart = (isRoad ? 85 : 79) + (scouted ? 6 : 0);

  // 01-25: Quiet Atmospheric March (fast, no modal)
  if (roll <= 25) {
    const flavorByTerrain: Partial<Record<TerrainType, string>> = {
      FOREST: 'Dappled lantern-light filters through ancient pines.',
      MOUNTAIN: 'Crisp alpine wind carries distant hawk cries across the ridge.',
      SWAMP: 'You pick a dry hummock trail above the glowing bog-mist.',
      VOLCANO: 'Cooled basalt ridges crunch beneath your boots as embers drift past.',
      RIVER: 'Silverflow rapids murmur alongside the muddy towpath.',
      LAKE: 'Pale mist curls off the central lake toward distant lanterns.',
    };
    const flavor = flavorByTerrain[terrain] ?? `Steady march across the ${terrain.toLowerCase()}.`;
    return {
      roll,
      isAmbush: false,
      xpGain: 15,
      goldGain: 0,
      summary: `[d100=${roll}] ${flavor} (+15 XP).`,
      pendingEvent: null,
    };
  }

  // 26-42: Interactive Story Beat & Realm History (10 unique events)
  if (roll <= 42) {
    const pick = pickUnseen(STORY_BEATS, seenEventIds, turnCount + roll);
    return {
      roll,
      isAmbush: false,
      xpGain: 0,
      goldGain: 0,
      summary: `[d100=${roll}] Story Beat: ${pick.title}!`,
      pendingEvent: {
        id: `${pick.id}_${uid('ev', rng)}`,
        kind: 'STORY',
        d100Roll: roll,
        title: pick.title,
        subtitle: pick.subtitle,
        prose: pick.prose,
        choices: pick.choices,
        resolved: false,
      },
    };
  }

  // 43-56: Travelling Merchant (Barnaby's Caravan)
  if (roll <= 56) {
    const merchant = buildTravellingMerchantEvent(partyLevel, roll, rng);
    return {
      roll,
      isAmbush: false,
      xpGain: 10,
      goldGain: 0,
      summary: `[d100=${roll}] Travelling Merchant spotted: ${merchant.title}!`,
      pendingEvent: merchant,
    };
  }

  // 57-68: Risk-vs-Reward Dilemma (8 unique dilemmas)
  if (roll <= 68) {
    const pick = pickUnseen(DILEMMAS, seenEventIds, turnCount + roll);
    return {
      roll,
      isAmbush: false,
      xpGain: 0,
      goldGain: 0,
      summary: `[d100=${roll}] Encounter on the trail: ${pick.title}!`,
      pendingEvent: {
        id: `${pick.id}_${uid('ev', rng)}`,
        kind: 'DILEMMA',
        d100Roll: roll,
        title: pick.title,
        subtitle: pick.subtitle,
        prose: pick.prose,
        choices: pick.choices,
        resolved: false,
      },
    };
  }

  // 69-78: Terrain Hazard / Wild Ailment OR Roadside Waystone
  if (roll < ambushStart) {
    if (terrain === 'SWAMP' || terrain === 'VOLCANO' || terrain === 'MOUNTAIN') {
      for (const h of heroes) {
        h.hp = Math.max(1, h.hp - 1);
      }
      const victim = heroes[turnCount % Math.max(1, heroes.length)];
      let ailmentNote = '';
      if (victim) {
        if (terrain === 'SWAMP' && inflictHeroAilment(victim, 'MIRE_ROT')) {
          ailmentNote = ` ${victim.name} contracted MIRE ROT (-1 AC)!`;
        } else if (terrain === 'VOLCANO' && inflictHeroAilment(victim, 'ASH_BLIGHT')) {
          ailmentNote = ` ${victim.name} contracted ASH BLIGHT (-1 Attack)!`;
        } else if (terrain === 'MOUNTAIN' && inflictHeroAilment(victim, 'FROST_CHILL')) {
          ailmentNote = ` ${victim.name} contracted FROST CHILL (-1 Effort)!`;
        }
      }
      const hazardText =
        terrain === 'SWAMP'
          ? 'Bog-Gas Seep! Choking fumes sting for 1 HP'
          : terrain === 'VOLCANO'
            ? 'Ash-Geyser! Scorching cinders graze the party for 1 HP'
            : 'Freezing Gale! Biting frost drains 1 HP';
      return {
        roll,
        isAmbush: false,
        xpGain: 25,
        goldGain: 0,
        summary: `[d100=${roll}] ${hazardText} (+25 XP).${ailmentNote}`,
        pendingEvent: null,
      };
    }

    for (const h of heroes) {
      h.hp = Math.min(h.maxHp, h.hp + 2);
      h.dyingTimer = null;
    }
    return {
      roll,
      isAmbush: false,
      xpGain: 20,
      goldGain: 10 + partyLevel * 2,
      summary: `[d100=${roll}] Wayfarer's Cache in ${terrain}: party restores +2 HP, +${10 + partyLevel * 2}g & +20 XP!`,
      pendingEvent: null,
    };
  }

  // 79/85-100: Ambush!
  return {
    roll,
    isAmbush: true,
    xpGain: 0,
    goldGain: 0,
    summary: `[d100=${roll}] AMBUSH in ${terrain}! Hostile raiders block your path!`,
    pendingEvent: null,
  };
}

export function resolveOverlandChoice(params: {
  overland: OverlandState;
  choiceId: string;
  heroes: Hero[];
  partyGold: number;
  partyLevel: number;
  rng?: RngFn;
}): {
  ok: true;
  newGold: number;
  xpGain: number;
  outcomeText: string;
} | { ok: false; reason: string } {
  const { overland, choiceId, heroes, partyGold, partyLevel, rng = defaultRng } = params;
  const ev = overland.pendingEvent;
  if (!ev || ev.resolved) return { ok: false, reason: 'No active travel choice.' };

  let newGold = partyGold;
  let xpGain = 0;
  let outcomeText = '';

  if (choiceId === 'salute') {
    for (const h of heroes) h.heroCoins = Math.min(3, h.heroCoins + 1);
    xpGain = 20;
    outcomeText = 'You honor the fallen. Every hero gains +1 Hero Coin & +20 XP!';
  } else if (choiceId === 'salvage') {
    const g = 28 + partyLevel * 4;
    newGold += g;
    xpGain = 25;
    outcomeText = `You recover ${g}g in stamped Dawnwatch coin and +25 XP.`;
  } else if (choiceId === 'study') {
    for (const h of heroes) h.hp = Math.min(h.maxHp, h.hp + 2);
    xpGain = 35;
    outcomeText = 'You study the ancient lore: +35 XP & +2 HP to the party.';
  } else if (choiceId === 'shatter') {
    const g = 22 + partyLevel * 3;
    newGold += g;
    if (heroes[0]) heroes[0].heroCoins = Math.min(3, heroes[0].heroCoins + 1);
    xpGain = 20;
    outcomeText = `Sparks fly! +${g}g & +1 Hero Coin to ${heroes[0]?.name ?? 'leader'}.`;
  } else if (choiceId === 'listen') {
    for (const h of heroes) h.hp = Math.min(h.maxHp, h.hp + 4);
    xpGain = 30;
    outcomeText = 'Warm fire and fellowship mend your spirits: +4 HP to all heroes & +30 XP.';
  } else if (choiceId === 'tip') {
    if (partyGold < 10) return { ok: false, reason: 'Requires 10g.' };
    newGold -= 10;
    for (const h of heroes) h.heroCoins = Math.min(3, h.heroCoins + 1);
    xpGain = 50;
    outcomeText = 'Your generosity is repaid tenfold (-10g): +50 XP & +1 Hero Coin to every hero!';
  } else if (choiceId === 'tip_map') {
    if (partyGold < 10) return { ok: false, reason: 'Requires 10g.' };
    newGold -= 10;
    xpGain = 35;
    const marked = grantTreasureMap(overland, rng);
    outcomeText = marked
      ? `The chronicler marks Buried Treasure (✕) at hex (${marked}) (-10g, +35 XP)!`
      : 'He shares secret trails (-10g, +35 XP)!';
  } else if (choiceId === 'map_free') {
    xpGain = 25;
    const marked = grantTreasureMap(overland, rng);
    outcomeText = marked
      ? `Treasure Map acquired! A glowing ✕ has been marked at hex (${marked}) (+25 XP)!`
      : 'You chart the nearby wilds (+25 XP)!';
  } else if (choiceId === 'pry_bold') {
    const lucky = rollDie(20, rng) >= 9;
    if (lucky) {
      const hero = heroes[0];
      const { rarity, exploded } = rollExplodingRarity(partyLevel, false, rng);
      const relic = generateProceduralLoot(rarity, exploded, rng);
      const place = hero ? applyLootToHero(hero, relic) : 'BACKPACK';
      xpGain = 30;
      outcomeText = `Click! Inside rests ${relic.name} (${relic.rarity ?? 'GREEN'}) — given to ${hero?.name ?? 'party'} (${place})!`;
    } else {
      for (const h of heroes) h.hp = Math.max(1, h.hp - 2);
      const g = 18 + partyLevel * 3;
      newGold += g;
      xpGain = 20;
      outcomeText = `A trap snaps! Party takes 2 HP, but grabs ${g}g & +20 XP.`;
    }
  } else if (choiceId === 'leave_safe') {
    newGold += 20;
    xpGain = 15;
    outcomeText = 'Discretion wins the day: +20g in loose silver & +15 XP.';
  } else if (choiceId === 'drink') {
    for (const h of heroes) h.hp = Math.min(h.maxHp, h.hp + 3);
    const cleansed = cleanseHeroAilments(heroes);
    xpGain = 20;
    outcomeText = `Cool dawn-water restores +3 HP to all heroes${cleansed > 0 ? ` and cures ${cleansed} Wild Ailment(s)` : ''}!`;
  } else if (choiceId === 'offer') {
    if (partyGold < 10) return { ok: false, reason: 'Requires 10g.' };
    newGold -= 10;
    const blessed = heroes[Math.floor(rng() * Math.max(1, heroes.length))];
    const stats: StatKey[] = ['STR', 'DEX', 'CON', 'INT', 'WIS'];
    const stat = stats[Math.floor(rng() * stats.length)];
    if (blessed) {
      blessed.stats[stat] = Math.min(10, blessed.stats[stat] + 1);
      outcomeText = `Golden light washes over ${blessed.name} (-10g): +1 ${stat} permanently!`;
    }
  } else {
    return { ok: false, reason: 'Unknown choice.' };
  }

  ev.outcomeText = outcomeText;
  ev.resolved = true;
  overland.overlandLog.push(outcomeText);
  return { ok: true, newGold, xpGain, outcomeText };
}

export function buyMerchantOffer(params: {
  overland: OverlandState;
  offerId: string;
  hero: Hero;
  partyGold: number;
  rng?: RngFn;
}): { ok: true; newGold: number; summary: string } | { ok: false; reason: string } {
  const { overland, offerId, hero, partyGold, rng = defaultRng } = params;
  const ev = overland.pendingEvent;
  if (!ev || ev.kind !== 'MERCHANT' || !ev.merchantOffers) {
    return { ok: false, reason: 'No travelling merchant here.' };
  }
  const offer = ev.merchantOffers.find((o) => o.id === offerId);
  if (!offer || offer.sold) return { ok: false, reason: 'Item already sold.' };
  if (partyGold < offer.cost) return { ok: false, reason: `Need ${offer.cost}g.` };

  const newGold = partyGold - offer.cost;
  offer.sold = true;
  let summary = '';

  if (offer.kind === 'TREASURE_MAP') {
    const marked = grantTreasureMap(overland, rng);
    summary = marked
      ? `${hero.name} buys a Torn Treasure Map (-${offer.cost}g): glowing ✕ marked at (${marked})!`
      : `${hero.name} buys a Torn Treasure Map (-${offer.cost}g), but all nearby caches are already found.`;
  } else if (offer.kind === 'POTION') {
    hero.hp = Math.min(hero.maxHp, hero.hp + (offer.healAmount ?? 6));
    hero.dyingTimer = null;
    hero.ailments = [];
    summary = `${hero.name} drinks ${offer.name} (-${offer.cost}g): restored HP & cleared Wild Ailments!`;
  } else if (offer.loot) {
    const place = applyLootToHero(hero, { ...offer.loot });
    summary = `${hero.name} buys ${offer.name} (-${offer.cost}g) → ${place === 'EQUIPPED' ? 'Equipped' : 'Backpack'}!`;
  }

  overland.overlandLog.push(summary);
  return { ok: true, newGold, summary };
}

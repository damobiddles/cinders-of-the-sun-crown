import type {
  CombatEvent,
  DungeonFloorplanState,
  DungeonRoomNode,
  DungeonRoomState,
  Enemy,
  Hero,
} from './types.js';
import { defaultRng, getHeroStat, rollDie, uid, type RngFn } from './rules.js';
import { scaleEncounterForParty } from './scaling.js';
import { createEnemyFromBestiary } from './bestiary.js';
import { restoreHeroSpells } from './spellbook.js';

export interface MorKaelFloorMeta {
  floor: 1 | 2 | 3 | 4 | 5;
  title: string;
  subtitle: string;
  bossName: string;
  baseTn: number;
  rewardMult: number;
  recommendedLevel: number;
}

export const MOR_KAEL_FLOOR_META: Record<1 | 2 | 3 | 4 | 5, MorKaelFloorMeta> = {
  1: {
    floor: 1,
    title: 'Floor 1 — The Ash-Gate & Weeping Cloister',
    subtitle: 'Wailing spectres & soot-choked corridors',
    bossName: 'Ash-Bound Warden',
    baseTn: 13,
    rewardMult: 1.2,
    recommendedLevel: 6,
  },
  2: {
    floor: 2,
    title: 'Floor 2 — Galleries of the Lantern-Dead',
    subtitle: 'Pale green braziers & prowling horrors',
    bossName: 'The Pale Lantern-Keeper',
    baseTn: 14,
    rewardMult: 1.5,
    recommendedLevel: 8,
  },
  3: {
    floor: 3,
    title: 'Floor 3 — Ossuary of Broken Oaths',
    subtitle: 'Obsidian knights & endless bone-vaults',
    bossName: 'Spire Revenant Captain',
    baseTn: 15,
    rewardMult: 1.8,
    recommendedLevel: 10,
  },
  4: {
    floor: 4,
    title: 'Floor 4 — The Whispering Precipice',
    subtitle: 'Screaming winds & twin shadow-horrors',
    bossName: 'Revenant Lord of the Spire',
    baseTn: 16,
    rewardMult: 2.1,
    recommendedLevel: 12,
  },
  5: {
    floor: 5,
    title: 'Floor 5 — The Hollow Throne of Mor-Kael',
    subtitle: 'Summit of the Black Spire • Sovereign’s Sanctum',
    bossName: 'Mor-Kael, The Hollow Sovereign',
    baseTn: 17,
    rewardMult: 2.5,
    recommendedLevel: 14,
  },
};

export const VAEL_RIME_FLOOR_META: Record<
  1 | 2 | 3 | 4 | 5 | 6 | 7,
  {
    floor: 1 | 2 | 3 | 4 | 5 | 6 | 7;
    title: string;
    subtitle: string;
    bossName: string;
    baseTn: number;
    rewardMult: number;
    recommendedLevel: number;
  }
> = {
  1: {
    floor: 1,
    title: 'Floor 1: The Frost-Gate',
    subtitle: 'Icicle Portcullis & Frozen Watch',
    bossName: 'Hoarfrost Gate-Keeper',
    baseTn: 13,
    rewardMult: 1.2,
    recommendedLevel: 5,
  },
  2: {
    floor: 2,
    title: 'Floor 2: Hall of Shivering Mirrors',
    subtitle: 'Glacial Reflections & Stalkers',
    bossName: 'Mirror-Ice Stalker Alpha',
    baseTn: 14,
    rewardMult: 1.45,
    recommendedLevel: 7,
  },
  3: {
    floor: 3,
    title: 'Floor 3: The Frozen Ossuary',
    subtitle: 'Entombed Northern Oath-Keepers',
    bossName: 'Rime-Warden Halvar',
    baseTn: 15,
    rewardMult: 1.7,
    recommendedLevel: 9,
  },
  4: {
    floor: 4,
    title: 'Floor 4: The Glacial Forge',
    subtitle: 'Rune-Bound Ice Juggernauts',
    bossName: 'The Blue-Iron Colossal',
    baseTn: 16,
    rewardMult: 2.0,
    recommendedLevel: 11,
  },
  5: {
    floor: 5,
    title: 'Floor 5: Gallery of Still Breath',
    subtitle: 'Sub-Zero Silence & Wraith Choirs',
    bossName: 'Cantor of Eternal Frost',
    baseTn: 17,
    rewardMult: 2.3,
    recommendedLevel: 13,
  },
  6: {
    floor: 6,
    title: 'Floor 6: The Shattered Crown-Bridge',
    subtitle: 'The Monarch’s Honour Guard',
    bossName: 'Glacier Champion Skarn',
    baseTn: 18,
    rewardMult: 2.65,
    recommendedLevel: 15,
  },
  7: {
    floor: 7,
    title: 'Floor 7: The Glacier Monarch’s Vault',
    subtitle: 'Throne of the Endless Winter',
    bossName: 'Vael-Rime, The Glacier Monarch',
    baseTn: 19,
    rewardMult: 3.0,
    recommendedLevel: 17,
  },
};

export function buildDungeonFloorplan(dungeonId = 'ashenfell', megaFloor = 1): DungeonFloorplanState {
  if (dungeonId === 'vael_rime') {
    const fl = Math.max(1, Math.min(7, Math.floor(megaFloor || 1))) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
    const meta = VAEL_RIME_FLOOR_META[fl];
    const tn = meta.baseTn;
    const rooms: Record<string, DungeonRoomNode> = {
      gate: {
        id: 'gate',
        name: `Floor ${fl} Ice-Landing`,
        subtitle: meta.subtitle,
        kind: 'ENTRANCE',
        x: 50,
        y: 86,
        connections: ['guardhall', 'shrine'],
        targetNumber: tn,
        backdropIndex: 2,
        description: `Biting blue frost curls down the carved glacial steps of ${meta.title}. Your breath freezes on the air.`,
        cleared: true,
        visited: true,
        choices: [
          {
            id: 'gate_watchman',
            label: 'Chip Free a Frozen Expedition Pack',
            description: `WIS check (TN ${tn}) — Recover a Hero Coin preserved in the glacial ice.`,
            stat: 'WIS',
            difficultyOffset: 0,
            resolved: false,
          },
        ],
      },
      guardhall: {
        id: 'guardhall',
        name: fl <= 3 ? 'Gallery of Hoarfrost' : 'Vault of Blue Iron',
        subtitle: `Floor ${fl} Frostbound Patrol`,
        kind: 'COMBAT',
        x: 24,
        y: 56,
        connections: ['gate', 'crypt'],
        targetNumber: tn,
        backdropIndex: 2,
        description: 'Pale frost-lanterns flare as frozen shapes detach from the crystalline pillars.',
        cleared: false,
        visited: false,
        choices: [],
      },
      shrine: {
        id: 'shrine',
        name: 'Sheltered Hearth-Niche',
        subtitle: 'Warm Ember Against the Glacier',
        kind: 'STORY',
        x: 76,
        y: 56,
        connections: ['gate', 'antechamber'],
        targetNumber: tn,
        backdropIndex: 2,
        description: 'An ancient northern brazier still holds dry cedar oil—a rare refuge from the citadel’s killing cold.',
        cleared: true,
        visited: false,
        choices: [
          {
            id: 'shrine_brazier',
            label: 'Kindle the Northern Brazier',
            description: `WIS check (TN ${tn}) — Restore +4 HP to all characters & gain Sun-Blessing.`,
            stat: 'WIS',
            difficultyOffset: 0,
            resolved: false,
          },
        ],
      },
      crypt: {
        id: 'crypt',
        name: fl <= 4 ? 'Chamber of Frozen Oaths' : 'Deep Glacier Reliquary',
        subtitle: `Floor ${fl} Seal-Vault Guardroom`,
        kind: 'COMBAT',
        x: 34,
        y: 34,
        connections: ['guardhall', 'antechamber'],
        targetNumber: tn + 1,
        backdropIndex: 2,
        description: 'Rime-caked vaults hold the Frost-Seal Key needed to unbar the Sanctum.',
        cleared: false,
        visited: false,
        choices: [],
      },
      antechamber: {
        id: 'antechamber',
        name: `Threshold of ${meta.bossName}`,
        subtitle: 'Glacial Rune-Doors',
        kind: 'STORY',
        x: 64,
        y: 34,
        connections: ['shrine', 'crypt', 'sanctum'],
        targetNumber: tn + 1,
        backdropIndex: 2,
        description: `Massive ice-bound bronze doors bar the way to ${meta.bossName}. Unlock them with the Frost-Seal Key or crack the rune-crystal.`,
        cleared: true,
        visited: false,
        choices: [
          {
            id: 'ante_unlock_key',
            label: 'Insert the Frost-Seal Key',
            description: 'Unlocks the Floor Boss Vault immediately.',
            stat: 'STR',
            difficultyOffset: -4,
            resolved: false,
          },
          {
            id: 'ante_oathstone',
            label: 'Crack Vael-Rime’s Frost-Crystal',
            description: `INT check (TN ${tn + 1}) — Weakens ${meta.bossName} (-6 HP) before combat.`,
            stat: 'INT',
            difficultyOffset: 1,
            resolved: false,
          },
        ],
      },
      sanctum: {
        id: 'sanctum',
        name: fl === 7 ? 'The Glacier Monarch’s Vault' : `Floor ${fl} Boss Vault`,
        subtitle: meta.bossName,
        kind: 'BOSS',
        x: 50,
        y: 12,
        connections: ['antechamber'],
        targetNumber: tn + 1,
        backdropIndex: 2,
        description:
          fl === 7
            ? 'Seven tiers beneath the glacier, Vael-Rime rises from a throne of translucent blue ice, frost-crown blazing!'
            : `${meta.bossName} bars the frozen stairs descending to Floor ${fl + 1}!`,
        cleared: false,
        visited: false,
        lockedBySeal: true,
        choices: [],
      },
    };
    return {
      dungeonId: 'vael_rime',
      title: `The Frostbound Citadel of Vael-Rime — ${meta.title}`,
      currentRoomId: 'gate',
      rooms,
      hasSunKey: false,
      bossWeakened: false,
      sunBlessing: false,
      megaFloor: fl,
      maxMegaFloors: 7,
      storyJournal: [
        `Entered ${meta.title}. Defeat ${meta.bossName} to ${fl < 7 ? `unlock Checkpoint Floor ${fl + 1}` : 'vanquish the Glacier Monarch'}!`,
      ],
    };
  }

  if (dungeonId === 'mor_kael') {
    const fl = (Math.max(1, Math.min(5, Math.floor(megaFloor || 1))) as 1 | 2 | 3 | 4 | 5);
    const meta = MOR_KAEL_FLOOR_META[fl];
    const tn = meta.baseTn;
    const rooms: Record<string, DungeonRoomNode> = {
      gate: {
        id: 'gate',
        name: `Floor ${fl} Landing`,
        subtitle: meta.subtitle,
        kind: 'ENTRANCE',
        x: 50,
        y: 86,
        connections: ['guardhall', 'shrine'],
        targetNumber: tn,
        backdropIndex: 3,
        description: `Cold ash drifts down the obsidian stairwell of ${meta.title}. Distant whispers echo from the vaults ahead.`,
        cleared: true,
        visited: true,
        choices: [
          {
            id: 'gate_watchman',
            label: 'Search the Fallen Scout’s Pack',
            description: `WIS check (TN ${tn}) — Recover a Hero Coin left by an earlier expedition from Sootfall.`,
            stat: 'WIS',
            difficultyOffset: 0,
            resolved: false,
          },
        ],
      },
      guardhall: {
        id: 'guardhall',
        name: fl <= 2 ? 'Cloister of Ash' : 'Hall of Obsidian Blades',
        subtitle: `Floor ${fl} Haunted Patrol`,
        kind: 'COMBAT',
        x: 24,
        y: 56,
        connections: ['gate', 'crypt'],
        targetNumber: tn,
        backdropIndex: 3,
        description: 'Pale green torchlight flickers as spectral forms detach from the blackened pillars.',
        cleared: false,
        visited: false,
        choices: [],
      },
      shrine: {
        id: 'shrine',
        name: 'Cracked Vigil Brazier',
        subtitle: 'Faint Ember of the Dawn',
        kind: 'STORY',
        x: 76,
        y: 56,
        connections: ['gate', 'antechamber'],
        targetNumber: tn,
        backdropIndex: 3,
        description: 'A tiny ember of Sun-Crown light stubbornly resists the Spire’s suffocating gloom.',
        cleared: true,
        visited: false,
        choices: [
          {
            id: 'shrine_brazier',
            label: 'Rekindle the Vigil Flame',
            description: `WIS check (TN ${tn}) — Restore +4 HP to all characters & gain Sun-Blessing.`,
            stat: 'WIS',
            difficultyOffset: 0,
            resolved: false,
          },
        ],
      },
      crypt: {
        id: 'crypt',
        name: fl <= 3 ? 'Vault of the Oath-Bound' : 'Abyssal Reliquary',
        subtitle: `Floor ${fl} Wraith Guardroom`,
        kind: 'COMBAT',
        x: 34,
        y: 34,
        connections: ['guardhall', 'antechamber'],
        targetNumber: tn + 1,
        backdropIndex: 3,
        description: 'Iron-bound reliquaries rattle with trapped spirits guarding the Obsidian Seal Key.',
        cleared: false,
        visited: false,
        choices: [],
      },
      antechamber: {
        id: 'antechamber',
        name: `Threshold of ${meta.bossName}`,
        subtitle: 'Sealed Obsidian Doors',
        kind: 'STORY',
        x: 64,
        y: 34,
        connections: ['shrine', 'crypt', 'sanctum'],
        targetNumber: tn + 1,
        backdropIndex: 3,
        description: `Massive iron doors bar the way to ${meta.bossName}. Unlock them with the Vault Key or shatter the rune-locks.`,
        cleared: true,
        visited: false,
        choices: [
          {
            id: 'ante_unlock_key',
            label: 'Insert the Obsidian Vault Key',
            description: 'Unlocks the Floor Boss Sanctum immediately.',
            stat: 'STR',
            difficultyOffset: -4,
            resolved: false,
          },
          {
            id: 'ante_oathstone',
            label: 'Shatter Mor-Kael’s Ward-Stone',
            description: `INT check (TN ${tn + 1}) — Weakens ${meta.bossName} (-6 HP) before combat.`,
            stat: 'INT',
            difficultyOffset: 1,
            resolved: false,
          },
        ],
      },
      sanctum: {
        id: 'sanctum',
        name: fl === 5 ? 'The Hollow Throne' : `Floor ${fl} Boss Sanctum`,
        subtitle: meta.bossName,
        kind: 'BOSS',
        x: 50,
        y: 12,
        connections: ['antechamber'],
        targetNumber: tn + 1,
        backdropIndex: 3,
        description:
          fl === 5
            ? 'At the summit of the Black Spire, Mor-Kael rises from a throne of fused obsidian and screaming ash!'
            : `${meta.bossName} bars the descending stairs to Floor ${fl + 1}!`,
        cleared: false,
        visited: false,
        lockedBySeal: true,
        choices: [],
      },
    };
    return {
      dungeonId: 'mor_kael',
      title: `The Black Spire of Mor-Kael — ${meta.title}`,
      currentRoomId: 'gate',
      rooms,
      hasSunKey: false,
      bossWeakened: false,
      sunBlessing: false,
      megaFloor: fl,
      maxMegaFloors: 5,
      storyJournal: [
        `Entered ${meta.title}. Defeat ${meta.bossName} to ${fl < 5 ? `unlock Checkpoint Floor ${fl + 1}` : 'vanquish the Hollow Sovereign'}!`,
      ],
    };
  }

  if (dungeonId === 'mirehold') {
    const rooms: Record<string, DungeonRoomNode> = {
      gate: {
        id: 'gate',
        name: 'Flooded Causeway',
        subtitle: 'Moss-Slicked Marsh Entry',
        kind: 'ENTRANCE',
        x: 50,
        y: 84,
        connections: ['sludge_hall', 'tide_shrine'],
        targetNumber: 12,
        backdropIndex: 1,
        description: 'Brackish water laps against sunken marble steps. The Tide-Crown rests somewhere beneath these flooded vaults.',
        cleared: true,
        visited: true,
        choices: [
          {
            id: 'gate_watchman',
            label: 'Search the Sunken Pack',
            description: 'WIS check (TN 12) — Salvage a Hero Coin from a drowned smuggler’s satchel.',
            stat: 'WIS',
            difficultyOffset: 0,
            resolved: false,
          },
        ],
      },
      sludge_hall: {
        id: 'sludge_hall',
        name: 'Tide-Gated Cistern',
        subtitle: 'Bog Lurker Nest',
        kind: 'COMBAT',
        x: 24,
        y: 54,
        connections: ['gate', 'crypt'],
        targetNumber: 12,
        backdropIndex: 1,
        description: 'Knee-deep mire hides snapping bog-beasts.',
        cleared: false,
        visited: false,
        choices: [],
      },
      tide_shrine: {
        id: 'tide_shrine',
        name: 'Altar of Salt',
        subtitle: 'Ancient Sea-Shrine',
        kind: 'STORY',
        x: 76,
        y: 54,
        connections: ['gate', 'antechamber'],
        targetNumber: 12,
        backdropIndex: 1,
        description: 'A barnacled basin still hums with clean tidal magic.',
        cleared: true,
        visited: false,
        choices: [
          {
            id: 'shrine_brazier',
            label: 'Drink from the Pure Basin',
            description: 'WIS check (TN 12) — Restore +4 HP to all & gain Sun-Blessing.',
            stat: 'WIS',
            difficultyOffset: 0,
            resolved: false,
          },
        ],
      },
      crypt: {
        id: 'crypt',
        name: 'Drowned Armory',
        subtitle: 'Vault of the Tide-Key',
        kind: 'COMBAT',
        x: 24,
        y: 28,
        connections: ['sludge_hall', 'antechamber'],
        targetNumber: 13,
        backdropIndex: 1,
        description: 'Risen marsh-guards defend the bronze key-pedestal.',
        cleared: false,
        visited: false,
        choices: [],
      },
      antechamber: {
        id: 'antechamber',
        name: 'The Sluice Chamber',
        subtitle: 'Before the Vault Core',
        kind: 'STORY',
        x: 58,
        y: 26,
        connections: ['tide_shrine', 'crypt', 'sanctum'],
        targetNumber: 13,
        backdropIndex: 2,
        description: 'A heavy bronze floodgate bars the Tide-Warden’s chamber.',
        cleared: true,
        visited: false,
        choices: [
          { id: 'ante_hearth', label: 'Catch Your Breath', description: 'Restore +5 HP to all heroes (once).', resolved: false },
          { id: 'ante_unlock_key', label: 'Turn the Sun-Key in the Floodgate', description: 'Requires key from Drowned Armory.', requiresSunKey: true, resolved: false },
          { id: 'ante_shatter_seal', label: 'Force the Floodgate', description: 'STR check (TN 15).', stat: 'STR', difficultyOffset: 2, resolved: false },
        ],
      },
      sanctum: {
        id: 'sanctum',
        name: 'Vault of the Tide-Warden',
        subtitle: 'Boss Chamber',
        kind: 'BOSS',
        x: 50,
        y: 8,
        connections: ['antechamber'],
        targetNumber: 14,
        backdropIndex: 2,
        description: 'Tide-Warden Skarr rises from the black water clutching a coral trident!',
        cleared: false,
        visited: false,
        lockedBySeal: true,
        choices: [],
      },
    };
    return {
      dungeonId: 'mirehold',
      title: 'Sunken Vault of Mirehold',
      currentRoomId: 'gate',
      rooms,
      hasSunKey: false,
      bossWeakened: false,
      sunBlessing: false,
      storyJournal: ['You descend into the Sunken Vault of Mirehold to claim the Tide-Crown from Skarr.'],
    };
  }

  if (dungeonId === 'frostpeak' || dungeonId === 'caldera' || dungeonId === 'starlit_sanctum' || dungeonId === 'deep_delve') {
    const isVolcano = dungeonId === 'caldera';
    const isElven = dungeonId === 'starlit_sanctum';
    const isDeepDelve = dungeonId === 'deep_delve';
    const baseTN = isVolcano ? 14 : 13;
    const rooms: Record<string, DungeonRoomNode> = {
      gate: {
        id: 'gate',
        name: isVolcano
          ? 'Obsidian Causeway'
          : isElven
            ? 'Silver Moon-Arch Threshold'
            : isDeepDelve
              ? 'Yawning Cavern Maw'
              : 'Frozen Minehead',
        subtitle: isVolcano
          ? 'Ash-Lit Threshold'
          : isElven
            ? 'Vanished Elvish Sanctuary'
            : isDeepDelve
              ? 'Subterranean Monster Lair'
              : 'Shattered Dwarven Arch',
        kind: 'ENTRANCE',
        x: 50,
        y: 84,
        connections: ['guardhall', 'shrine'],
        targetNumber: baseTN,
        backdropIndex: isVolcano ? 2 : 0,
        description: isVolcano
          ? 'Rivers of slow magma illuminate the Caldera’s outer bridge.'
          : isElven
            ? 'Silver-barked boughs arch over broken marble flagstones etched with ancient star-glyphs.'
            : isDeepDelve
              ? 'Damp stalactites drip above echoing chasms where pale cave predators lurk.'
              : 'Glacial wind howls through carved dwarven pillars.',
        cleared: true,
        visited: true,
        choices: [
          {
            id: 'gate_watchman',
            label: isElven ? 'Read Elvish Star-Glyphs' : 'Inspect Fallen Expedition',
            description: `WIS check (TN ${baseTN}) — Recover +1 Hero Coin.`,
            stat: 'WIS',
            difficultyOffset: 0,
            resolved: false,
          },
        ],
      },
      guardhall: {
        id: 'guardhall',
        name: isVolcano
          ? 'Cinder Barracks'
          : isElven
            ? 'Whispering Cloister'
            : isDeepDelve
              ? 'Stalker’s Grotto'
              : 'Rime-Choked Gallery',
        subtitle: 'Hostile Vanguard',
        kind: 'COMBAT',
        x: 24,
        y: 52,
        connections: ['gate', 'crypt'],
        targetNumber: baseTN,
        backdropIndex: isVolcano ? 2 : 1,
        description: 'Elite sentinels block the inner passage.',
        cleared: false,
        visited: false,
        choices: [],
      },
      shrine: {
        id: 'shrine',
        name: isVolcano
          ? 'Forge of Forgotten Kings'
          : isElven
            ? 'Moonwell of Starlight'
            : isDeepDelve
              ? 'Whispering Crystal Grotto'
              : 'Hall of Frozen Echoes',
        subtitle: 'Ancient Relic Chamber',
        kind: 'STORY',
        x: 76,
        y: 52,
        connections: ['gate', 'antechamber'],
        targetNumber: baseTN,
        backdropIndex: isVolcano ? 2 : 1,
        description: isElven
          ? 'Silver waters shimmer beneath carved elven arches.'
          : isDeepDelve
            ? 'Bioluminescent veins pulse across damp cavern walls.'
            : 'Old runes pulse with dormant power.',
        cleared: true,
        visited: false,
        choices: [
          {
            id: 'shrine_brazier',
            label: isElven ? 'Drink from the Moonwell' : 'Tap the Ancient Blessing',
            description: `WIS check (TN ${baseTN}) — +4 HP to all & Sun-Blessing.`,
            stat: 'WIS',
            difficultyOffset: 0,
            resolved: false,
          },
        ],
      },
      crypt: {
        id: 'crypt',
        name: isVolcano
          ? 'Vault of Cinders'
          : isElven
            ? 'Astral Reliquary'
            : isDeepDelve
              ? 'Brood-Clutch Gallery'
              : 'Crystal Reliquary',
        subtitle: 'Key Vault',
        kind: 'COMBAT',
        x: 24,
        y: 28,
        connections: ['guardhall', 'antechamber'],
        targetNumber: baseTN + 1,
        backdropIndex: 2,
        description: isElven
          ? 'Spectral elven wardens guard the Moon-Seal Key.'
          : 'Fierce guardians protect the Sanctum Key.',
        cleared: false,
        visited: false,
        choices: [],
      },
      antechamber: {
        id: 'antechamber',
        name: isVolcano
          ? 'The Magma Gate'
          : isElven
            ? 'The Star-Woven Portal'
            : isDeepDelve
              ? 'The Chitinous Arch'
              : 'The Ice-Sealed Door',
        subtitle: 'Threshold of the Boss',
        kind: 'STORY',
        x: 56,
        y: 26,
        connections: ['shrine', 'crypt', 'sanctum'],
        targetNumber: baseTN + 1,
        backdropIndex: 2,
        description: isElven
          ? 'A gossamer veil of starlight seals the high spire beyond.'
          : 'Beyond this massive seal waits the master of the stronghold.',
        cleared: true,
        visited: false,
        choices: [
          { id: 'ante_hearth', label: 'Rest & Mend Gear', description: '+5 HP to all heroes (once).', resolved: false },
          { id: 'ante_oathstone', label: 'Study the Boss Runes', description: `INT check (TN ${baseTN + 1}) — Weaken Boss (-6 HP).`, stat: 'INT', difficultyOffset: 0, resolved: false },
          { id: 'ante_unlock_key', label: 'Use the Vault Key', description: 'Requires key from the Key Vault.', requiresSunKey: true, resolved: false },
          { id: 'ante_shatter_seal', label: 'Shatter the Seal', description: `STR check (TN ${baseTN + 3}).`, stat: 'STR', difficultyOffset: 2, resolved: false },
        ],
      },
      sanctum: {
        id: 'sanctum',
        name: isVolcano
          ? 'Throne of the Ember Lord'
          : isElven
            ? 'Spire of the Star-Weaver'
            : isDeepDelve
              ? 'Abyssal Brood-Lair'
              : 'Frostpeak Heart',
        subtitle: 'Boss Chamber',
        kind: 'BOSS',
        x: 50,
        y: 8,
        connections: ['antechamber'],
        targetNumber: baseTN + 1,
        backdropIndex: 2,
        description: isVolcano
          ? 'Ignis, Lord of Cinders, towers amid swirling ash!'
          : isElven
            ? 'Sylvaris, the Star-Weaver Archon, weaves blades of cold starlight across the sanctuary!'
            : isDeepDelve
              ? 'The Crystal Broodmother uncoils from the cavern ceiling, jaws dripping venom!'
              : 'Kragos the Crystal Wyrm unfurls across the frozen cavern!',
        cleared: false,
        visited: false,
        lockedBySeal: true,
        choices: [],
      },
    };
    return {
      dungeonId,
      title: isVolcano ? 'Caldera of the Ember Lord' : 'Frostpeak Caverns',
      currentRoomId: 'gate',
      rooms,
      hasSunKey: false,
      bossWeakened: false,
      sunBlessing: false,
      storyJournal: [
        isVolcano
          ? 'You brave the scorching Caldera of the Ember Lord!'
          : 'You enter the freezing depths of Frostpeak Caverns!',
      ],
    };
  }

  const rooms: Record<string, DungeonRoomNode> = {
    gate: {
      id: 'gate',
      name: 'The Shattered Gate',
      subtitle: 'Ruined Dawnwatch Archway',
      kind: 'ENTRANCE',
      x: 50,
      y: 86,
      connections: ['armory', 'shrine'],
      targetNumber: 11,
      backdropIndex: 0,
      description:
        'Iron portcullis teeth hang like broken fangs above the Watchtower Ashenfell threshold. Ash drifts from the upper halls, carrying the scent of old ozone and burnt parchment.',
      cleared: true,
      visited: true,
      choices: [
        {
          id: 'gate_watchman',
          label: 'Search the Fallen Watchman',
          description: 'WIS check (TN 11) — Inspect the Dawnwatch sentinel slumped beside the gate.',
          stat: 'WIS',
          difficultyOffset: 0,
          resolved: false,
        },
      ],
    },
    armory: {
      id: 'armory',
      name: 'The Ruined Armory',
      subtitle: 'Goblin Scavenger Outpost',
      kind: 'COMBAT',
      x: 22,
      y: 62,
      connections: ['gate', 'crypt'],
      targetNumber: 11,
      backdropIndex: 0,
      description:
        'Rusted weapon racks lie overturned across cracked flagstones. Goblin sappers have claimed the forge-alcoves, hurling sling-stones from behind iron shields.',
      cleared: false,
      visited: false,
      choices: [],
    },
    shrine: {
      id: 'shrine',
      name: 'Chapel of the Dimming Sun',
      subtitle: 'Forgotten Dawnwatch Shrine',
      kind: 'STORY',
      x: 78,
      y: 62,
      connections: ['gate', 'bridge'],
      targetNumber: 12,
      backdropIndex: 1,
      description:
        'A bronze sun-brazier flickers weakly in the center of a silent nave. Murals of Captain Valkor kneeling before the Dawn-Crown have been scarred with soot.',
      cleared: true,
      visited: false,
      choices: [
        {
          id: 'shrine_brazier',
          label: 'Rekindle the Sun-Brazier',
          description: 'WIS check (TN 12) — Restore +4 HP to all heroes & gain Sun-Blessing (+1 Attack vs Valkor).',
          stat: 'WIS',
          difficultyOffset: 0,
          resolved: false,
        },
        {
          id: 'shrine_altar',
          label: 'Decipher the Chipped Altar',
          description: 'INT check (TN 11) — Uncover why Valkor broke his oath (+1 Hero Coin).',
          stat: 'INT',
          difficultyOffset: -1,
          resolved: false,
        },
      ],
    },
    crypt: {
      id: 'crypt',
      name: "The Watchman's Crypt",
      subtitle: 'Vault of the Sun-Key',
      kind: 'COMBAT',
      x: 22,
      y: 36,
      connections: ['armory', 'bridge', 'antechamber'],
      targetNumber: 13,
      backdropIndex: 1,
      description:
        'Stone sarcophagi line a frost-rimmed gallery. An undead Bone Shieldbearer and a Necro-Acolyte guard the pedestal holding the Sun-Key.',
      cleared: false,
      visited: false,
      choices: [],
    },
    bridge: {
      id: 'bridge',
      name: 'The Ossuary Bridge',
      subtitle: 'Span Over the Choking Abyss',
      kind: 'COMBAT',
      x: 78,
      y: 36,
      connections: ['shrine', 'crypt', 'antechamber'],
      targetNumber: 13,
      backdropIndex: 1,
      description:
        'A narrow bone-paved span arches over a swirling chasm of necrotic fog. Risen guards patrol the far pilings.',
      cleared: false,
      visited: false,
      choices: [],
    },
    antechamber: {
      id: 'antechamber',
      name: 'The Ash-Choked Antechamber',
      subtitle: 'Threshold of the Obsidian Sanctum',
      kind: 'STORY',
      x: 50,
      y: 26,
      connections: ['crypt', 'bridge', 'sanctum'],
      targetNumber: 14,
      backdropIndex: 2,
      description:
        'Twin obsidian doors stand sealed behind a ring of cold embers. An Oath-Stone etched in Knight-Script stands beside the lock.',
      cleared: true,
      visited: false,
      choices: [
        {
          id: 'ante_hearth',
          label: 'Rest by the Cold Hearth',
          description: 'Catch your breath before the final clash (+5 HP to every hero, once).',
          resolved: false,
        },
        {
          id: 'ante_oathstone',
          label: "Decipher Valkor's Oath-Stone",
          description: 'INT check (TN 14) — Learn Valkor’s true name of sorrow (-6 Boss HP).',
          stat: 'INT',
          difficultyOffset: 0,
          resolved: false,
        },
        {
          id: 'ante_unlock_key',
          label: 'Turn the Sun-Key in the Seal',
          description: 'Requires the Sun-Key from the Watchman’s Crypt to unbar the Boss Sanctum.',
          requiresSunKey: true,
          resolved: false,
        },
        {
          id: 'ante_shatter_seal',
          label: 'Shatter the Sun-Seal by Force',
          description: 'STR check (HARD TN 16) — Smash open the Boss Sanctum without the Sun-Key.',
          stat: 'STR',
          difficultyOffset: 2,
          resolved: false,
        },
      ],
    },
    sanctum: {
      id: 'sanctum',
      name: 'The Obsidian Sanctum',
      subtitle: 'Throne of the Ashen Knight',
      kind: 'BOSS',
      x: 50,
      y: 8,
      connections: ['antechamber'],
      targetNumber: 15,
      backdropIndex: 2,
      description:
        'A towering obsidian throne room lit by a burning ember altar. Valkor, Ashen Knight, rises with his greatsword drawn.',
      cleared: false,
      visited: false,
      lockedBySeal: true,
      choices: [],
    },
  };

  return {
    dungeonId: 'ashenfell',
    title: 'Watchtower Ashenfell',
    currentRoomId: 'gate',
    rooms,
    hasSunKey: false,
    bossWeakened: false,
    sunBlessing: false,
    storyJournal: [
      'You step beneath the Shattered Gate of Watchtower Ashenfell. Captain Valkor’s broken oath has woken the dead—find a way into the Obsidian Sanctum and end his reign.',
    ],
  };
}

export function getVisibleRoomIds(dungeon: DungeonFloorplanState): Set<string> {
  const visible = new Set<string>();
  for (const room of Object.values(dungeon.rooms)) {
    if (room.visited) {
      visible.add(room.id);
      for (const conn of room.connections) {
        visible.add(conn);
      }
    }
  }
  return visible;
}

export function canMoveToDungeonRoom(
  dungeon: DungeonFloorplanState,
  targetRoomId: string
): { ok: true } | { ok: false; reason: string } {
  const current = dungeon.rooms[dungeon.currentRoomId];
  const target = dungeon.rooms[targetRoomId];
  if (!current || !target) return { ok: false, reason: 'Room does not exist.' };
  if (current.id === target.id) return { ok: false, reason: 'Already in this room.' };
  if (!current.connections.includes(targetRoomId)) {
    return { ok: false, reason: 'That chamber is not directly connected.' };
  }
  if (target.lockedBySeal) {
    return {
      ok: false,
      reason: 'The Obsidian Sanctum is sealed! Use the Sun-Key or shatter the seal in the Antechamber.',
    };
  }
  return { ok: true };
}

export function buildEncounterForDungeonRoom(
  roomId: string,
  partySize: number,
  dungeon: DungeonFloorplanState,
  partyLevel = 1,
  gearScore = 0
): { room: DungeonRoomState; enemies: Enemy[] } {
  const scale = Math.max(1, partySize);
  const node = dungeon.rooms[roomId];

  const finalize = (rawEnemies: Enemy[], baseTN: number, roomIndex: number, hazard: DungeonRoomState['hazard']) => {
    const scaled = scaleEncounterForParty(rawEnemies, baseTN, partyLevel, partySize, gearScore);
    return {
      room: {
        roomIndex,
        totalRooms: 4,
        name: node.name,
        subtitle: node.subtitle,
        targetNumber: scaled.targetNumber,
        round: 1,
        hazard,
      },
      enemies: scaled.enemies,
    };
  };

  // The Frostbound Citadel of Vael-Rime: 7 escalating icy northern Mega-Dungeon floors
  if (dungeon.dungeonId === 'vael_rime') {
    const fl = Math.max(1, Math.min(7, dungeon.megaFloor ?? 1)) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
    const meta = VAEL_RIME_FLOOR_META[fl];
    const floorBoost = (e: Enemy): Enemy => ({
      ...e,
      maxHp: Math.round(e.maxHp * (1 + (fl - 1) * 0.22)),
      hp: Math.round(e.maxHp * (1 + (fl - 1) * 0.22)),
      attackBonus: e.attackBonus + Math.floor((fl - 1) * 0.75),
      damageBonus: e.damageBonus + Math.floor((fl - 1) * 0.65),
    });

    if (roomId === 'guardhall') {
      const ids =
        fl <= 2
          ? ['rime_wraith', 'glacier_stalker', 'rime_wraith']
          : fl <= 4
            ? ['frost_juggernaut', 'glacier_stalker', 'rime_wraith']
            : ['frost_juggernaut', 'glacier_stalker', 'rime_wraith', 'frost_juggernaut'];
      const pack = ids.slice(0, scale >= 3 ? ids.length : Math.min(3, ids.length)).map((id) => floorBoost(createEnemyFromBestiary(id)));
      return finalize(pack, meta.baseTn, 2, null);
    }

    if (roomId === 'crypt') {
      const ids =
        fl <= 3
          ? ['glacier_stalker', 'rime_wraith', 'frost_juggernaut']
          : ['frost_juggernaut', 'frost_juggernaut', 'rime_wraith'];
      const pack = ids.map((id) => floorBoost(createEnemyFromBestiary(id)));
      return finalize(pack, meta.baseTn + 1, 2, {
        name: 'Biting Glacial Gale',
        everyNRounds: 2,
        nextTriggerRound: 2,
        targetZone: 'RANGED',
        damage: 2 + Math.floor(fl / 2),
        description: `Sub-zero winds lash the Ranged zone every 2 rounds (${2 + Math.floor(fl / 2)} DMG).`,
      });
    }

    // Floor Boss Vault (Floors 1..7)
    const bossId =
      fl === 7
        ? 'vael_rime_monarch'
        : fl >= 4
          ? 'frost_juggernaut'
          : fl >= 2
            ? 'glacier_stalker'
            : 'rime_wraith';
    const boss = floorBoost(
      createEnemyFromBestiary(bossId, Math.random, {
        name: meta.bossName,
        isBoss: true,
        zone: 'ENEMY_FRONTLINE',
      })
    );
    boss.maxHp = Math.round(boss.maxHp * (fl === 7 ? 1.5 : 1.35)) - (dungeon.bossWeakened ? 6 : 0);
    boss.hp = Math.max(12, boss.maxHp);
    const escorts =
      fl === 7
        ? [floorBoost(createEnemyFromBestiary('frost_juggernaut')), floorBoost(createEnemyFromBestiary('rime_wraith'))]
        : [floorBoost(createEnemyFromBestiary(fl >= 4 ? 'glacier_stalker' : 'rime_wraith'))];
    return finalize([boss, ...escorts], meta.baseTn + 1, 2, {
      name: 'Vael-Rime’s Hoarfrost Pulse',
      everyNRounds: 2,
      nextTriggerRound: 2,
      targetZone: 'FORWARD',
      damage: 2 + Math.floor(fl / 2),
      description: `Razor ice shards sweep the Forward zone every 2 rounds (${2 + Math.floor(fl / 2)} DMG).`,
    });
  }

  // The Black Spire of Mor-Kael: 5 escalating haunted Mega-Dungeon floors
  if (dungeon.dungeonId === 'mor_kael') {
    const fl = (Math.max(1, Math.min(5, dungeon.megaFloor ?? 1)) as 1 | 2 | 3 | 4 | 5);
    const meta = MOR_KAEL_FLOOR_META[fl];
    const floorBoost = (e: Enemy): Enemy => ({
      ...e,
      maxHp: Math.round(e.maxHp * (1 + (fl - 1) * 0.24)),
      hp: Math.round(e.maxHp * (1 + (fl - 1) * 0.24)),
      attackBonus: e.attackBonus + Math.floor((fl - 1) * 0.8),
      damageBonus: e.damageBonus + Math.floor((fl - 1) * 0.7),
    });

    if (roomId === 'guardhall') {
      const ids =
        fl === 1
          ? ['ash_spectre', 'ash_spectre', 'dread_stalker']
          : fl === 2
            ? ['lantern_wraith', 'dread_stalker', 'ash_spectre']
            : fl === 3
              ? ['spire_revenant', 'lantern_wraith', 'dread_stalker']
              : ['spire_revenant', 'lantern_wraith', 'dread_stalker', 'ash_spectre'];
      const pack = ids.slice(0, scale >= 3 ? ids.length : Math.min(3, ids.length)).map((id) => floorBoost(createEnemyFromBestiary(id)));
      return finalize(pack, meta.baseTn, 3, null);
    }

    if (roomId === 'crypt') {
      const ids =
        fl <= 2
          ? ['dread_stalker', 'lantern_wraith', 'ash_spectre']
          : ['spire_revenant', 'spire_revenant', 'lantern_wraith'];
      const pack = ids.map((id) => floorBoost(createEnemyFromBestiary(id)));
      return finalize(pack, meta.baseTn + 1, 3, {
        name: 'Whispering Ash-Draft',
        everyNRounds: 2,
        nextTriggerRound: 2,
        targetZone: 'RANGED',
        damage: 2 + Math.floor(fl / 2),
        description: `Spectral drafts chill the Ranged zone every 2 rounds (${2 + Math.floor(fl / 2)} DMG).`,
      });
    }

    // Floor Boss Sanctum (Floors 1..5)
    const bossId =
      fl === 5
        ? 'mor_kael_sovereign'
        : fl >= 3
          ? 'spire_revenant'
          : fl === 2
            ? 'lantern_wraith'
            : 'ash_spectre';
    const boss = floorBoost(
      createEnemyFromBestiary(bossId, Math.random, {
        name: meta.bossName,
        isBoss: true,
        zone: 'ENEMY_FRONTLINE',
      })
    );
    boss.maxHp = Math.round(boss.maxHp * (fl === 5 ? 1.45 : 1.35)) - (dungeon.bossWeakened ? 6 : 0);
    boss.hp = Math.max(10, boss.maxHp);
    const escorts =
      fl === 5
        ? [floorBoost(createEnemyFromBestiary('lantern_wraith')), floorBoost(createEnemyFromBestiary('dread_stalker'))]
        : [floorBoost(createEnemyFromBestiary(fl >= 3 ? 'lantern_wraith' : 'ash_spectre'))];
    return finalize([boss, ...escorts], meta.baseTn + 1, 3, {
      name: 'Mor-Kael’s Soul-Tempest',
      everyNRounds: 2,
      nextTriggerRound: 2,
      targetZone: 'FORWARD',
      damage: 2 + Math.floor(fl / 2),
      description: `Soul-fire lashes the Forward zone every 2 rounds (${2 + Math.floor(fl / 2)} DMG).`,
    });
  }

  if (roomId === 'armory' || roomId === 'sludge_hall' || roomId === 'guardhall') {
    const packIds =
      dungeon.dungeonId === 'mirehold'
        ? scale >= 3
          ? ['bog_lurker', 'broodfang_spider', 'venom_spitter', 'crypt_ghoul']
          : ['bog_lurker', 'broodfang_spider', 'venom_spitter']
        : dungeon.dungeonId === 'starlit_sanctum'
          ? scale >= 3
            ? ['moon_arch_sentinel', 'sylvan_shade', 'sylvan_shade', 'winterfang_alpha']
            : ['moon_arch_sentinel', 'sylvan_shade', 'sylvan_shade']
          : dungeon.dungeonId === 'deep_delve'
            ? scale >= 3
              ? ['deepstone_ettin', 'cavern_stalker', 'cavern_stalker', 'venom_spitter']
              : ['deepstone_ettin', 'cavern_stalker', 'cavern_stalker']
            : dungeon.dungeonId === 'frostpeak'
          ? scale >= 3
            ? ['iron_dwarf_berserker', 'orc_cleaver', 'goblin_sapper', 'dire_wolf']
            : ['iron_dwarf_berserker', 'orc_cleaver', 'goblin_sapper']
          : dungeon.dungeonId === 'caldera'
            ? scale >= 3
              ? ['obsidian_gargoyle', 'bone_knight', 'cinder_pyromancer', 'ash_cultist']
              : ['obsidian_gargoyle', 'bone_knight', 'cinder_pyromancer']
            : scale >= 3
              ? ['orc_cleaver', 'goblin_skitterer', 'goblin_sapper', 'goblin_hex_shaman']
              : ['orc_cleaver', 'goblin_skitterer', 'goblin_sapper'];
    const enemies: Enemy[] = packIds.map((id) => createEnemyFromBestiary(id));
    return finalize(enemies, node.targetNumber, node.backdropIndex, {
      name: 'Crumbling Archway',
      description: 'Every 3 rounds, falling masonry strikes the Defensive zone for 2 damage.',
      everyNRounds: 3,
      nextTriggerRound: 3,
      targetZone: 'DEFENSIVE',
      damage: 2,
    });
  }

  if (roomId === 'crypt') {
    const packIds =
      dungeon.dungeonId === 'mirehold'
        ? scale >= 3
          ? ['crypt_ghoul', 'broodfang_spider', 'mire_hag']
          : ['crypt_ghoul', 'mire_hag']
        : dungeon.dungeonId === 'starlit_sanctum'
          ? scale >= 3
            ? ['moon_arch_sentinel', 'sylvan_shade', 'chain_wraith']
            : ['moon_arch_sentinel', 'sylvan_shade']
          : dungeon.dungeonId === 'deep_delve'
            ? scale >= 3
              ? ['cavern_stalker', 'deepstone_ettin', 'broodfang_spider']
              : ['cavern_stalker', 'deepstone_ettin']
            : dungeon.dungeonId === 'frostpeak'
          ? scale >= 3
            ? ['winterfang_alpha', 'dire_wolf', 'obsidian_gargoyle']
            : ['winterfang_alpha', 'dire_wolf']
          : dungeon.dungeonId === 'caldera'
            ? scale >= 3
              ? ['bone_knight', 'dread_wraith', 'necromancer_acolyte']
              : ['bone_knight', 'necromancer_acolyte']
            : scale >= 3
              ? ['bone_knight', 'dire_wolf', 'necromancer_acolyte']
              : ['bone_knight', 'necromancer_acolyte'];
    const enemies: Enemy[] = packIds.map((id) => createEnemyFromBestiary(id));
    return finalize(enemies, node.targetNumber, node.backdropIndex, null);
  }

  if (roomId === 'bridge') {
    const packIds =
      dungeon.dungeonId === 'mirehold'
        ? ['cave_troll', 'bog_lurker', 'mire_hag']
        : dungeon.dungeonId === 'starlit_sanctum'
          ? ['moon_arch_sentinel', 'sylvan_shade', 'chain_wraith']
          : dungeon.dungeonId === 'deep_delve'
            ? ['deepstone_ettin', 'cavern_stalker', 'cave_troll']
            : dungeon.dungeonId === 'frostpeak'
          ? ['cave_troll', 'iron_dwarf_berserker', 'goblin_sapper']
          : dungeon.dungeonId === 'caldera'
            ? ['foundry_slag_golem', 'obsidian_gargoyle', 'cinder_pyromancer']
            : ['bone_knight', 'crypt_ghoul', 'dread_wraith'];
    const enemies: Enemy[] = packIds.map((id) => createEnemyFromBestiary(id));
    return finalize(enemies, node.targetNumber, node.backdropIndex, {
      name: 'Choking Miasma',
      description: 'Every 2 rounds, necrotic fog deals 2 damage to heroes in Forward.',
      everyNRounds: 2,
      nextTriggerRound: 2,
      targetZone: 'FORWARD',
      damage: 2,
    });
  }

  if (dungeon.dungeonId === 'starlit_sanctum' || dungeon.dungeonId === 'deep_delve') {
    const isElven = dungeon.dungeonId === 'starlit_sanctum';
    const bossEntryId = isElven ? 'thorn_crown_dryad' : 'crystal_broodmother';
    const guardId = isElven ? 'moon_arch_sentinel' : 'cavern_stalker';
    const boss = createEnemyFromBestiary(bossEntryId, undefined, { isBoss: true });
    if (dungeon.bossWeakened) {
      boss.maxHp = Math.max(12, boss.maxHp - 6);
      boss.hp = boss.maxHp;
    }
    const enemies: Enemy[] = [boss, createEnemyFromBestiary(guardId)];
    return finalize(enemies, node.targetNumber, node.backdropIndex, {
      name: isElven ? 'Starlit Bramble Surge' : 'Falling Crystal Shards',
      description: 'Every 2 rounds, frontier magic lashes heroes in Forward for 3 damage.',
      everyNRounds: 2,
      nextTriggerRound: 2,
      targetZone: 'FORWARD',
      damage: 3,
    });
  }

  // SANCTUM BOSS
  const bossName =
    dungeon.dungeonId === 'mirehold'
      ? 'Tide-Warden Skarr'
      : dungeon.dungeonId === 'frostpeak'
        ? 'Kragos, Crystal Wyrm'
        : dungeon.dungeonId === 'caldera'
          ? 'Ignis, Lord of Cinders'
          : 'Valkor, Ashen Knight';
  const baseValkorHp = 24 - (dungeon.bossWeakened ? 6 : 0);
  const enemies: Enemy[] = [
    {
      id: uid('enemy'),
      name: bossName,
      zone: 'ENEMY_FRONTLINE',
      hearts: 3,
      maxHp: baseValkorHp,
      hp: baseValkorHp,
      attackBonus: 5,
      attackKind: 'MELEE',
      effortDie: 10,
      damageBonus: 2,
      isBoss: true,
      intent: 'Boss Cleave (d10+2)',
    },
    {
      id: uid('enemy'),
      name: 'Cultist Chanter',
      zone: 'ENEMY_BACKLINE',
      hearts: 1,
      maxHp: 10,
      hp: 10,
      attackBonus: 4,
      attackKind: 'RANGED_SPELL',
      effortDie: 6,
      damageBonus: 2,
      intent: 'Hexfire (d6+2, hits Ranged)',
    },
  ];
  if (scale >= 3) {
    enemies.push({
      id: uid('enemy'),
      name: 'Ashen Vanguard',
      zone: 'ENEMY_FRONTLINE',
      hearts: 2,
      maxHp: 15,
      hp: 15,
      attackBonus: 4,
      attackKind: 'MELEE',
      effortDie: 6,
      damageBonus: 2,
      intent: 'Obsidian Pike (d6+2)',
    });
  }

  return finalize(enemies, node.targetNumber, 2, {
    name: 'Altar Shockwave',
    description: 'Every 2 rounds, dark embers scorch Forward for 2 damage.',
    everyNRounds: 2,
    nextTriggerRound: 2,
    targetZone: 'FORWARD',
    damage: 2,
  });
}

export function resolveRoomChoice(params: {
  dungeon: DungeonFloorplanState;
  heroes: Hero[];
  choiceId: string;
  actorHeroId: string;
  round?: number;
  rng?: RngFn;
}): { ok: true; event: CombatEvent } | { ok: false; reason: string } {
  const { dungeon, heroes, choiceId, actorHeroId } = params;
  const round = params.round ?? 1;
  const rng = params.rng ?? defaultRng;

  const room = dungeon.rooms[dungeon.currentRoomId];
  if (!room) return { ok: false, reason: 'Room not found.' };
  const choice = room.choices.find((c) => c.id === choiceId);
  if (!choice) return { ok: false, reason: 'Choice not found.' };
  if (choice.resolved) return { ok: false, reason: 'Already resolved.' };

  const hero = heroes.find((h) => h.id === actorHeroId) ?? heroes[0];
  if (!hero) return { ok: false, reason: 'No hero available.' };

  if (choice.requiresSunKey && !dungeon.hasSunKey) {
    return { ok: false, reason: 'You do not have the Sun-Key yet (check the Watchman’s Crypt).' };
  }

  // Non-roll choices
  if (choice.id === 'ante_hearth') {
    choice.resolved = true;
    for (const h of heroes) {
      h.hp = Math.min(h.maxHp, h.hp + 5);
      h.dyingTimer = null;
    }
    dungeon.storyJournal.push('The party rests beside the Cold Hearth, tending wounds (+5 HP to all heroes).');
    return {
      ok: true,
      event: {
        id: uid('evt', rng),
        timestamp: Date.now(),
        round,
        actorId: hero.id,
        actorName: hero.name,
        actorSide: 'HERO',
        vfxKind: 'HEAL_PRAYER',
        summary: 'The party rests by the Cold Hearth (+5 HP to all heroes).',
      },
    };
  }

  if (choice.id === 'ante_unlock_key') {
    choice.resolved = true;
    dungeon.rooms.sanctum.lockedBySeal = false;
    const shatter = room.choices.find((c) => c.id === 'ante_shatter_seal');
    if (shatter) shatter.resolved = true;
    dungeon.storyJournal.push('The Sun-Key turns with a resonant chime — the Obsidian Sanctum doors swing wide!');
    return {
      ok: true,
      event: {
        id: uid('evt', rng),
        timestamp: Date.now(),
        round,
        actorId: hero.id,
        actorName: hero.name,
        actorSide: 'GM',
        summary: `${hero.name} turns the Sun-Key! The Obsidian Sanctum is unlocked.`,
      },
    };
  }

  // Skill Check Choice
  const statKey = choice.stat ?? 'WIS';
  const statBonus = getHeroStat(hero, statKey);
  const tn = room.targetNumber + (choice.difficultyOffset ?? 0);
  const d20 = rollDie(20, rng);
  const isCrit = d20 === 20;
  const total = d20 + statBonus;
  const isHit = isCrit || (d20 !== 1 && total >= tn);

  choice.resolved = true;

  if (!isHit) {
    dungeon.storyJournal.push(`${hero.name} attempted "${choice.label}" and failed (${total} vs TN ${tn}).`);
    return {
      ok: true,
      event: {
        id: uid('evt', rng),
        timestamp: Date.now(),
        round,
        actorId: hero.id,
        actorName: hero.name,
        actorSide: 'HERO',
        d20Roll: d20,
        statBonus,
        targetNumber: tn,
        isHit: false,
        isCrit: false,
        summary: `${hero.name} fails ${choice.label} (${total} vs TN ${tn}).`,
      },
    };
  }

  // Success effects!
  let summary = `${hero.name} succeeds at ${choice.label} (${total} vs TN ${tn})!`;
  if (choice.id === 'gate_watchman') {
    hero.heroCoins = Math.min(1, hero.heroCoins + 1);
    dungeon.storyJournal.push(
      'In the fallen watchman’s fist you find a tarnished Dawnwatch Coin (+1 Hero Coin) and a note: "The Sun-Key lies in the Crypt."'
    );
    summary += ' Found +1 Hero Coin & Crypt clue!';
  } else if (choice.id === 'shrine_brazier') {
    dungeon.sunBlessing = true;
    for (const h of heroes) {
      if (h.isDead) continue;
      h.hp = Math.min(h.maxHp, h.hp + 4);
      h.dyingTimer = null;
      h.isUnconscious = false;
    }
    const restored = restoreHeroSpells(heroes, 2);
    dungeon.storyJournal.push(
      `The Sun-Brazier roars to life! Warmth restores +4 HP to the party, grants the Sun-Blessing${restored > 0 ? `, and recovers ${restored} lost spell/prayer(s)` : ''}.`
    );
    summary += ` +4 HP to all & Sun-Blessing${restored > 0 ? ` (+${restored} Spell/Prayer restored!)` : ''}!`;
  } else if (choice.id === 'shrine_altar') {
    hero.heroCoins = Math.min(1, hero.heroCoins + 1);
    dungeon.storyJournal.push(
      'The chipped altar reveals Valkor’s tragedy: he forged the Ash-Pact to save his garrison from frost, only to doom them all (+1 Hero Coin).'
    );
    summary += ' Learned Valkor’s secret (+1 Hero Coin)!';
  } else if (choice.id === 'ante_oathstone') {
    dungeon.bossWeakened = true;
    dungeon.storyJournal.push(
      'Deciphering the Oath-Stone reveals Valkor’s true oath—speaking it will shatter his guard (-6 Boss HP in the Sanctum)!'
    );
    summary += ' Valkor weakened (-6 Boss HP)!';
  } else if (choice.id === 'ante_shatter_seal') {
    dungeon.rooms.sanctum.lockedBySeal = false;
    const keyChoice = room.choices.find((c) => c.id === 'ante_unlock_key');
    if (keyChoice) keyChoice.resolved = true;
    dungeon.storyJournal.push(
      `${hero.name} shatters the Sun-Seal with sheer might! The Obsidian Sanctum stands open.`
    );
    summary += ' The Obsidian Sanctum is broken open!';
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
      vfxKind: choice.id === 'shrine_brazier' ? 'HEAL_PRAYER' : 'SUPPORT',
      d20Roll: d20,
      statBonus,
      targetNumber: tn,
      isHit: true,
      isCrit,
      summary,
    },
  };
}

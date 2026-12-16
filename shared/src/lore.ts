import type { CodexEntry, OverlandState } from './types.js';

export const REALM_CODEX: CodexEntry[] = [
  {
    id: 'history_sundering',
    category: 'HISTORY',
    title: 'The Sundering of the Four Seals',
    text: 'Ages ago, four Dawn-Wardens forged the Sun-Crown to seal Ignis beneath the Caldera. When the Crown shattered, each Warden succumbed to Ash, Mire, Frost, or Cinder.',
  },
  {
    id: 'history_dawnwatch',
    category: 'HISTORY',
    title: 'The Fall of the Dawnwatch',
    text: 'The knights who guarded the borders during the Sundering died to a man. Their stubborn spirits still gather at The Crooked Raven.',
  },
  {
    id: 'history_humanity_alone',
    category: 'HISTORY',
    title: 'Humanity Stands Alone',
    text: 'After the Sundering, the elder races—elves, dwarves, halflings, and older folk—were driven out into the far reaches of the realm: the deep boughs, high crags, and sunken mires. Though they rarely set foot near Wick, scouts and warbands are still encountered out in the wilds.',
  },
  {
    id: 'settlement_alderhold',
    category: 'SETTLEMENT',
    title: 'Wick, Last Bastion',
    text: 'Built around an intact shard of the Sun-Crown, Wick’s walls still turn back the ash-wind while mercenaries, priests, and hedge wizards prepare.',
  },
  {
    id: 'settlement_briarwood',
    category: 'SETTLEMENT',
    title: 'Briarwood Hamlet',
    text: 'Loggers here fell ancient iron-pines to shore up Wick’s gates, though whispers say old druid shrines still glow beneath the roots.',
  },
  {
    id: 'settlement_saltwatch',
    category: 'SETTLEMENT',
    title: 'Saltwatch Port',
    text: 'Since the Sundering, the Sundering Sea has turned bitter and black; only Saltwatch’s lighthouse keeps coastal raiders at bay.',
  },
  {
    id: 'settlement_stonehelm',
    category: 'SETTLEMENT',
    title: 'Stonehelm Hold',
    text: 'A human mountain gatehouse watching the northern passes since the dwarven clans were pushed deep into the high crags around Frostpeak.',
  },
  {
    id: 'settlement_mirecross',
    category: 'SETTLEMENT',
    title: 'Mirecross',
    text: 'Stilt-walkers trade bog-iron and alchemy herbs here, never venturing south after dusk when Mirehold’s bells toll underwater.',
  },
  {
    id: 'settlement_emberwatch',
    category: 'SETTLEMENT',
    title: 'Emberwatch',
    text: 'The easternmost fortress built of quenched basalt; its garrison watches the Caldera sky for the Ember Lord’s rising.',
  },
  {
    id: 'warden_valkor',
    category: 'WARDEN',
    title: 'Valkor, Warden of Ash',
    text: 'Once Captain of the Dawnwatch, Valkor forged an Ash-Pact to save his freezing garrison—dooming Watchtower Ashenfell to eternal cinders.',
  },
  {
    id: 'warden_skarr',
    category: 'WARDEN',
    title: 'Tide-Warden Skarr',
    text: 'Keeper of the Southern Floodgates. When the Mire swallowed his vault, Skarr drowned rather than abandon the Tide-Crown, rising as its undead sentinel.',
  },
  {
    id: 'warden_kragos',
    category: 'WARDEN',
    title: 'Kragos, the Crystal Wyrm',
    text: 'A slumbering mountain drake whose scales froze into living frost-quartz when the Northern Seal cracked.',
  },
  {
    id: 'warden_ignis',
    category: 'WARDEN',
    title: 'Ignis, Lord of Cinders',
    text: 'The primordial titan bound at the heart of the Caldera. Every fallen Seal feeds his furnace.',
  },
  {
    id: 'ghost_stefan',
    category: 'GHOST',
    title: 'Stephan Strongblade & the Old Guard',
    text: 'Stephan Strongblade, Merad Rogmoth, Nowhere Jones, and Mellion held the western road during the Sundering. Alongside Xian behind the hearth-screen, they still welcome new adventurers at The Crooked Raven.',
  },
  {
    id: 'ghost_banjo_liblo',
    category: 'GHOST',
    title: 'Banjo & Liblo’s Wager',
    text: 'Banjo Bobbyknocker’s vicious dark sorcery, Joe Blackmagic’s sparks, Caghoooul’s skeletal ravens, Rat Malarion’s nimble fingers, and Stink Tabooger’s reckless charges all live on at The Crooked Raven—and Liblo still swears he never cheats at dice.',
  },
  {
    id: 'bleakmoor_fells',
    category: 'HISTORY',
    title: 'The Bleakmoor (Witch-Fells)',
    text: 'North of Stonehelm Pass lie the wind-scoured moors of the Bleakmoor, where hill-covens keep the old dark alive and travellers carry salt and cold iron.',
  },
  {
    id: 'alden_grime',
    category: 'SETTLEMENT',
    title: 'Master Alden Grime',
    text: 'The grim Ward-Master of Rowan-Hedge Cottage. For forty winters he has bound boggarts and witches into thirteen iron-lidded pits in his moorland orchard.',
  },
  {
    id: 'morwenna_blackshoe',
    category: 'SETTLEMENT',
    title: 'Morwenna Blackshoe',
    text: 'A sharp-tongued young half-witch who haunts the Malkin Standing Stones. Though Alden distrusts her pointed shoes, she risks her neck to warn travellers of coven traps.',
  },
  {
    id: 'thirteen_pits',
    category: 'HISTORY',
    title: 'The Thirteen Iron-Bound Pits',
    text: 'Beneath the heather of Bleakmoor lie thirteen stone-lined pits sealed with salt, rowan ash, and iron bars. When the First Seal cracked, the thirteenth lid split open.',
  },
  {
    id: 'mother_griselda',
    category: 'WARDEN',
    title: 'Mother Griselda of the Thirteen Pits',
    text: 'An ancient coven matriarch who ruled the northern hills before the Sun-Crown fell. Only salt, silver chain, and iron can bind her back inside the Pendle Witch-Well.',
  },
  {
    id: 'history_mor_kael',
    category: 'WARDEN',
    title: 'The Black Spire of Mor-Kael',
    text: 'Far east of Wick, where the sky chokes with ash, the first traitor of the Sun-Crown raised a five-tier obsidian spire. Ghosts, wraiths, and dread horrors haunt every stairwell—and Mor-Kael still sits upon the Hollow Throne at Floor 5.',
  },
  {
    id: 'settlement_sootfall',
    category: 'SETTLEMENT',
    title: 'Sootfall, The Ash-Shanty',
    text: 'Three leagues west of the Black Spire clings Sootfall: crooked shacks, grey stew, sputtering torches, and an ash-stained shrine where battered adventurers limp back between descents.',
  },
  {
    id: 'history_vael_rime',
    category: 'WARDEN',
    title: 'The Frostbound Citadel of Vael-Rime',
    text: 'Carved seven tiers deep into the northern glacier beyond Frostpeak, Vael-Rime’s frozen citadel preserves an undying court of rime-wraiths, glacier stalkers, and frost-forged juggernauts. Each stair descends into colder silence—until the Glacier Monarch’s Vault on Floor 7.',
  },
];

export function unlockCodex(
  overland: OverlandState | null | undefined,
  entryId: string
): CodexEntry | null {
  if (!overland) return null;
  if (!overland.unlockedCodexIds) overland.unlockedCodexIds = [];
  if (overland.unlockedCodexIds.includes(entryId)) return null;
  const entry = REALM_CODEX.find((e) => e.id === entryId);
  if (!entry) return null;
  overland.unlockedCodexIds.push(entryId);
  return entry;
}

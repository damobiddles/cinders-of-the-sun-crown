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
    text: 'When the Four Seals cracked, the elder races—elves of the deep boughs, dwarves of the iron roots, and halflings of the river-mist—were bound by ancient oaths to the Wardens. Only mortal humanity refused the pacts, fighting tooth and steel from Alderhold.',
  },
  {
    id: 'settlement_alderhold',
    category: 'SETTLEMENT',
    title: 'Alderhold, Last Bastion',
    text: 'Built around an intact shard of the Sun-Crown, Alderhold’s walls still turn back the ash-wind while mercenaries, priests, and hedge wizards prepare.',
  },
  {
    id: 'settlement_briarwood',
    category: 'SETTLEMENT',
    title: 'Briarwood Hamlet',
    text: 'Loggers here fell ancient iron-pines to shore up Alderhold’s gates, though whispers say old druid shrines still glow beneath the roots.',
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
    text: 'Dwarven masons sealed their lower halls after Kragos awoke in Frostpeak, holding only the high gatehouse.',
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
    title: 'Stefan Strongblade & the Old Guard',
    text: 'Stefan, Kagool, and Mellion held the western road during the Sundering. Though long dead, they still test new heroes at the Blue Feather Inn.',
  },
  {
    id: 'ghost_banjo_liblo',
    category: 'GHOST',
    title: 'Banjo & Liblo’s Wager',
    text: 'Banjo Bobbynocker’s botched resurrection spell bound half the Inn’s regulars in spectral form—and Liblo still owes everyone gold.',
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

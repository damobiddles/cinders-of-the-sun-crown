import type { BountyState, Enemy, OverlandState } from './types.js';

export function buildInitialBounties(): BountyState[] {
  return [
    {
      id: 'b_briarwood',
      settlementId: 'briarwood',
      settlementName: 'Briarwood Hamlet',
      title: 'Highwaymen of the Pines',
      description: 'Defeat 3 Bandits, Brigands, or Highway Archers.',
      kind: 'KILL_ENEMY',
      targetKeywords: ['bandit', 'brigand', 'archer'],
      progress: 0,
      goal: 3,
      rewardGold: 55,
      rewardXp: 80,
      status: 'AVAILABLE',
    },
    {
      id: 'b_saltwatch',
      settlementId: 'saltwatch',
      settlementName: 'Saltwatch Port',
      title: 'Coastal Cutthroats',
      description: 'Defeat 3 Cutthroats or Brigands along the western roads.',
      kind: 'KILL_ENEMY',
      targetKeywords: ['cutthroat', 'brigand', 'bandit'],
      progress: 0,
      goal: 3,
      rewardGold: 55,
      rewardXp: 80,
      status: 'AVAILABLE',
    },
    {
      id: 'b_reedford',
      settlementId: 'reedford',
      settlementName: 'Reedford Crossing',
      title: 'Goblin Sappers at the Bridge',
      description: 'Defeat 3 Goblins raiding near Watchtower Ashenfell.',
      kind: 'KILL_ENEMY',
      targetKeywords: ['goblin'],
      progress: 0,
      goal: 3,
      rewardGold: 60,
      rewardXp: 90,
      status: 'AVAILABLE',
    },
    {
      id: 'b_oakhaven',
      settlementId: 'oakhaven',
      settlementName: 'Oakhaven',
      title: 'Plains Patrol',
      description: 'Defeat 4 Bandits, Goblins, or Skeletons.',
      kind: 'KILL_ENEMY',
      targetKeywords: ['bandit', 'brigand', 'goblin', 'bone', 'grave'],
      progress: 0,
      goal: 4,
      rewardGold: 70,
      rewardXp: 100,
      status: 'AVAILABLE',
    },
    {
      id: 'b_mirecross',
      settlementId: 'mirecross',
      settlementName: 'Mirecross',
      title: 'Bog-Lurker Menace',
      description: 'Defeat 3 Bog Lurkers or Mire Spitters.',
      kind: 'KILL_ENEMY',
      targetKeywords: ['bog', 'mire', 'lurker', 'spitter'],
      progress: 0,
      goal: 3,
      rewardGold: 75,
      rewardXp: 110,
      status: 'AVAILABLE',
    },
    {
      id: 'b_duskport',
      settlementId: 'duskport',
      settlementName: 'Duskport',
      title: 'Sunken Vault Bounty',
      description: 'Clear the Sunken Vault of Mirehold.',
      kind: 'DUNGEON_CLEAR',
      targetKeywords: ['mirehold'],
      progress: 0,
      goal: 1,
      rewardGold: 130,
      rewardXp: 180,
      status: 'AVAILABLE',
    },
    {
      id: 'b_stonehelm',
      settlementId: 'stonehelm',
      settlementName: 'Stonehelm Hold',
      title: 'Crag-Beast Cull',
      description: 'Defeat 3 Crag Ravagers or Ash Cultists.',
      kind: 'KILL_ENEMY',
      targetKeywords: ['crag', 'ash', 'cultist'],
      progress: 0,
      goal: 3,
      rewardGold: 80,
      rewardXp: 120,
      status: 'AVAILABLE',
    },
    {
      id: 'b_highcrag',
      settlementId: 'highcrag',
      settlementName: 'Highcrag Outpost',
      title: "Crystal Wyrm's Hoard",
      description: 'Clear Frostpeak Caverns.',
      kind: 'DUNGEON_CLEAR',
      targetKeywords: ['frostpeak'],
      progress: 0,
      goal: 1,
      rewardGold: 160,
      rewardXp: 220,
      status: 'AVAILABLE',
    },
    {
      id: 'b_ashford',
      settlementId: 'ashford',
      settlementName: 'Ashford',
      title: 'Badlands Ash-Cult',
      description: 'Defeat 3 Ash Cultists or Crag Ravagers.',
      kind: 'KILL_ENEMY',
      targetKeywords: ['ash', 'cultist', 'crag'],
      progress: 0,
      goal: 3,
      rewardGold: 85,
      rewardXp: 130,
      status: 'AVAILABLE',
    },
    {
      id: 'b_emberwatch',
      settlementId: 'emberwatch',
      settlementName: 'Emberwatch',
      title: 'Ashen Citadel',
      description: 'Clear the Caldera of the Ember Lord.',
      kind: 'DUNGEON_CLEAR',
      targetKeywords: ['caldera'],
      progress: 0,
      goal: 1,
      rewardGold: 250,
      rewardXp: 350,
      status: 'AVAILABLE',
    },
  ];
}

export function advanceBountiesOnKills(
  overland: OverlandState,
  defeatedEnemies: Enemy[]
): string[] {
  const updates: string[] = [];
  for (const b of overland.bounties ?? []) {
    if (b.status !== 'ACTIVE' || b.kind !== 'KILL_ENEMY') continue;
    let hits = 0;
    for (const e of defeatedEnemies) {
      const lower = e.name.toLowerCase();
      if (b.targetKeywords.some((kw) => lower.includes(kw))) {
        hits += 1;
      }
    }
    if (hits > 0) {
      b.progress = Math.min(b.goal, b.progress + hits);
      if (b.progress >= b.goal) {
        b.status = 'READY';
        updates.push(`Bounty Ready: "${b.title}" — turn in at any Tavern!`);
      }
    }
  }
  return updates;
}

export function advanceBountiesOnDungeonClear(
  overland: OverlandState,
  dungeonId: string
): string[] {
  const updates: string[] = [];
  for (const b of overland.bounties ?? []) {
    if (b.status !== 'ACTIVE' || b.kind !== 'DUNGEON_CLEAR') continue;
    if (b.targetKeywords.includes(dungeonId)) {
      b.progress = b.goal;
      b.status = 'READY';
      updates.push(`Bounty Ready: "${b.title}" — turn in at any Tavern!`);
    }
  }
  return updates;
}

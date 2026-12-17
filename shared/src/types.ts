export type PlayerZone = 'RANGED' | 'DEFENSIVE' | 'FORWARD';
export type EnemyZone = 'ENEMY_FRONTLINE' | 'ENEMY_BACKLINE';
export type ZoneId = PlayerZone | EnemyZone;

export type HeroClassId = 'WARRIOR' | 'RANGER' | 'MAGE' | 'CLERIC';
export type StatKey = 'STR' | 'DEX' | 'CON' | 'INT' | 'WIS' | 'CHA';
export type AbilityKind =
  | 'MELEE'
  | 'BALLISTIC'
  | 'RANGED_SPELL'
  | 'PRAYER'
  | 'HEAL_PRAYER'
  | 'SUPPORT';

export type EffortDie = 4 | 6 | 8 | 10 | 12;
export type TargetScope = 'ENEMY' | 'ALLY' | 'ENEMY_LANE' | 'SELF' | 'ALL_ALLIES';
export type GameMode = 'CAMPAIGN' | 'DUNGEON' | 'SKIRMISH';
export type RoomPhase =
  | 'LOBBY'
  | 'OVERLAND'
  | 'TOWN'
  | 'EXPLORE'
  | 'COMBAT'
  | 'LOOT_DRAFT'
  | 'VICTORY'
  | 'DEFEAT';

export interface ZoneMeta {
  id: PlayerZone;
  label: string;
  acMod: number;
  dmgMod: number;
  description: string;
  allowedKinds: AbilityKind[] | 'ALL';
}

export interface Stats {
  STR: number;
  DEX: number;
  CON: number;
  INT: number;
  WIS: number;
  CHA: number;
}

export interface Ability {
  id: string;
  name: string;
  kind: AbilityKind;
  stat: StatKey;
  effortDie: EffortDie;
  targetScope: TargetScope;
  difficultyOffset: number; // -3 Easy, 0 Standard, +3 Hard
  bonusDamage?: number;
  tempAcSelf?: number;
  /** On hit, tags the enemy EXPOSED (-3 TN on next hero hit) and interrupts any telegraphed wind-up */
  appliesExposed?: boolean;
  /** Extra bonus damage dealt when striking an EXPOSED or badly wounded (<50% HP) enemy */
  exposedBonusDamage?: number;
  cooldownMax: number;
  cooldownRemaining: number;
  /** Roll-to-Cast Spell/Prayer Tier (1..4): adds (tier - 1) to cast TN; failing loses it until Rest */
  spellTier?: 1 | 2 | 3 | 4;
  /** Basic caster fallback strike (never burns out on failure) */
  isFallback?: boolean;
  /** Class level at which this spell/prayer is automatically learned */
  unlockLevel?: number;
  /** Also heals the caster by a flat amount on hit (e.g. Siphon Hex) */
  selfHeal?: number;
  /** Also cleanses wild ailments from the healed target(s) */
  cleansesAilments?: boolean;
  description: string;
  lore?: string;
}

export type LootRarity = 'WHITE' | 'GREEN' | 'BLUE' | 'PURPLE' | 'GOLD';
export type EliteAffix = 'ARMORED' | 'ENRAGED' | 'THORNS';
export type PathId =
  | 'DRUID'
  | 'NECROMANCER'
  | 'BARBARIAN'
  | 'SORCERER'
  | 'PALADIN'
  | 'SHADOWBLADE';

export interface PathItem {
  id: string;
  pathId: PathId;
  pieceIndex: number; // 1..6
  name: string;
  description: string;
  lore: string;
  acBonus?: number;
  maxHpBonus?: number;
  statBonus?: Partial<Stats>;
  meleeAttackBonus?: number;
  ballisticAttackBonus?: number;
  magicAttackBonus?: number;
  effortBonus?: number;
  healBonus?: number;
  critThreshold?: number;
  lifestealOnHit?: number;
  grantedAbility?: Ability;
}

export interface PathDefinition {
  id: PathId;
  name: string;
  title: string; // Earned at 6/6
  accentColor: string;
  tagline: string;
  masterySummary: string;
  lairId: string;
  items: PathItem[];
}

export interface PathLairNode {
  id: string;
  pathId: PathId;
  name: string;
  guardianName: string;
  guardianTitle: string;
  hexId: string;
  rumorHint: string;
  cleared: boolean;
}

export interface PendingPathDiscovery {
  id: string;
  item: PathItem;
  finderHeroId: string;
  sourceLabel: string;
}

export interface DarkCurseState {
  kind: 'WEREWOLF' | 'VAMPIRE';
  stage: 'BITTEN' | 'TRANSFORMED';
  hexesLeft: number;
}

export interface PotionItem {
  id: string;
  name: string;
  healAmount: number;
  cleansesAilments?: boolean;
  grantsHeroCoin?: boolean;
  description: string;
}

export interface LootCard {
  id: string;
  name: string;
  slot: 'WEAPON' | 'ARMOR' | 'TRINKET';
  rarity?: LootRarity;
  exploded?: boolean;
  description: string;
  lore?: string;
  acBonus?: number;
  maxHpBonus?: number;
  statBonus?: Partial<Stats>;
  meleeAttackBonus?: number;
  ballisticAttackBonus?: number;
  magicAttackBonus?: number;
  effortBonus?: number;
  healBonus?: number;
  critThreshold?: number; // e.g. 19 -> Crits on 19-20
  lifestealOnHit?: number; // heals hero on successful hit
  grantedAbility?: Ability;
  /** Smart procedural parts so Suffix Reforging keeps Base + Prefix intact */
  baseName?: string;
  prefixName?: string;
  suffixName?: string;
  affixTags?: string[];
  /** Anvil Tempering level (0..3) */
  temperLevel?: number;
  /** Number of times this item's suffix was reforged (scales gold cost) */
  reforgeCount?: number;
  /** True once Sun-Crown Masterwork Infusion has been applied */
  masterworkInfused?: boolean;
  /** ICRPG Master Edition: Traveler's Garb (+2 Carried Inventory Slots, p. 44) */
  extraSlots?: number;
  /** ICRPG Horror Mode: Reduces incoming Sanity damage by 1 in Bleakmoor & cursed tombs */
  sanityWard?: boolean;
  /** ICRPG Gear Vulnerability: Cracks instead of permanently shattering on first Sacrifice */
  reinforced?: boolean;
  /** Strips enemy armor & primes Sunder on hit */
  sunderSteel?: boolean;
}

export interface LastAttemptInfo {
  abilityId: string;
  targetId?: string;
  targetChunkId?: string;
  targetEnemyZone?: EnemyZone;
  hardPush?: boolean;
  isHit: boolean;
  isCrit: boolean;
  d20Roll: number;
  totalRoll: number;
  targetNumber: number;
  damageDealt: number;
  rerolled: boolean;
  ultimateAdded: boolean;
}

export type AilmentType = 'ASH_BLIGHT' | 'MIRE_ROT' | 'FROST_CHILL';

export type UtilityRelicId =
  | 'oil_flask'
  | 'ember_censer'
  | 'chain_hook'
  | 'frost_salt'
  | 'grave_bell'
  | 'witch_lantern';

export interface HeroUtilityRelicState {
  id: UtilityRelicId;
  charges: number;
  maxCharges: number;
}

export interface Hero {
  id: string;
  name: string;
  classId: HeroClassId;
  portraitId?: string;
  ownerPlayerId: string | null; // null = AI Companion
  originalOwnerPlayerId?: string | null; // remembered on disconnect for auto-reclaim
  isAiCompanion: boolean;
  gold: number; // Personal gold pouch
  /** Salvaged Cinder Dust crafting currency for Town Forge Tempering, Reforging & Masterwork */
  cinderDust?: number;
  zone: PlayerZone;
  stats: Stats;
  level: number;
  xp: number;
  xpToNext: number;
  effortBonusLevel: number;
  maxHp: number; // 1 Heart = 10 HP
  hp: number;
  armorBonus: number;
  tempAcBonus: number;
  heroCoins: number;
  dyingTimer: number | null; // 1d4 rounds when hp === 0
  /** Dropped unconscious via Avoid Death (cannot move, act, or be targeted; wakes on heal or after battle) */
  isUnconscious?: boolean;
  /** Crossed through the veil of death (permadeath — immortalized in The Crooked Raven Memorial Hall) */
  isDead?: boolean;
  /** Named Gothic Battle Scars gained from Avoid Death (each Scar reduces Max HP by 1, floor 4) */
  scars?: string[];
  /** Permanent Sun-Crown Boons earned by rolling a Natural 12 on the d12 Fate Die */
  boons?: DeathBoon[];
  /** Chosen Level-Up Milestone Class Perks (Lv 2, 4, 6, 8, 10) */
  chosenPerks?: string[];
  moveRemaining: number;
  actionRemaining: number;
  /** True when the hero charged into FORWARD this turn (+1 Atk on next attack this turn) */
  momentumActive?: boolean;
  abilities: Ability[];
  loot: LootCard[]; // Equipped loadout: max 1 WEAPON, 1 ARMOR, 2 TRINKET
  backpack: LootCard[];
  potions?: PotionItem[];
  potionUsedThisTurn?: boolean;
  activePathId?: PathId | null;
  pathItems?: PathItem[]; // Dedicated 6-Slot Path Altar
  pathTitle?: string | null; // Earned at 6/6 Path Mastery
  ailments: AilmentType[];
  /** Spell, Prayer, and Path Skill IDs burned out by a failed Roll-to-Cast check until Rest */
  lostSpells?: string[];
  darkCurse?: DarkCurseState | null;
  bleedRounds?: number;
  poisonRounds?: number;
  webbedRounds?: number;
  /** Guard-Broken by a heavy foe (-2 AC for remaining rounds) */
  armorBreakRounds?: number;
  /** ICRPG Gear Vulnerability / Splinter Shield: Armor cracked (-3 AC) until repaired at Town or Camp */
  crackedArmor?: boolean;
  /** ICRPG Master Edition Milestone Tier (0..4 — replaces XP level bloat) */
  milestonesEarned?: number;
  /** True when hero earned a Milestone Moment and can choose a Class Perk OR +1 Heart */
  pendingMilestoneReward?: boolean;
  /** ICRPG 10-Equipped Slots: IDs of currently prepared Spells/Prayers (each takes 1 Equipped Slot unless Spell Scholar Mastery) */
  equippedSpellIds?: string[];
  /** Last missed ability ID — retrying this exact ability next turn is automatically EASY (-3 TN) */
  lastMissedAbilityId?: string | null;
  /** True when an ally has Stabilized this downed hero (pauses Dying countdown) */
  isStabilized?: boolean;
  /** ICRPG Horror Mode: 1 Heart (10 pts) of Sanity in Bleakmoor / Eastern Mega-Dungeon / Undead Bosses */
  sanity?: number;
  maxSanity?: number;
  /** ICRPG Master Edition Nat 20 Mastery Track (20 / 40 / 60 Nat 20s unlock bespoke Class Mastery Abilities) */
  nat20Count?: number;
  /** Hexed by an enemy caster (-2 on d20 rolls for remaining rounds) */
  hexedPenaltyRounds?: number;
  /** Tracked bonus Max HP currently applied from AC overflow above the permanent cap (20) */
  appliedAcOverflowHp?: number;
  /** Equipped Tactical Utility Relic (2 charges/trip, Free Tactical Action 1/turn) */
  utilityRelic?: HeroUtilityRelicState | null;
  /** All unlocked Utility Relics this hero can swap between out of combat */
  ownedRelics?: UtilityRelicId[];
  relicUsedThisTurn?: boolean;
  /** Taunting enemies via Grave Bell */
  tauntingRounds?: number;
  /** +2 Atk focus from Witch Lantern on next roll */
  lanternFocusBonus?: number;
  lastAttempt: LastAttemptInfo | null;
}

export type EnemyFamily =
  | 'UNDEAD'
  | 'BEAST'
  | 'GREENSKIN'
  | 'CRAWLER'
  | 'CONSTRUCT_CULT'
  | 'FELL_KIN'
  | 'WITCHCRAFT';

export type EnemyTrait =
  | 'BLEED'
  | 'POISON'
  | 'LIFE_DRAIN'
  | 'REGENERATE'
  | 'WEB_PIN'
  | 'PACK_FRENZY'
  | 'SPLASH_BOMB'
  | 'ZONE_SWEEP'
  | 'KNOCKBACK'
  | 'PULL_IN'
  | 'CORROSIVE';

export type BossChunkEffect =
  | 'TELEGRAPH_SLAM'
  | 'REGEN_AURA'
  | 'ARMOR_PLATE'
  | 'SUNDER_CLAW';

export interface BossChunk {
  id: string;
  name: string;
  icon: string;
  hp: number;
  maxHp: number; // 1 Heart = 10 HP
  effect: BossChunkEffect;
  effectSummary: string;
  destroyed: boolean;
}

export interface Enemy {
  id: string;
  bestiaryId?: string;
  family?: EnemyFamily;
  traits?: EnemyTrait[];
  portraitKey?: string;
  name: string;
  zone: EnemyZone;
  hearts: number;
  maxHp: number;
  hp: number;
  attackBonus: number;
  attackKind: 'MELEE' | 'BALLISTIC' | 'RANGED_SPELL';
  effortDie: EffortDie;
  damageBonus: number;
  isBoss?: boolean;
  affix?: EliteAffix;
  intent: string;
  /** Exposed/Staggered: next hero hit gets EASY (-3 TN) and consumes Exposed */
  exposedRounds?: number;
  /** Co-Op Combo Primer (Warrior Melee): Ranger/Mage hit Shatters for +4 DMG + 2 lane splash */
  sunderedRounds?: number;
  /** Co-Op Combo Primer (Mage Spell): Cleric hit Detonates for +4 Radiant DMG + 2 HP ally ripple */
  hexedRounds?: number;
  /** Co-Op Combo Primer (Ranger Shot): Ally of another class gets +2 Atk & refunds +1 Move */
  huntedRounds?: number;
  /** Coated in flammable Oil (Oil Flask): next Fire spell or Ember Censer detonates lane for +6 Fire Splash */
  oiledRounds?: number;
  /** Frozen by Frost Salt: skips next attack OR shatters on next hit for +5 bonus DMG & EXPOSED */
  frozenRounds?: number;
  /** ICRPG Heavy Effort (10+) Stun: skips next turn */
  stunnedRounds?: number;
  /** Remaining rounds of stun immunity after being stunned */
  stunImmuneRounds?: number;
  /** Telegraphed heavy zone attack winding up for the enemy's next turn (dodge out or Stagger to interrupt!) */
  telegraphedStrike?: {
    targetZone: PlayerZone;
    name: string;
    bonusDamage: number;
  };
  /** ICRPG Master Edition Destructible Boss Chunks (1-Heart targetable limbs/parts that disable abilities when broken) */
  chunks?: BossChunk[];
}

export interface RoomHazard {
  name: string;
  description: string;
  everyNRounds: number;
  nextTriggerRound: number;
  targetZone: PlayerZone | 'ALL_PLAYERS';
  damage: number;
}

export interface RoomTreatState {
  id: string;
  name: string;
  icon: string;
  stat: StatKey;
  description: string;
  effectKind: 'OIL_FRONTLINE' | 'DAMAGE_ALL_FOES' | 'HEAL_PARTY' | 'EXPOSE_ALL_FOES';
  used: boolean;
}

export interface RoomTimerState {
  /** Visible ICRPG d4 countdown die (ticks down at end of each round; fires Threat at 0 then resets) */
  roundsLeft: number;
  maxRounds: number;
  threatName: string;
  threatIcon: string;
  threatSaveStat: StatKey | 'DEFENSE';
  threatDamage: number;
  threatDescription: string;
  treat: RoomTreatState;
}

export interface RoomObjectiveState {
  id: string;
  name: string;
  icon: string;
  stat: StatKey;
  hearts: number;
  effortCurrent: number;
  effortMax: number; // hearts * 10
  roundsLeft: number;
  rewardSummary: string;
  penaltySummary: string;
  completed: boolean;
  failed: boolean;
}

export interface DungeonRoomState {
  roomIndex: number; // 0, 1, 2
  totalRooms: number;
  name: string;
  subtitle: string;
  targetNumber: number;
  round: number;
  hazard: RoomHazard | null;
  /** ICRPG Master Edition "Three T's": Visible d4 Room Timer, Room Save Threat & Interactive Treat */
  roomTimer?: RoomTimerState;
  /** ICRPG Master Edition Task Hearts: Non-combat Effort objective (1-2 Hearts) in Boss & Elite chambers */
  roomObjective?: RoomObjectiveState;
  /** True when the GM won the Round 1 d20 Initiative roll (Foes act first!) */
  gmWonInitiative?: boolean;
  /** Active battlefield biome terrain driving live combat modifiers */
  terrain?: TerrainType;
  /** True when the party entered combat with 0 Supplies/Torches (-1 Atk) */
  inTheDark?: boolean;
}

export interface CombatEvent {
  id: string;
  timestamp: number;
  /** Server wall-clock ms when all clients should simultaneously begin this clash/dice animation */
  syncStartAt?: number;
  round: number;
  actorId?: string;
  actorName: string;
  actorSide: 'HERO' | 'ENEMY' | 'GM';
  targetId?: string;
  targetIds?: string[];
  vfxKind?: AbilityKind | 'HAZARD' | 'DYING' | 'MOVE' | 'RECOVERY';
  summary: string;
  d20Roll?: number;
  statBonus?: number;
  targetNumber?: number;
  isCrit?: boolean;
  isHit?: boolean;
  effortRoll?: number;
  effortDie?: EffortDie;
  zoneDmgMod?: number;
  finalValue?: number;
  isFinalBlow?: boolean;
  /** True when a failed Roll-to-Cast check burned out this spell/prayer until Rest */
  spellLost?: boolean;
  /** True when a Hero Coin Reroll rescued a burned-out spell/prayer */
  spellRescued?: boolean;
  /** True when a Shadow/Undead elite snuffed 1 Party Torch on hit */
  snuffedTorch?: boolean;
  /** ICRPG Master Edition p. 320: Nat 1 Mercurial Mishap summary when a spell/prayer backfires */
  mishapText?: string;
  abilityName?: string;
  targetSnapshot?: {
    id: string;
    name: string;
    hp: number;
    maxHp: number;
    isBoss?: boolean;
    attackKind: 'MELEE' | 'BALLISTIC' | 'RANGED_SPELL';
  };
}

export interface PlayerSession {
  playerId: string;
  name: string;
  connected: boolean;
  isHost: boolean;
}

export interface TurnActorRef {
  side: 'HERO' | 'ENEMY';
  id: string;
}

export interface LootDraftState {
  choicesByHeroId: Record<string, LootCard[]>;
  pickedByHeroId: Record<string, string | null>;
  placementByHeroId?: Record<string, 'EQUIPPED' | 'BACKPACK' | 'SALVAGED'>;
}

export type DungeonRoomKind = 'ENTRANCE' | 'COMBAT' | 'STORY' | 'BOSS';

export interface RoomChoice {
  id: string;
  label: string;
  description: string;
  stat?: StatKey;
  difficultyOffset?: number;
  requiresSunKey?: boolean;
  resolved: boolean;
}

export interface DungeonRoomNode {
  id: string;
  name: string;
  subtitle: string;
  kind: DungeonRoomKind;
  x: number; // 0-100 percentage on floorplan
  y: number; // 0-100 percentage on floorplan
  connections: string[];
  targetNumber: number;
  backdropIndex: number;
  description: string;
  cleared: boolean;
  visited: boolean;
  lockedBySeal?: boolean;
  choices: RoomChoice[];
}

export type TerrainType =
  | 'ROAD'
  | 'GRASSLAND'
  | 'FOREST'
  | 'MOUNTAIN'
  | 'RIVER'
  | 'LAKE'
  | 'SEA'
  | 'SWAMP'
  | 'BARREN'
  | 'VOLCANO'
  | 'WITCHMOOR'
  | 'ELVEN_WOODS'
  | 'CAVE_PEAKS';

export type RegionId =
  | 'ALDERHOLD_HEARTLANDS'
  | 'BLEAKMOOR_WITCHFELLS'
  | 'SYLVANREACH_ELVEN_RUINS'
  | 'FROSTPEAK_DEEP_DELVE'
  | 'SUNKEN_MIRE'
  | 'ASHENFELL_BADLANDS'
  | 'EMBER_CALDERA';

export interface WorldRegionDef {
  id: RegionId;
  name: string;
  subtitle: string;
  centerCol: number;
  centerRow: number;
  dangerTier: 1 | 2 | 3 | 4 | 5;
  accentColor: string;
}

export type BleakmoorNpcId = 'alden_grime' | 'morwenna_blackshoe';
export type BleakmoorSiteKey = 'CRACKED_PIT' | 'BLOOD_ALTAR' | 'WITCH_WELL';
export type BleakmoorStoryStage = 0 | 1 | 2 | 3 | 4;

export interface BleakmoorState {
  storyStage: BleakmoorStoryStage;
  metAlden: boolean;
  metMorwenna: boolean;
  pitCleared: boolean;
  altarCleared: boolean;
  griseldaBound: boolean;
  activeNpcId: BleakmoorNpcId | null;
  npcHexes: Record<BleakmoorNpcId, string>;
  siteHexes: {
    crackedPit: string;
    bloodAltar: string;
    witchWell: string;
  };
  pendingBleakmoorSite?: BleakmoorSiteKey | null;
}

export interface SettlementNode {
  id: string;
  name: string;
  isHub: boolean;
  hexId: string;
  description: string;
  localStory: string;
  hasShrine: boolean;
}

export interface DungeonLocationNode {
  id: string;
  name: string;
  subtitle: string;
  hexId: string;
  recommendedLevel: number;
  cleared: boolean;
}

export interface LandmarkNode {
  id: string;
  name: string;
  subtitle: string;
  hexId: string;
  history: string;
  rewardKind: 'HERO_COINS' | 'FULL_HEAL_CLEANSE' | 'STAT_BLESSING' | 'EXPLODING_LOOT' | 'GOLD_XP';
  discovered: boolean;
}

export interface OverlandEventChoice {
  id: string;
  label: string;
  hint: string;
  statCheck?: StatKey;
  targetNumber?: number;
  riskCombat?: boolean;
}

export interface OverlandSkillRollResult {
  heroName: string;
  stat: StatKey;
  roll: number;
  bonus: number;
  total: number;
  targetNumber: number;
  success: boolean;
}

export interface RoamingBossNode {
  id: string;
  name: string;
  title: string;
  hexId: string;
  homeTerrains: TerrainType[];
  defeated: boolean;
}

export interface TravellingMerchantOffer {
  id: string;
  name: string;
  cost: number;
  description: string;
  kind: 'LOOT' | 'POTION' | 'TREASURE_MAP';
  loot?: LootCard;
  healAmount?: number;
  sold?: boolean;
}

export interface WildernessTreasureRoll {
  roll: number;
  rarity: LootRarity;
  itemName: string;
  recipientName: string;
  exploded?: boolean;
}

export interface OverlandEventState {
  id: string;
  kind: 'LANDMARK' | 'STORY' | 'MERCHANT' | 'DILEMMA' | 'JACKPOT' | 'OMEN';
  d100Roll?: number;
  title: string;
  subtitle: string;
  prose: string;
  choices?: OverlandEventChoice[];
  merchantOffers?: TravellingMerchantOffer[];
  rollResult?: OverlandSkillRollResult;
  treasureRoll?: WildernessTreasureRoll;
  escalatedCombat?: boolean;
  outcomeText?: string;
  resolved?: boolean;
}

export interface HexTile {
  id: string;
  col: number;
  row: number;
  terrain: TerrainType;
  regionId?: RegionId;
  dangerRing?: number; // 1 (Heartlands) .. 5 (Lethal Frontier)
  passable: boolean;
  visited: boolean;
  settlementId?: string;
  dungeonId?: string;
  landmarkId?: string;
}

export type GhostQuestStatus = 'AVAILABLE' | 'ACTIVE' | 'READY' | 'COMPLETED';

export interface GhostQuestState {
  id: string;
  ghostId: string;
  title: string;
  description: string;
  kind: 'TERRAIN_VISIT' | 'SETTLEMENT_VISIT' | 'DUNGEON_CLEAR';
  targetKey: string;
  progress: number;
  goal: number;
  rewardGold: number;
  rewardXp: number;
  rewardLoot?: LootCard;
  status: GhostQuestStatus;
}

export type CodexCategory = 'HISTORY' | 'WARDEN' | 'SETTLEMENT' | 'GHOST';

export interface CodexEntry {
  id: string;
  category: CodexCategory;
  title: string;
  text: string;
}

export type TimeOfDay = 'DAWN' | 'DAY' | 'DUSK' | 'NIGHT';
export type WeatherType = 'CLEAR' | 'ASHFALL' | 'MIST' | 'STORM';

export interface BountyState {
  id: string;
  settlementId: string;
  settlementName: string;
  title: string;
  description: string;
  kind: 'KILL_ENEMY' | 'DUNGEON_CLEAR';
  targetKeywords: string[];
  progress: number;
  goal: number;
  rewardGold: number;
  rewardXp: number;
  status: GhostQuestStatus;
}

export interface ChronicleEntry {
  id: string;
  turn: number;
  kind: 'START' | 'SHARD' | 'BOSS' | 'MORKAEL' | 'DEATH' | 'BOON' | 'VICTORY';
  title: string;
  detail: string;
  location?: string;
  timestamp: number;
}

export interface HexTraceMarker {
  id: string;
  hexId: string;
  kind: 'TOMBSTONE' | 'BOSS_SCAR';
  title: string;
  epitaph: string;
  classId?: HeroClassId;
  paidRespects?: boolean;
  createdAt: number;
}

export type CampRole = 'WATCH' | 'COOK' | 'SHARPEN' | 'MEDITATE' | 'SCOUT';

export interface OverlandState {
  cols: number;
  rows: number;
  currentHexId: string;
  hexes: Record<string, HexTile>;
  settlements: Record<string, SettlementNode>;
  dungeons: Record<string, DungeonLocationNode>;
  landmarks: Record<string, LandmarkNode>;
  roamingBosses: Record<string, RoamingBossNode>;
  pathLairs?: Record<string, PathLairNode>;
  activePathLairId?: string | null;
  treasureHexIds: string[];
  scoutedHexId?: string | null;
  activeRoamingBossId?: string | null;
  seenEventIds: string[];
  overlandLog: string[];
  /** Auto-written storybook Campaign Chronicle of major milestones */
  chronicle?: ChronicleEntry[];
  activeSettlementId: string | null;
  pendingEvent?: OverlandEventState | null;
  crookedRavenHexId: string;
  crookedRavenDiscovered: boolean;
  inCrookedRaven: boolean;
  pendingCombatReturnPhase: 'OVERLAND' | 'EXPLORE';
  quests: GhostQuestState[];
  bounties: BountyState[];
  unlockedCodexIds: string[];
  bestiaryKills?: Record<string, number>;
  bleakmoor?: BleakmoorState;
  mapPing?: { hexId: string; playerName: string; label: string; timestamp: number } | null;
  turnCount: number;
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  /** Post-fight safe travel breather: prevents back-to-back random ambushes for N hex moves */
  safeTravelHexes?: number;
  /** Party stack of Waystones of Return (0..3): Overland-only teleport to nearest settlement */
  waystones?: number;
  /** Consecutive combat victories without resting at a Town (0..5: Press On or Extract!) */
  expeditionStreak?: number;
  /** Party Torches & Rations (0..8): fuels Make Camp & dark frontier marches */
  supplies?: number;
  /** Persistent Fallen Character Tombstones & Boss Battle Scars stamped onto the parchment map */
  hexTraces?: HexTraceMarker[];
  /** Deepest unlocked Checkpoint Floor (1..5) in The Black Spire of Mor-Kael Mega-Dungeon */
  morKaelFloorUnlocked?: number;
  /** True once Floor 5 Boss (Mor-Kael, The Hollow Sovereign) has been vanquished */
  morKaelCleared?: boolean;
  /** Deepest unlocked Checkpoint Floor (1..7) in The Frostbound Citadel of Vael-Rime Mega-Dungeon */
  vaelRimeFloorUnlocked?: number;
  /** True once Floor 7 Boss (Vael-Rime, The Glacier Monarch) has been vanquished */
  vaelRimeCleared?: boolean;
  /** Remaining combats with +1 Campfire Sharpen & Mend Effort bonus */
  campSharpenedFights?: number;
  /** True when Stand Watch grants +1 starting Party Momentum in the next combat */
  campWatchMomentum?: boolean;
}

export interface ShopItem {
  id: string;
  name: string;
  category: 'WEAPON' | 'ARMOR' | 'TRINKET' | 'SPELL' | 'PRAYER' | 'POTION';
  cost: number;
  minLevel: number;
  classRestriction?: HeroClassId;
  description: string;
  utilityRelicId?: UtilityRelicId;
  loot?: LootCard;
  ability?: Ability;
  healAmount?: number;
}

export interface DungeonFloorplanState {
  dungeonId: string;
  title: string;
  currentRoomId: string;
  rooms: Record<string, DungeonRoomNode>;
  hasSunKey: boolean;
  bossWeakened: boolean;
  sunBlessing: boolean;
  storyJournal: string[];
  /** For multi-floor Mega-Dungeons (e.g., The Black Spire of Mor-Kael: Floors 1..5) */
  megaFloor?: number;
  maxMegaFloors?: number;
}

export interface VictoryHeroSummary {
  heroId: string;
  name: string;
  classId: HeroClassId;
  portraitId?: string;
  oldLevel: number;
  newLevel: number;
  xpGained: number;
  xp: number;
  xpToNext: number;
  levelUpPerks: string[];
}

export interface BattleVictorySummary {
  id: string;
  encounterTitle: string;
  finalBlowHeroName: string;
  finalBlowEnemyName: string;
  goldGained: number;
  xpGained: number;
  bountyNotes: string[];
  heroes: VictoryHeroSummary[];
  hasLootDraft: boolean;
}

export type VoteKind =
  | 'OVERLAND_HEX'
  | 'ENTER_TOWN'
  | 'LEAVE_TOWN'
  | 'ENTER_DUNGEON'
  | 'ENTER_PATH_LAIR'
  | 'DUNGEON_ROOM'
  | 'OVERLAND_EVENT_CHOICE'
  | 'OVERLAND_SCOUT'
  | 'OVERLAND_CAMP'
  | 'OVERLAND_DISMISS_EVENT'
  | 'DUNGEON_CHOICE'
  | 'DUNGEON_LEAVE'
  | 'TOWN_SERVICE'
  | 'BLEAKMOOR_CLOSE_NPC'
  | 'BLEAKMOOR_REVEAL';

export interface PartyVoteState {
  id: string;
  kind: VoteKind;
  proposerName?: string;
  votesByPlayerId: Record<string, string>;
  optionLabels: Record<string, string>;
  startedAt: number;
}

export interface TradeOfferSide {
  heroId: string;
  playerId: string;
  gold: number;
  backpackIndices: number[];
  equippedIndices?: number[];
  accepted: boolean;
}

export interface PendingTradeState {
  id: string;
  from: TradeOfferSide;
  to: TradeOfferSide;
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  senderPlayerId: string;
  senderName: string;
  heroName?: string;
  text: string;
  isCallout?: boolean;
  timestamp: number;
}

export interface DeathBoon {
  id: string;
  name: string;
  description: string;
  maxHpBonus?: number;
  acBonus?: number;
  effortBonus?: number;
  statBonuses?: Partial<Record<StatKey, number>>;
  heroCoinBonus?: number;
}

export interface FateRollEntry {
  heroId: string;
  heroName: string;
  classId: HeroClassId;
  level: number;
  portraitId?: string;
  isAiCompanion: boolean;
  roll?: number;
  outcome?: 'PERMADEATH' | 'SURVIVED_HALF' | 'BOON_FULL';
  boon?: DeathBoon | null;
  summary?: string;
}

export interface PendingFateRolls {
  context: 'VICTORY' | 'DEFEAT';
  killerName: string;
  entries: FateRollEntry[];
}

export type DeathMoveChoice = 'BLAZE_OF_GLORY' | 'AVOID_DEATH' | 'RISK_IT_ALL';

export interface PendingDeathMove {
  heroId: string;
  heroName: string;
  killerName: string;
}

export interface FallenHeroMemorial {
  id: string;
  heroName: string;
  classId: HeroClassId;
  level: number;
  portraitId?: string;
  cause: string;
  finalDeed: string;
  fallenAt: string;
}

export interface SyncedBarkPayload {
  id: string;
  heroId: string;
  heroName: string;
  classId: HeroClassId;
  portraitId?: string;
  line: string;
  reply?: {
    heroId: string;
    heroName: string;
    classId: HeroClassId;
    portraitId?: string;
    line: string;
  };
}

export type TablePromptKind =
  | 'ROLL_DEFENSE'
  | 'ROLL_ROOM_SAVE'
  | 'ROLL_DYING'
  | 'SACRIFICE_ARMOR';

export interface PendingTablePrompt {
  id: string;
  kind: TablePromptKind;
  heroId: string;
  heroName: string;
  ownerPlayerId: string;
  actorName: string;
  actorId?: string;
  statLabel: string;
  statBonus: number;
  targetNumber: number;
  incomingDamage?: number;
  armorItemName?: string;
  armorWillDestroy?: boolean;
  enemyAttackData?: {
    enemyId: string;
    isTelegraph?: boolean;
  };
  roomSaveQueue?: Array<{ heroId: string; stat: 'DEX' | 'CON' | 'WIS' | 'DEFENSE'; damage: number; threatName: string; threatIcon: string }>;
  createdAt: number;
  expiresAt: number;
}

export interface TableReactionEvent {
  id: string;
  playerName: string;
  heroName?: string;
  emoji: string;
  label: string;
  timestamp: number;
}

export interface GameRoomState {
  roomCode: string;
  /** Optional custom name for the table (e.g. "Friday Night Crew") */
  tableName?: string;
  /** Secret creator token stored on disk; stripped before broadcasting room:state */
  hostToken?: string;
  mode: GameMode;
  phase: RoomPhase;
  players: PlayerSession[];
  leaderPlayerId: string | null;
  heroes: Hero[];
  enemies: Enemy[];
  room: DungeonRoomState;
  dungeon: DungeonFloorplanState | null;
  overland: OverlandState | null;
  partyGold: number; // Synced sum of all heroes' gold pouches
  momentum: number; // 0..3 Party Momentum meter; at 3, next hit gets +2 Dawn Surge Effort!
  turnOrder: TurnActorRef[];
  activeTurnIndex: number;
  awaitingClashAck?: boolean;
  /** Active Tabletop-Around-the-Table prompt (ROLL DEFENSE!, ROLL DYING!, SACRIFICE ARMOR?, ROOM SAVE) */
  pendingTablePrompt?: PendingTablePrompt | null;
  pendingDeathMove?: PendingDeathMove | null;
  pendingFateRolls?: PendingFateRolls | null;
  memorialHall?: FallenHeroMemorial[];
  activeVote?: PartyVoteState | null;
  pendingTrade?: PendingTradeState | null;
  pendingPathDiscovery?: PendingPathDiscovery | null;
  chatMessages?: ChatMessage[];
  combatLog: CombatEvent[];
  lootDraft: LootDraftState | null;
  /** Hidden campaign Ember Pity bad-luck protection counters */
  lootPity?: { epicDryCount: number; goldDryCount: number };
  lastVictorySummary?: BattleVictorySummary | null;
  latestBark?: SyncedBarkPayload | null;
}

export interface HeroDraftInput {
  name: string;
  classId: HeroClassId;
  portraitId?: string;
  isAiCompanion: boolean;
  bonusStat1: StatKey;
  bonusStat2: StatKey;
  startingLootId: string;
}

export interface SavedHeroRecord {
  version: 1;
  hero: Hero;
  savedAt: string;
  lastRoomCode?: string;
}

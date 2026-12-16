import type { OverlandEventChoice, TerrainType } from './types.js';

export interface OverlandTableTemplate {
  id: string;
  title: string;
  subtitle: string;
  prose: string;
  kind?: 'STORY' | 'OMEN' | 'DILEMMA' | 'JACKPOT';
  terrains?: TerrainType[];
  nightOnly?: boolean;
  choices: OverlandEventChoice[];
}

export const ATMOSPHERIC_FLAVOR_BY_TERRAIN: Record<TerrainType, string[]> = {
  WITCHMOOR: [
    'Cold heather-mist curls around your boots; somewhere across the moor an iron bell tolls once.',
    'Twisted rowan twigs hung with red wool and clay poppets clack softly in the Bleakmoor gale.',
    'Crows watch silently from leaning Pendle-stone gibbets as you skirt a flooded peat-pit.',
  ],
  FOREST: [
    'Dappled lantern-light filters through ancient pines and moss-choked fallen oaks.',
    'Silver birch leaves rustle with no wind — old elven border-trees still remember their makers.',
    'A stag with frost-pale antlers watches from a mossy ridge before vanishing into the bracken.',
  ],
  SWAMP: [
    'You pick a dry hummock trail above glowing green bog-mist and sunken abbey stones.',
    'Black water ripples around rotting pilings; frogs fall silent as your lantern passes.',
    'Pale marsh-lights bob far off to the south, luring careless travellers toward Mirehold.',
  ],
  MOUNTAIN: [
    'Crisp alpine wind carries distant hawk cries and the ring of falling shale across the pass.',
    'Snow-dusted cairns mark an ancient Dawnwatch patrol route along the razor ridge.',
    'Runic chisel-marks line the cliffside — remnants of an exiled dwarven watch-road.',
  ],
  VOLCANO: [
    'Cooled basalt ridges crunch beneath your boots as glowing cinders drift down from the caldera.',
    'Sulfur vents hiss between cracks of black glass, smelling of forge-smoke and ancient war.',
    'The eastern horizon pulses dull crimson behind sheets of falling ash.',
  ],
  BARREN: [
    'Wind-scoured red dust sweeps across cracked earth and sun-bleached wagon spokes.',
    'Vultures wheel slowly above a dry gully littered with rusted spearheads.',
    'Heat-shimmer dances over vitrified craters left when the Sun-Crown shattered.',
  ],
  ROAD: [
    'Worn cobblestones peek through the weeds along the old Imperial highroad.',
    'A milestone carved with the Sun-Crown still stands beside a crumbling toll-arch.',
    'Fresh wagon ruts head toward Alderhold — proof that human trade still endures.',
  ],
  GRASSLAND: [
    'Tall amber grass ripples like a sea beneath a wide, storm-bruised sky.',
    'Wild thyme crushes underfoot as you march past an abandoned shepherd’s drystone wall.',
    'Distant chimney-smoke rises faint and grey against the rolling downs.',
  ],
  RIVER: [
    'Silverflow rapids murmur alongside the muddy towpath, carrying pale mountain meltwater.',
    'Weathered ferry-posts jut from the reeds where an old bridge burned during the Sundering.',
    'Kingfishers dart across the foaming shallows while mist clings to the willow banks.',
  ],
  LAKE: [
    'Pale mist curls off the central lake toward distant lanterns on the far shore.',
    'Gentle waves lap against drowned marble steps from a forgotten lakeside abbey.',
    'The dark water mirrors the bruised clouds like a sheet of polished slate.',
  ],
  SEA: ['Salt spray lashes the rocky headland from the dark Sundering Sea.'],
  ELVEN_WOODS: [
    'Slender silver-barked trunks rise into a starlit canopy; broken marble moon-arches glow faintly through the mist.',
    'An ancient elvish chime rings once from an overgrown colonnade — beautiful, cold, and unmistakably watchful.',
    'Pale phosphorescent moss traces forgotten spiral roads built by the vanished high-elves centuries before the Sundering.',
  ],
  CAVE_PEAKS: [
    'A cold draft sighs out of a jagged cavern mouth in the cliff-face, carrying the rattle of loose scree and bone.',
    'Violet crystal veins pulse faintly inside a collapsed mountain shaft as heavy claws scrape deep below.',
    'Icicles hang like fangs over the dark tunnel-arch; something massive shifts in the echoing shadows within.',
  ],
};

export const NIGHT_ATMOSPHERIC_LINES: string[] = [
  'A pale crescent moon slips behind storm-clouds as bats wheel overhead.',
  'Lantern-flames gutter blue for a heartbeat, then burn steady again in the dark.',
  'Distant wolves howl across the valley — answered by something far older in the hills.',
  'Owl-calls echo down the trail as frost forms along your cloaks.',
];

// ============================================================================
// RARE JACKPOT ENCOUNTERS (d100 = 01-02)
// ============================================================================
export const JACKPOT_EVENTS: OverlandTableTemplate[] = [
  {
    id: 'jackpot_path_reliquary',
    kind: 'JACKPOT',
    title: 'Hidden Reliquary of the Old Paths',
    subtitle: 'Rare Discovery (Critical 01–02)',
    prose:
      'Beneath a toppled gargoyle lies an untouched stone vault sealed with wax and iron. Inside rests a pulsing Path Relic — alongside a coffer of antique Sun-Crown coin.',
    choices: [
      {
        id: 'jackpot_path_relic',
        label: 'Claim the Sealed Path Relic',
        hint: 'Unearths a rare Path Relic (+40 XP)!',
      },
      {
        id: 'jackpot_vault_hoard',
        label: 'Loot the Sun-Crown Vault Instead',
        hint: 'Exploding Loot + Buried Treasure ✕ + Gold!',
      },
    ],
  },
  {
    id: 'jackpot_dawnwatch_sanctum',
    kind: 'JACKPOT',
    title: 'Untouched Dawnwatch Shrine',
    subtitle: 'Legendary Boon (Critical 01–02)',
    prose:
      'A hidden stone alcove glows with warm golden fire that has never gone out since the First Age. Four laurel crowns rest upon the altar, humming with ancient vigour.',
    choices: [
      {
        id: 'jackpot_all_blessing',
        label: 'Kneel & Accept the Fourfold Blessing',
        hint: '+1 Permanent Stat, Full HP & +1 Hero Coin to EVERY Hero!',
      },
      {
        id: 'jackpot_path_relic',
        label: 'Take the Relic Beneath the Altar',
        hint: 'Unearths a rare Path Relic (+40 XP)!',
      },
    ],
  },
  {
    id: 'jackpot_sunken_treasury',
    kind: 'JACKPOT',
    title: 'Lost Pay-Wagon of Alderhold',
    subtitle: 'Jackpot Windfall (Critical 01–02)',
    prose:
      'Tangled in thorn-briars sits an iron-plated royal pay-wagon lost during the Sundering. Its seals are unbroken, and a wax-wrapped map still lies beside the driver’s lantern.',
    choices: [
      {
        id: 'jackpot_vault_hoard',
        label: 'Break Open the Strongboxes',
        hint: 'Exploding Loot + Buried Treasure ✕ + Big Gold!',
      },
      {
        id: 'jackpot_all_blessing',
        label: 'Recover the Dawnwatch War-Horn',
        hint: '+1 Permanent Stat, Full HP & +1 Hero Coin to EVERY Hero!',
      },
    ],
  },
];

// ============================================================================
// STORY BEATS & SUPERNATURAL OMENS (d100 = 29-42) — 28 UNIQUE ENCOUNTERS
// ============================================================================
export const STORY_AND_OMEN_EVENTS: OverlandTableTemplate[] = [
  // --- THE BLEAKMOOR (5) ---
  {
    id: 'bm_thirteenth_boundary',
    kind: 'OMEN',
    terrains: ['WITCHMOOR'],
    title: 'The Thirteenth Boundary Stone',
    subtitle: 'Bleakmoor Witch-Lore',
    prose:
      'A crooked monolith scratched with thirteen rings stands weeping black bog-water. Someone has hammered cold-iron nails around its base to keep whatever sleeps beneath from waking.',
    choices: [
      { id: 'salute', label: 'Hammer in a Fresh Iron Nail', hint: 'Every hero gains +1 Hero Coin & +25 XP' },
      { id: 'study', label: 'Copy the Ward-Master’s Runes', hint: '+40 XP & +2 HP to all heroes' },
    ],
  },
  {
    id: 'bm_rowan_gibbet',
    kind: 'STORY',
    terrains: ['WITCHMOOR'],
    title: 'The Rowan-Twisted Gibbet',
    subtitle: 'Omen of the Witch-Fells',
    prose:
      'Living rowan branches have grown completely through an iron crossroads cage, choking the dark magic inside. A leather ward-satchel dangles just out of reach of the bog.',
    choices: [
      { id: 'salvage', label: 'Cut Down the Ward-Satchel', hint: 'Gain Gold & +25 XP' },
      { id: 'drink', label: 'Brew Tea from the Rowan Berries', hint: 'Heal +4 HP all & cleanse Wild Ailments' },
    ],
  },
  {
    id: 'bm_peat_lanterns',
    kind: 'OMEN',
    terrains: ['WITCHMOOR'],
    title: 'Hollow Peat-Lanterns',
    subtitle: 'Bleakmoor Superstition',
    prose:
      'Seven glass lanterns float knee-high across the heather with no hands holding them, pulsing pale eerie green as they drift toward an unmarked stone barrow.',
    choices: [
      { id: 'map_free', label: 'Chart Where the Lanterns Sink', hint: 'Reveals a Buried Treasure ✕ on your map!' },
      { id: 'shatter', label: 'Smash a Lantern with Cold Iron', hint: 'Gain Gold & +1 Hero Coin' },
    ],
  },
  {
    id: 'bm_red_wool_knot',
    kind: 'OMEN',
    terrains: ['WITCHMOOR'],
    title: 'Coven’s Red-Wool Knot',
    subtitle: 'Witchcraft Sign',
    prose:
      'Strung between two dead hawthorns hangs a braided charm of red wool and crow-bones — a Malkin binding-hex meant to slow passing ward-masters.',
    choices: [
      { id: 'shatter', label: 'Burn the Hex Over Salt', hint: 'Gain Gold & +1 Hero Coin' },
      { id: 'study', label: 'Unpick the Knot to Learn Their Craft', hint: '+35 XP & +2 HP all' },
    ],
  },
  {
    id: 'bm_bellringer_ghost',
    kind: 'OMEN',
    terrains: ['WITCHMOOR'],
    title: 'The Bell-Ringer of Pendle',
    subtitle: 'Bleakmoor Apparition',
    prose:
      'A translucent old watchman in a patched cloak trudges through the fog ringing a silent brass handbell. He lifts a spectral finger toward a dry stone cairn before fading.',
    choices: [
      { id: 'salute', label: 'Bow to the Dead Watchman', hint: '+1 Hero Coin all & +20 XP' },
      { id: 'listen', label: 'Rest Inside His Salt-Circle', hint: 'Heal +4 HP all & +30 XP' },
    ],
  },

  // --- FOREST (4) ---
  {
    id: 'elder_banner',
    kind: 'STORY',
    terrains: ['FOREST'],
    title: 'Cursed Elven Way-Marker',
    subtitle: 'Lore of the Elder Pact',
    prose:
      'Pale silver script glows along a carved birch trunk — an exiled elven boundary oath binding the deep wood against human settlers. The air smells of ozone and old frost.',
    choices: [
      { id: 'study', label: 'Decipher the Silver Oath', hint: '+35 XP & +2 HP to all heroes' },
      { id: 'shatter', label: 'Shatter the Rune-Stone', hint: 'Gain Gold & +1 Hero Coin' },
    ],
  },
  {
    id: 'elven_moonglade',
    kind: 'OMEN',
    terrains: ['FOREST'],
    title: 'Withered Elven Moon-Glade',
    subtitle: 'Before the Exile',
    prose:
      'A circle of white-barked trees stands dead and silent. At its center lies a cracked silver basin still holding a thimble of untainted star-dew.',
    choices: [
      { id: 'drink', label: 'Share the Silver Star-Dew', hint: 'Heal +4 HP all & cleanse Wild Ailments' },
      { id: 'salvage', label: 'Collect the Silver Basin', hint: 'Gain Gold & +25 XP' },
    ],
  },
  {
    id: 'forest_antler_shrine',
    kind: 'OMEN',
    terrains: ['FOREST'],
    title: 'Whispering Antler-Shrine',
    subtitle: 'Deep-Wood Omen',
    prose:
      'A towering oak hollow is crowned with shed stag-antlers hung with brass bells. When the wind blows, they chime a forgotten ranger’s marching song.',
    choices: [
      { id: 'salute', label: 'Leave a Ribbon on the Antlers', hint: '+1 Hero Coin all & +20 XP' },
      { id: 'map_free', label: 'Inspect the Carved Bark Map', hint: 'Reveals a Buried Treasure ✕ on your map!' },
    ],
  },
  {
    id: 'forest_exiled_elf_scout',
    kind: 'STORY',
    terrains: ['FOREST'],
    title: 'Silent Elven Outrider',
    subtitle: 'Exiles of the Outer Reaches',
    prose:
      'High on a mossy bough sits a cloak-wrapped elf with a nocked ash-bow, watching you without malice. They drop a wax-sealed scroll into the bracken and melt into the canopy.',
    choices: [
      { id: 'study', label: 'Read the Elven Patrol Warning', hint: '+35 XP & +2 HP all' },
      { id: 'tip_map', label: 'Leave 10g in Tribute & Follow Their Mark', hint: 'Spend 10g → Reveals ✕ Treasure + 35 XP!' },
    ],
  },

  // --- SWAMP (4) ---
  {
    id: 'swamp_sinking_belfry',
    kind: 'STORY',
    terrains: ['SWAMP'],
    title: 'Half-Sunk Marsh Chapel',
    subtitle: 'Relic of the Southern Mire',
    prose:
      'Only the arched roof of an old Dawnwatch chapel rises above the peat. Through its cracked stained glass flickers a stubborn amber candle.',
    choices: [
      { id: 'listen', label: 'Shelter Beneath the Dry Vault', hint: 'Heal +4 HP all & +30 XP' },
      { id: 'salvage', label: 'Fish Up the Offering Box', hint: 'Gain Gold & +25 XP' },
    ],
  },
  {
    id: 'swamp_funeral_barge',
    kind: 'OMEN',
    terrains: ['SWAMP'],
    title: 'Will-o’-Wisp Funeral Barge',
    subtitle: 'Mire Superstition',
    prose:
      'A flat-bottomed oak skiff drifts past through the fog, piled with rusted shields and crowned by dancing blue marsh-lights.',
    choices: [
      { id: 'salute', label: 'Lower Your Weapons in Salute', hint: '+1 Hero Coin all & +20 XP' },
      { id: 'salvage', label: 'Hook a Shield-Coffer from the Stern', hint: 'Gain Gold & +25 XP' },
    ],
  },
  {
    id: 'swamp_peat_knight',
    kind: 'STORY',
    terrains: ['SWAMP'],
    title: 'Peat-Preserved Dawnwatch Knight',
    subtitle: 'Echo of the Third Seal',
    prose:
      'A knight in blackened plate lies preserved in the moss, fingers still locked around a tarnished map-case and a vial of herbal salve.',
    choices: [
      { id: 'map_free', label: 'Unscrew the Brass Map-Case', hint: 'Reveals a Buried Treasure ✕ on your map!' },
      { id: 'drink', label: 'Use the Preserved Temple Salve', hint: 'Heal +4 HP all & cleanse Wild Ailments' },
    ],
  },
  {
    id: 'swamp_bone_cauldron',
    kind: 'OMEN',
    terrains: ['SWAMP'],
    title: 'Abandoned Hag’s Cauldron',
    subtitle: 'Mire Alchemy',
    prose:
      'An iron cauldron still simmers over cold purple embers in a reed clearing — its owner is nowhere in sight, but glass phials line a nearby stump.',
    choices: [
      { id: 'shatter', label: 'Topple the Cauldron into the Bog', hint: 'Gain Gold & +1 Hero Coin' },
      { id: 'study', label: 'Inspect the Alchemical Notes', hint: '+35 XP & +2 HP all' },
    ],
  },

  // --- MOUNTAIN / VOLCANO / BARREN (5) ---
  {
    id: 'dwarven_tunnel',
    kind: 'STORY',
    terrains: ['MOUNTAIN', 'BARREN'],
    title: 'Collapsed Dwarven Smuggler Bore',
    subtitle: 'Lore of the Exiled Clans',
    prose:
      'Runic iron braces prop up a half-caved hillside tunnel. Fresh bootprints show exiled dwarves from the outer peaks still slip beneath the valleys at night.',
    choices: [
      { id: 'shatter', label: 'Pry Loose the Runic Iron Braces', hint: 'Gain Gold & +1 Hero Coin' },
      { id: 'study', label: 'Chart Their Underground Trail Marks', hint: '+35 XP & +2 HP all' },
    ],
  },
  {
    id: 'mtn_dwarf_cairn',
    kind: 'STORY',
    terrains: ['MOUNTAIN', 'VOLCANO', 'BARREN'],
    title: 'Exiled Dwarf Clan Cairn',
    subtitle: 'Echoes of the Outer Peaks',
    prose:
      'Stacked black granite slabs bear a hammered axe-emblem and a sealed brass flask of mountain fire-ale left for passing kin.',
    choices: [
      { id: 'drink', label: 'Toast the Clan & Share the Fire-Ale', hint: 'Heal +4 HP all & cleanse Wild Ailments' },
      { id: 'salute', label: 'Add a Stone to the Cairn', hint: '+1 Hero Coin all & +20 XP' },
    ],
  },
  {
    id: 'volc_cinder_obelisk',
    kind: 'OMEN',
    terrains: ['VOLCANO', 'BARREN'],
    title: 'Cinder-Glass Obelisk',
    subtitle: 'Shard of the Sun-Crown',
    prose:
      'A jagged needle of black glass hums softly in the ash-wind, warm to the touch. Faint golden runes crawl across its surface like dying embers.',
    choices: [
      { id: 'study', label: 'Trace the Sun-Crown Runes', hint: '+35 XP & +2 HP all' },
      { id: 'offer', label: 'Press 10g into the Ash-Basin', hint: 'Spend 10g → +1 Permanent Stat to a hero!' },
    ],
  },
  {
    id: 'volc_basalt_vent',
    kind: 'STORY',
    terrains: ['VOLCANO', 'BARREN'],
    title: 'Forgotten Foundry Cache',
    subtitle: 'Blisterpeak Salvage',
    prose:
      'Wedged behind a basalt cooling-rack sits an ironbound smith’s chest stamped with the mark of Emberwatch.',
    choices: [
      { id: 'salvage', label: 'Haul Out the Forged Ingots', hint: 'Gain Gold & +25 XP' },
      { id: 'map_free', label: 'Take the Ore-Survey Chart', hint: 'Reveals a Buried Treasure ✕ on your map!' },
    ],
  },
  {
    id: 'mtn_frozen_standard',
    kind: 'STORY',
    terrains: ['MOUNTAIN'],
    title: 'Ice-Bound Watchtower Bell',
    subtitle: 'High-Pass Relic',
    prose:
      'Glittering icicles encase a bronze beacon-bell overlooking the valley. One sharp strike would echo all the way to Stonehelm Hold.',
    choices: [
      { id: 'salute', label: 'Strike the Bell Clear of Ice', hint: '+1 Hero Coin all & +20 XP' },
      { id: 'listen', label: 'Warm Up in the Sheltered Watch-Room', hint: 'Heal +4 HP all & +30 XP' },
    ],
  },

  // --- ROAD / GRASSLAND / RIVER / LAKE / UNIVERSAL (6) ---
  {
    id: 'dawnwatch_cairn',
    kind: 'STORY',
    terrains: ['ROAD', 'GRASSLAND'],
    title: 'Fallen Dawnwatch Standard',
    subtitle: 'History of the First Seal',
    prose:
      'A tattered gold-and-slate pennant clings to a broken lance. Scratched into the steel are twelve human names — the rearguard who held this pass so refugees could reach Alderhold.',
    choices: [
      { id: 'salute', label: 'Salute & Tend the Cairn', hint: 'Every hero gains +1 Hero Coin' },
      { id: 'salvage', label: 'Salvage Their War-Chest', hint: 'Gain Gold & +25 XP' },
    ],
  },
  {
    id: 'wandering_chronicler',
    kind: 'STORY',
    title: 'The Blind Chronicler',
    subtitle: 'Living History of the Realm',
    prose:
      'An old human storyteller warms his hands over a smokeless brazier. "Share a crust of bread, travellers, and I will mark a buried cache on your parchment."',
    choices: [
      { id: 'listen', label: 'Share Camp & Listen', hint: 'Heal +4 HP party-wide & +30 XP' },
      { id: 'tip_map', label: 'Toss 10g for His Treasure Map', hint: 'Spend 10g → Reveals ✕ Treasure + 35 XP!' },
    ],
  },
  {
    id: 'sunken_longship',
    kind: 'STORY',
    terrains: ['RIVER', 'LAKE', 'GRASSLAND'],
    title: 'Beached Human Longship',
    subtitle: 'Relic of the Coast Guard',
    prose:
      'Half-buried in reeds sits an ancient clinker-built warship, its mast snapped by some forgotten storm during the Sundering.',
    choices: [
      { id: 'salvage', label: 'Search the Captain’s Cabin', hint: 'Gain Gold & +25 XP' },
      { id: 'map_free', label: 'Inspect the Chart Table', hint: 'Reveals a Buried Treasure ✕ on your map!' },
    ],
  },
  {
    id: 'broken_sun_bell',
    kind: 'STORY',
    terrains: ['ROAD', 'GRASSLAND', 'LAKE'],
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
    kind: 'STORY',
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
    kind: 'STORY',
    terrains: ['ROAD', 'GRASSLAND'],
    title: 'Ash-Stained Crossroads Sign',
    subtitle: 'Traveller’s Warning',
    prose:
      'Charred arrows point toward Alderhold, Stonehelm, and an unmarked trail scratched with a tiny crooked raven.',
    choices: [
      { id: 'leave_safe', label: 'Pocket a Traveller’s Offering', hint: 'Safe +20g & +15 XP' },
      { id: 'salute', label: 'Carve Your Party’s Mark', hint: '+1 Hero Coin all & +20 XP' },
    ],
  },

  // --- NIGHT-ONLY SUPERNATURAL OMENS (4) ---
  {
    id: 'night_blood_moon',
    kind: 'OMEN',
    nightOnly: true,
    title: 'Blood-Moon Eclipse',
    subtitle: 'Nocturnal Omen',
    prose:
      'The crescent moon bleeds deep crimson behind racing storm-clouds. Every blade in the party vibrates like a plucked bowstring as ancient power sweeps the night.',
    choices: [
      { id: 'salute', label: 'Raise Steel to the Crimson Sky', hint: '+1 Hero Coin all & +25 XP' },
      { id: 'offer', label: 'Drop 10g on the Frosty Earth', hint: 'Spend 10g → +1 Permanent Stat to a hero!' },
    ],
  },
  {
    id: 'ghostly_procession',
    kind: 'OMEN',
    nightOnly: true,
    title: 'Ghostly Dawnwatch Procession',
    subtitle: 'Nocturnal Apparition',
    prose:
      'Translucent blue-lit horsemen ride silently through the midnight mist without disturbing a blade of grass. Their captain dips his banner toward your party.',
    choices: [
      { id: 'salute', label: 'Kneel in Honor', hint: '+1 Hero Coin to all heroes & +20 XP' },
      { id: 'study', label: 'Follow Their Spectral Trail', hint: '+35 XP & +2 HP all' },
    ],
  },
  {
    id: 'night_lantern_man',
    kind: 'OMEN',
    nightOnly: true,
    title: 'The Lantern-Man at the Crossroads',
    subtitle: 'Midnight Stranger',
    prose:
      'A tall figure in a wide-brimmed hat holds a purple-flamed lantern above a milestone. He never speaks — only holds out a rolled map in one gloved hand and a warm flask in the other.',
    choices: [
      { id: 'map_free', label: 'Accept the Rolled Map', hint: 'Reveals a Buried Treasure ✕ on your map!' },
      { id: 'drink', label: 'Drink from the Warm Flask', hint: 'Heal +4 HP all & cleanse Wild Ailments' },
    ],
  },
  {
    id: 'night_raven_parliament',
    kind: 'OMEN',
    nightOnly: true,
    title: 'Parliament of Crooked Ravens',
    subtitle: 'Nocturnal Sign',
    prose:
      'Dozens of glossy black ravens perch silently along a bare hawthorn hedge, eyes gleaming silver in the dark. One drops a tarnished gold ring at your boots.',
    choices: [
      { id: 'salvage', label: 'Take the Ravens’ Tribute', hint: 'Gain Gold & +25 XP' },
      { id: 'listen', label: 'Sit Quietly Until They Fly', hint: 'Heal +4 HP all & +30 XP' },
    ],
  },
];

// ============================================================================
// LIVE d20 SKILL-CHECK DILEMMAS (d100 = 53-68) — 22 UNIQUE ENCOUNTERS
// ============================================================================
export const SKILL_DILEMMA_EVENTS: OverlandTableTemplate[] = [
  // --- BLEAKMOOR (4) ---
  {
    id: 'dilemma_bm_iron_lid',
    kind: 'DILEMMA',
    terrains: ['WITCHMOOR'],
    title: 'Rattling Witch-Pit Grate',
    subtitle: 'Bleakmoor Skill Check',
    prose:
      'Something scratches fiercely beneath a rusted iron grate in the heather, while a ward-master’s forgotten silver coffer rests wedged beside the padlock.',
    choices: [
      {
        id: 'check_loot_combat',
        label: 'Wrench the Coffer Free (STR)',
        hint: 'STR vs TN 13: Exploding Loot! Fail → Surprise Fight!',
        statCheck: 'STR',
        targetNumber: 13,
        riskCombat: true,
      },
      {
        id: 'check_xp_coin',
        label: 'Reinforce the Salt-Ring (WIS)',
        hint: 'WIS vs TN 11: +1 Hero Coin all & +40 XP! Fail → 2 HP hex',
        statCheck: 'WIS',
        targetNumber: 11,
      },
      { id: 'leave_safe', label: 'Step Back Quietly', hint: 'Safe +15g & +15 XP' },
    ],
  },
  {
    id: 'dilemma_bm_boggart_stone',
    kind: 'DILEMMA',
    terrains: ['WITCHMOOR'],
    title: 'The Boggart’s Boundary Cairn',
    subtitle: 'Bleakmoor Skill Check',
    prose:
      'Fresh claw-marks score a heap of mossy hearth-stones hiding a glittering trinket-nest. Low growling echoes from the peat-ditch behind you.',
    choices: [
      {
        id: 'check_loot_combat',
        label: 'Snatch the Nest Silently (DEX)',
        hint: 'DEX vs TN 12: Exploding Loot! Fail → Ambush!',
        statCheck: 'DEX',
        targetNumber: 12,
        riskCombat: true,
      },
      {
        id: 'check_map',
        label: 'Read the Witch-Hunter Tracks (WIS)',
        hint: 'WIS vs TN 12: Marks Buried Treasure ✕! Fail → 2 HP',
        statCheck: 'WIS',
        targetNumber: 12,
      },
    ],
  },
  {
    id: 'dilemma_bm_blood_phial',
    kind: 'DILEMMA',
    terrains: ['WITCHMOOR'],
    title: 'Buried Blood-Jar Circle',
    subtitle: 'Witchcraft Hazard',
    prose:
      'Seven cork-stoppered jars glow dull crimson beneath a circle of dead ferns. Shattering the lead jar correctly will release stolen vitality — do it wrong and the coven will feel it.',
    choices: [
      {
        id: 'check_stat_combat',
        label: 'Unbind the Circle Properly (INT)',
        hint: 'INT vs TN 13: +1 Permanent Stat! Fail → Witch Ambush!',
        statCheck: 'INT',
        targetNumber: 13,
        riskCombat: true,
      },
      { id: 'drink', label: 'Sprinkle Salt & Move On', hint: 'Heal +3 HP all & cleanse Wild Ailments' },
    ],
  },
  {
    id: 'dilemma_bm_mire_lantern',
    kind: 'DILEMMA',
    terrains: ['WITCHMOOR'],
    title: 'Sunken Hanging-Tree',
    subtitle: 'Bleakmoor Risk vs. Reward',
    prose:
      'A gnarled oak leans over a black sinkhole, a weathered leather satchel swinging from its highest bough in the howling moor-wind.',
    choices: [
      {
        id: 'check_loot_trap',
        label: 'Climb Out Along the Bough (DEX)',
        hint: 'DEX vs TN 12: Exploding Loot + Gold! Fail → 2 HP fall',
        statCheck: 'DEX',
        targetNumber: 12,
      },
      { id: 'leave_safe', label: 'Gather Loose Silver on the Bank', hint: 'Safe +20g & +15 XP' },
    ],
  },

  // --- FOREST (3) ---
  {
    id: 'dilemma_forest_elf_cache',
    kind: 'DILEMMA',
    terrains: ['FOREST'],
    title: 'Hollow-Root Elven Cache',
    subtitle: 'Forest Skill Check',
    prose:
      'Silver wire snares guard a mossy hollow stuffed with exiled-elven arrowheads and a velvet-wrapped relic.',
    choices: [
      {
        id: 'check_loot_combat',
        label: 'Disarm the Silver Snares (DEX)',
        hint: 'DEX vs TN 13: Exploding Loot! Fail → Ambush!',
        statCheck: 'DEX',
        targetNumber: 13,
        riskCombat: true,
      },
      {
        id: 'check_map',
        label: 'Decode the Bark Trail-Signs (WIS)',
        hint: 'WIS vs TN 11: Marks Buried Treasure ✕! Fail → 2 HP thorns',
        statCheck: 'WIS',
        targetNumber: 11,
      },
    ],
  },
  {
    id: 'dilemma_forest_spider_cocoon',
    kind: 'DILEMMA',
    terrains: ['FOREST'],
    title: 'Web-Shrouded Courier Wagon',
    subtitle: 'Risk vs. Reward',
    prose:
      'Thick silver silk drapes an overturned Alderhold courier cart. A gleaming weapon hilt pokes from the driver’s box — while chitinous legs twitch overhead.',
    choices: [
      {
        id: 'check_loot_combat',
        label: 'Cut Free the Relic Quickly (STR)',
        hint: 'STR vs TN 12: Exploding Loot! Fail → Spider Ambush!',
        statCheck: 'STR',
        targetNumber: 12,
        riskCombat: true,
      },
      { id: 'leave_safe', label: 'Snatch the Loose Coin-Sack', hint: 'Safe +20g & +15 XP' },
    ],
  },
  {
    id: 'sleeping_wolf_den',
    kind: 'DILEMMA',
    terrains: ['FOREST', 'GRASSLAND'],
    title: 'Abandoned Hunter’s Blind',
    subtitle: 'Quiet Boon or Gamble',
    prose:
      'High in the boughs sits an old human ranger’s lookout stocked with dry firewood and a notched map-board.',
    choices: [
      {
        id: 'check_map',
        label: 'Cross-Reference the Ranger’s Trail (WIS)',
        hint: 'WIS vs TN 11: Marks Buried Treasure ✕ + 30 XP!',
        statCheck: 'WIS',
        targetNumber: 11,
      },
      { id: 'listen', label: 'Catch Your Breath in Safety', hint: 'Heal +4 HP party-wide & +30 XP' },
    ],
  },

  // --- SWAMP (3) ---
  {
    id: 'dilemma_swamp_sunken_chest',
    kind: 'DILEMMA',
    terrains: ['SWAMP'],
    title: 'Bog-Sunk Iron Coffer',
    subtitle: 'Mire Skill Check',
    prose:
      'Bubbling black peat sucks at a brass-bound strongbox. Something heavy shifts beneath the lily-pads ten paces away.',
    choices: [
      {
        id: 'check_loot_combat',
        label: 'Haul It Out by Main Force (STR)',
        hint: 'STR vs TN 13: Exploding Loot! Fail → Bog Ambush!',
        statCheck: 'STR',
        targetNumber: 13,
        riskCombat: true,
      },
      {
        id: 'check_heal',
        label: 'Harvest Rare Bog-Mint Instead (CON)',
        hint: 'CON vs TN 11: Full Cleanse & +5 HP all! Fail → Mire Rot',
        statCheck: 'CON',
        targetNumber: 11,
      },
    ],
  },
  {
    id: 'dilemma_swamp_drowned_shrine',
    kind: 'DILEMMA',
    terrains: ['SWAMP', 'RIVER', 'LAKE'],
    title: 'Submerged Waystone Altar',
    subtitle: 'Ancient Gamble',
    prose:
      'Golden runes shimmer waist-deep beneath the dark water. Holding your breath long enough to read them could unlock an old Dawnwatch blessing.',
    choices: [
      {
        id: 'check_stat_trap',
        label: 'Dive & Read the Runes (CON)',
        hint: 'CON vs TN 13: +1 Permanent Stat! Fail → 2 HP & Ailment',
        statCheck: 'CON',
        targetNumber: 13,
      },
      { id: 'offer', label: 'Drop 10g into the Shallows', hint: 'Spend 10g → +1 Permanent Stat to a hero!' },
    ],
  },
  {
    id: 'dilemma_swamp_hag_totem',
    kind: 'DILEMMA',
    terrains: ['SWAMP'],
    title: 'Swamp-Hag’s Fetish Pole',
    subtitle: 'Mire Risk vs. Reward',
    prose:
      'Skull-lanterns dangle from a cypress pole smeared with glowing green tallow. Beneath it sits a jar of dried silver coins and a rune-carved bone.',
    choices: [
      {
        id: 'check_xp_coin',
        label: 'Break the Hex-Ward (INT)',
        hint: 'INT vs TN 12: +1 Hero Coin all & +45 XP! Fail → 2 HP burn',
        statCheck: 'INT',
        targetNumber: 12,
      },
      { id: 'leave_safe', label: 'Circle Wide Around the Totem', hint: 'Safe +15g & +15 XP' },
    ],
  },

  // --- MOUNTAIN / VOLCANO / BARREN (4) ---
  {
    id: 'dilemma_mtn_rockslide_vault',
    kind: 'DILEMMA',
    terrains: ['MOUNTAIN'],
    title: 'Half-Buried Dwarven Strongroom',
    subtitle: 'High-Pass Skill Check',
    prose:
      'A recent avalanche tore open the stone seal of an exiled-dwarf cache. One heavy lintel stone blocks the gleaming weapons inside.',
    choices: [
      {
        id: 'check_loot_trap',
        label: 'Heave the Lintel Aside (STR)',
        hint: 'STR vs TN 13: Exploding Loot + Gold! Fail → 2 HP crush',
        statCheck: 'STR',
        targetNumber: 13,
      },
      {
        id: 'check_map',
        label: 'Survey the Exposed Tunnel Map (INT)',
        hint: 'INT vs TN 11: Marks Buried Treasure ✕!',
        statCheck: 'INT',
        targetNumber: 11,
      },
    ],
  },
  {
    id: 'dilemma_volc_magma_forge',
    kind: 'DILEMMA',
    terrains: ['VOLCANO', 'BARREN'],
    title: 'Smoldering Ash-Anvil',
    subtitle: 'Caldera Skill Check',
    prose:
      'A still-hot obsidian anvil sits above a fissure of glowing slag, cradling a half-tempered blade humming with volcanic heat.',
    choices: [
      {
        id: 'check_loot_combat',
        label: 'Quench & Claim the Blade (CON)',
        hint: 'CON vs TN 13: Exploding Loot! Fail → Ash-Fiend Ambush!',
        statCheck: 'CON',
        targetNumber: 13,
        riskCombat: true,
      },
      { id: 'leave_safe', label: 'Scoop Up Cooled Gold Slag', hint: 'Safe +25g & +15 XP' },
    ],
  },
  {
    id: 'dilemma_barren_bone_pillar',
    kind: 'DILEMMA',
    terrains: ['BARREN', 'VOLCANO'],
    title: 'Vulture-Crowned Bone Pillar',
    subtitle: 'Badlands Gamble',
    prose:
      'Raiders piled sun-bleached skulls around a brass beacon-box. Its latch is wired to a glass sphere of fire-oil.',
    choices: [
      {
        id: 'check_loot_trap',
        label: 'Defuse the Oil-Fuse (DEX)',
        hint: 'DEX vs TN 12: Exploding Loot! Fail → 2 HP blast',
        statCheck: 'DEX',
        targetNumber: 12,
      },
      { id: 'shatter', label: 'Smash It from Afar & Grab Coins', hint: 'Gain Gold & +1 Hero Coin' },
    ],
  },
  {
    id: 'dilemma_mtn_chasm_bridge',
    kind: 'DILEMMA',
    terrains: ['MOUNTAIN', 'BARREN'],
    title: 'Swaying Rope-Bridge Toll',
    subtitle: 'High-Pass Dilemma',
    prose:
      'A frayed hemp bridge spans a misty gorge. Halfway across hangs a fallen pack-mule’s saddlebag, creaking with every gust.',
    choices: [
      {
        id: 'check_loot_trap',
        label: 'Edge Out for the Saddlebag (DEX)',
        hint: 'DEX vs TN 12: Exploding Loot + Gold! Fail → 2 HP scrape',
        statCheck: 'DEX',
        targetNumber: 12,
      },
      { id: 'listen', label: 'Take the Safe Goat-Track & Rest', hint: 'Heal +4 HP all & +30 XP' },
    ],
  },

  // --- ROAD / GRASSLAND / RIVER / LAKE / UNIVERSAL (5) ---
  {
    id: 'trapped_strongbox',
    kind: 'DILEMMA',
    title: 'Ironbound Strongbox in the Mud',
    subtitle: 'Risk vs. Reward',
    prose:
      'Half-buried beside an overturned dwarven wagon lies a rune-latched strongbox. Its lock ticks faintly like a coiled spring.',
    choices: [
      {
        id: 'check_loot_trap',
        label: 'Pick the Ticking Lock (DEX)',
        hint: 'DEX vs TN 12: Exploding Loot! Fail → 2 HP trap!',
        statCheck: 'DEX',
        targetNumber: 12,
      },
      { id: 'leave_safe', label: 'Pocket Loose Coins & Move On', hint: 'Safe +20g & +15 XP' },
    ],
  },
  {
    id: 'smoldering_shrine',
    kind: 'DILEMMA',
    title: 'Flickering Roadside Shrine',
    subtitle: 'Wayfarer Dilemma',
    prose:
      'An overgrown basin of dawn-water still glows softly beneath ivy. A tarnished offering bowl sits at its base.',
    choices: [
      { id: 'drink', label: 'Drink & Cleanse Ailments', hint: 'Heal +4 HP all & cure Wild Ailments' },
      { id: 'offer', label: 'Offer 10g for a Blessing', hint: 'Spend 10g → +1 Permanent Stat!' },
    ],
  },
  {
    id: 'stranded_pilgrim',
    kind: 'DILEMMA',
    terrains: ['ROAD', 'GRASSLAND'],
    title: 'Stranded Dawn-Pilgrim',
    subtitle: 'Mercy on the Road',
    prose:
      'A limping human courier clutches a satchel of temple herbs, begging for water and a moment’s escort past the ridge.',
    choices: [
      { id: 'tip', label: 'Share 10g & Provisions', hint: 'Spend 10g → +50 XP & +1 Hero Coin all!' },
      {
        id: 'check_heal',
        label: 'Bind His Wounds & Mix His Herbs (WIS)',
        hint: 'WIS vs TN 11: +5 HP & Cleanse all! Fail → +2 HP',
        statCheck: 'WIS',
        targetNumber: 11,
      },
    ],
  },
  {
    id: 'alchemist_cart',
    kind: 'DILEMMA',
    title: 'Abandoned Alchemist Cart',
    subtitle: 'Volatile Discovery',
    prose:
      'Cracked glass vials hiss with violet vapor inside an overturned wagon. One intact chest gleams beneath the canvas.',
    choices: [
      {
        id: 'check_loot_trap',
        label: 'Neutralize the Vapor & Open Chest (INT)',
        hint: 'INT vs TN 12: Exploding Loot! Fail → 2 HP acid burn!',
        statCheck: 'INT',
        targetNumber: 12,
      },
      { id: 'drink', label: 'Grab Safe Cleansing Tonics', hint: 'Heal +4 HP all & cure Wild Ailments' },
    ],
  },
  {
    id: 'cursed_toll_bridge',
    kind: 'DILEMMA',
    terrains: ['ROAD', 'RIVER'],
    title: 'Halfling Toll-Snare',
    subtitle: 'Roadside Ambush Trap',
    prose:
      'A tripwire strung with brass bells blocks a narrow stone bridge — cutthroats are crouched in the ditch watching their hidden loot-sack.',
    choices: [
      {
        id: 'check_loot_combat',
        label: 'Disarm & Raid Their Stash (DEX)',
        hint: 'DEX vs TN 13: Exploding Loot! Fail → Bandit Ambush!',
        statCheck: 'DEX',
        targetNumber: 13,
        riskCombat: true,
      },
      { id: 'shatter', label: 'Cut the Wire & Sprint Across', hint: 'Gain Gold & +1 Hero Coin' },
    ],
  },

  // --- NIGHT-ONLY DILEMMAS (3) ---
  {
    id: 'night_whispering_well',
    kind: 'DILEMMA',
    nightOnly: true,
    title: 'The Midnight Whispering Well',
    subtitle: 'Nocturnal Gamble',
    prose:
      'Moonlight turns the water at the bottom of a mossy well to liquid silver. Echoing voices murmur: "Reach down, mortals, or pay the toll."',
    choices: [
      {
        id: 'check_stat_combat',
        label: 'Answer the Well’s Riddle (INT)',
        hint: 'INT vs TN 13: +1 Permanent Stat! Fail → Night Ambush!',
        statCheck: 'INT',
        targetNumber: 13,
        riskCombat: true,
      },
      { id: 'offer', label: 'Toss 10g Down the Well', hint: 'Spend 10g → +1 Permanent Stat!' },
    ],
  },
  {
    id: 'night_crypt_door',
    kind: 'DILEMMA',
    nightOnly: true,
    title: 'Moon-Unlocked Barrow Door',
    subtitle: 'Nocturnal Skill Check',
    prose:
      'A mossy hillside tomb stands cracked open only under crescent moonlight. Pale blue fire flickers around a gilded reliquary just inside.',
    choices: [
      {
        id: 'check_loot_combat',
        label: 'Slip Inside & Seize the Reliquary (DEX)',
        hint: 'DEX vs TN 13: Exploding Loot! Fail → Undead Ambush!',
        statCheck: 'DEX',
        targetNumber: 13,
        riskCombat: true,
      },
      { id: 'salute', label: 'Close the Stone Door Respectfully', hint: '+1 Hero Coin all & +20 XP' },
    ],
  },
  {
    id: 'night_ghost_fire',
    kind: 'DILEMMA',
    nightOnly: true,
    title: 'Abandoned Campfire of Blue Embers',
    subtitle: 'Nocturnal Mystery',
    prose:
      'A ring of stones burns with heatless violet flame. A leather scroll-case lies unburnt in the ashes, surrounded by strange tracks.',
    choices: [
      {
        id: 'check_map',
        label: 'Pull the Scroll-Case from the Fire (CON)',
        hint: 'CON vs TN 12: Marks Buried Treasure ✕ + 35 XP! Fail → 2 HP',
        statCheck: 'CON',
        targetNumber: 12,
      },
      { id: 'leave_safe', label: 'Take Coins Left on the Log', hint: 'Safe +20g & +15 XP' },
    ],
  },
];

// ============================================================================
// WEIRD & GOTHIC CURIOSITIES (d100 = 68-74) — 5 MEMORABLE SURPRISES
// ============================================================================
export const GOTHIC_CURIOSITY_EVENTS: OverlandTableTemplate[] = [
  {
    id: 'curiosity_phantom_carriage',
    kind: 'OMEN',
    title: 'The Phantom Carriage',
    subtitle: 'Gothic Curiosity',
    prose:
      'Out of the swirling mist glides a lacquered black carriage drawn by two silent, translucent grey horses. Its lanterns burn pale violet. The door swings open by itself — no driver sits upon the box, yet velvet cushions and a sealed pouch beckon within.',
    choices: [
      {
        id: 'board_phantom_carriage',
        label: 'Climb Inside the Ghostly Carriage',
        hint: 'Warps party to a random unknown hex in the fog + velvet keepsake (+30 XP & +1 Hero Coin each)!',
      },
      {
        id: 'let_carriage_pass',
        label: 'Step Back & Let It Roll By',
        hint: 'Stay on your current hex (+15 XP)',
      },
    ],
  },
  {
    id: 'curiosity_werewolf_stalker',
    kind: 'OMEN',
    title: 'Silver-Fang Werewolf in the Mist',
    subtitle: 'Dark Affliction Encounter',
    prose:
      'Yellow eyes flare between the bare trees before a towering grey wolf-beast lunges out of the fog, jaws snapping with unnatural speed! One swift grapple could drive it back — or leave a burning moon-curse in your blood.',
    choices: [
      {
        id: 'fend_werewolf',
        label: 'Wrestle the Beast Back (CON)',
        hint: 'CON vs TN 13: +1 Hero Coin & +40 XP! Fail → Bitten (6 hexes to Temple or transform into Werewolf!)',
        statCheck: 'CON',
        targetNumber: 13,
      },
      {
        id: 'let_carriage_pass',
        label: 'Hurl a Torch & Sprint Clear',
        hint: 'Escape safely (+15 XP)',
      },
    ],
  },
  {
    id: 'curiosity_vampire_noble',
    kind: 'OMEN',
    title: 'The Pale Lord of the Crossroads',
    subtitle: 'Dark Affliction Encounter',
    prose:
      'A tall figure in a moth-eaten velvet cloak steps from beside a leaning gravestone, smiling with needle-sharp canines. "Warm blood on such a cold night," they whisper, their crimson gaze locking onto your party.',
    choices: [
      {
        id: 'resist_vampire',
        label: 'Break the Crimson Gaze (WIS)',
        hint: 'WIS vs TN 13: +1 Hero Coin & +40 XP! Fail → Bitten (6 hexes to Temple or transform into Vampire!)',
        statCheck: 'WIS',
        targetNumber: 13,
      },
      {
        id: 'let_carriage_pass',
        label: 'Hold Up Cold Iron & Back Away',
        hint: 'Escape safely (+15 XP)',
      },
    ],
  },
  {
    id: 'curiosity_bone_dice_stranger',
    kind: 'DILEMMA',
    title: 'The Bone-Dice Peddler',
    subtitle: 'Gothic Wager',
    prose:
      'A hooded skeleton sits cross-legged beside a milestone, rattling two ivory dice inside a tarnished goblet. "Ten gold coins, living ones. Roll high and take a relic from my cloak; roll low and I keep your silver."',
    choices: [
      {
        id: 'gamble_bone_dice',
        label: 'Wager 10g on the Bone Dice',
        hint: 'Spend 10g: 11+ on d20 wins Exploding Loot! 10 or less loses the 10g.',
      },
      {
        id: 'let_carriage_pass',
        label: 'Decline Politely & Walk On',
        hint: 'Keep your coin (+15 XP)',
      },
    ],
  },
  {
    id: 'curiosity_moon_mirror_pond',
    kind: 'OMEN',
    title: 'The Moon-Mirror Pond',
    subtitle: 'Otherworldly Reflection',
    prose:
      'A perfectly still black pool reflects a full moon even though tonight’s moon is only a pale crescent. Staring into your reflection feels like peering into another life.',
    choices: [
      {
        id: 'check_stat_trap',
        label: 'Gaze Deep Into the Reflection (WIS)',
        hint: 'WIS vs TN 12: +1 Permanent Stat! Fail → 2 HP psychic chill',
        statCheck: 'WIS',
        targetNumber: 12,
      },
      {
        id: 'drink',
        label: 'Wash Your Face & Move On',
        hint: 'Heal +4 HP all & cleanse Wild Ailments',
      },
    ],
  },
];

import type { Hero, HeroClassId, RegionId } from './types.js';

export type BarkTrigger =
  | 'REGION_ENTER'
  | 'LOW_SUPPLIES'
  | 'TOMBSTONE'
  | 'BOSS_SIGHT'
  | 'LOW_HP'
  | 'NAT_20'
  | 'PAY_RESPECTS';

const REGION_BARKS: Record<RegionId, Record<HeroClassId, string[]>> = {
  ALDERHOLD_HEARTLANDS: {
    WARRIOR: ['Good stone under our boots again.', 'Wick’s watchfires aren’t far.'],
    RANGER: ['Clear trails and quiet hedgerows — enjoy it while it lasts.', 'Tracks are mostly merchant carts here.'],
    MAGE: ['The ley-lines settle in the Heartlands.', 'Even the air smells less of sulfur here.'],
    CLERIC: ['May the Dawn’s peace hold over these roads.', 'The bells of Wick carry on the wind.'],
  },
  SYLVANREACH_ELVEN_RUINS: {
    WARRIOR: ['Too quiet beneath these pale boughs. Keep shields up.', 'Elven masonry… older than any keep I’ve marched.'],
    RANGER: ['Arrow-slits carved into the bark itself. We’re being watched.', 'Silver moss on the roots — ancient elven boundary.'],
    MAGE: ['Starlight lingers in these ruins even at noon.', 'Careful — old wards still hum beneath the canopy.'],
    CLERIC: ['A sacred stillness… yet shadowed by grief.', 'The elves who prayed here left before our grandparents were born.'],
  },
  FROSTPEAK_DEEP_DELVE: {
    WARRIOR: ['Cold iron bites harder up in these passes.', 'Mind the ledges — no room to retreat in a cavern.'],
    RANGER: ['Claw marks on the shale. Something big hunts these caves.', 'Thin air and long echoes. Watch your footing.'],
    MAGE: ['The frost sharpens every incantation, if my fingers don’t freeze.', 'Crystal veins below — they drink torchlight.'],
    CLERIC: ['Keep close to the flame; the mountain spares no one.', 'A prayer for warmth in the stone dark.'],
  },
  BLEAKMOOR_WITCHFELLS: {
    WARRIOR: ['Cold iron ready. I don’t trust a single stone on this moor.', 'Hangings and hex-knots… cursed ground.'],
    RANGER: ['No birdsong. Even the crows keep off the witch-fells.', 'The fog moves against the wind here.'],
    MAGE: ['Old hedge-magic — sour, tangled, and hungry.', 'Our wards will need tending in the Bleakmoor.'],
    CLERIC: ['Hold fast to the Sun-Crown’s light; the coven watches.', 'Speak no true names in this mist.'],
  },
  SUNKEN_MIRE: {
    WARRIOR: ['Mud steals your stance. Don’t get dragged down.', 'Rot and rust — bad country for heavy plate.'],
    RANGER: ['Bubbles in the reed-beds aren’t fish. Eyes open.', 'Keep to the hummocks or lose a boot.'],
    MAGE: ['Venomous vapors… even my sparks hiss in this damp.', 'Something drowned down here refuses to stay buried.'],
    CLERIC: ['Cleanse your wounds early; the fen festers fast.', 'Light our herbs against the swamp-rot.'],
  },
  ASHENFELL_BADLANDS: {
    WARRIOR: ['Border keeps and ash-drifts — keep steel dry and ready.', 'Old battlefields line this ridge. Watch the flanks.'],
    RANGER: ['Charred scrubland for miles; hard to hide from what’s hunting.', 'Scouts’ cairns along the badlands — stay sharp.'],
    MAGE: ['Dry ash-wind crackles with lingering ember-ether.', 'Even the ruins out here still smell of smoke.'],
    CLERIC: ['Peace to the Dawnwatch garrisons who fell along these walls.', 'Walk steady through the wastes; the Dawn endures.'],
  },
  EMBER_CALDERA: {
    WARRIOR: ['Heat like a smithy’s heart. Strike first, strike hard.', 'If we fall here, nothing brings our bones home.'],
    RANGER: ['Cinders in the air — our tracks burn away behind us.', 'Scorched earth all the way to the rim.'],
    MAGE: ['Raw fire-ether! My spells burn twice as fierce here.', 'The Sun-Crown itself fractured skyward over this ridge.'],
    CLERIC: ['Walk through the ash without fear; the Dawn endures.', 'Even in the Caldera, our vows hold.'],
  },
};

const GENERIC_BARKS: Record<Exclude<BarkTrigger, 'REGION_ENTER'>, Record<HeroClassId, string[]>> = {
  LOW_SUPPLIES: {
    WARRIOR: ['Down to our last stub of torch. We need a town.', 'Cold steel and cold rations — time to think about extracting.'],
    RANGER: ['Oil’s nearly dry. Fighting in the dark gets people killed.', 'One spark left in the tinderbox.'],
    MAGE: ['Even my cantrips can’t replace warm rations and dry torches.', 'Darkness presses close when supplies run dry.'],
    CLERIC: ['Our lanterns gutter low. Let us not tempt fate in the dark.', 'Share the last crust — we should turn for shelter soon.'],
  },
  TOMBSTONE: {
    WARRIOR: ['A fallen comrade’s stone… I won’t forget their stand.', 'We owe them a moment’s silence before we march on.'],
    RANGER: ['Weathered marker in the grass. Somebody fought hard here.', 'I’ll remember this cairn.'],
    MAGE: ['Their name is carved deep into the stone.', 'Even in the wilds, the fallen are not forgotten.'],
    CLERIC: ['Rest easy under the Sun-Crown, friend.', 'Let us pause and honour the one who fell here.'],
  },
  BOSS_SIGHT: {
    WARRIOR: ['Hold the line! Break its stance and finish it!', 'Finally — a foe worth the steel!'],
    RANGER: ['Watch its wind-up — don’t get caught in the blast!', 'Big target. Aim for the weak spots!'],
    MAGE: ['Massive arcane signature — stay out of its telegraph!', 'Focus fire and shatter its guard!'],
    CLERIC: ['Stand firm! I’ll keep you breathing through the storm!', 'By the Dawn, this terror ends here!'],
  },
  LOW_HP: {
    WARRIOR: ['Still standing… barely. Patch me up when you can!', 'Took a heavy blow — holding the line!'],
    RANGER: ['That one stung! Falling back for a cleaner shot!', 'Need a breather before I drop!'],
    MAGE: ['My wards are cracking — cover me!', 'A healing prayer would be most welcome right now!'],
    CLERIC: ['Bloodied, not broken. The Dawn sustains me.', 'I’m running thin — watch the flank!'],
  },
  NAT_20: {
    WARRIOR: ['RIGHT THROUGH THE GUARD!', 'THAT’S HOW YOU SPLIT IRON!'],
    RANGER: ['Dead centre! Never doubted it!', 'Right between the eyes!'],
    MAGE: ['Pure arcane perfection!', 'Behold the Sun-Crown’s fury!'],
    CLERIC: ['The Dawn strikes true!', 'Witness the light’s judgement!'],
  },
  PAY_RESPECTS: {
    WARRIOR: ['Your watch is ended. We carry the banner forward.', 'Rest well — we’ll finish what you started.'],
    RANGER: ['Fair trails beyond the veil, friend.', 'We won’t let your sacrifice go to waste.'],
    MAGE: ['Your memory fuels our resolve.', 'May your ember never fade.'],
    CLERIC: ['May the Sun-Crown guide your spirit home.', 'Your courage steadies our hands today.'],
  },
};

export function pickCharacterBark(
  trigger: BarkTrigger,
  hero: Pick<Hero, 'classId'>,
  contextKey?: RegionId | string,
  rng: () => number = Math.random
): string {
  const regionPool =
    trigger === 'REGION_ENTER' && contextKey && contextKey in REGION_BARKS
      ? REGION_BARKS[contextKey as RegionId][hero.classId]
      : null;
  const pool =
    regionPool ??
    (trigger === 'REGION_ENTER'
      ? REGION_BARKS.ALDERHOLD_HEARTLANDS[hero.classId]
      : GENERIC_BARKS[trigger][hero.classId]);
  const idx = Math.floor(rng() * pool.length) % pool.length;
  return pool[idx] ?? pool[0];
}

import type { Hero, HeroClassId, RegionId, SyncedBarkPayload } from './types.js';

export type BarkTrigger =
  | 'REGION_ENTER'
  | 'LOW_SUPPLIES'
  | 'TOMBSTONE'
  | 'BOSS_SIGHT'
  | 'LOW_HP'
  | 'NAT_20'
  | 'PAY_RESPECTS'
  | 'COOP_COMBO'
  | 'CAMPFIRE_REST';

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
  COOP_COMBO: {
    WARRIOR: ['Guard’s shattered — drive it home!', 'Opened them right up! Finish them!'],
    RANGER: ['Marked the weak spot — take the shot!', 'Clean setup! Let’s drop them!'],
    MAGE: ['The hex is primed — unleash everything!', 'Arcane resonance locked — strike now!'],
    CLERIC: ['The Dawn breaks their shadow — press the attack!', 'Sanctified and exposed — end this foe!'],
  },
  CAMPFIRE_REST: {
    WARRIOR: ['Keep the embers banked. I’ll take first watch.', 'Warm stew and dry boots — best cure on the road.'],
    RANGER: ['Perimeter’s clear. Wake me if the wind shifts.', 'Nothing stalking the treeline… yet.'],
    MAGE: ['A quiet flame to mend our wards before dawn.', 'I’ll ward the campstones while we catch our breath.'],
    CLERIC: ['Grace to the hearth and strength for tomorrow’s march.', 'Tend your wounds while the fire holds.'],
  },
};

interface BanterExchange {
  lead: HeroClassId;
  partner: HeroClassId;
  leadLine: string;
  replyLine: string;
}

const BANTER_EXCHANGES: Partial<Record<BarkTrigger, BanterExchange[]>> = {
  REGION_ENTER: [
    {
      lead: 'WARRIOR',
      partner: 'MAGE',
      leadLine: 'Stay behind my shield if the shadows start moving.',
      replyLine: 'Only if you promise not to step into my fireballs.',
    },
    {
      lead: 'RANGER',
      partner: 'CLERIC',
      leadLine: 'Fresh tracks ahead — and none of them belong to travellers.',
      replyLine: 'Then keep your bow strung. My lantern will light the way.',
    },
    {
      lead: 'WARRIOR',
      partner: 'RANGER',
      leadLine: 'Tell me we’re not walking straight into an ambush.',
      replyLine: 'Walk quieter in that plate and maybe we won’t be!',
    },
    {
      lead: 'MAGE',
      partner: 'CLERIC',
      leadLine: 'The air out here hums with old, restless magic.',
      replyLine: 'Old magic bows to a steady prayer, scholar. Keep moving.',
    },
    {
      lead: 'WARRIOR',
      partner: 'CLERIC',
      leadLine: 'If I take a spear to the ribs, you’ve got me, right?',
      replyLine: 'I’ve patched you up three times this week — what’s a fourth?',
    },
    {
      lead: 'RANGER',
      partner: 'MAGE',
      leadLine: 'Easy on the glowing staves — you’re lighting us up for miles.',
      replyLine: 'Better seen by a wolf than blind in a ditch, scout.',
    },
  ],
  BOSS_SIGHT: [
    {
      lead: 'WARRIOR',
      partner: 'MAGE',
      leadLine: 'I’ll hold its teeth — you burn it down!',
      replyLine: 'Hold steady, vanguard! Charging the spell now!',
    },
    {
      lead: 'RANGER',
      partner: 'WARRIOR',
      leadLine: 'Watch its heavy swing — I’ve got the flank!',
      replyLine: 'Let it swing! My shield won’t budge!',
    },
    {
      lead: 'CLERIC',
      partner: 'WARRIOR',
      leadLine: 'Stand firm in the Dawn’s light — I will not let you fall!',
      replyLine: 'Then let’s give this monster a fight it remembers!',
    },
    {
      lead: 'MAGE',
      partner: 'RANGER',
      leadLine: 'Wait for my hex to land, then loose everything!',
      replyLine: 'Arrow’s already nocked — light it up!',
    },
  ],
  COOP_COMBO: [
    {
      lead: 'WARRIOR',
      partner: 'RANGER',
      leadLine: 'Broke their guard — they’re wide open!',
      replyLine: 'Right through the gap! Beautiful setup!',
    },
    {
      lead: 'MAGE',
      partner: 'CLERIC',
      leadLine: 'My curse is burning — bring the Dawn down on them!',
      replyLine: 'Radiant fire answers! Well struck, friend!',
    },
    {
      lead: 'RANGER',
      partner: 'MAGE',
      leadLine: 'Pinned them in place — your turn!',
      replyLine: 'Detonating the mark! Stand clear!',
    },
    {
      lead: 'WARRIOR',
      partner: 'MAGE',
      leadLine: 'Sundered their armour — melt the rest!',
      replyLine: 'With pleasure! Watch this!',
    },
  ],
  CAMPFIRE_REST: [
    {
      lead: 'WARRIOR',
      partner: 'CLERIC',
      leadLine: 'Another day above ground. Pour me some of that bitter tea.',
      replyLine: 'Drink up — tomorrow’s road won’t be any kinder.',
    },
    {
      lead: 'RANGER',
      partner: 'MAGE',
      leadLine: 'Can you warm the stew with a cantrip without scorching the pot?',
      replyLine: 'Do you want hot supper or do you want complaints?',
    },
    {
      lead: 'CLERIC',
      partner: 'RANGER',
      leadLine: 'Thank you for keeping watch on the ridge earlier.',
      replyLine: 'Anytime. Just save me a dry corner by the fire.',
    },
  ],
  NAT_20: [
    {
      lead: 'WARRIOR',
      partner: 'RANGER',
      leadLine: 'Did you see that cleave?!',
      replyLine: 'Alright, alright — I’ll buy the first round back in Wick!',
    },
    {
      lead: 'RANGER',
      partner: 'WARRIOR',
      leadLine: 'Dead centre! Beat that, heavy-arms!',
      replyLine: 'Show-off! Save one for my axe!',
    },
    {
      lead: 'MAGE',
      partner: 'CLERIC',
      leadLine: 'Pure arcane precision!',
      replyLine: 'Credit where it’s due — the Dawn itself smiled on that cast!',
    },
  ],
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

/**
 * Generates a server-synced 1-line bark or 2-line party banter exchange.
 * Works identically in Multiplayer (human teammates) and Solo (AI companions)!
 */
export function pickSyncedBanter(
  trigger: BarkTrigger,
  heroes: Hero[],
  contextKey?: RegionId | string,
  preferredLeadHeroId?: string,
  rng: () => number = Math.random
): SyncedBarkPayload | null {
  const living = heroes.filter((h) => !h.isDead && h.hp > 0);
  if (living.length === 0) return null;

  const id = `bark_${Date.now()}_${Math.floor(rng() * 1e6)}`;

  // Attempt a 2-line class-pair banter exchange whenever 2+ living party members exist
  const exchanges = BANTER_EXCHANGES[trigger];
  const wantsBanter =
    living.length >= 2 &&
    exchanges &&
    exchanges.length > 0 &&
    (trigger === 'COOP_COMBO' || trigger === 'CAMPFIRE_REST' || rng() < 0.65);

  if (wantsBanter && exchanges) {
    const validPairs: Array<{ lead: Hero; partner: Hero; ex: BanterExchange }> = [];
    for (const ex of exchanges) {
      const lead = preferredLeadHeroId
        ? living.find((h) => h.id === preferredLeadHeroId && h.classId === ex.lead)
        : living.find((h) => h.classId === ex.lead);
      if (!lead) continue;
      const partner = living.find((h) => h.id !== lead.id && h.classId === ex.partner);
      if (partner) {
        validPairs.push({ lead, partner, ex });
      }
    }
    if (validPairs.length > 0) {
      const pick = validPairs[Math.floor(rng() * validPairs.length) % validPairs.length];
      return {
        id,
        heroId: pick.lead.id,
        heroName: pick.lead.name,
        classId: pick.lead.classId,
        portraitId: pick.lead.portraitId,
        line: pick.ex.leadLine,
        reply: {
          heroId: pick.partner.id,
          heroName: pick.partner.name,
          classId: pick.partner.classId,
          portraitId: pick.partner.portraitId,
          line: pick.ex.replyLine,
        },
      };
    }
  }

  // Fallback to crisp single-character contextual bark
  const speaker =
    (preferredLeadHeroId ? living.find((h) => h.id === preferredLeadHeroId) : undefined) ??
    living[Math.floor(rng() * living.length) % living.length];
  if (!speaker) return null;

  return {
    id,
    heroId: speaker.id,
    heroName: speaker.name,
    classId: speaker.classId,
    portraitId: speaker.portraitId,
    line: pickCharacterBark(trigger, speaker, contextKey, rng),
  };
}

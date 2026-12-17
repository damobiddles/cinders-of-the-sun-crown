import React, { useMemo, useState } from 'react';
import {
  BESTIARY,
  ENEMY_FAMILY_LABELS,
  ENEMY_TRAIT_META,
  REALM_CODEX,
  type CodexCategory,
  type EnemyFamily,
} from '@four-zones/shared';
import { getPortraitByKey } from '../assets/artMap.ts';
import { BookMarked, HelpCircle, Lock, Search, Skull, X } from 'lucide-react';

interface Props {
  unlockedIds: string[];
  bestiaryKills?: Record<string, number>;
  onClose: () => void;
}

const CATEGORIES: Array<{ id: CodexCategory; label: string }> = [
  { id: 'HISTORY', label: 'Realm History' },
  { id: 'WARDEN', label: 'The Four Wardens' },
  { id: 'SETTLEMENT', label: 'Settlements' },
  { id: 'GHOST', label: 'The Crooked Raven Ghosts' },
];

const FAMILIES: EnemyFamily[] = [
  'UNDEAD',
  'BEAST',
  'GREENSKIN',
  'CRAWLER',
  'CONSTRUCT_CULT',
  'FELL_KIN',
  'WITCHCRAFT',
];

interface UiGuideEntry {
  id: string;
  icon: string;
  title: string;
  badge: string;
  summary: string;
}

const UI_GUIDE_ENTRIES: UiGuideEntry[] = [
  {
    id: 'level-perks',
    icon: '★',
    title: 'Character Level & Milestone Perks',
    badge: 'Lv3 / Lv5 / Lv7 / Lv9',
    summary:
      'Defeating enemies grants XP to every living party member. At Levels 3, 5, 7, and 9, your character unlocks a Class Milestone Perk (choose 1 of 3). Look for the gold "Choose Lv Perk!" button in the Battle Victory screen, Character Sheet, or Top HUD Bar.',
  },
  {
    id: 'sun-crown',
    icon: '👑',
    title: 'Sun-Crown Shards Meter',
    badge: 'Campaign Goal (0/6)',
    summary:
      'Tracks how many of the 6 shattered Sun-Crown Shards your party has recovered by defeating Dungeon Bosses and realm horrors. Gather all 6 Shards to restore the Crown of Solis and etch your party into the Hall of Champions.',
  },
  {
    id: 'danger-rings',
    icon: '🧭',
    title: 'Danger Rings (Ring 1 → Ring 5)',
    badge: 'World Difficulty',
    summary:
      'The further you travel from Wick (Ring 1), the higher the Danger Ring. Outer Rings (4–5) hold deadlier foes, Bleakmoor witches, the Black Spire of Mor-Kael, and the Frostbound Citadel of Vael-Rime — with richer loot and XP multipliers.',
  },
  {
    id: 'expedition-streak',
    icon: '🔥',
    title: 'Expedition Streak',
    badge: 'Risk vs Reward',
    summary:
      'Consecutive wilderness and dungeon victories without resting in town build your Expedition Streak, boosting Rare & Legendary drop odds (+8% per streak, up to +40%). Returning to town banks your gold safely and resets the streak.',
  },
  {
    id: 'supplies-torches',
    icon: '🕯',
    title: 'Supplies & Dungeon Torches',
    badge: 'Attrition',
    summary:
      'Overland travel consumes Provisions; dungeon delving burns Torches each room. Running out of Provisions causes travel fatigue; fighting at 0 Torches imposes Darkness (-2 Attack) until you relight or exit.',
  },
  {
    id: 'hero-coins',
    icon: '✦',
    title: 'Hero Coins',
    badge: 'Max 1 per Hero (Giftable!)',
    summary:
      'Earned on Natural 20s, milestone deeds, and tavern rounds. Spend 1 Hero Coin in combat as a Free Action to Reroll a missed d20 check or add +1d12 Ultimate Effort to a hit!',
  },
  {
    id: 'coop-combos',
    icon: '⚡',
    title: 'Co-Op Primers & Combos',
    badge: 'SUNDERED / HEXED / HUNTED',
    summary:
      'Class abilities can prime foes with status marks: SUNDERED (armor cracked), HEXED (arcane vulnerability), or HUNTED (exposed weak spot). When an ally strikes a primed target, they detonate the combo for bonus damage or radiant bursts!',
  },
  {
    id: 'combat-zones',
    icon: '⚔',
    title: 'Combat Zones & Same-Lane Potions',
    badge: 'MELEE / RANGED / SUPPORT',
    summary:
      'Each turn you get 1 Move, 1 Action, and 1 Free Potion Action. Melee strikes require the Melee zone; Ranged attacks work from Ranged. You can also pour a potion into any wounded or DOWNED ally in your same combat zone to heal or revive them!',
  },
  {
    id: 'dying-permadeath',
    icon: '💀',
    title: 'Dying Timer (1d4), Stabilize & Permadeath',
    badge: '1d4 Rounds • Nat 20 Miracle',
    summary:
      'Dropping to 0 HP starts a visible 1d4 Dying countdown. Each turn while Dying, you roll a d20 — a Natural 20 triggers IT’S A MIRACLE! (revive at 1 HP). Allies can heal you, pour a same-lane potion, or click Stabilize (INT/WIS vs Room TN) to freeze your timer. If your timer hits 0 — or a single blow drops you to −20 HP (Blown to Bits) — you suffer instant Permadeath and are immortalized in The Crooked Raven Memorial Hall.',
  },
  {
    id: 'roll-to-cast',
    icon: '🔮',
    title: 'Prepared Magic & 10+10 Inventory Slots',
    badge: '10 Equipped • EASY Retry',
    summary:
      'Every equipped weapon, armor piece, utility relic, potion pouch, and prepared Spell/Prayer occupies 1 of your 10 Equipped Slots (swap freely with your 10 Carried Slots outside combat). Roll INT or WIS vs Room TN to cast — missing never burns out a spell and makes your next retry automatically EASY (-3 TN)!',
  },
  {
    id: 'bounded-ac',
    icon: '🛡️',
    title: 'Bounded Armour Class (Cap 20) & Tactical Threats',
    badge: 'Cap 20 • Overflow → HP',
    summary:
      'Permanent AC caps at 20 (up to 22 with temporary wards like Mirror Ward or Barkskin) so combat stays sharp and tactical at every level. Any AC over 20 automatically converts into +2 Max HP per point! At Lv 5+ and outer Rings, foes add Guard-Break (-2 AC), Backline Dark-Menders, Hexes (-2 Atk), and Shadow Torch-Snuffing.',
  },
  {
    id: 'utility-relics',
    icon: '🪝',
    title: 'Tactical Utility Relics',
    badge: 'Free Action • 2/Trip',
    summary:
      'Active tools that change what you DO rather than adding flat stats! Each hero carries 1 equipped Utility Relic (2 charges/trip, recharged at Town or Camp, usable as a 1/turn Free Action with no d20 roll): Grave Bell (Taunt +2 AC), Chain Hook (Yank Backline → Frontline), Oil Flask (Drench lane for +6 Fire detonation), Witch Lantern (Banish Darkness +2 Atk), Frost Salt (Freeze & +5 Shatter), and Ember Censer (Fire & Oil ignition).',
  },
  {
    id: 'bestiary-mastery',
    icon: '📖',
    title: 'Bestiary Mastery',
    badge: 'Tactical Intel',
    summary:
      'Slaying enemies records their traits and lore in the Bestiary tab. Reaching kill milestones against a monster family unlocks tactical callouts and bonus Effort against those foes.',
  },
];

export const CodexModal: React.FC<Props> = ({ unlockedIds, bestiaryKills = {}, onClose }) => {
  const [tab, setTab] = useState<'LORE' | 'BESTIARY' | 'GUIDE'>('LORE');
  const [searchQuery, setSearchQuery] = useState('');
  const unlockedSet = new Set(unlockedIds);
  const discoveredCount = BESTIARY.filter((b) => (bestiaryKills[b.id] ?? 0) > 0).length;
  const q = searchQuery.trim().toLowerCase();

  const filteredGuide = useMemo(
    () =>
      q
        ? UI_GUIDE_ENTRIES.filter(
            (g) =>
              g.title.toLowerCase().includes(q) ||
              g.badge.toLowerCase().includes(q) ||
              g.summary.toLowerCase().includes(q)
          )
        : UI_GUIDE_ENTRIES,
    [q]
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Realm Codex, Bestiary and Guide"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(6, 8, 12, 0.86)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 'var(--z-modal, 60)' as unknown as number,
        padding: 16,
      }}
    >
      <div className="stone-panel" style={{ maxWidth: 900, width: '100%', padding: 24, maxHeight: '88vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BookMarked size={20} color="var(--gold-bright)" />
            <h2 style={{ margin: 0, color: 'var(--gold-bright)' }}>
              Realm Codex, Bestiary &amp; Guide
            </h2>
          </div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn ${tab === 'LORE' ? 'btn-gold' : ''}`}
              style={{ padding: '6px 11px', fontSize: '0.78rem' }}
              onClick={() => setTab('LORE')}
            >
              <BookMarked size={14} /> Lore ({unlockedIds.length}/{REALM_CODEX.length})
            </button>
            <button
              type="button"
              className={`btn ${tab === 'BESTIARY' ? 'btn-gold' : ''}`}
              style={{ padding: '6px 11px', fontSize: '0.78rem' }}
              onClick={() => setTab('BESTIARY')}
            >
              <Skull size={14} /> Bestiary ({discoveredCount}/{BESTIARY.length})
            </button>
            <button
              type="button"
              className={`btn ${tab === 'GUIDE' ? 'btn-gold' : ''}`}
              style={{ padding: '6px 11px', fontSize: '0.78rem' }}
              onClick={() => setTab('GUIDE')}
            >
              <HelpCircle size={14} /> UI &amp; Icons Guide
            </button>
            <button className="btn" onClick={onClose}>
              <X size={15} /> Close
            </button>
          </div>
        </div>

        {/* Live Search Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginBottom: 14,
            padding: '7px 12px',
            borderRadius: 4,
            background: '#110f19',
            border: '1px solid rgba(184, 147, 72, 0.35)',
          }}
        >
          <Search size={15} color="#b89348" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              tab === 'LORE'
                ? 'Search discovered lore, settlements, wardens...'
                : tab === 'BESTIARY'
                  ? 'Search foes, habitats, traits (e.g. Undead, Poison, Mor-Kael)...'
                  : 'Search UI icons, perks, Sun-Crown, torches, combos...'
            }
            aria-label="Search Codex"
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: '#f8fafc',
              fontSize: '0.86rem',
            }}
          />
          {searchQuery && (
            <button
              type="button"
              className="btn"
              style={{ padding: '2px 8px', fontSize: '0.72rem', minHeight: 24 }}
              onClick={() => setSearchQuery('')}
            >
              Clear
            </button>
          )}
        </div>

        {tab === 'GUIDE' ? (
          <>
            <p style={{ margin: '0 0 14px', fontSize: '0.85rem', color: '#cbd5e1' }}>
              Quick reference for HUD icons, meters, perks, and tactical mechanics in <em>Cinders of the Sun-Crown</em>.
            </p>
            {filteredGuide.length === 0 ? (
              <div style={{ padding: 18, textAlign: 'center', color: '#94a3b8', fontSize: '0.86rem' }}>
                No UI Guide entries match &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10 }}>
                {filteredGuide.map((item) => (
                  <div key={item.id} className="parchment-card" style={{ padding: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <strong style={{ fontSize: '0.9rem', color: '#fde68a' }}>
                        {item.icon} {item.title}
                      </strong>
                      <span
                        className="badge"
                        style={{
                          fontSize: '0.65rem',
                          background: 'rgba(70, 39, 104, 0.45)',
                          border: '1px solid rgba(146, 104, 199, 0.5)',
                          color: '#e9d5ff',
                        }}
                      >
                        {item.badge}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.82rem', color: '#e2e8f0', lineHeight: 1.45 }}>
                      {item.summary}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : tab === 'LORE' ? (
          <>
            <p style={{ margin: '0 0 16px', fontSize: '0.86rem', color: '#cbd5e1' }}>
              Explore settlements, dungeons, and speak with the regulars of The Crooked Raven to uncover the history of the Sundering.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {CATEGORIES.map((cat) => {
                const entries = REALM_CODEX.filter((e) => {
                  if (e.category !== cat.id) return false;
                  if (!q) return true;
                  if (!unlockedSet.has(e.id)) return false;
                  return (
                    e.title.toLowerCase().includes(q) ||
                    e.text.toLowerCase().includes(q)
                  );
                });
                if (q && entries.length === 0) return null;
                return (
                  <div key={cat.id}>
                    <div className="font-display" style={{ fontSize: '0.88rem', color: 'var(--gold)', fontWeight: 700, marginBottom: 8 }}>
                      {cat.label}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
                      {entries.map((entry) => {
                        const isUnlocked = unlockedSet.has(entry.id);
                        return isUnlocked ? (
                          <div key={entry.id} className="parchment-card" style={{ padding: 12 }}>
                            <strong style={{ fontSize: '0.92rem', color: '#fde68a' }}>{entry.title}</strong>
                            <p style={{ margin: '4px 0 0', fontFamily: 'var(--font-serif)', fontSize: '0.94rem', color: '#f8fafc', lineHeight: 1.4 }}>
                              {entry.text}
                            </p>
                          </div>
                        ) : (
                          <div
                            key={entry.id}
                            style={{
                              padding: 12,
                              borderRadius: 4,
                              background: '#11141c',
                              border: '1px dashed var(--stone-border)',
                              color: '#64748b',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                              fontSize: '0.82rem',
                            }}
                          >
                            <Lock size={14} /> Undiscovered Lore
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <p style={{ margin: '0 0 16px', fontSize: '0.86rem', color: '#cbd5e1' }}>
              Defeat adversaries across the Wilds, Night ambushes, and the Realm’s Dungeons to record their portraits, habitats, and lethal traits here.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {FAMILIES.map((fam) => {
                const foes = BESTIARY.filter((b) => {
                  if (b.family !== fam) return false;
                  if (!q) return true;
                  const known = (bestiaryKills[b.id] ?? 0) > 0;
                  const habitatMatch = b.habitats.some((h) => h.toLowerCase().includes(q));
                  if (!known) return habitatMatch;
                  return (
                    b.name.toLowerCase().includes(q) ||
                    b.lore.toLowerCase().includes(q) ||
                    habitatMatch ||
                    ENEMY_FAMILY_LABELS[fam].toLowerCase().includes(q) ||
                    b.traits.some((t) => ENEMY_TRAIT_META[t].label.toLowerCase().includes(q))
                  );
                });
                if (q && foes.length === 0) return null;
                return (
                  <div key={fam}>
                    <div className="font-display" style={{ fontSize: '0.9rem', color: 'var(--gold)', fontWeight: 700, marginBottom: 8 }}>
                      {ENEMY_FAMILY_LABELS[fam]}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10 }}>
                      {foes.map((foe) => {
                        const kills = bestiaryKills[foe.id] ?? 0;
                        const known = kills > 0;
                        if (!known) {
                          return (
                            <div
                              key={foe.id}
                              style={{
                                padding: 12,
                                borderRadius: 10,
                                background: '#11141c',
                                border: '1px dashed var(--stone-border)',
                                color: '#64748b',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 10,
                                fontSize: '0.8rem',
                              }}
                            >
                              <div
                                style={{
                                  width: 44,
                                  height: 44,
                                  borderRadius: 8,
                                  background: 'rgba(255,255,255,0.04)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0,
                                }}
                              >
                                <Lock size={16} />
                              </div>
                              <div>
                                <div style={{ fontWeight: 700, color: '#94a3b8' }}>Undiscovered Foe</div>
                                <div style={{ fontSize: '0.72rem' }}>Habitat: {foe.habitats.join(', ')}</div>
                              </div>
                            </div>
                          );
                        }
                        return (
                          <div
                            key={foe.id}
                            className="parchment-card"
                            style={{ padding: 12, display: 'flex', gap: 10, alignItems: 'flex-start' }}
                          >
                            <img
                              src={getPortraitByKey(foe.portraitKey)}
                              alt={foe.name}
                              width={56}
                              height={56}
                              loading="lazy"
                              style={{
                                width: 56,
                                height: 56,
                                borderRadius: 8,
                                objectFit: 'cover',
                                border: '1px solid rgba(248, 113, 113, 0.5)',
                                flexShrink: 0,
                              }}
                            />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                                <strong style={{ fontSize: '0.92rem', color: '#fde68a' }}>{foe.name}</strong>
                                <span
                                  className="badge"
                                  style={{ background: 'rgba(220, 38, 38, 0.2)', color: '#fca5a5', fontSize: '0.66rem', padding: '1px 6px' }}
                                >
                                  Slain: {kills}
                                </span>
                              </div>
                              <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: 2 }}>
                                {foe.habitats.join(' • ')}
                              </div>
                              {foe.traits.length > 0 && (
                                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 5 }}>
                                  {foe.traits.map((t) => {
                                    const meta = ENEMY_TRAIT_META[t];
                                    return (
                                      <span
                                        key={t}
                                        className="badge"
                                        title={meta.description}
                                        style={{
                                          background: 'rgba(15, 20, 32, 0.72)',
                                          border: `1px solid ${meta.color}66`,
                                          color: meta.color,
                                          fontSize: '0.64rem',
                                          padding: '1px 6px',
                                        }}
                                      >
                                        {meta.icon} {meta.label}
                                      </span>
                                    );
                                  })}
                                </div>
                              )}
                              <p style={{ margin: '6px 0 0', fontFamily: 'var(--font-serif)', fontSize: '0.84rem', color: '#e2e8f0', lineHeight: 1.38 }}>
                                {foe.lore}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

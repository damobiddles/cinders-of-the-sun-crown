import React from 'react';
import { BookOpen, Compass, Flame, Hammer, Shield, Skull, Swords, X } from 'lucide-react';

interface Props {
  onClose: () => void;
}

export const RulesGuideModal: React.FC<Props> = ({ onClose }) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rules and Combat Guide"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(6, 8, 12, 0.85)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 'var(--z-modal, 60)' as unknown as number,
        padding: 12,
      }}
    >
      <div className="stone-panel" style={{ maxWidth: 800, width: '100%', padding: 20, maxHeight: '90dvh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BookOpen size={20} color="var(--gold-bright)" />
            <h2 style={{ margin: 0, color: 'var(--gold-bright)', fontSize: '1.15rem' }}>
              Cinders of the Sun-Crown — Rules &amp; Combat Guide
            </h2>
          </div>
          <button className="btn" onClick={onClose}>
            <X size={15} /> Close
          </button>
        </div>

        {/* 3-Zone Battlefield */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, marginBottom: 14 }}>
          <div className="parchment-card" style={{ padding: 12 }}>
            <strong style={{ color: '#c4b5fd' }}>1. RANGED Zone</strong>
            <div style={{ fontSize: '0.82rem', marginTop: 4 }}>
              • <strong>Weapons:</strong> Ballistic weapons, Mage Ranged Spells, &amp; Cleric Prayers only (no Melee).<br />
              • <strong>Protection:</strong> Enemies CANNOT melee characters in Ranged while any conscious ally holds <strong>Defensive</strong>.
            </div>
          </div>

          <div className="parchment-card" style={{ padding: 12 }}>
            <strong style={{ color: '#6ee7b7' }}>2. DEFENSIVE Zone</strong>
            <div style={{ fontSize: '0.82rem', marginTop: 4 }}>
              • <strong>Modifiers:</strong> <strong>+2 Armour Class</strong> / <strong>−2 Damage</strong> (min 1).<br />
              • <strong>Guard:</strong> Shields the Ranged zone from enemy melee attacks.
            </div>
          </div>

          <div className="parchment-card" style={{ padding: 12 }}>
            <strong style={{ color: '#fca5a5' }}>3. FORWARD Zone</strong>
            <div style={{ fontSize: '0.82rem', marginTop: 4 }}>
              • <strong>Modifiers:</strong> <strong>−2 Armour Class</strong> / <strong>+2 Damage</strong>.<br />
              • <strong>⚡ Momentum:</strong> Charging into Forward grants <strong>+1 Atk</strong> on that turn!
            </div>
          </div>
        </div>

        {/* Zone-Class Synergies */}
        <div className="stone-panel" style={{ padding: 14, marginBottom: 12, background: '#11141c' }}>
          <strong style={{ color: 'var(--gold-bright)', fontSize: '0.9rem' }}>
            <Shield size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Zone-Class Synergies
          </strong>
          <div style={{ fontSize: '0.82rem', color: '#cbd5e1', marginTop: 6, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 6 }}>
            <span>• <strong>Warrior in Defensive:</strong> +1 extra AC (Bulwark)</span>
            <span>• <strong>Ranger in Ranged:</strong> +1 Ballistic Effort (Vantage)</span>
            <span>• <strong>Mage in Ranged:</strong> +1 Spell Attack (Focused)</span>
            <span>• <strong>Cleric in Defensive/Ranged:</strong> +1 Healing Prayer</span>
          </div>
        </div>

        {/* Tactical Combat Loop, Terrain & Mastery */}
        <div className="stone-panel" style={{ padding: 14, marginBottom: 12, background: '#11141c' }}>
          <strong style={{ color: 'var(--gold-bright)', fontSize: '0.9rem' }}>
            <Swords size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            ICRPG Master Edition Core Rules
          </strong>
          <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: '0.82rem', color: '#cbd5e1', lineHeight: 1.5 }}>
            <li><strong>Chosen Targets &amp; GM Initiative:</strong> Encounters use the 4 Chosen Targets (<code>10 / 12 / 15 / 18</code>) driven by Danger Ring, not character level. Every battle rolls <code>d20</code> Initiative vs the GM — if the GM wins, <strong>foes strike first!</strong></li>
            <li><strong>EASY Retry &amp; HARD Push:</strong> Missing an attack makes retrying that exact action next turn automatically <strong>EASY (−3 TN)</strong>. Toggle <strong>HARD Push (+3 TN)</strong> for <code>+1d6</code> bonus Effort on hit.</li>
            <li><strong>10 Equipped + 10 Carried Slots:</strong> Every equipped weapon, armor, relic, potion pouch, and <strong>prepared Spell/Prayer</strong> occupies 1 of your 10 Equipped Slots (swap freely with your 10 Carried Slots outside combat).</li>
            <li><strong>Hero Coins (Cap 1) &amp; Milestones:</strong> Hold at most <strong>1 Hero Coin</strong> — spend it to Reroll or add <code>+1d12</code>, or <strong>Give it to an ally</strong> as a free action! Characters start at <strong>1 Heart (10 HP)</strong> and earn <strong>Milestone Rewards (Tiers I–IV)</strong> to pick Class Perks or <strong>+1 Heart</strong> (max 4 Hearts).</li>
            <li><strong>Three T’s, Task Hearts &amp; Boss Chunks:</strong> Watch the <code>d4</code> Room Timer (triggers <code>DEX/CON/WIS</code> or active <strong>DEFENSE</strong> rolls), chip away <strong>Task Heart Objectives</strong>, and click <strong>1-Heart Boss Chunks</strong> to shatter limbs and disable boss abilities.</li>
            <li><strong>Dying, Stabilize, Blown to Bits &amp; Gear Destruction:</strong> At 0 HP, roll <code>1d4</code> Dying rounds (Nat 20 = <strong>It’s a Miracle!</strong> 1 HP; allies can <strong>Stabilize</strong> with INT/WIS). Taking <code>−20 HP</code> overkill is instant permadeath (<strong>Blown to Bits</strong>). Equipped shields/armor can be <strong>permanently sacrificed</strong> to survive a killing blow at 1 HP — and Bosses/Corrosive foes can shatter armor on Crits or Massive Damage!</li>
            <li><strong>20 / 40 / 60 Class Mastery &amp; Bleakmoor Sanity:</strong> Rolling 20, 40, and 60 Natural 20s unlocks bespoke Class Mastery abilities (e.g. Mage’s <em>Spell Scholar</em> makes INT spells cost 0 slots!). Inside The Bleakmoor &amp; cursed tombs, guard your <strong>1-Heart Sanity (10/10)</strong> — restored at Town Rest or Camp.</li>
          </ul>
        </div>

        {/* Expedition Streak, Supplies & Fate Roll */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12, marginBottom: 12 }}>
          <div className="stone-panel" style={{ padding: 14, background: '#11141c' }}>
            <strong style={{ color: '#fdba74', fontSize: '0.88rem' }}>
              <Compass size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              Expedition Streak &amp; Supplies
            </strong>
            <ul style={{ margin: '6px 0 0', paddingLeft: 16, fontSize: '0.8rem', color: '#cbd5e1', lineHeight: 1.48 }}>
              <li><strong>Press On or Extract (0→5):</strong> Consecutive wins boost XP/Gold up to <code>2.0×</code>. Return to Town to bank <code>Streak × 15g</code> &amp; <code>Streak × 5 Dust</code>.</li>
              <li><strong>Supplies (0–8):</strong> Warm Camp costs <code>1 Supply</code> (+5 HP). At <code>0</code>, you fight <strong>In the Dark (−1 Atk)</strong> and Cold Camp restores +2 HP. Restock in Town (20g).</li>
              <li><strong>Waystone of Return:</strong> Overland warp to the nearest settlement (120g or rare Boss/Elite drop).</li>
            </ul>
          </div>

          <div className="stone-panel" style={{ padding: 14, background: '#11141c' }}>
            <strong style={{ color: '#fca5a5', fontSize: '0.88rem' }}>
              <Skull size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              Dying Timer (1d4), Stabilize &amp; Fallen Cairns
            </strong>
            <ul style={{ margin: '6px 0 0', paddingLeft: 16, fontSize: '0.8rem', color: '#cbd5e1', lineHeight: 1.48 }}>
              <li><strong>At 0 HP:</strong> Roll <code>1d4</code> Dying rounds. On your turn, a <strong>Nat 20</strong> is <em>It’s a Miracle!</em> (+1 HP).</li>
              <li><strong>Stabilize (INT/WIS):</strong> Any ally can freeze your Dying timer without needing potions or spells.</li>
              <li><strong>Permadeath:</strong> Timer hitting <code>0</code> (or <code>−20 HP</code> Blown to Bits) permanently kills the hero and stamps a <strong>Fallen Cairn</strong> on the map.</li>
            </ul>
          </div>
        </div>

        {/* Sun-Crown Forge & Paths */}
        <div className="stone-panel" style={{ padding: 14, background: '#11141c' }}>
          <strong style={{ color: '#c4b5fd', fontSize: '0.88rem' }}>
            <Hammer size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Sun-Crown Forge &amp; Frontier Path Lairs
          </strong>
          <div style={{ fontSize: '0.8rem', color: '#cbd5e1', marginTop: 6, lineHeight: 1.5 }}>
            <Flame size={12} style={{ verticalAlign: 'middle', marginRight: 5, color: '#fbbf24' }} />
            Salvage unwanted drops into <strong>Cinder Dust</strong>, <strong>Temper</strong> Weapons/Armor up to <code>+3</code>, <strong>Reforge</strong> Rare+ suffixes, or apply Lv 7+ <strong>Masterwork Infusions</strong> in any Town Forge. Hunt 6 frontier <strong>Path Lairs (❖)</strong> across the 7 named regions to complete <code>6/6</code> Path Mastery!
          </div>
        </div>
      </div>
    </div>
  );
};

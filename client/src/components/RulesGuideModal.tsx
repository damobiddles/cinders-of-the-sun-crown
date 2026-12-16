import React from 'react';
import { BookOpen, Compass, Flame, Hammer, Shield, Skull, Swords, X } from 'lucide-react';

interface Props {
  onClose: () => void;
}

export const RulesGuideModal: React.FC<Props> = ({ onClose }) => {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(6, 8, 12, 0.85)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 75,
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
            Core Dice, Combos, Terrain &amp; Bestiary Mastery
          </strong>
          <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: '0.82rem', color: '#cbd5e1', lineHeight: 1.5 }}>
            <li><strong>Room Target (TN) &amp; Effort:</strong> Roll <code>d20 + Stat ≥ Room TN</code>. Effort: <code>d4</code> Basic, <code>d6</code> Weapons, <code>d10</code> Magic, <code>d12</code> Ultimate on Nat 20.</li>
            <li><strong>Movement &amp; Hero Coins:</strong> 1 zone = Free Move; 2 zones (Sprint) = Move + Action. Spend Hero Coins to reroll a miss or add <code>+1d12</code> damage.</li>
            <li><strong>Telegraphs, Exposed &amp; Escalation:</strong> Dodge or <strong>Interrupt</strong> charging foes with <code>EXPOSED (−3 TN)</code> skills. Each round escalates all hero attacks (<code>+1</code> to <code>+4</code>).</li>
            <li><strong>Biome Terrain &amp; Bestiary Mastery:</strong> 9 biomes modify live combat. Defeating a creature type unlocks traits (<code>1+</code>), <strong>Hunter’s Lore (+1 Atk)</strong> at <code>3+</code>, and <strong>Master Slayer (+1/+1)</strong> at <code>6+</code>.</li>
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
              d12 Fate Roll &amp; Fallen Cairns
            </strong>
            <ul style={{ margin: '6px 0 0', paddingLeft: 16, fontSize: '0.8rem', color: '#cbd5e1', lineHeight: 1.48 }}>
              <li><strong>1–3:</strong> Permadeath — stamps a permanent <strong>Fallen Cairn</strong> on that hex. Future treks can <strong>Pay Respects (+1 Hero Coin)</strong>.</li>
              <li><strong>4–11:</strong> Survive at half HP until healed.</li>
              <li><strong>12:</strong> Revive at full HP with a permanent <strong>Sun-Crown Boon</strong>!</li>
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

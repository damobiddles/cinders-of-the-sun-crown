import React from 'react';
import { BookOpen, Shield, Swords, X } from 'lucide-react';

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
        padding: 16,
      }}
    >
      <div className="stone-panel" style={{ maxWidth: 760, width: '100%', padding: 24, maxHeight: '88vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BookOpen size={20} color="var(--gold-bright)" />
            <h2 style={{ margin: 0, color: 'var(--gold-bright)' }}>Cinders of the Sun-Crown — Rules & Combat Guide</h2>
          </div>
          <button className="btn" onClick={onClose}>
            <X size={15} /> Close
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12, marginBottom: 16 }}>
          <div className="parchment-card" style={{ padding: 12 }}>
            <strong style={{ color: '#5b21b6' }}>1. RANGED Zone</strong>
            <div style={{ fontSize: '0.82rem', marginTop: 4 }}>
              • <strong>Weapons:</strong> Ballistic weapons, Mage Ranged Spells, & Cleric Prayers only (no Melee).<br />
              • <strong>Protection:</strong> Enemies CANNOT melee heroes in Ranged while any conscious hero holds <strong>Defensive</strong>.
            </div>
          </div>

          <div className="parchment-card" style={{ padding: 12 }}>
            <strong style={{ color: '#6ee7b7' }}>2. DEFENSIVE Zone</strong>
            <div style={{ fontSize: '0.82rem', marginTop: 4 }}>
              • <strong>Modifiers:</strong> <strong>+2 Armour Class</strong> / <strong>-2 Damage</strong> (min 1).<br />
              • <strong>Guard:</strong> Shields the Ranged zone from enemy melee attacks.
            </div>
          </div>

          <div className="parchment-card" style={{ padding: 12 }}>
            <strong style={{ color: '#334155' }}>3. OPEN Zone</strong>
            <div style={{ fontSize: '0.82rem', marginTop: 4 }}>
              • <strong>Modifiers:</strong> No bonus or penalty (0 AC / 0 Damage).<br />
              • <strong>Reach:</strong> Melee strikes Enemy Frontline.
            </div>
          </div>

          <div className="parchment-card" style={{ padding: 12 }}>
            <strong style={{ color: '#fca5a5' }}>4. FORWARD Zone</strong>
            <div style={{ fontSize: '0.82rem', marginTop: 4 }}>
              • <strong>Modifiers:</strong> <strong>-2 Armour Class</strong> / <strong>+2 Damage</strong>.<br />
              • High-risk vanguard for maximum melee & spell burst.
            </div>
          </div>
        </div>

        <div className="stone-panel" style={{ padding: 14, marginBottom: 14, background: '#11141c' }}>
          <strong style={{ color: 'var(--gold-bright)', fontSize: '0.9rem' }}>
            <Shield size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Zone-Class Synergies
          </strong>
          <div style={{ fontSize: '0.82rem', color: '#cbd5e1', marginTop: 6, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <span>• <strong>Warrior in Defensive:</strong> +1 extra AC (Bulwark)</span>
            <span>• <strong>Ranger in Ranged:</strong> +1 Ballistic Effort (Vantage)</span>
            <span>• <strong>Mage in Ranged:</strong> +1 Spell Attack (Focused)</span>
            <span>• <strong>Cleric in Defensive/Ranged:</strong> +1 Healing Prayer</span>
          </div>
        </div>

        <div className="stone-panel" style={{ padding: 14, background: '#11141c' }}>
          <strong style={{ color: 'var(--gold-bright)', fontSize: '0.9rem' }}>
            <Swords size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            ICRPG Core Rules
          </strong>
          <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: '0.82rem', color: '#cbd5e1', lineHeight: 1.5 }}>
            <li><strong>Room Target (TN):</strong> Every player attack, spell, or check rolls <code>d20 + Stat ≥ Room TN</code>.</li>
            <li><strong>Effort Dice:</strong> <code>d4</code> Basic, <code>d6</code> Weapons, <code>d10</code> Magic/Prayers, <code>d12</code> Ultimate on a Natural 20!</li>
            <li><strong>Movement:</strong> 1 adjacent zone is a Free Move; 2 zones (Sprint) uses Move + Action.</li>
            <li><strong>Hero Coins:</strong> Spend to reroll a missed attempt or add <code>+1d12</code> Ultimate damage after a hit.</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

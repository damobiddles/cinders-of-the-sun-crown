import React, { useState } from 'react';
import {
  CLASS_TEMPLATES,
  STARTING_LOOT,
  type HeroClassId,
  type HeroDraftInput,
  type StatKey,
} from '@four-zones/shared';
import { HERO_PORTRAIT_GALLERY, getHeroPortrait } from '../assets/artMap.ts';

interface Props {
  onClose: () => void;
  onSubmit: (draft: HeroDraftInput) => void;
  hideAiOption?: boolean;
  submitLabel?: string;
}

const CLASSES: HeroClassId[] = ['WARRIOR', 'RANGER', 'MAGE', 'CLERIC'];
const STATS: StatKey[] = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];

export const HeroBuilderModal: React.FC<Props> = ({
  onClose,
  onSubmit,
  hideAiOption = false,
  submitLabel = 'Add Hero to Party',
}) => {
  const [classId, setClassId] = useState<HeroClassId>('WARRIOR');
  const [name, setName] = useState('Kaelen');
  const [portraitId, setPortraitId] = useState<string>('warrior-default');
  const [isAiCompanion, setIsAiCompanion] = useState(false);
  const [bonusStat1, setBonusStat1] = useState<StatKey>('STR');
  const [bonusStat2, setBonusStat2] = useState<StatKey>('CON');
  const [startingLootId, setStartingLootId] = useState<string>(STARTING_LOOT[0].id);

  const tpl = CLASS_TEMPLATES[classId];

  const handleClassChange = (c: HeroClassId) => {
    setClassId(c);
    setPortraitId(`${c.toLowerCase()}-default`);
    if (c === 'WARRIOR') {
      setName('Kaelen');
      setBonusStat1('STR');
      setBonusStat2('CON');
      setStartingLootId('bulwark_buckler');
    } else if (c === 'RANGER') {
      setName('Vex');
      setBonusStat1('DEX');
      setBonusStat2('WIS');
      setStartingLootId('fletcher_sight');
    } else if (c === 'MAGE') {
      setName('Lyra');
      setBonusStat1('INT');
      setBonusStat2('DEX');
      setStartingLootId('aether_focus');
    } else {
      setName('Sera');
      setBonusStat1('WIS');
      setBonusStat2('CON');
      setStartingLootId('bulwark_buckler');
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(6, 8, 12, 0.82)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 50,
        padding: 16,
      }}
    >
      <div className="parchment-card" style={{ maxWidth: 640, width: '100%', padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: '1.35rem' }}>Forge ICRPG Hero</h2>
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 16 }}>
          {CLASSES.map((c) => {
            const active = classId === c;
            return (
              <button
                key={c}
                onClick={() => handleClassChange(c)}
                style={{
                  padding: '10px 8px',
                  borderRadius: 8,
                  border: active ? '2px solid #fde68a' : '1px solid rgba(167, 139, 250, 0.28)',
                  background: active ? 'rgba(139, 92, 246, 0.28)' : 'rgba(22, 27, 42, 0.72)',
                  color: '#f8fafc',
                  cursor: 'pointer',
                  fontWeight: 700,
                }}
              >
                <div>{CLASS_TEMPLATES[c].title}</div>
                <div style={{ fontSize: '0.7rem', fontWeight: 500, color: '#cbd5e1' }}>
                  Starts: {CLASS_TEMPLATES[c].defaultZone}
                </div>
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14, margin: '0 0 14px', padding: 10, borderRadius: 8, background: 'rgba(140, 109, 67, 0.14)', border: '1px solid rgba(167, 139, 250, 0.28)' }}>
          <img
            src={getHeroPortrait(classId, portraitId)}
            alt={tpl.title}
            style={{
              width: 64,
              height: 64,
              borderRadius: 8,
              objectFit: 'cover',
              border: '2px solid rgba(250, 204, 21, 0.35)',
              boxShadow: '0 4px 10px rgba(0,0,0,0.35)',
            }}
          />
          <p style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: '1.05rem', color: '#e2e8f0' }}>
            <strong>{tpl.title}:</strong> {tpl.tagline} — Base AC {10 + tpl.baseStats.CON + tpl.armorBonus}, 1 Heart (10 HP)
          </p>
        </div>

        <div style={{ marginBottom: 14 }}>
          <div style={{ fontWeight: 700, fontSize: '0.8rem', marginBottom: 6 }}>
            Choose Human Portrait ({tpl.title} &amp; All-Human Gallery)
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {HERO_PORTRAIT_GALLERY.map((p) => {
              const selected = portraitId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPortraitId(p.id)}
                  title={`${p.label} (${p.classHint})`}
                  style={{
                    padding: 2,
                    borderRadius: 8,
                    border: selected ? '2px solid #fde68a' : '1px solid rgba(167, 139, 250, 0.28)',
                    background: selected ? 'rgba(139, 92, 246, 0.28)' : 'rgba(22, 27, 42, 0.72)',
                    cursor: 'pointer',
                  }}
                >
                  <img
                    src={p.src}
                    alt={p.label}
                    style={{ width: 44, height: 44, borderRadius: 6, objectFit: 'cover', display: 'block' }}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
          <div>
            <label style={{ display: 'block', fontWeight: 700, fontSize: '0.8rem', marginBottom: 4 }}>
              Hero Name
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={20}
              style={{
                width: '100%',
                padding: '8px 10px',
                borderRadius: 6,
                border: '1px solid rgba(250, 204, 21, 0.35)',
                background: 'rgba(15, 20, 32, 0.78)',
                color: '#f8fafc',
                fontWeight: 600,
              }}
            />
          </div>

          {!hideAiOption && (
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                  paddingBottom: 6,
                }}
              >
                <input
                  type="checkbox"
                  checked={isAiCompanion}
                  onChange={(e) => setIsAiCompanion(e.target.checked)}
                />
                Recruit as AI Companion
              </label>
            </div>
          )}
        </div>

        <div style={{ marginBottom: 14 }}>
          <div style={{ fontWeight: 700, fontSize: '0.8rem', marginBottom: 6 }}>
            Choose Human Portrait ({tpl.title} &amp; All-Human Gallery)
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {HERO_PORTRAIT_GALLERY.map((p) => {
              const selected = portraitId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPortraitId(p.id)}
                  title={`${p.label} (${p.classHint})`}
                  style={{
                    padding: 2,
                    borderRadius: 8,
                    border: selected ? '2px solid #fde68a' : '1px solid rgba(167, 139, 250, 0.28)',
                    background: selected ? 'rgba(139, 92, 246, 0.28)' : 'rgba(22, 27, 42, 0.72)',
                    cursor: 'pointer',
                  }}
                >
                  <img
                    src={p.src}
                    alt={p.label}
                    style={{ width: 44, height: 44, borderRadius: 6, objectFit: 'cover', display: 'block' }}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
          <div>
            <label style={{ display: 'block', fontWeight: 700, fontSize: '0.8rem', marginBottom: 4 }}>
              Bonus Stat +1 (Pick 1)
            </label>
            <select
              value={bonusStat1}
              onChange={(e) => setBonusStat1(e.target.value as StatKey)}
              style={{
                width: '100%',
                padding: '8px 10px',
                borderRadius: 6,
                border: '1px solid rgba(250, 204, 21, 0.35)',
                background: 'rgba(15, 20, 32, 0.78)',
                color: '#f8fafc',
              }}
            >
              {STATS.map((s) => (
                <option key={s} value={s}>
                  {s} (Base +{tpl.baseStats[s]})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontWeight: 700, fontSize: '0.8rem', marginBottom: 4 }}>
              Bonus Stat +1 (Pick 2)
            </label>
            <select
              value={bonusStat2}
              onChange={(e) => setBonusStat2(e.target.value as StatKey)}
              style={{
                width: '100%',
                padding: '8px 10px',
                borderRadius: 6,
                border: '1px solid rgba(250, 204, 21, 0.35)',
                background: 'rgba(15, 20, 32, 0.78)',
                color: '#f8fafc',
              }}
            >
              {STATS.map((s) => (
                <option key={s} value={s}>
                  {s} (Base +{tpl.baseStats[s]})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ marginBottom: 18 }}>
          <label style={{ display: 'block', fontWeight: 700, fontSize: '0.8rem', marginBottom: 6 }}>
            Starting ICRPG Loot Card
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 8 }}>
            {STARTING_LOOT.map((item) => {
              const selected = startingLootId === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setStartingLootId(item.id)}
                  style={{
                    textAlign: 'left',
                    padding: 8,
                    borderRadius: 6,
                    border: selected ? '2px solid #fde68a' : '1px solid rgba(167, 139, 250, 0.28)',
                    background: selected ? 'rgba(139, 92, 246, 0.28)' : 'rgba(22, 27, 42, 0.72)',
                    color: '#f8fafc',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: '0.82rem' }}>{item.name}</div>
                  <div style={{ fontSize: '0.74rem', color: '#cbd5e1' }}>{item.description}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button
            className="btn btn-gold"
            onClick={() =>
              onSubmit({
                name,
                classId,
                portraitId,
                isAiCompanion: hideAiOption ? false : isAiCompanion,
                bonusStat1,
                bonusStat2,
                startingLootId,
              })
            }
          >
            {submitLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

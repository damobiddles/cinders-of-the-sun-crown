import React, { useState } from 'react';
import { createPortal } from 'react-dom';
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

const DEFAULT_NAMES_BY_CLASS: Record<HeroClassId, string[]> = {
  WARRIOR: [
    'Kaelen', 'Torin', 'Bramwell', 'Garrick', 'Aldric', 'Rowan', 'Vance', 'Harlan',
    'Sigrid', 'Freya', 'Brynja', 'Maren', 'Hilda', 'Astrid', 'Corvus', 'Dorian',
    'Roderick', 'Thane', 'Gideon', 'Leoric', 'Wulfric', 'Kestrel', 'Edric', 'Oswin',
  ],
  RANGER: [
    'Vex', 'Sylas', 'Fenn', 'Kieran', 'Ronan', 'Caleb', 'Ewan', 'Bram',
    'Lyric', 'Tamsin', 'Briar', 'Wren', 'Sable', 'Yara', 'Niamh', 'Orla',
    'Hawthorne', 'Asher', 'Vesper', 'Lark', 'Caelum', 'Callum', 'Jorah', 'Quinn',
  ],
  MAGE: [
    'Lyra', 'Aurelia', 'Isolde', 'Seraphina', 'Morrigan', 'Vespera', 'Nyx', 'Celeste',
    'Malakor', 'Alaric', 'Cassian', 'Lucian', 'Thaddeus', 'Cyrus', 'Ignatius', 'Vaelen',
    'Orpheus', 'Balthazar', 'Zephyr', 'Elowen', 'Freya', 'Mireille', 'Soren', 'Alden',
  ],
  CLERIC: [
    'Sera', 'Beatrice', 'Miriam', 'Clara', 'Helena', 'Evelyn', 'Aveline', 'Gwendolyn',
    'Benedict', 'Anselm', 'Cedric', 'Tobias', 'Julian', 'Elias', 'Matthias', 'Damian',
    'Peregrine', 'Gareth', 'Clement', 'Rowena', 'Odette', 'Lucia', 'Eleanor', 'Alistair',
  ],
};

function pickRandomName(c: HeroClassId, exclude?: string): string {
  const pool = DEFAULT_NAMES_BY_CLASS[c];
  const filtered = exclude ? pool.filter((n) => n !== exclude) : pool;
  return filtered[Math.floor(Math.random() * filtered.length)] ?? pool[0];
}

export const HeroBuilderModal: React.FC<Props> = ({
  onClose,
  onSubmit,
  hideAiOption = false,
  submitLabel = 'Add Character to Party',
}) => {
  const [classId, setClassId] = useState<HeroClassId | null>(null);
  const [name, setName] = useState('');
  const [portraitId, setPortraitId] = useState<string>('warrior-5');
  const [portraitFilter, setPortraitFilter] = useState<'ALL' | HeroClassId>('WARRIOR');
  const [isAiCompanion, setIsAiCompanion] = useState(false);
  const [bonusStat1, setBonusStat1] = useState<StatKey>('STR');
  const [bonusStat2, setBonusStat2] = useState<StatKey>('CON');
  const [startingLootId, setStartingLootId] = useState<string>(STARTING_LOOT[0].id);

  const previewClass: HeroClassId = classId ?? 'WARRIOR';
  const tpl = CLASS_TEMPLATES[previewClass];

  const handleClassChange = (c: HeroClassId) => {
    setClassId(c);
    setPortraitFilter(c);
    setPortraitId(`${c.toLowerCase()}-5`);
    setName((prev) => (prev.trim() ? prev : pickRandomName(c)));
    if (c === 'WARRIOR') {
      setBonusStat1('STR');
      setBonusStat2('CON');
      setStartingLootId('bulwark_buckler');
    } else if (c === 'RANGER') {
      setBonusStat1('DEX');
      setBonusStat2('WIS');
      setStartingLootId('fletcher_sight');
    } else if (c === 'MAGE') {
      setBonusStat1('INT');
      setBonusStat2('DEX');
      setStartingLootId('aether_focus');
    } else {
      setBonusStat1('WIS');
      setBonusStat2('CON');
      setStartingLootId('bulwark_buckler');
    }
  };

  const modal = (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(6, 5, 10, 0.86)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
        padding: 16,
      }}
    >
      <div className="parchment-card" style={{ maxWidth: 780, width: '100%', maxHeight: '92dvh', overflowY: 'auto', padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: '1.35rem', color: '#ece6dc' }}>Create Your Character</h2>
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
        </div>

        <div
          style={{
            marginBottom: 16,
            padding: 12,
            borderRadius: 4,
            background: !classId ? 'rgba(70, 39, 104, 0.28)' : 'rgba(17, 15, 25, 0.72)',
            border: !classId ? '2px solid #b89348' : '1px solid #3a3047',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <strong style={{ fontSize: '0.86rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#e3cea3' }}>
              Step 1 — Choose Your Class {!classId ? '(Required!)' : `✓ ${CLASS_TEMPLATES[classId].title}`}
            </strong>
            {!classId && (
              <span className="badge" style={{ background: '#462768', border: '1px solid #c29ee8', color: '#fff' }}>
                Tap a Class Below
              </span>
            )}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8 }}>
            {CLASSES.map((c) => {
              const active = classId === c;
              const icon = c === 'WARRIOR' ? '⚔️' : c === 'RANGER' ? '🏹' : c === 'MAGE' ? '🔮' : '✨';
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => handleClassChange(c)}
                  style={{
                    padding: '12px 10px',
                    borderRadius: 2,
                    border: active ? '2px solid #e3cea3' : '1px solid #443a54',
                    background: active ? '#462768' : '#171422',
                    color: '#f0e7d8',
                    cursor: 'pointer',
                    fontWeight: 700,
                    textAlign: 'left',
                  }}
                >
                  <div style={{ fontSize: '0.96rem' }}>{icon} {CLASS_TEMPLATES[c].title}</div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 500, color: '#d4c9ba', marginTop: 2 }}>
                    Starts: {CLASS_TEMPLATES[c].defaultZone}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 18, margin: '0 0 16px', padding: 14, borderRadius: 4, background: '#110f19', border: '1px solid #4a3d2b', flexWrap: 'wrap' }}>
          <img
            src={getHeroPortrait(previewClass, portraitId)}
            alt={tpl.title}
            style={{
              width: 144,
              height: 144,
              borderRadius: 12,
              objectFit: 'cover',
              border: '2px solid rgba(250, 204, 21, 0.55)',
              boxShadow: '0 8px 22px rgba(0,0,0,0.55)',
              flexShrink: 0,
            }}
          />
          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#fde68a', fontWeight: 700, marginBottom: 4 }}>
              {HERO_PORTRAIT_GALLERY.find((p) => p.id === portraitId)?.label ?? tpl.title}
            </div>
            <p style={{ margin: '0 0 8px', fontFamily: 'var(--font-serif)', fontSize: '1.02rem', color: '#f8fafc', lineHeight: 1.45 }}>
              <strong>{tpl.title}:</strong> {tpl.tagline}
            </p>
            <div style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>
              Base AC <strong>{10 + tpl.baseStats.CON + tpl.armorBonus}</strong> • 1 Heart (10 HP) • Starts in <strong>{tpl.defaultZone}</strong>
            </div>
          </div>
        </div>

        <div style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
            <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#fde68a' }}>
              Choose Portrait ({HERO_PORTRAIT_GALLERY.length} Available)
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {(['ALL', 'WARRIOR', 'RANGER', 'MAGE', 'CLERIC'] as const).map((tab) => {
                const active = portraitFilter === tab;
                const count =
                  tab === 'ALL'
                    ? HERO_PORTRAIT_GALLERY.length
                    : HERO_PORTRAIT_GALLERY.filter((p) => p.classHint === tab).length;
                return (
                  <button
                    key={tab}
                    type="button"
                    className={`btn ${active ? 'btn-gold' : ''}`}
                    style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                    onClick={() => setPortraitFilter(tab)}
                  >
                    {tab === 'ALL' ? `All (${count})` : `${CLASS_TEMPLATES[tab].title} (${count})`}
                  </button>
                );
              })}
            </div>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(106px, 1fr))',
              gap: 10,
              maxHeight: 270,
              overflowY: 'auto',
              padding: 4,
            }}
          >
            {HERO_PORTRAIT_GALLERY.filter((p) => portraitFilter === 'ALL' || p.classHint === portraitFilter).map((p) => {
              const selected = portraitId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPortraitId(p.id)}
                  title={`${p.label} (${p.classHint})`}
                  style={{
                    padding: 5,
                    borderRadius: 10,
                    border: selected ? '2px solid #fde68a' : '1px solid rgba(167, 139, 250, 0.28)',
                    background: selected ? 'rgba(139, 92, 246, 0.34)' : 'rgba(22, 27, 42, 0.78)',
                    boxShadow: selected ? '0 0 14px rgba(250, 204, 21, 0.35)' : 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 5,
                    color: '#f8fafc',
                  }}
                >
                  <img
                    src={p.src}
                    alt={p.label}
                    loading="lazy"
                    style={{ width: 92, height: 92, borderRadius: 8, objectFit: 'cover', display: 'block' }}
                  />
                  <span style={{ fontSize: '0.68rem', fontWeight: selected ? 700 : 500, color: selected ? '#fde68a' : '#cbd5e1', textAlign: 'center', lineHeight: 1.2 }}>
                    {p.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
          <div>
            <label style={{ display: 'block', fontWeight: 700, fontSize: '0.8rem', marginBottom: 4 }}>
              Step 2 — Character Name
            </label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                value={name}
                placeholder="Enter name or tap Random"
                onChange={(e) => setName(e.target.value)}
                maxLength={20}
                style={{
                  flex: 1,
                  padding: '8px 10px',
                  borderRadius: 2,
                  border: '1px solid #4a3d2b',
                  background: '#0c0a12',
                  color: '#f0e7d8',
                  fontWeight: 600,
                }}
              />
              <button
                type="button"
                className="btn"
                style={{ padding: '6px 10px', fontSize: '0.78rem', whiteSpace: 'nowrap' }}
                onClick={() => setName(pickRandomName(previewClass, name))}
                title="Pick a random dark-fantasy name"
              >
                🎲 Random
              </button>
            </div>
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
            type="button"
            className="btn btn-gold"
            disabled={!classId}
            onClick={() => {
              if (!classId) return;
              onSubmit({
                name: name.trim() || pickRandomName(classId),
                classId,
                portraitId,
                isAiCompanion: hideAiOption ? false : isAiCompanion,
                bonusStat1,
                bonusStat2,
                startingLootId,
              });
            }}
          >
            {!classId ? 'Choose a Class First (Step 1)' : submitLabel}
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
};

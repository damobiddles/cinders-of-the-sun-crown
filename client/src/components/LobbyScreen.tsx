import React, { useEffect, useState } from 'react';
import {
  CLASS_TEMPLATES,
  PATH_CATALOG,
  getEffectiveAC,
  type GameMode,
  type GameRoomState,
  type Hero,
  type HeroClassId,
  type HeroDraftInput,
  type SavedHeroRecord,
} from '@four-zones/shared';
import { HeroBuilderModal } from './HeroBuilderModal.tsx';
import { SiteFooter } from './SiteFooter.tsx';
import { apiUrl } from '../socket.ts';
import {
  deleteMyHero,
  downloadHeroJson,
  loadMyHeroes,
  parseHeroJsonText,
} from '../utils/heroRoster.ts';
import { Shield, Swords, Users, Plus, Trash2, Play, Copy, Compass, Zap, Download, Upload } from 'lucide-react';

interface SavedCampaignMeta {
  roomCode: string;
  partySummary: string;
  avgLevel: number;
  gold: number;
  clearedDungeons: number;
  savedAt: string;
}

interface Props {
  room: GameRoomState | null;
  playerId: string | null;
  error: string | null;
  onCreateRoom: (playerName: string, mode: GameMode) => void;
  onQuickStart: (playerName: string, classId: HeroClassId) => void;
  onJoinRoom: (roomCode: string, playerName: string) => void;
  onLoadCampaign: (roomCode: string, playerName: string) => void;
  onSetMode: (mode: GameMode) => void;
  onAddHero: (draft: HeroDraftInput) => void;
  onImportHero: (hero: Hero) => void;
  onRemoveHero: (heroId: string) => void;
  onStartGame: () => void;
  onOpenCookieSettings: () => void;
}

export const LobbyScreen: React.FC<Props> = ({
  room,
  playerId,
  error,
  onCreateRoom,
  onQuickStart,
  onJoinRoom,
  onLoadCampaign,
  onSetMode,
  onAddHero,
  onImportHero,
  onRemoveHero,
  onStartGame,
  onOpenCookieSettings,
}) => {
  const [playerName, setPlayerName] = useState('Damien');
  const [joinCode, setJoinCode] = useState('');
  const [createMode, setCreateMode] = useState<GameMode>('CAMPAIGN');
  const [quickClass, setQuickClass] = useState<HeroClassId>('WARRIOR');
  const [showBuilder, setShowBuilder] = useState(false);
  const [savedCampaigns, setSavedCampaigns] = useState<SavedCampaignMeta[]>([]);
  const [myHeroes, setMyHeroes] = useState<SavedHeroRecord[]>(() => loadMyHeroes());
  // UK GDPR: Form privacy consent checkbox MUST start unchecked by default
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [consentError, setConsentError] = useState<string | null>(null);

  const requireConsent = (action: () => void) => {
    if (!privacyAccepted) {
      setConsentError('Please tick the privacy consent box above to enter a game room.');
      return;
    }
    setConsentError(null);
    action();
  };

  useEffect(() => {
    if (room) return;
    fetch(apiUrl('/api/campaigns'))
      .then((r) => r.json())
      .then((d) => setSavedCampaigns(d.campaigns ?? []))
      .catch(() => {});
  }, [room]);

  if (!room) {
    return (
      <div style={{ maxWidth: 880, margin: '48px auto', padding: '0 20px' }}>
        <header style={{ textAlign: 'center', marginBottom: 32 }}>
          {/* Shattered Sun-Crown Emblem */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, marginBottom: 10 }}>
            <div style={{ width: 64, height: 1, background: 'linear-gradient(90deg, transparent, rgba(212, 168, 75, 0.7))' }} />
            <svg width="44" height="36" viewBox="0 0 64 52" aria-hidden="true">
              <path
                d="M10 38 L15 16 L25 27 L32 8 L39 27 L49 16 L54 38 Z"
                fill="rgba(250, 204, 21, 0.08)"
                stroke="#facc15"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <line x1="12" y1="44" x2="52" y2="44" stroke="#d4a84b" strokeWidth="2" strokeLinecap="round" />
              <polygon points="32,20 36.5,28 32,35 27.5,28" fill="#dc2626" stroke="#fde047" strokeWidth="1.2" />
            </svg>
            <div style={{ width: 64, height: 1, background: 'linear-gradient(90deg, rgba(212, 168, 75, 0.7), transparent)' }} />
          </div>

          <div
            className="badge"
            style={{
              background: 'rgba(212, 168, 75, 0.14)',
              border: '1px solid rgba(250, 204, 21, 0.32)',
              color: '#fde68a',
              marginBottom: 10,
            }}
          >
            1–4 Player Co-Op Tactical Fantasy RPG
          </div>
          <h1
            className="font-display"
            style={{
              fontSize: '2.55rem',
              margin: '0 0 8px',
              color: 'var(--gold-bright)',
              letterSpacing: '0.03em',
              textShadow: '0 4px 24px rgba(220, 38, 38, 0.24)',
            }}
          >
            Cinders of the Sun-Crown
          </h1>
          <p
            style={{
              margin: 0,
              color: '#d6cfc2',
              fontFamily: 'var(--font-serif)',
              fontStyle: 'italic',
              fontSize: '1.1rem',
            }}
          >
            Four Seals Shattered • Humanity Stands Alone
          </p>
        </header>

        <main id="main-content">

        {error && (
          <div style={{ background: '#7f1d1d', border: '1px solid #ef4444', padding: 12, borderRadius: 8, marginBottom: 18 }}>
            {error}
          </div>
        )}

        <div className="stone-panel" style={{ padding: 24, marginBottom: 20 }}>
          <label htmlFor="adventurer-handle" style={{ display: 'block', fontSize: '0.85rem', color: '#e2e8f0', marginBottom: 6 }}>
            Your Adventurer Handle
          </label>
          <input
            id="adventurer-handle"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            placeholder="Enter your name"
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: 8,
              border: '1px solid var(--stone-border)',
              background: '#11141c',
              color: '#f8fafc',
              fontSize: '1rem',
            }}
          />

          <div style={{ marginTop: 14, display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <input
              id="privacy-consent"
              type="checkbox"
              checked={privacyAccepted}
              onChange={(e) => {
                setPrivacyAccepted(e.target.checked);
                if (e.target.checked) setConsentError(null);
              }}
              style={{ width: 18, height: 18, marginTop: 2, accentColor: '#eab308', cursor: 'pointer' }}
            />
            <label htmlFor="privacy-consent" style={{ fontSize: 'var(--text-xs)', color: '#e2e8f0', lineHeight: 1.45, cursor: 'pointer' }}>
              I agree to the{' '}
              <a href="/privacy-policy" style={{ color: '#fde68a', textDecoration: 'underline' }}>
                Privacy Policy
              </a>{' '}
              and{' '}
              <a href="/terms-and-conditions" style={{ color: '#fde68a', textDecoration: 'underline' }}>
                Terms &amp; Conditions
              </a>{' '}
              for processing my adventurer handle and live multiplayer session data.
            </label>
          </div>
          {consentError && (
            <div role="alert" style={{ marginTop: 8, color: '#fca5a5', fontSize: 'var(--text-xs)', fontWeight: 700 }}>
              {consentError}
            </div>
          )}
        </div>

        <div className="stone-panel" style={{ padding: 22, marginBottom: 20, borderColor: 'rgba(250, 204, 21, 0.4)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
            <div style={{ flex: '1 1 300px' }}>
              <h2 style={{ margin: '0 0 4px', color: 'var(--gold-bright)', fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Zap size={18} /> Quick Adventure (1-Click Play)
              </h2>
              <p style={{ margin: 0, color: '#cbd5e1', fontSize: '0.86rem' }}>
                Pick your hero class and jump straight onto the Overland Map with 3 AI companions.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              {(['WARRIOR', 'RANGER', 'MAGE', 'CLERIC'] as HeroClassId[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`btn ${quickClass === c ? 'btn-gold' : ''}`}
                  style={{ padding: '7px 12px', fontSize: '0.78rem' }}
                  onClick={() => setQuickClass(c)}
                >
                  {CLASS_TEMPLATES[c].title}
                </button>
              ))}
              <button
                type="button"
                className="btn btn-gold"
                style={{ padding: '9px 18px', fontSize: '0.92rem', fontWeight: 800 }}
                onClick={() => requireConsent(() => onQuickStart(playerName, quickClass))}
              >
                <Play size={16} /> Start Quick Adventure
              </button>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
          <div className="stone-panel" style={{ padding: 24 }}>
            <h2 style={{ marginTop: 0, color: 'var(--gold-bright)', fontSize: '1.25rem' }}>
              Host New Table
            </h2>
            <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
              Create a co-op room for 1–4 players (plus optional AI companions) against the AI Game Master.
            </p>
            <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
              <button
                className={`btn ${createMode === 'CAMPAIGN' ? 'btn-gold' : ''}`}
                onClick={() => setCreateMode('CAMPAIGN')}
                style={{ flex: 1 }}
              >
                Realm Campaign (Lv 1–20)
              </button>
              <button
                className={`btn ${createMode === 'DUNGEON' ? 'btn-gold' : ''}`}
                onClick={() => setCreateMode('DUNGEON')}
                style={{ flex: 1 }}
              >
                Single Dungeon
              </button>
              <button
                className={`btn ${createMode === 'SKIRMISH' ? 'btn-gold' : ''}`}
                onClick={() => setCreateMode('SKIRMISH')}
                style={{ flex: 1 }}
              >
                Quick Skirmish
              </button>
            </div>
            <button
              className="btn btn-gold"
              style={{ width: '100%' }}
              onClick={() => requireConsent(() => onCreateRoom(playerName, createMode))}
            >
              <Swords size={16} /> Create Room
            </button>
          </div>

          <div className="stone-panel" style={{ padding: 24 }}>
            <h2 style={{ marginTop: 0, color: 'var(--gold-bright)', fontSize: '1.25rem' }}>
              Join Existing Table
            </h2>
            <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
              Enter the 5-letter room code shared by your party host.
            </p>
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="ROOM CODE (e.g. K7X2M)"
              maxLength={6}
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: 8,
                border: '1px solid var(--stone-border)',
                background: '#11141c',
                color: '#f8fafc',
                fontSize: '1rem',
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                marginBottom: 16,
              }}
            />
            <button
              className="btn"
              style={{ width: '100%' }}
              disabled={joinCode.trim().length < 4}
              onClick={() => requireConsent(() => onJoinRoom(joinCode.trim(), playerName))}
            >
              <Users size={16} /> Join Room
            </button>
          </div>
        </div>

        {savedCampaigns.length > 0 && (
          <div className="stone-panel" style={{ padding: 20, marginTop: 20 }}>
            <h3 style={{ marginTop: 0, color: 'var(--gold-bright)', fontSize: '1.05rem' }}>
              <Compass size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              Resume Saved Realm Campaigns
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10 }}>
              {savedCampaigns.map((c) => (
                <div
                  key={c.roomCode}
                  style={{
                    padding: 12,
                    borderRadius: 8,
                    background: '#11141c',
                    border: '1px solid var(--stone-border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div style={{ fontSize: '0.82rem' }}>
                    <strong style={{ color: 'var(--gold-bright)' }}>Room {c.roomCode}</strong> • Lv {c.avgLevel} • {c.gold}g • {c.clearedDungeons}/4 Dungeons
                    <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: 2 }}>{c.partySummary}</div>
                  </div>
                  <button
                    className="btn btn-gold"
                    style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                    onClick={() => requireConsent(() => onLoadCampaign(c.roomCode, playerName))}
                  >
                    Resume
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
        </main>
        <SiteFooter onOpenCookieSettings={onOpenCookieSettings} />
      </div>
    );
  }

  const me = room.players.find((p) => p.playerId === playerId);
  const isHost = Boolean(me?.isHost);

  return (
    <div style={{ maxWidth: 1020, margin: '28px auto', padding: '0 20px' }}>
      <div className="stone-panel" style={{ padding: 22, marginBottom: 20, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
        <div>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8', textTransform: 'uppercase' }}>
            Table Room Code
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="font-display" style={{ fontSize: '1.9rem', color: 'var(--gold-bright)', fontWeight: 800 }}>
              {room.roomCode}
            </span>
            <button
              className="btn"
              style={{ padding: '6px 10px', fontSize: '0.78rem' }}
              onClick={() => navigator.clipboard?.writeText(room.roomCode)}
            >
              <Copy size={14} /> Copy
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {isHost ? (
            <>
              <button
                className={`btn ${room.mode === 'CAMPAIGN' ? 'btn-gold' : ''}`}
                onClick={() => onSetMode('CAMPAIGN')}
              >
                Realm Campaign
              </button>
              <button
                className={`btn ${room.mode === 'DUNGEON' ? 'btn-gold' : ''}`}
                onClick={() => onSetMode('DUNGEON')}
              >
                Single Dungeon
              </button>
              <button
                className={`btn ${room.mode === 'SKIRMISH' ? 'btn-gold' : ''}`}
                onClick={() => onSetMode('SKIRMISH')}
              >
                Quick Skirmish
              </button>
            </>
          ) : (
            <span className="badge" style={{ background: 'rgba(212,168,75,0.2)', color: 'var(--gold-bright)' }}>
              Mode: {room.mode}
            </span>
          )}
        </div>
      </div>

      {error && (
        <div style={{ background: '#7f1d1d', border: '1px solid #ef4444', padding: 12, borderRadius: 8, marginBottom: 16 }}>
          {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 20 }}>
        <div className="stone-panel" style={{ padding: 18 }}>
          <h3 style={{ marginTop: 0, color: 'var(--gold-bright)', fontSize: '1rem' }}>
            Connected Players ({room.players.length}/4)
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {room.players.map((p) => (
              <div
                key={p.playerId}
                style={{
                  padding: '8px 10px',
                  borderRadius: 8,
                  background: '#11141c',
                  border: '1px solid var(--stone-border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span>
                  {p.name} {p.playerId === playerId ? '(You)' : ''}
                </span>
                {p.isHost && (
                  <span className="badge" style={{ background: 'rgba(212,168,75,0.2)', color: 'var(--gold-bright)' }}>
                    Host
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="stone-panel" style={{ padding: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ margin: 0, color: 'var(--gold-bright)', fontSize: '1.1rem' }}>
              Party Index Cards ({room.heroes.length}/4)
            </h3>
            <button
              className="btn btn-gold"
              disabled={room.heroes.length >= 4}
              onClick={() => setShowBuilder(true)}
            >
              <Plus size={16} /> Forge Hero
            </button>
          </div>

          {room.heroes.length === 0 ? (
            <div style={{ padding: 28, textAlign: 'center', color: '#94a3b8', border: '1px dashed var(--stone-border)', borderRadius: 10 }}>
              No heroes forged yet. Click <strong>Forge Hero</strong> to create your character (or add AI companions for solo play).
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              {room.heroes.map((h) => (
                <div key={h.id} className="parchment-card" style={{ padding: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '1rem' }}>{h.name}</div>
                      <div style={{ fontSize: '0.78rem', color: '#cbd5e1', fontWeight: 600 }}>
                        {CLASS_TEMPLATES[h.classId].title} • {h.isAiCompanion ? 'AI Companion' : 'Player Hero'}
                      </div>
                    </div>
                    {(isHost || h.ownerPlayerId === playerId) && (
                      <button
                        onClick={() => onRemoveHero(h.id)}
                        style={{ background: 'none', border: 'none', color: '#fca5a5', cursor: 'pointer' }}
                        title="Remove Hero"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                  <div style={{ marginTop: 8, fontSize: '0.8rem', display: 'flex', gap: 10 }}>
                    <span>
                      <Shield size={12} style={{ verticalAlign: 'middle' }} /> AC {getEffectiveAC(h)}
                    </span>
                    <span>HP {h.maxHp}</span>
                    <span>Zone: {h.zone}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {isHost && (
            <div style={{ marginTop: 18, display: 'flex', justifyContent: 'flex-end' }}>
              <button
                className="btn btn-gold"
                disabled={room.heroes.length === 0}
                onClick={onStartGame}
                style={{ padding: '11px 22px', fontSize: '1rem' }}
              >
                <Play size={16} />{' '}
                {room.mode === 'CAMPAIGN'
                  ? 'Enter the Realm Map'
                  : room.mode === 'DUNGEON'
                    ? 'Enter the Dungeon'
                    : 'Enter Skirmish'}
              </button>
            </div>
          )}

          {/* Persistent Personal Hero Roster ("My Heroes") + .hero.json Import */}
          <div
            style={{
              marginTop: 20,
              paddingTop: 16,
              borderTop: '1px solid rgba(255,255,255,0.1)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
              <div>
                <strong style={{ color: 'var(--gold-bright)', fontSize: '0.92rem' }}>
                  My Saved Heroes ({myHeroes.length})
                </strong>
                <div style={{ fontSize: '0.76rem', color: '#cbd5e1' }}>
                  Your heroes auto-save here with all XP, loot, gold &amp; Path Relics so you can bring them to any table.
                </div>
              </div>
              <label className="btn" style={{ padding: '5px 11px', fontSize: '0.76rem', cursor: 'pointer' }}>
                <Upload size={13} /> Import .hero.json
                <input
                  type="file"
                  accept=".json,application/json"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    file.text().then((txt) => {
                      const parsed = parseHeroJsonText(txt);
                      if (parsed) onImportHero(parsed);
                    });
                    e.target.value = '';
                  }}
                />
              </label>
            </div>

            {myHeroes.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
                {myHeroes.map((rec) => {
                  const sh = rec.hero;
                  const pLabel = sh.activePathId
                    ? `${PATH_CATALOG[sh.activePathId].name} ${sh.pathItems?.length ?? 0}/6`
                    : null;
                  return (
                    <div
                      key={sh.id}
                      style={{
                        padding: 10,
                        borderRadius: 8,
                        background: '#11141c',
                        border: '1px solid rgba(250, 204, 21, 0.25)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <div>
                          <strong style={{ color: '#fef08a', fontSize: '0.88rem' }}>{sh.name}</strong>
                          <div style={{ fontSize: '0.72rem', color: '#cbd5e1' }}>
                            Lv{sh.level ?? 1} {sh.classId} • {sh.gold ?? 0}g
                            {pLabel ? ` • ${pLabel}` : ''}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button
                            type="button"
                            className="btn"
                            style={{ padding: '4px 6px' }}
                            title="Download .hero.json"
                            aria-label={`Download ${sh.name}`}
                            onClick={() => downloadHeroJson(sh)}
                          >
                            <Download size={12} />
                          </button>
                          <button
                            type="button"
                            className="btn"
                            style={{ padding: '4px 6px', color: '#fca5a5' }}
                            title="Remove from local roster"
                            aria-label={`Delete ${sh.name}`}
                            onClick={() => setMyHeroes(deleteMyHero(sh.id))}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-gold"
                        disabled={room.heroes.length >= 4}
                        style={{ padding: '5px 10px', fontSize: '0.74rem' }}
                        onClick={() => onImportHero(sh)}
                      >
                        Bring to Table →
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {showBuilder && (
        <HeroBuilderModal
          onClose={() => setShowBuilder(false)}
          onSubmit={(draft) => {
            onAddHero(draft);
            setShowBuilder(false);
          }}
        />
      )}
    </div>
  );
};

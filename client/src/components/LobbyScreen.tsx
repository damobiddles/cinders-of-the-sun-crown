import React, { useEffect, useState } from 'react';
import {
  CLASS_TEMPLATES,
  PATH_CATALOG,
  createHeroFromDraft,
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
import { getHeroPortrait } from '../assets/artMap.ts';
import {
  deleteMyCampaign,
  deleteMyHero,
  downloadHeroJson,
  loadMyCampaigns,
  loadMyHeroes,
  parseHeroJsonText,
  renameMyCampaign,
  upsertMyHero,
  type PrivateSavedCampaign,
} from '../utils/heroRoster.ts';
import { Shield, Swords, Users, Plus, Trash2, Play, Copy, Compass, Zap, Download, Upload, Check, Lock, ArrowLeft, Pencil } from 'lucide-react';

interface Props {
  room: GameRoomState | null;
  playerId: string | null;
  error: string | null;
  onCreateRoom: (playerName: string, mode: GameMode, hero?: Hero, tableName?: string) => void;
  onQuickStart: (playerName: string, classId: HeroClassId, hero?: Hero, tableName?: string) => void;
  onJoinRoom: (roomCode: string, playerName: string, hero?: Hero) => void;
  onLoadCampaign: (roomCode: string, playerName: string, hostToken: string) => void;
  onSetMode: (mode: GameMode) => void;
  onAddHero: (draft: HeroDraftInput) => void;
  onImportHero: (hero: Hero) => void;
  onRemoveHero: (heroId: string) => void;
  onRenameHero?: (heroId: string, name: string) => void;
  onStartGame: () => void;
  onLeaveRoom: () => void;
  onOpenCookieSettings: () => void;
  onOpenBugReport: () => void;
}

export const LobbyScreen: React.FC<Props> = React.memo(({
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
  onRenameHero,
  onStartGame,
  onLeaveRoom,
  onOpenCookieSettings,
  onOpenBugReport,
}) => {
  const [playerName, setPlayerName] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('csc_playerName') ?? '';
      return saved === 'Damien' ? '' : saved;
    } catch {
      return '';
    }
  });
  const [homeTab, setHomeTab] = useState<'PLAY' | 'CHARACTERS' | 'CAMPAIGNS'>('PLAY');
  const [joinCode, setJoinCode] = useState(() => {
    if (typeof window === 'undefined') return '';
    try {
      const code = new URLSearchParams(window.location.search).get('room')?.trim().toUpperCase() ?? '';
      return code.slice(0, 6);
    } catch {
      return '';
    }
  });
  const [newTableName, setNewTableName] = useState('');
  const [editingTableCode, setEditingTableCode] = useState<string | null>(null);
  const [editingTableName, setEditingTableName] = useState('');
  const [createMode, setCreateMode] = useState<GameMode>('CAMPAIGN');
  const [quickClass, setQuickClass] = useState<HeroClassId>('WARRIOR');
  const [showBuilder, setShowBuilder] = useState(false);
  const [showHomeBuilder, setShowHomeBuilder] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<{
    kind: 'HERO' | 'CAMPAIGN';
    id: string;
    title: string;
    subtitle: string;
  } | null>(null);
  const [savedCampaigns, setSavedCampaigns] = useState<PrivateSavedCampaign[]>(() => loadMyCampaigns());
  const [myHeroes, setMyHeroes] = useState<SavedHeroRecord[]>(() => loadMyHeroes());
  const [selectedHeroId, setSelectedHeroId] = useState<string | null>(() => loadMyHeroes()[0]?.hero.id ?? null);
  // UK GDPR: Form privacy consent checkbox MUST start unchecked by default
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [consentError, setConsentError] = useState<string | null>(null);

  const selectedHero: Hero | undefined =
    myHeroes.find((r) => r.hero.id === selectedHeroId)?.hero ?? undefined;

  const confirmDelete = () => {
    if (!pendingDelete) return;
    if (pendingDelete.kind === 'HERO') {
      const next = deleteMyHero(pendingDelete.id);
      setMyHeroes(next);
      if (selectedHeroId === pendingDelete.id) {
        setSelectedHeroId(next[0]?.hero.id ?? null);
      }
    } else {
      setSavedCampaigns(deleteMyCampaign(pendingDelete.id));
    }
    setPendingDelete(null);
  };

  const renderDeleteModal = () =>
    pendingDelete ? (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-delete-title"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 95,
          background: 'rgba(6, 8, 12, 0.82)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16,
        }}
        onClick={() => setPendingDelete(null)}
      >
        <div
          className="stone-panel"
          style={{
            maxWidth: 420,
            width: '100%',
            padding: 22,
            borderColor: 'rgba(239, 68, 68, 0.55)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <h2
            id="confirm-delete-title"
            className="font-display"
            style={{ margin: '0 0 8px', color: '#fca5a5', fontSize: '1.2rem' }}
          >
            {pendingDelete.title}
          </h2>
          <p style={{ margin: '0 0 10px', color: '#e2e8f0', fontSize: '0.88rem', lineHeight: 1.45 }}>
            {pendingDelete.subtitle}
          </p>
          <p style={{ margin: '0 0 18px', color: '#94a3b8', fontSize: '0.8rem' }}>
            {pendingDelete.kind === 'HERO'
              ? 'This permanently removes the character from this device. Tip: download a .hero.json backup first if you might want them later.'
              : 'This permanently removes the saved campaign snapshot and host resume token from this device.'}
          </p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn" onClick={() => setPendingDelete(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={confirmDelete}
            >
              <Trash2 size={14} /> Delete Permanently
            </button>
          </div>
        </div>
      </div>
    ) : null;

  const requireConsent = (action: () => void) => {
    if (!playerName.trim()) {
      setConsentError('Please enter your player name above before entering a table.');
      return;
    }
    if (!privacyAccepted) {
      setConsentError('Please tick the privacy consent box above to enter a game room.');
      return;
    }
    setConsentError(null);
    action();
  };

  useEffect(() => {
    if (room) return;
    setSavedCampaigns(loadMyCampaigns());
    const freshHeroes = loadMyHeroes();
    setMyHeroes(freshHeroes);
    setSelectedHeroId((prev) =>
      prev && freshHeroes.some((r) => r.hero.id === prev) ? prev : freshHeroes[0]?.hero.id ?? null
    );
  }, [room]);

  const commitRenameTable = (roomCode: string) => {
    setSavedCampaigns(renameMyCampaign(roomCode, editingTableName));
    setEditingTableCode(null);
    setEditingTableName('');
  };

  const renderSavedTableCard = (c: PrivateSavedCampaign) => {
    const isEditing = editingTableCode === c.roomCode;
    const displayName = c.tableName || `Table #${c.roomCode}`;
    const isGuest = !c.hostToken;
    return (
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
          flexWrap: 'wrap',
        }}
      >
        <div style={{ fontSize: '0.82rem', flex: '1 1 180px', minWidth: 0 }}>
          {isEditing ? (
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 4 }}>
              <input
                value={editingTableName}
                onChange={(e) => setEditingTableName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitRenameTable(c.roomCode);
                  if (e.key === 'Escape') setEditingTableCode(null);
                }}
                maxLength={40}
                autoFocus
                placeholder="Table name…"
                style={{
                  flex: 1,
                  minWidth: 110,
                  padding: '4px 8px',
                  borderRadius: 6,
                  border: '1px solid rgba(159, 132, 212, 0.6)',
                  background: '#0b0d14',
                  color: '#f8fafc',
                  fontSize: '0.82rem',
                }}
              />
              <button
                type="button"
                className="btn btn-gold"
                style={{ padding: '4px 9px', fontSize: '0.72rem', minHeight: 28 }}
                onClick={() => commitRenameTable(c.roomCode)}
              >
                <Check size={12} /> Save
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <strong style={{ color: 'var(--gold-bright)', fontSize: '0.9rem' }}>{displayName}</strong>
              <span
                className="badge"
                style={{
                  background: 'rgba(148, 163, 184, 0.14)',
                  border: '1px solid rgba(148, 163, 184, 0.3)',
                  color: '#e2e8f0',
                  fontSize: '0.66rem',
                  padding: '1px 6px',
                  fontFamily: 'monospace',
                }}
              >
                #{c.roomCode}
              </span>
              <span
                className="badge"
                style={{
                  background: isGuest ? 'rgba(56, 189, 248, 0.14)' : 'rgba(167, 139, 250, 0.16)',
                  color: isGuest ? '#7dd3fc' : '#ddd6fe',
                  fontSize: '0.62rem',
                  padding: '1px 6px',
                }}
              >
                {isGuest ? 'Joined' : 'Host'}
              </span>
            </div>
          )}
          <div style={{ fontSize: '0.74rem', color: '#cbd5e1', marginTop: 2 }}>
            Tier {c.avgLevel} • {c.gold}g • {c.clearedDungeons}/{c.totalDungeons ?? 6} Dungeons • {c.clearedMegaDungeons ?? 0}/{c.totalMegaDungeons ?? 2} Mega
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: 1 }}>
            {c.partySummary.replace(/\(Lv(\d+)\)/g, '(Tier $1)')}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
          <button
            className="btn btn-gold"
            style={{ padding: '6px 12px', fontSize: '0.78rem' }}
            onClick={() =>
              requireConsent(() => {
                if (c.hostToken) {
                  onLoadCampaign(c.roomCode, playerName, c.hostToken);
                } else {
                  onJoinRoom(c.roomCode, playerName, selectedHero);
                }
              })
            }
          >
            {isGuest ? 'Rejoin' : 'Resume'}
          </button>
          <button
            type="button"
            className="btn"
            style={{ padding: '6px 8px' }}
            title="Rename this table"
            aria-label={`Rename table ${displayName}`}
            onClick={() => {
              setEditingTableCode(c.roomCode);
              setEditingTableName(c.tableName || '');
            }}
          >
            <Pencil size={13} />
          </button>
          <button
            type="button"
            className="btn"
            style={{ padding: '6px 8px', color: '#fca5a5' }}
            title="Forget saved table on this device"
            aria-label={`Remove saved table ${displayName}`}
            onClick={() =>
              setPendingDelete({
                kind: 'CAMPAIGN',
                id: c.roomCode,
                title: `Delete Saved Table "${displayName}"?`,
                subtitle: `#${c.roomCode} • Tier ${c.avgLevel} • ${c.gold}g • ${c.clearedDungeons}/${c.totalDungeons ?? 6} Dungeons • ${c.clearedMegaDungeons ?? 0}/${c.totalMegaDungeons ?? 2} Mega (${c.partySummary.replace(/\(Lv(\d+)\)/g, '(Tier $1)')})`,
              })
            }
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    );
  };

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

        <div className="stone-panel" style={{ padding: 20, marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 6 }}>
            <label htmlFor="adventurer-handle" style={{ fontSize: '0.88rem', fontWeight: 700, color: '#fde68a' }}>
              Player Name (Change This)
            </label>
            {!playerName.trim() && (
              <span className="badge" style={{ background: 'rgba(250, 204, 21, 0.16)', border: '1px solid rgba(250, 204, 21, 0.45)', color: '#fde68a', fontSize: '0.7rem' }}>
                Required to Play
              </span>
            )}
          </div>
          <input
            id="adventurer-handle"
            value={playerName}
            onChange={(e) => {
              setPlayerName(e.target.value);
              try {
                localStorage.setItem('csc_playerName', e.target.value);
              } catch {
                // ignore storage quota errors
              }
              if (e.target.value.trim() && consentError?.includes('player name')) {
                setConsentError(null);
              }
            }}
            placeholder="Change this — enter your player name..."
            maxLength={24}
            style={{
              width: '100%',
              padding: '11px 14px',
              borderRadius: 8,
              border: playerName.trim()
                ? '1px solid rgba(52, 211, 153, 0.45)'
                : '1.5px solid rgba(250, 204, 21, 0.65)',
              background: '#11141c',
              color: '#f8fafc',
              fontSize: '1rem',
              fontWeight: 600,
            }}
          />

          <div style={{ marginTop: 12, display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <input
              id="privacy-consent"
              type="checkbox"
              checked={privacyAccepted}
              onChange={(e) => {
                setPrivacyAccepted(e.target.checked);
                if (e.target.checked) setConsentError(null);
              }}
              style={{ width: 18, height: 18, marginTop: 2, accentColor: '#9f84d4', cursor: 'pointer' }}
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
              for processing my player name and live multiplayer session data.
            </label>
          </div>
          {consentError && (
            <div role="alert" style={{ marginTop: 8, color: '#fca5a5', fontSize: 'var(--text-xs)', fontWeight: 700 }}>
              {consentError}
            </div>
          )}
        </div>

        {/* 3-TAB HOME NAVIGATION HUB */}
        <div
          role="tablist"
          aria-label="Lobby Sections"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: 10,
            marginBottom: 18,
          }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={homeTab === 'PLAY'}
            className={`btn ${homeTab === 'PLAY' ? 'btn-gold' : ''}`}
            style={{ padding: '12px 14px', fontSize: '0.9rem', fontWeight: 700 }}
            onClick={() => setHomeTab('PLAY')}
          >
            <Swords size={16} /> Play / Join Table
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={homeTab === 'CHARACTERS'}
            className={`btn ${homeTab === 'CHARACTERS' ? 'btn-gold' : ''}`}
            style={{ padding: '12px 14px', fontSize: '0.9rem', fontWeight: 700 }}
            onClick={() => setHomeTab('CHARACTERS')}
          >
            <Users size={16} /> Your Characters ({myHeroes.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={homeTab === 'CAMPAIGNS'}
            className={`btn ${homeTab === 'CAMPAIGNS' ? 'btn-gold' : ''}`}
            style={{ padding: '12px 14px', fontSize: '0.9rem', fontWeight: 700 }}
            onClick={() => setHomeTab('CAMPAIGNS')}
          >
            <Compass size={16} /> Your Campaigns ({savedCampaigns.length})
          </button>
        </div>

        {/* TAB 2: YOUR CHARACTERS — Personal Browser Roster */}
        {homeTab === 'CHARACTERS' && (
        <div className="stone-panel" style={{ padding: 22, marginBottom: 20, borderColor: 'rgba(250, 204, 21, 0.35)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 12 }}>
            <div>
              <h2 style={{ margin: '0 0 4px', color: 'var(--gold-bright)', fontSize: '1.18rem' }}>
                Your Characters ({myHeroes.length})
              </h2>
              <p style={{ margin: 0, color: '#cbd5e1', fontSize: '0.84rem' }}>
                Create or select a character to bring into any solo or multiplayer room. XP, loot, gold &amp; Path Relics auto-save on this device.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-gold"
                style={{ padding: '7px 13px', fontSize: '0.82rem' }}
                onClick={() => setShowHomeBuilder(true)}
              >
                <Plus size={15} /> Create Character
              </button>
              <label className="btn" style={{ padding: '7px 12px', fontSize: '0.82rem', cursor: 'pointer' }}>
                <Upload size={14} /> Import .hero.json
                <input
                  type="file"
                  accept=".json,application/json"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    file.text().then((txt) => {
                      const parsed = parseHeroJsonText(txt);
                      if (parsed) {
                        upsertMyHero(parsed);
                        setMyHeroes(loadMyHeroes());
                        setSelectedHeroId(parsed.id);
                      }
                    });
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </div>

          {myHeroes.length === 0 ? (
            <div
              style={{
                padding: '16px 18px',
                borderRadius: 10,
                border: '1px dashed rgba(250, 204, 21, 0.28)',
                background: 'rgba(17, 20, 28, 0.65)',
                color: '#cbd5e1',
                fontSize: '0.84rem',
              }}
            >
              No saved characters yet. Click <strong>Create Character</strong> to forge one now — or start a <strong>Quick Adventure</strong> below and your character will automatically appear here.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
              {myHeroes.map((rec) => {
                const sh = rec.hero;
                const isSelected = sh.id === selectedHeroId;
                const pLabel = sh.activePathId
                  ? `${PATH_CATALOG[sh.activePathId].name} ${sh.pathItems?.length ?? 0}/6`
                  : null;
                return (
                  <div
                    key={sh.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedHeroId(isSelected ? null : sh.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedHeroId(isSelected ? null : sh.id);
                      }
                    }}
                    style={{
                      padding: 10,
                      borderRadius: 10,
                      background: isSelected ? 'rgba(212, 168, 75, 0.14)' : '#11141c',
                      border: isSelected
                        ? '2px solid var(--gold-bright)'
                        : '1px solid var(--stone-border)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      cursor: 'pointer',
                      transition: 'border-color 120ms ease, background 120ms ease',
                    }}
                  >
                    <img
                      src={getHeroPortrait(sh.classId, sh.portraitId)}
                      alt={sh.name}
                      width={48}
                      height={48}
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 8,
                        objectFit: 'cover',
                        border: isSelected ? '1px solid var(--gold-bright)' : '1px solid rgba(255,255,255,0.16)',
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <strong style={{ color: '#fef08a', fontSize: '0.92rem' }}>{sh.name}</strong>
                        {isSelected && (
                          <span
                            className="badge"
                            style={{
                              background: 'rgba(250, 204, 21, 0.22)',
                              color: '#fef08a',
                              fontSize: '0.68rem',
                              padding: '1px 6px',
                            }}
                          >
                            <Check size={10} style={{ verticalAlign: 'middle', marginRight: 2 }} />
                            Selected
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#cbd5e1', marginTop: 2 }}>
                        Lv{sh.level ?? 1} {CLASS_TEMPLATES[sh.classId].title} • {sh.gold ?? 0}g
                        {pLabel ? ` • ${pLabel}` : ''}
                      </div>
                    </div>
                    <div
                      style={{ display: 'flex', gap: 4, flexShrink: 0 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        className="btn"
                        style={{ padding: '4px 6px' }}
                        title="Download .hero.json backup"
                        aria-label={`Download ${sh.name}`}
                        onClick={() => downloadHeroJson(sh)}
                      >
                        <Download size={12} />
                      </button>
                      <button
                        type="button"
                        className="btn"
                        style={{ padding: '4px 6px', color: '#fca5a5' }}
                        title="Delete character from this device"
                        aria-label={`Delete ${sh.name}`}
                        onClick={() =>
                          setPendingDelete({
                            kind: 'HERO',
                            id: sh.id,
                            title: `Delete "${sh.name}"?`,
                            subtitle: `Lv ${sh.level ?? 1} ${CLASS_TEMPLATES[sh.classId].title} • ${sh.gold ?? 0}g`,
                          })
                        }
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        )}

        {/* TAB 1: PLAY / JOIN TABLE */}
        {homeTab === 'PLAY' && (
        <>
        {selectedHero && (
          <div
            className="stone-panel"
            style={{
              padding: '10px 14px',
              marginBottom: 14,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexWrap: 'wrap',
              borderColor: 'rgba(250, 204, 21, 0.38)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <img
                src={getHeroPortrait(selectedHero.classId, selectedHero.portraitId)}
                alt={selectedHero.name}
                style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover', border: '1.5px solid var(--gold)' }}
              />
              <div style={{ fontSize: '0.84rem' }}>
                <span style={{ color: '#94a3b8' }}>Active Character:</span>{' '}
                <strong style={{ color: '#fde68a' }}>{selectedHero.name}</strong>{' '}
                <span style={{ color: '#cbd5e1' }}>
                  (Lv {selectedHero.level ?? 1} {CLASS_TEMPLATES[selectedHero.classId].title} • {selectedHero.gold ?? 0}g)
                </span>
              </div>
            </div>
            <button
              type="button"
              className="btn"
              style={{ padding: '5px 11px', fontSize: '0.76rem' }}
              onClick={() => setHomeTab('CHARACTERS')}
            >
              Switch / Create Character
            </button>
          </div>
        )}

        {savedCampaigns.length > 0 && (
          <div className="stone-panel" style={{ padding: 18, marginBottom: 20, borderColor: 'rgba(159, 132, 212, 0.42)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <h2 style={{ margin: 0, color: 'var(--gold-bright)', fontSize: '1.08rem', display: 'flex', alignItems: 'center', gap: 7 }}>
                <Compass size={17} /> Your Tables ({savedCampaigns.length})
              </h2>
              {savedCampaigns.length > 3 && (
                <button
                  type="button"
                  className="btn"
                  style={{ padding: '4px 10px', fontSize: '0.74rem', minHeight: 28 }}
                  onClick={() => setHomeTab('CAMPAIGNS')}
                >
                  View All ({savedCampaigns.length})
                </button>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 10 }}>
              {savedCampaigns.slice(0, 4).map((c) => renderSavedTableCard(c))}
            </div>
          </div>
        )}

        <div className="stone-panel" style={{ padding: 22, marginBottom: 20, borderColor: 'rgba(250, 204, 21, 0.4)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
            <div style={{ flex: '1 1 300px' }}>
              <h2 style={{ margin: '0 0 4px', color: 'var(--gold-bright)', fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Zap size={18} /> Quick Adventure (1-Click Play)
              </h2>
              <p style={{ margin: 0, color: '#cbd5e1', fontSize: '0.86rem' }}>
                {selectedHero
                  ? `Jump straight onto the Overland Map with ${selectedHero.name} (Lv${selectedHero.level ?? 1} ${CLASS_TEMPLATES[selectedHero.classId].title}) and 3 AI companions.`
                  : 'Pick a starter class and jump straight onto the Overland Map with 3 AI companions.'}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              {!selectedHero &&
                (['WARRIOR', 'RANGER', 'MAGE', 'CLERIC'] as HeroClassId[]).map((c) => (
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
                onClick={() =>
                  requireConsent(() =>
                    onQuickStart(
                      playerName,
                      selectedHero?.classId ?? quickClass,
                      selectedHero,
                      newTableName.trim() || undefined
                    )
                  )
                }
              >
                <Play size={16} />{' '}
                {selectedHero ? `Play as ${selectedHero.name}` : 'Start Quick Adventure'}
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
            <input
              value={newTableName}
              onChange={(e) => setNewTableName(e.target.value)}
              placeholder="Table Name (optional, e.g. Friday Night Crew)"
              maxLength={40}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: 8,
                border: '1px solid var(--stone-border)',
                background: '#11141c',
                color: '#f8fafc',
                fontSize: '0.92rem',
                marginBottom: 12,
              }}
            />
            <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
              <button
                className={`btn ${createMode === 'CAMPAIGN' ? 'btn-gold' : ''}`}
                onClick={() => setCreateMode('CAMPAIGN')}
                style={{ flex: 1 }}
              >
                Realm Campaign (Tier 1–4)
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
              onClick={() =>
                requireConsent(() =>
                  onCreateRoom(playerName, createMode, selectedHero, newTableName.trim() || undefined)
                )
              }
            >
              <Swords size={16} />{' '}
              {selectedHero ? `Create Room with ${selectedHero.name}` : 'Create Room'}
            </button>
          </div>

          <div className="stone-panel" style={{ padding: 24 }}>
            <h2 style={{ marginTop: 0, color: 'var(--gold-bright)', fontSize: '1.25rem' }}>
              Join Existing Table
            </h2>
            <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
              {selectedHero
                ? `Enter your host's room code to drop in immediately as ${selectedHero.name} (Lv${selectedHero.level ?? 1} ${CLASS_TEMPLATES[selectedHero.classId].title}).`
                : 'Enter the 5-letter room code shared by your party host.'}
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
              onClick={() =>
                requireConsent(() => onJoinRoom(joinCode.trim(), playerName, selectedHero))
              }
            >
              <Users size={16} />{' '}
              {selectedHero ? `Join Room with ${selectedHero.name}` : 'Join Room'}
            </button>
          </div>
        </div>
        </>
        )}

        {/* TAB 3: YOUR SAVED CAMPAIGNS */}
        {homeTab === 'CAMPAIGNS' && (
          <div className="stone-panel" style={{ padding: 20 }}>
            <h3 style={{ marginTop: 0, color: 'var(--gold-bright)', fontSize: '1.08rem', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Lock size={15} />
              <Compass size={16} />
              Your Saved Campaigns (Private to This Device)
            </h3>
            {savedCampaigns.length === 0 ? (
              <div style={{ padding: '16px 18px', borderRadius: 10, border: '1px dashed rgba(250, 204, 21, 0.28)', background: 'rgba(17, 20, 28, 0.65)', color: '#cbd5e1', fontSize: '0.86rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <span>No saved campaigns yet. Start a Quick Adventure or Host a New Table to create your first realm!</span>
                <button type="button" className="btn btn-gold" onClick={() => setHomeTab('PLAY')}>
                  Go to Play / Join
                </button>
              </div>
            ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 10 }}>
              {savedCampaigns.map((c) => renderSavedTableCard(c))}
            </div>
            )}
          </div>
        )}
        </main>
        <SiteFooter onOpenCookieSettings={onOpenCookieSettings} onOpenBugReport={onOpenBugReport} />
        {showHomeBuilder && (
          <HeroBuilderModal
            hideAiOption
            submitLabel="Save Character"
            onClose={() => setShowHomeBuilder(false)}
            onSubmit={(draft) => {
              const created = createHeroFromDraft({ ...draft, isAiCompanion: false }, 'local');
              upsertMyHero(created);
              setMyHeroes(loadMyHeroes());
              setSelectedHeroId(created.id);
              setShowHomeBuilder(false);
            }}
          />
        )}
        {renderDeleteModal()}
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
            {room.tableName ? `${room.tableName} • Room Code` : 'Table Room Code'}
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
            <button
              type="button"
              className="btn"
              style={{ padding: '6px 10px', fontSize: '0.78rem' }}
              onClick={onLeaveRoom}
              title="Leave Room & Return to Home"
            >
              <ArrowLeft size={14} /> Home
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
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {onRenameHero && (
                          <button
                            type="button"
                            onClick={() => {
                              const next = window.prompt(`Rename ${h.name}:`, h.name);
                              if (next && next.trim()) onRenameHero(h.id, next.trim().slice(0, 20));
                            }}
                            style={{ background: 'none', border: 'none', color: '#e3cea3', cursor: 'pointer', fontSize: '0.78rem' }}
                            title="Rename Character"
                          >
                            ✎
                          </button>
                        )}
                        <button
                          onClick={() => onRemoveHero(h.id)}
                          style={{ background: 'none', border: 'none', color: '#fca5a5', cursor: 'pointer' }}
                          title="Remove Hero"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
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
                  Your Characters ({myHeroes.length})
                </strong>
                <div style={{ fontSize: '0.76rem', color: '#cbd5e1' }}>
                  Your characters auto-save here with all XP, loot, gold &amp; Path Relics so you can bring them to any table.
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
                            onClick={() =>
                              setPendingDelete({
                                kind: 'HERO',
                                id: sh.id,
                                title: `Delete "${sh.name}"?`,
                                subtitle: `Lv ${sh.level ?? 1} ${CLASS_TEMPLATES[sh.classId].title} • ${sh.gold ?? 0}g`,
                              })
                            }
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
      {renderDeleteModal()}
    </div>
  );
});

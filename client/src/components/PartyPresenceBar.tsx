import React, { useMemo, useState } from 'react';
import type { GameRoomState, Hero, HeroDraftInput } from '@four-zones/shared';
import { getHeroPortrait } from '../assets/artMap.ts';
import { loadMyHeroes } from '../utils/heroRoster.ts';
import { HeroBuilderModal } from './HeroBuilderModal.tsx';
import { Coins, Crown, Link2, MessageSquare, Plus, UserPlus } from 'lucide-react';

interface Props {
  room: GameRoomState;
  playerId: string;
  activeHeroId: string | null;
  chatOpen: boolean;
  unreadChatCount: number;
  onToggleChat: () => void;
  onClaimHero: (heroId: string) => void;
  onDropInHero?: (hero: Hero) => void;
  onRecruitHero?: (draft: HeroDraftInput) => void;
  onPassLeadership: (targetPlayerId: string) => void;
}

export const PartyPresenceBar: React.FC<Props> = React.memo(({
  room,
  playerId,
  activeHeroId,
  chatOpen,
  unreadChatCount,
  onToggleChat,
  onClaimHero,
  onDropInHero,
  onRecruitHero,
  onPassLeadership,
}) => {
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [showDropInBuilder, setShowDropInBuilder] = useState(false);
  const isLeader = room.leaderPlayerId === playerId;
  const myOwnedHeroes = room.heroes.filter((h) => h.ownerPlayerId === playerId && !h.isAiCompanion);
  const hostOwnedHeroes = room.heroes.filter(
    (h) => !h.isAiCompanion && h.ownerPlayerId === room.leaderPlayerId
  );
  const claimableSeats = room.heroes.filter(
    (h) =>
      h.isAiCompanion ||
      (!h.isAiCompanion && h.ownerPlayerId === room.leaderPlayerId && hostOwnedHeroes.length > 1)
  );
  const livingCount = room.heroes.filter((h) => !h.isDead).length;
  const needsSavedRoster = room.phase !== 'LOBBY' && myOwnedHeroes.length === 0;
  const savedVeteranHeroes = useMemo(
    () => (needsSavedRoster ? loadMyHeroes().slice(0, 3) : []),
    [needsSavedRoster]
  );
  const otherConnectedPlayers = room.players.filter((p) => p.connected && p.playerId !== playerId);

  const handleCopyInvite = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://cindersofthesuncrown.netlify.app';
    const url = `${origin}/?room=${room.roomCode}`;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(url).catch(() => {});
    }
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2600);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {/* Always-available Drop-in Seat Banner for a player who joined mid-campaign without a hero */}
      {room.phase !== 'LOBBY' && myOwnedHeroes.length === 0 && (
        <div
          className="stone-panel"
          style={{
            padding: '10px 14px',
            borderColor: 'var(--gold-bright)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 'var(--text-sm)', color: '#e3cea3' }}>
            <UserPlus size={16} />
            <strong>Welcome to Table #{room.roomCode}! Choose how to join the party:</strong>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {claimableSeats.map((h) => (
              <button
                key={h.id}
                type="button"
                className="btn btn-gold"
                style={{ padding: '5px 12px', fontSize: 'var(--text-xs)' }}
                onClick={() => onClaimHero(h.id)}
              >
                <img
                  src={getHeroPortrait(h.classId, h.portraitId)}
                  alt={h.name}
                  width={18}
                  height={18}
                  loading="lazy"
                  decoding="async"
                  style={{ width: 18, height: 18, borderRadius: '50%', objectFit: 'cover' }}
                />
                Take Over {h.name} ({h.classId})
              </button>
            ))}
            {onRecruitHero && livingCount < 4 && (
              <button
                type="button"
                className="btn btn-gold"
                style={{ padding: '5px 12px', fontSize: 'var(--text-xs)' }}
                onClick={() => setShowDropInBuilder(true)}
              >
                <Plus size={13} /> Create New Character
              </button>
            )}
            {onDropInHero &&
              savedVeteranHeroes.map((rec) => (
                <button
                  key={rec.hero.id}
                  type="button"
                  className="btn"
                  style={{
                    padding: '5px 12px',
                    fontSize: 'var(--text-xs)',
                    borderColor: 'var(--gold-bright)',
                    color: '#e3cea3',
                  }}
                  onClick={() => onDropInHero(rec.hero)}
                >
                  Bring Veteran {rec.hero.name} (Lv{rec.hero.level ?? 1})
                </button>
              ))}
          </div>
        </div>
      )}

      {/* Slim Party Presence Bar */}
      <div
        className="stone-panel"
        style={{
          padding: '7px 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {room.players.map((p) => {
            const pLeader = room.leaderPlayerId === p.playerId;
            const hero = room.heroes.find((h) => h.ownerPlayerId === p.playerId && !h.isAiCompanion);
            const isTurn = Boolean(hero && hero.id === activeHeroId && room.phase === 'COMBAT');
            return (
              <div
                key={p.playerId}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '4px 9px',
                  borderRadius: 999,
                  background: isTurn ? 'rgba(250, 204, 21, 0.18)' : 'rgba(255, 255, 255, 0.05)',
                  border: isTurn
                    ? '1px solid var(--gold-bright)'
                    : p.playerId === playerId
                      ? '1px solid rgba(250, 204, 21, 0.35)'
                      : '1px solid var(--stone-border)',
                  opacity: p.connected ? 1 : 0.52,
                  fontSize: 'var(--text-xs)',
                }}
              >
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    background: p.connected ? '#34d399' : '#94a3b8',
                  }}
                  title={p.connected ? 'Connected' : 'Disconnected (AI Pilot)'}
                />
                {pLeader && <Crown size={12} color="#facc15" />}
                {hero && (
                  <img
                    src={getHeroPortrait(hero.classId, hero.portraitId)}
                    alt={hero.name}
                    width={18}
                    height={18}
                    loading="lazy"
                    decoding="async"
                    style={{ width: 18, height: 18, borderRadius: '50%', objectFit: 'cover' }}
                  />
                )}
                <strong style={{ color: p.playerId === playerId ? '#fef08a' : '#e2e8f0' }}>
                  {p.name}
                </strong>
                {hero && (
                  <span style={{ color: '#94a3b8' }}>
                    ({hero.name})
                  </span>
                )}
                {hero && (
                  <span style={{ color: '#fde047', display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                    <Coins size={11} /> {hero.gold ?? 0}g
                  </span>
                )}
                {!p.connected && <span style={{ color: '#fca5a5' }}>• AI</span>}
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn"
            style={{ padding: '4px 10px', fontSize: 'var(--text-xs)' }}
            onClick={handleCopyInvite}
            title={`Copy direct invite link for Table #${room.roomCode}. Friends who join can claim a seat or create a character; if they leave, AI smoothly pilots their character.`}
          >
            <Link2 size={13} /> {copiedInvite ? `Copied #${room.roomCode}!` : `Invite (#${room.roomCode})`}
          </button>

          {isLeader && otherConnectedPlayers.length > 0 && (
            <select
              aria-label="Pass Party Crown"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) {
                  onPassLeadership(e.target.value);
                  e.target.value = '';
                }
              }}
              style={{
                background: '#11141c',
                color: '#fde68a',
                border: '1px solid rgba(250, 204, 21, 0.35)',
                borderRadius: 8,
                padding: '4px 8px',
                fontSize: 'var(--text-xs)',
                cursor: 'pointer',
              }}
            >
              <option value="">👑 Pass Crown…</option>
              {otherConnectedPlayers.map((p) => (
                <option key={p.playerId} value={p.playerId}>
                  Crown → {p.name}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            className={`btn ${chatOpen ? 'btn-gold' : ''}`}
            style={{ padding: '4px 10px', fontSize: 'var(--text-xs)', position: 'relative' }}
            onClick={onToggleChat}
          >
            <MessageSquare size={13} /> Table Chat
            {unreadChatCount > 0 && !chatOpen && (
              <span
                style={{
                  marginLeft: 4,
                  padding: '1px 5px',
                  borderRadius: 999,
                  background: '#ef4444',
                  color: '#fff',
                  fontSize: '0.68rem',
                  fontWeight: 800,
                }}
              >
                {unreadChatCount}
              </span>
            )}
          </button>
        </div>
      </div>
      {showDropInBuilder && onRecruitHero && (
        <HeroBuilderModal
          hideAiOption
          submitLabel="Join Party with Character"
          onClose={() => setShowDropInBuilder(false)}
          onSubmit={(draft) => {
            onRecruitHero({ ...draft, isAiCompanion: false });
            setShowDropInBuilder(false);
          }}
        />
      )}
    </div>
  );
});

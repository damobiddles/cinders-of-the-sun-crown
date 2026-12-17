import React from 'react';
import type { PartyVoteState, PlayerSession } from '@four-zones/shared';
import { Check, Crown, Vote, X } from 'lucide-react';

interface Props {
  vote: PartyVoteState;
  players: PlayerSession[];
  playerId: string | null;
  isLeader: boolean;
  onVoteYes: (optionId?: string) => void;
  onForceVote: (optionId?: string) => void;
  onCancelVote: () => void;
}

export const PartyVoteBanner: React.FC<Props> = ({
  vote,
  players,
  playerId,
  isLeader,
  onVoteYes,
  onForceVote,
  onCancelVote,
}) => {
  const connectedCount = players.filter((p) => p.connected).length;
  if (connectedCount <= 1) return null;

  const myVote = playerId ? vote.votesByPlayerId[playerId] : undefined;
  const options = Object.entries(vote.optionLabels);
  const primaryOptionId = options[0]?.[0] ?? Object.values(vote.votesByPlayerId)[0];

  const countFor = (optId: string) =>
    Object.entries(vote.votesByPlayerId).filter(
      ([pid, chosen]) => chosen === optId && players.some((p) => p.playerId === pid && p.connected)
    ).length;

  const canCancel = isLeader || Boolean(myVote);

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        top: 14,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 'var(--z-banner, 90)' as unknown as number,
        width: 'min(680px, 94vw)',
        pointerEvents: 'auto',
      }}
    >
      <div
        className="stone-panel"
        style={{
          padding: '12px 16px',
          borderColor: 'rgba(250, 204, 21, 0.72)',
          background: 'linear-gradient(155deg, rgba(24, 20, 14, 0.96) 0%, rgba(14, 17, 28, 0.98) 100%)',
          boxShadow: '0 0 32px rgba(250, 204, 21, 0.28), 0 14px 40px rgba(0, 0, 0, 0.85)',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Vote size={18} color="#facc15" />
            <span className="font-display" style={{ color: '#fef08a', fontSize: '0.95rem', fontWeight: 700 }}>
              Party Vote Proposed
            </span>
            {vote.proposerName && (
              <span style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>
                by <strong>{vote.proposerName}</strong>
              </span>
            )}
          </div>
          {canCancel && (
            <button
              type="button"
              className="btn"
              style={{ padding: '4px 9px', fontSize: '0.72rem' }}
              onClick={onCancelVote}
              title="Cancel this vote"
            >
              <X size={13} /> Cancel
            </button>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {options.map(([optId, label]) => {
            const tally = countFor(optId);
            const iVotedForThis = myVote === optId;
            return (
              <div
                key={optId}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap',
                  padding: '8px 12px',
                  borderRadius: 8,
                  background: iVotedForThis
                    ? 'rgba(16, 185, 129, 0.14)'
                    : 'rgba(255, 255, 255, 0.05)',
                  border: iVotedForThis
                    ? '1px solid rgba(52, 211, 153, 0.55)'
                    : '1px solid rgba(250, 204, 21, 0.25)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <strong style={{ color: '#f8fafc', fontSize: '0.9rem' }}>{label}</strong>
                  <span
                    className="badge"
                    style={{
                      background: 'rgba(250, 204, 21, 0.18)',
                      color: '#fde047',
                      fontSize: '0.72rem',
                      padding: '2px 8px',
                    }}
                  >
                    {tally}/{connectedCount} votes
                  </span>
                </div>

                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  {iVotedForThis ? (
                    <span style={{ fontSize: '0.76rem', color: '#6ee7b7', fontWeight: 700 }}>
                      <Check size={13} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                      You Voted Yes
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-gold"
                      style={{ padding: '5px 12px', fontSize: '0.78rem' }}
                      onClick={() => onVoteYes(optId)}
                    >
                      <Check size={14} /> Vote Yes
                    </button>
                  )}

                  {isLeader && (
                    <button
                      type="button"
                      className="btn"
                      style={{
                        padding: '5px 10px',
                        fontSize: '0.74rem',
                        borderColor: 'rgba(250, 204, 21, 0.55)',
                        color: '#fde68a',
                      }}
                      title="Party Leader: Execute this choice immediately"
                      onClick={() => onForceVote(optId ?? primaryOptionId)}
                    >
                      <Crown size={13} /> Force
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

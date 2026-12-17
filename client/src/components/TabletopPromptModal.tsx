import { useEffect, useState } from 'react';
import { Dices, ShieldAlert, Skull, Sparkles } from 'lucide-react';
import type { PendingTablePrompt } from '@four-zones/shared';
import { getServerNow } from '../socket.ts';

interface TabletopPromptModalProps {
  prompt: PendingTablePrompt;
  canRespond: boolean;
  onResolve: (promptId: string, choice?: 'SACRIFICE' | 'TAKE_HIT') => void;
  onReact: (emoji: string, label: string) => void;
  coinDonorName?: string | null;
  onGiveHeroCoin?: () => void;
}

export const TABLE_REACTIONS: ReadonlyArray<{ emoji: string; label: string }> = [
  { emoji: '🔥', label: 'Nice!' },
  { emoji: '😱', label: 'Uh oh!' },
  { emoji: '🛡️', label: 'Hold!' },
  { emoji: '🪙', label: 'Coin Ready!' },
];

export function TabletopPromptModal({
  prompt,
  canRespond,
  onResolve,
  onReact,
  coinDonorName,
  onGiveHeroCoin,
}: TabletopPromptModalProps) {
  const totalDurationSec = Math.max(5, Math.round((prompt.expiresAt - prompt.createdAt) / 1000));
  const [secondsLeft, setSecondsLeft] = useState(() =>
    Math.max(0, Math.ceil((prompt.expiresAt - getServerNow()) / 1000))
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setSubmitting(false);
    const update = () => {
      setSecondsLeft(Math.max(0, Math.ceil((prompt.expiresAt - getServerNow()) / 1000)));
    };
    update();
    const id = window.setInterval(update, 250);
    return () => window.clearInterval(id);
  }, [prompt.id, prompt.expiresAt]);

  const pct = Math.max(0, Math.min(100, (secondsLeft / totalDurationSec) * 100));

  const submit = (choice?: 'SACRIFICE' | 'TAKE_HIT') => {
    if (submitting) return;
    setSubmitting(true);
    onResolve(prompt.id, choice);
  };

  // Spectator view for teammates around the table
  if (!canRespond) {
    return (
      <div
        className="stone-panel"
        style={{
          position: 'fixed',
          top: 66,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 'var(--z-prompt, 80)' as unknown as number,
          width: 'min(540px, 92vw)',
          border: '1.5px solid rgba(184, 147, 72, 0.85)',
          borderRadius: 4,
          padding: '10px 14px',
          boxShadow: '0 14px 38px rgba(0, 0, 0, 0.78)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ fontSize: '0.84rem', color: '#fef3c7', fontWeight: 700 }}>
            🎲 Waiting for <strong>{prompt.heroName}</strong> —{' '}
            {prompt.kind === 'ROLL_DEFENSE'
              ? `Roll DEFENSE vs TN ${prompt.targetNumber} (${prompt.actorName})`
              : prompt.kind === 'ROLL_ROOM_SAVE'
                ? `Roll ${prompt.statLabel} Save vs TN ${prompt.targetNumber} (${prompt.actorName})`
                : prompt.kind === 'ROLL_DYING'
                  ? 'Roll DYING d20 (Nat 20 = Rise at 1 HP!)'
                  : `Sacrifice ${prompt.armorItemName ?? 'Armor'} or Drop to 0 HP?`}
          </div>
          <span className="badge" style={{ background: '#1e1b2e', color: '#fde68a', fontSize: '0.7rem' }}>
            {secondsLeft}s
          </span>
        </div>
        <div
          style={{
            height: 4,
            borderRadius: 99,
            background: 'rgba(255,255,255,0.1)',
            overflow: 'hidden',
            marginTop: 6,
          }}
        >
          <div style={{ width: `${pct}%`, height: '100%', background: '#f59e0b', transition: 'width 0.25s linear' }} />
        </div>
        <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Table React:</span>
          {TABLE_REACTIONS.map((rx) => (
            <button
              key={rx.label}
              type="button"
              className="btn"
              style={{ padding: '3px 8px', fontSize: '0.72rem' }}
              onClick={() => onReact(rx.emoji, rx.label)}
            >
              {rx.emoji} {rx.label}
            </button>
          ))}
          {coinDonorName && onGiveHeroCoin && (prompt.kind === 'ROLL_DEFENSE' || prompt.kind === 'ROLL_DYING') && (
            <button
              type="button"
              className="btn btn-gold"
              style={{ padding: '3px 9px', fontSize: '0.72rem', fontWeight: 700 }}
              onClick={onGiveHeroCoin}
            >
              🪙 Toss {coinDonorName.split(' ')[0]}&apos;s Coin → {prompt.heroName.split(' ')[0]}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${prompt.heroName} tabletop roll`}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 'var(--z-prompt, 80)' as unknown as number,
        background: 'rgba(6, 8, 12, 0.82)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        className="stone-panel"
        style={{
          width: 'min(480px, 94vw)',
          border:
            prompt.kind === 'SACRIFICE_ARMOR' || prompt.kind === 'ROLL_DYING'
              ? '2px solid rgba(248, 113, 113, 0.85)'
              : '2px solid rgba(184, 147, 72, 0.9)',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.85)',
          padding: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {prompt.kind === 'ROLL_DYING' ? (
              <Skull size={20} color="#f87171" />
            ) : prompt.kind === 'SACRIFICE_ARMOR' ? (
              <ShieldAlert size={20} color="#fb923c" />
            ) : (
              <Dices size={20} color="#fbbf24" />
            )}
            <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#fef3c7' }}>
              {prompt.kind === 'ROLL_DEFENSE'
                ? `${prompt.heroName} — ROLL DEFENSE!`
                : prompt.kind === 'ROLL_ROOM_SAVE'
                  ? `${prompt.heroName} — ROLL ${prompt.statLabel} SAVE!`
                  : prompt.kind === 'ROLL_DYING'
                    ? `${prompt.heroName} — DYING ROLL!`
                    : `${prompt.heroName} — LETHAL BLOW!`}
            </h3>
          </div>
          <span
            className="badge"
            style={{
              background: secondsLeft <= 5 ? 'rgba(220, 38, 38, 0.35)' : 'rgba(245, 158, 11, 0.22)',
              color: secondsLeft <= 5 ? '#fecaca' : '#fde68a',
              fontSize: '0.72rem',
            }}
          >
            Auto in {secondsLeft}s
          </span>
        </div>

        <div style={{ height: 5, borderRadius: 99, background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
          <div
            style={{
              width: `${pct}%`,
              height: '100%',
              background: secondsLeft <= 5 ? '#ef4444' : '#f59e0b',
              transition: 'width 0.25s linear',
            }}
          />
        </div>

        {prompt.kind === 'ROLL_DEFENSE' && (
          <>
            <p style={{ margin: 0, fontSize: '0.86rem', color: '#e2e8f0', lineHeight: 1.45 }}>
              <strong>{prompt.actorName}</strong> strikes at <strong>{prompt.heroName}</strong>! Roll{' '}
              <strong>d20 + {prompt.statBonus} DEFENSE</strong> against{' '}
              <strong style={{ color: '#fde68a' }}>Target {prompt.targetNumber}</strong> to deflect the blow.
            </p>
            <button
              type="button"
              className="btn btn-gold"
              disabled={submitting}
              onClick={() => submit()}
              style={{ width: '100%', padding: '12px 16px', fontSize: '0.96rem', fontWeight: 800 }}
            >
              <Dices size={17} /> {submitting ? 'Rolling...' : `Roll DEFENSE! (d20 + ${prompt.statBonus} vs TN ${prompt.targetNumber})`}
            </button>
          </>
        )}

        {prompt.kind === 'ROLL_ROOM_SAVE' && (
          <>
            <p style={{ margin: 0, fontSize: '0.86rem', color: '#fde68a', lineHeight: 1.45 }}>
              <strong>{prompt.actorName}</strong> erupts across the room! Roll{' '}
              <strong>d20 + {prompt.statBonus} {prompt.statLabel}</strong> against{' '}
              <strong style={{ color: '#fef08a' }}>Room Target {prompt.targetNumber}</strong> (fail = −{prompt.incomingDamage ?? 5} HP, ignores Armor)!
            </p>
            <button
              type="button"
              className="btn btn-gold"
              disabled={submitting}
              onClick={() => submit()}
              style={{ width: '100%', padding: '12px 16px', fontSize: '0.96rem', fontWeight: 800 }}
            >
              <Dices size={17} /> {submitting ? 'Rolling...' : `Roll ${prompt.statLabel} Save! (d20 + ${prompt.statBonus} vs TN ${prompt.targetNumber})`}
            </button>
          </>
        )}

        {prompt.kind === 'ROLL_DYING' && (
          <>
            <p style={{ margin: 0, fontSize: '0.86rem', color: '#fecaca', lineHeight: 1.45 }}>
              <strong>{prompt.heroName}</strong> is unconscious and bleeding out! Roll a <strong>d20</strong> — a{' '}
              <strong style={{ color: '#fde68a' }}>Natural 20</strong> revives you immediately at 1 HP! Otherwise your
              Dying Timer drops by 1 round.
            </p>
            <button
              type="button"
              className="btn btn-danger"
              disabled={submitting}
              onClick={() => submit()}
              style={{ width: '100%', padding: '12px 16px', fontSize: '0.96rem', fontWeight: 800 }}
            >
              <Skull size={17} /> {submitting ? 'Rolling...' : 'Roll DYING d20!'}
            </button>
          </>
        )}

        {prompt.kind === 'SACRIFICE_ARMOR' && (
          <>
            <p style={{ margin: 0, fontSize: '0.86rem', color: '#fed7aa', lineHeight: 1.45 }}>
              <strong>{prompt.actorName}</strong> deals a lethal{' '}
              <strong style={{ color: '#f87171' }}>{prompt.incomingDamage} DMG</strong>! Choose how{' '}
              <strong>{prompt.heroName}</strong> meets the blow:
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                type="button"
                className="btn btn-gold"
                disabled={submitting}
                onClick={() => submit('SACRIFICE')}
                style={{
                  padding: '10px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 4,
                  textAlign: 'center',
                }}
              >
                <span style={{ fontWeight: 800, fontSize: '0.84rem' }}>
                  💥 {prompt.armorWillDestroy ? 'Shatter' : 'Crack'} {prompt.armorItemName ?? 'Armor'}
                </span>
                <span style={{ fontSize: '0.7rem', color: '#fef3c7' }}>
                  Survive at 1 HP ({prompt.armorWillDestroy ? 'Item Destroyed!' : '-3 AC until Repaired'})
                </span>
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={submitting}
                onClick={() => submit('TAKE_HIT')}
                style={{
                  padding: '10px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 4,
                  textAlign: 'center',
                }}
              >
                <span style={{ fontWeight: 800, fontSize: '0.84rem' }}>🩸 Keep Armor Intact</span>
                <span style={{ fontSize: '0.7rem', color: '#fecaca' }}>
                  Drop to 0 HP & roll 1d4 Dying Timer
                </span>
              </button>
            </div>
            <div style={{ fontSize: '0.7rem', color: '#94a3b8', textAlign: 'center' }}>
              <Sparkles size={11} style={{ verticalAlign: 'middle' }} /> If the timer expires, your armor stays safe and
              you take the hit.
            </div>
          </>
        )}
      </div>
    </div>
  );
}

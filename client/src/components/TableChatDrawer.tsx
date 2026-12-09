import React, { useEffect, useRef, useState } from 'react';
import type { ChatMessage } from '@four-zones/shared';
import { MessageSquare, Send, X } from 'lucide-react';

interface Props {
  messages: ChatMessage[];
  playerId: string;
  onSend: (text: string, isCallout?: boolean) => void;
  onClose: () => void;
}

const QUICK_CALLOUTS = ['Heal me!', "Let's camp", 'Vote here', 'Trade?'];

export const TableChatDrawer: React.FC<Props> = ({
  messages,
  playerId,
  onSend,
  onClose,
}) => {
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onSend(draft.trim(), false);
    setDraft('');
  };

  return (
    <div
      className="stone-panel"
      style={{
        position: 'fixed',
        right: 16,
        bottom: 16,
        width: 340,
        maxWidth: 'calc(100vw - 32px)',
        height: 420,
        zIndex: 80,
        display: 'flex',
        flexDirection: 'column',
        padding: 14,
        gap: 10,
        borderColor: 'rgba(250, 204, 21, 0.45)',
        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.78)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--gold-bright)' }}>
          <MessageSquare size={15} />
          <strong className="font-display" style={{ fontSize: 'var(--text-sm)' }}>
            Table Chat & Callouts
          </strong>
        </div>
        <button type="button" className="btn" style={{ padding: '3px 7px' }} onClick={onClose}>
          <X size={13} />
        </button>
      </div>

      {/* Quick Callout Pills */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {QUICK_CALLOUTS.map((q) => (
          <button
            key={q}
            type="button"
            className="btn"
            style={{
              padding: '3px 8px',
              fontSize: 'var(--text-xs)',
              background: 'rgba(250, 204, 21, 0.12)',
              borderColor: 'rgba(250, 204, 21, 0.35)',
              color: '#fef08a',
            }}
            onClick={() => onSend(q, true)}
          >
            {q}
          </button>
        ))}
      </div>

      {/* Feed */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          paddingRight: 4,
        }}
      >
        {messages.length === 0 && (
          <div style={{ fontSize: 'var(--text-xs)', color: '#94a3b8', fontStyle: 'italic' }}>
            Coordinate hex votes, trades, or combat tactics with your party here.
          </div>
        )}
        {messages.map((m) => {
          const isMe = m.senderPlayerId === playerId;
          return (
            <div
              key={m.id}
              style={{
                padding: '6px 9px',
                borderRadius: 8,
                background: m.isCallout
                  ? 'rgba(250, 204, 21, 0.16)'
                  : isMe
                    ? 'rgba(99, 102, 241, 0.18)'
                    : 'rgba(255, 255, 255, 0.05)',
                borderLeft: m.isCallout ? '3px solid var(--gold-bright)' : '3px solid rgba(148, 163, 184, 0.35)',
                fontSize: 'var(--text-xs)',
              }}
            >
              <div style={{ color: '#fde68a', fontWeight: 700, marginBottom: 2 }}>
                {m.senderName}
                {m.heroName ? ` (${m.heroName})` : ''}
              </div>
              <div style={{ color: '#f8fafc', fontWeight: m.isCallout ? 700 : 400 }}>{m.text}</div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 6 }}>
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Say something to the party…"
          maxLength={240}
          style={{
            flex: 1,
            background: '#11141c',
            color: '#f8fafc',
            border: '1px solid var(--stone-border)',
            borderRadius: 8,
            padding: '7px 10px',
            fontSize: 'var(--text-xs)',
          }}
        />
        <button type="submit" className="btn btn-gold" style={{ padding: '7px 10px' }}>
          <Send size={13} />
        </button>
      </form>
    </div>
  );
};

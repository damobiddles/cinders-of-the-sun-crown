import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected arcane disturbance interrupted the table.',
    };
  }

  override componentDidCatch(error: Error): void {
    const msg = error?.message ?? '';
    if (
      msg.includes('Failed to fetch dynamically imported module') ||
      msg.includes('Importing a module script failed') ||
      msg.includes('ChunkLoadError')
    ) {
      const key = 'csc_chunk_reload_at';
      const last = Number(sessionStorage.getItem(key) ?? 0);
      if (Date.now() - last > 10_000) {
        sessionStorage.setItem(key, String(Date.now()));
        window.location.reload();
      }
    }
  }

  override render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          background: '#0b0d14',
          color: '#f8fafc',
        }}
      >
        <div
          className="stone-panel"
          style={{
            maxWidth: 480,
            width: '100%',
            padding: 28,
            textAlign: 'center',
            border: '2px solid rgba(250, 204, 21, 0.45)',
          }}
        >
          <h1 className="font-display" style={{ margin: '0 0 10px', color: '#fde68a', fontSize: '1.45rem' }}>
            The Seal Flickered
          </h1>
          <p style={{ margin: '0 0 16px', color: '#cbd5e1', fontSize: '0.95rem', lineHeight: 1.55 }}>
            Something unexpected occurred in the browser client. Your campaign and characters are safely saved.
          </p>
          <div
            style={{
              marginBottom: 20,
              padding: '10px 12px',
              borderRadius: 8,
              background: 'rgba(15, 23, 42, 0.72)',
              border: '1px solid rgba(248, 113, 113, 0.35)',
              color: '#fca5a5',
              fontSize: '0.82rem',
              wordBreak: 'break-word',
            }}
          >
            {this.state.message}
          </div>
          <button
            type="button"
            className="btn btn-gold"
            onClick={() => window.location.reload()}
          >
            Reload Cinders of the Sun-Crown
          </button>
        </div>
      </div>
    );
  }
}

import { io, type Socket } from 'socket.io-client';

const RAW_SERVER_URL = (import.meta.env.VITE_SERVER_URL as string | undefined)?.trim() ?? '';
export const SERVER_URL = RAW_SERVER_URL.replace(/\/+$/, '');

export function apiUrl(path: string): string {
  return SERVER_URL ? `${SERVER_URL}${path}` : path;
}

export interface NetStats {
  status: 'connected' | 'reconnecting' | 'offline';
  rttMs: number | null;
  clockOffsetMs: number;
}

let socketInstance: Socket | null = null;
let clockSyncInterval: ReturnType<typeof setInterval> | null = null;
let netStats: NetStats = { status: 'offline', rttMs: null, clockOffsetMs: 0 };
const listeners = new Set<(s: NetStats) => void>();

function publishStats(patch: Partial<NetStats>): void {
  netStats = { ...netStats, ...patch };
  for (const fn of listeners) fn(netStats);
}

export function subscribeNetStats(fn: (s: NetStats) => void): () => void {
  listeners.add(fn);
  fn(netStats);
  return () => {
    listeners.delete(fn);
  };
}

export function getServerNow(): number {
  return Date.now() + netStats.clockOffsetMs;
}

function runClockSync(sock: Socket): void {
  if (!sock.connected) return;
  const clientSentAt = Date.now();
  sock.emit(
    'sync:ping',
    { clientSentAt },
    (res?: { clientSentAt: number; serverNow: number }) => {
      if (!res) return;
      const now = Date.now();
      const rttMs = Math.max(0, now - res.clientSentAt);
      const clockOffsetMs = Math.round(res.serverNow - (res.clientSentAt + rttMs / 2));
      publishStats({ status: 'connected', rttMs, clockOffsetMs });
    }
  );
}

export function getSocket(): Socket {
  if (!socketInstance) {
    socketInstance = io(SERVER_URL || undefined, {
      autoConnect: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 600,
      reconnectionDelayMax: 4000,
    });

    socketInstance.on('connect', () => {
      publishStats({ status: 'connected' });
      runClockSync(socketInstance!);
    });
    socketInstance.on('disconnect', () => {
      publishStats({ status: 'reconnecting' });
    });
    socketInstance.io.on('reconnect_attempt', () => {
      publishStats({ status: 'reconnecting' });
    });
    socketInstance.on('connect_error', () => {
      publishStats({ status: 'offline' });
    });

    // Periodic clock-sync refresh every 30s to keep RTT & offset accurate
    if (!clockSyncInterval) {
      clockSyncInterval = setInterval(() => {
        if (socketInstance?.connected) runClockSync(socketInstance);
      }, 30000);
    }
  }
  return socketInstance;
}

/**
 * Direct WebSocket client for OpenClaw Gateway (Protocol v3)
 * Uses snapshot from connect response + real-time events instead of polling.
 */
import WebSocket from 'ws';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

const GATEWAY_URL = 'ws://127.0.0.1:18789';
const PROTOCOL_VERSION = 3;
const CLIENT_ID = 'openclaw-control-ui';

function loadToken(): string | undefined {
  try {
    const configPath = path.join(process.env.HOME || '/Users/davidberkowicz', '.openclaw', 'openclaw.json');
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    return config?.gateway?.auth?.token;
  } catch {
    return undefined;
  }
}

interface PendingRequest {
  resolve: (v: any) => void;
  reject: (e: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

let _ws: WebSocket | null = null;
let _authenticated = false;
let _pendingRequests = new Map<string, PendingRequest>();
let _connectPromise: Promise<void> | null = null;
let _snapshot: any = null;
let _eventListeners: Array<(event: string, payload: any) => void> = [];

/** Get the snapshot received at connect time (health, presence, sessions, etc.) */
export function getSnapshot(): any {
  return _snapshot;
}

/** Register a listener for gateway events (health, presence, etc.) */
export function onEvent(listener: (event: string, payload: any) => void): () => void {
  _eventListeners.push(listener);
  return () => {
    _eventListeners = _eventListeners.filter(l => l !== listener);
  };
}

function emitEvent(event: string, payload: any) {
  for (const listener of _eventListeners) {
    try { listener(event, payload); } catch { /* ignore */ }
  }
}

function ensureConnection(): Promise<void> {
  if (_ws && _ws.readyState === WebSocket.OPEN && _authenticated) return Promise.resolve();
  if (_connectPromise) return _connectPromise;

  _connectPromise = new Promise((resolve, reject) => {
    const token = loadToken();
    const ws = new WebSocket(GATEWAY_URL, { headers: { origin: 'http://127.0.0.1:18789' } });
    const timeout = setTimeout(() => {
      ws.close();
      _connectPromise = null;
      reject(new Error('WS connect timeout'));
    }, 8000);

    ws.on('message', (data: WebSocket.RawData) => {
      try {
        const msg = JSON.parse(data.toString());

        // Handle connect challenge
        if (msg.type === 'event' && msg.event === 'connect.challenge') {
          const id = crypto.randomUUID();
          ws.send(JSON.stringify({
            type: 'req', id, method: 'connect',
            params: {
              minProtocol: PROTOCOL_VERSION,
              maxProtocol: PROTOCOL_VERSION,
              client: { id: CLIENT_ID, version: '2026.2.16', platform: 'darwin', mode: 'webchat' },
              role: 'operator',
              scopes: ['operator.read'],
              caps: [],
              auth: token ? { token } : undefined,
            }
          }));
          _pendingRequests.set(id, {
            resolve: (payload) => {
              _authenticated = true;
              // Store snapshot from connect response
              _snapshot = payload?.snapshot || null;
              clearTimeout(timeout);
              _connectPromise = null;
              resolve();
            },
            reject: (err) => {
              clearTimeout(timeout);
              _connectPromise = null;
              reject(err);
            },
            timer: setTimeout(() => {
              _pendingRequests.delete(id);
              reject(new Error('Connect auth timeout'));
            }, 5000),
          });
          return;
        }

        // Handle real-time events (health, presence, etc.)
        if (msg.type === 'event' && msg.event !== 'connect.challenge') {
          // Update snapshot with fresh data
          if (msg.event === 'health' && msg.payload && _snapshot) {
            _snapshot.health = msg.payload;
          }
          if (msg.event === 'presence' && msg.payload && _snapshot) {
            // Presence events update the presence array
            if (!_snapshot.presence) _snapshot.presence = [];
            _snapshot.presence.unshift(msg.payload);
            // Keep last 20
            if (_snapshot.presence.length > 20) _snapshot.presence = _snapshot.presence.slice(0, 20);
          }
          emitEvent(msg.event, msg.payload);
          return;
        }

        // Handle responses
        if (msg.type === 'res' && msg.id && _pendingRequests.has(msg.id)) {
          const req = _pendingRequests.get(msg.id)!;
          clearTimeout(req.timer);
          _pendingRequests.delete(msg.id);
          if (msg.ok === false) {
            req.reject(new Error(msg.error?.message || 'Gateway error'));
          } else {
            req.resolve(msg.payload);
          }
        }
      } catch { /* ignore parse errors */ }
    });

    ws.on('close', () => {
      _ws = null;
      _authenticated = false;
      _connectPromise = null;
      // Auto-reconnect after 2s
      setTimeout(() => { ensureConnection().catch(() => {}); }, 2000);
    });

    ws.on('error', () => {
      _ws = null;
      _authenticated = false;
      _connectPromise = null;
      clearTimeout(timeout);
      reject(new Error('WS connect error'));
    });

    ws.on('open', () => {
      _ws = ws;
    });
  });

  return _connectPromise;
}

/**
 * Call a gateway method via WS. May fail with scope errors for read methods.
 * Prefer using getSnapshot() for health/sessions data.
 */
export async function callGateway(opts: { method: string; params?: any; timeoutMs?: number }): Promise<any> {
  await ensureConnection();
  if (!_ws || _ws.readyState !== WebSocket.OPEN) throw new Error('Gateway not connected');

  const id = crypto.randomUUID();
  const timeoutMs = opts.timeoutMs || 5000;

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      _pendingRequests.delete(id);
      reject(new Error('Gateway request timeout'));
    }, timeoutMs);

    _pendingRequests.set(id, { resolve, reject, timer });
    _ws!.send(JSON.stringify({ type: 'req', id, method: opts.method, params: opts.params || {} }));
  });
}

/** Ensure connection is alive and return snapshot. Use this instead of callGateway('health'). */
export async function ensureAndGetSnapshot(): Promise<any> {
  await ensureConnection();
  return _snapshot;
}

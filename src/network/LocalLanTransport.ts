import { GAME_CONFIG } from '../config/gameConfig';
import type { PlayerId, RoomState, TransportMode } from '../types/game';
import type {
  CreateRoomResult,
  GameEvent,
  INetworkTransport,
  JoinRoomResult,
  TransportConnectionStatus,
} from '../types/network';

type EventHandler = (event: GameEvent) => void;
type StatusHandler = (status: TransportConnectionStatus) => void;

export function getDefaultLanWsUrl(): string {
  const params = new URLSearchParams(window.location.search);
  const queryWs = params.get('ws');
  if (queryWs) {
    return queryWs;
  }
  const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
  // Vite geliştirme sunucusu (5173) üzerindeyken HTTP'de doğrudan 8787'ye bağlan
  if (window.location.protocol === 'http:' && window.location.port === '5173') {
    const host = window.location.hostname || 'localhost';
    return `ws://${host}:${GAME_CONFIG.NETWORK.DEFAULT_LAN_WS_PORT}`;
  }
  // Üretim / Tek port sunucu (Render, Railway, Termux veya HTTPS tünel)
  return `${protocol}://${window.location.host}/ws`;
}

/**
 * Yerel Wi-Fi / Telefon Kişisel Erişim Noktası (Hotspot) WebSocket istemcisi.
 * iOS Safari ekran kilitlenmesi / arka plan dönüşlerinde otomatik yeniden bağlanma desteklidir.
 */
export class LocalLanTransport implements INetworkTransport {
  public readonly mode: TransportMode = 'LOCAL_LAN';
  private ws: WebSocket | null = null;
  private serverUrl: string = getDefaultLanWsUrl();
  private status: TransportConnectionStatus = 'DISCONNECTED';

  private roomCode: string | null = null;
  private playerId: PlayerId | null = null;
  private reconnectToken: string | null = null;

  private shouldAutoReconnect = false;
  private reconnectAttempts = 0;
  private reconnectTimer: number | null = null;
  private heartbeatTimer: number | null = null;

  private readonly eventHandlers = new Set<EventHandler>();
  private readonly statusHandlers = new Set<StatusHandler>();
  private readonly boundVisibilityHandler: () => void;

  constructor() {
    this.boundVisibilityHandler = () => {
      if (
        document.visibilityState === 'visible' &&
        this.shouldAutoReconnect &&
        (!this.ws || this.ws.readyState !== WebSocket.OPEN)
      ) {
        this.scheduleReconnect(100);
      }
    };
  }

  private setStatus(next: TransportConnectionStatus): void {
    this.status = next;
    for (const fn of this.statusHandlers) {
      fn(next);
    }
  }

  private emitEvent(event: GameEvent): void {
    for (const fn of this.eventHandlers) {
      fn(event);
    }
  }

  async connect(serverUrl?: string): Promise<void> {
    if (serverUrl) {
      this.serverUrl = serverUrl;
    }

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return;
    }

    document.removeEventListener('visibilitychange', this.boundVisibilityHandler);
    document.addEventListener('visibilitychange', this.boundVisibilityHandler);

    this.setStatus(
      this.reconnectAttempts > 0 ? 'RECONNECTING' : 'CONNECTING'
    );

    return new Promise<void>((resolve, reject) => {
      let settled = false;
      let socket: WebSocket;

      try {
        socket = new WebSocket(this.serverUrl);
      } catch (err) {
        this.setStatus('DISCONNECTED');
        reject(
          err instanceof Error
            ? err
            : new Error('WebSocket bağlantısı başlatılamadı.')
        );
        return;
      }

      this.ws = socket;

      socket.onopen = () => {
        settled = true;
        this.reconnectAttempts = 0;
        this.setStatus('CONNECTED');
        this.startHeartbeat();
        resolve();
      };

      socket.onmessage = (ev) => {
        try {
          const msg = JSON.parse(String(ev.data)) as GameEvent | { type: 'PONG' };
          if (msg.type === 'PONG') return;
          this.emitEvent(msg);
        } catch {
          // Bozuk paketleri yoksay
        }
      };

      socket.onerror = () => {
        if (!settled) {
          settled = true;
          this.setStatus('DISCONNECTED');
          reject(
            new Error(
              `Yerel sunucuya (${this.serverUrl}) ulaşılamadı. Bilgisayarda "node server/lanServer.js" komutunun çalıştığından emin olun.`
            )
          );
        }
      };

      socket.onclose = () => {
        this.stopHeartbeat();
        if (!settled) {
          settled = true;
          this.setStatus('DISCONNECTED');
          reject(new Error(`Sunucu bağlantısı kapandı (${this.serverUrl}).`));
          return;
        }

        if (this.shouldAutoReconnect && this.roomCode && this.reconnectToken) {
          this.setStatus('RECONNECTING');
          this.scheduleReconnect(GAME_CONFIG.NETWORK.RECONNECT_INTERVAL_MS);
        } else {
          this.setStatus('DISCONNECTED');
        }
      };
    });
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatTimer = window.setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'PING' }));
      }
    }, GAME_CONFIG.NETWORK.HEARTBEAT_INTERVAL_MS);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private scheduleReconnect(delayMs: number): void {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
    }

    if (this.reconnectAttempts >= GAME_CONFIG.NETWORK.MAX_RECONNECT_ATTEMPTS) {
      this.shouldAutoReconnect = false;
      this.setStatus('DISCONNECTED');
      this.emitEvent({
        type: 'ERROR',
        code: 'RECONNECT_EXHAUSTED',
        message: 'Yerel sunucu ile bağlantı yeniden kurulamadı.',
      });
      return;
    }

    this.reconnectTimer = window.setTimeout(async () => {
      if (!this.shouldAutoReconnect || !this.roomCode || !this.playerId || !this.reconnectToken) {
        return;
      }
      this.reconnectAttempts++;
      try {
        await this.connect(this.serverUrl);
        await this.reconnectRoom(this.roomCode, this.playerId, this.reconnectToken);
      } catch {
        this.scheduleReconnect(GAME_CONFIG.NETWORK.RECONNECT_INTERVAL_MS);
      }
    }, delayMs);
  }

  disconnect(): void {
    this.shouldAutoReconnect = false;
    document.removeEventListener('visibilitychange', this.boundVisibilityHandler);
    this.stopHeartbeat();
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.setStatus('DISCONNECTED');
  }

  private sendRaw(payload: unknown): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  async createRoom(initialState: RoomState): Promise<CreateRoomResult> {
    await this.connect(this.serverUrl);

    return new Promise<CreateRoomResult>((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        unsub();
        reject(new Error('Oda oluşturma yanıtı zaman aşımına uğradı.'));
      }, 6000);

      const unsub = this.onEvent((ev) => {
        if (ev.type === 'ROOM_CREATED') {
          window.clearTimeout(timeout);
          unsub();
          this.roomCode = ev.roomCode;
          this.playerId = ev.playerId;
          this.reconnectToken = ev.reconnectToken;
          this.shouldAutoReconnect = true;
          resolve({
            roomCode: ev.roomCode,
            playerId: ev.playerId,
            reconnectToken: ev.reconnectToken,
            lanJoinUrl: ev.lanJoinUrl,
            initialState: ev.state,
          });
        } else if (ev.type === 'ERROR') {
          window.clearTimeout(timeout);
          unsub();
          reject(new Error(ev.message));
        }
      });

      this.sendRaw({
        type: 'CREATE_ROOM',
        initialState,
      });
    });
  }

  async joinRoom(roomCode: string): Promise<JoinRoomResult> {
    await this.connect(this.serverUrl);
    const normalized = roomCode.trim().toUpperCase();

    return new Promise<JoinRoomResult>((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        unsub();
        reject(new Error('Odaya katılma yanıtı zaman aşımına uğradı.'));
      }, 6000);

      const unsub = this.onEvent((ev) => {
        if (ev.type === 'ROOM_JOINED') {
          window.clearTimeout(timeout);
          unsub();
          this.roomCode = ev.roomCode;
          this.playerId = ev.playerId;
          this.reconnectToken = ev.reconnectToken;
          this.shouldAutoReconnect = true;
          resolve({
            roomCode: ev.roomCode,
            playerId: ev.playerId,
            reconnectToken: ev.reconnectToken,
            state: ev.state,
          });
        } else if (ev.type === 'ERROR') {
          window.clearTimeout(timeout);
          unsub();
          reject(new Error(ev.message));
        }
      });

      this.sendRaw({
        type: 'JOIN_ROOM',
        roomCode: normalized,
      });
    });
  }

  async reconnectRoom(
    roomCode: string,
    playerId: PlayerId,
    reconnectToken: string
  ): Promise<JoinRoomResult> {
    await this.connect(this.serverUrl);
    const normalized = roomCode.trim().toUpperCase();

    return new Promise<JoinRoomResult>((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        unsub();
        reject(new Error('Oturum kurtarma zaman aşımına uğradı.'));
      }, 5000);

      const unsub = this.onEvent((ev) => {
        if (ev.type === 'ROOM_JOINED') {
          window.clearTimeout(timeout);
          unsub();
          this.roomCode = ev.roomCode;
          this.playerId = ev.playerId;
          this.reconnectToken = ev.reconnectToken;
          this.shouldAutoReconnect = true;
          resolve({
            roomCode: ev.roomCode,
            playerId: ev.playerId,
            reconnectToken: ev.reconnectToken,
            state: ev.state,
          });
        } else if (ev.type === 'ERROR') {
          window.clearTimeout(timeout);
          unsub();
          reject(new Error(ev.message));
        }
      });

      this.sendRaw({
        type: 'RECONNECT_ROOM',
        roomCode: normalized,
        playerId,
        reconnectToken,
      });
    });
  }

  sendEvent(event: GameEvent): void {
    this.sendRaw(event);
  }

  onEvent(handler: EventHandler): () => void {
    this.eventHandlers.add(handler);
    return () => {
      this.eventHandlers.delete(handler);
    };
  }

  onStatusChange(handler: StatusHandler): () => void {
    this.statusHandlers.add(handler);
    return () => {
      this.statusHandlers.delete(handler);
    };
  }

  getStatus(): TransportConnectionStatus {
    return this.status;
  }

  getServerUrl(): string {
    return this.serverUrl;
  }
}


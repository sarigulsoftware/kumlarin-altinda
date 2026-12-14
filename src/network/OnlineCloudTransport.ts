import Peer, { type DataConnection } from 'peerjs';
import { markPlayerConnected } from '../core/gameEngine';
import { generateRoomCode } from '../core/prng';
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

const PEER_ID_PREFIX = 'ka-room-';

const CLOUD_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

/**
 * Sunucusuz (Serverless / Vercel) P2P Bulut Taşıyıcısı.
 * PeerJS genel sinyalizasyon sunucusu üzerinden iki telefon arasında doğrudan
 * WebRTC DataChannel kurar; hiçbir özel backend/WebSocket sunucusu gerektirmez.
 */
export class OnlineCloudTransport implements INetworkTransport {
  public readonly mode: TransportMode = 'ONLINE_CLOUD';
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private status: TransportConnectionStatus = 'DISCONNECTED';

  private playerId: PlayerId | null = null;
  private latestHostState: RoomState | null = null;

  private readonly eventHandlers = new Set<EventHandler>();
  private readonly statusHandlers = new Set<StatusHandler>();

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

  async connect(): Promise<void> {
    if (this.peer && !this.peer.destroyed && !this.peer.disconnected) {
      this.setStatus('CONNECTED');
      return;
    }
    this.setStatus('CONNECTING');
  }

  disconnect(): void {
    if (this.conn) {
      try {
        this.conn.close();
      } catch {
        // yoksay
      }
      this.conn = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // yoksay
      }
      this.peer = null;
    }
    this.setStatus('DISCONNECTED');
  }

  private attachConnection(conn: DataConnection, isHost: boolean): void {
    this.conn = conn;

    conn.on('data', (raw) => {
      try {
        const msg = (typeof raw === 'string' ? JSON.parse(raw) : raw) as GameEvent;
        if (!msg || typeof msg !== 'object') return;

        if (isHost && msg.type === 'STATE_SYNC') {
          this.latestHostState = msg.state;
        }
        this.emitEvent(msg);
      } catch {
        // Bozuk veri paketlerini yoksay
      }
    });

    conn.on('close', () => {
      if (this.conn === conn) {
        this.conn = null;
        if (isHost && this.latestHostState) {
          this.latestHostState = markPlayerConnected(
            this.latestHostState,
            'PLAYER_B',
            false
          );
          this.emitEvent({
            type: 'PEER_CONNECTION_CHANGED',
            playerId: 'PLAYER_B',
            connected: false,
          });
          this.emitEvent({
            type: 'STATE_SYNC',
            state: this.latestHostState,
          });
        } else {
          this.setStatus('RECONNECTING');
        }
      }
    });

    conn.on('error', () => {
      this.emitEvent({
        type: 'ERROR',
        code: 'P2P_DATA_ERROR',
        message: 'P2P veri bağlantısında geçici bir hata oluştu.',
      });
    });
  }

  private openPeer(peerId?: string): Promise<Peer> {
    return new Promise((resolve, reject) => {
      const p = peerId
        ? new Peer(peerId, { config: { iceServers: CLOUD_ICE_SERVERS } })
        : new Peer({ config: { iceServers: CLOUD_ICE_SERVERS } });

      const timeout = window.setTimeout(() => {
        p.destroy();
        reject(new Error('PeerJS sinyal sunucusuna bağlanırken zaman aşımı oldu.'));
      }, 10000);

      p.once('open', () => {
        window.clearTimeout(timeout);
        resolve(p);
      });

      p.once('error', (err) => {
        window.clearTimeout(timeout);
        reject(err);
      });
    });
  }

  async createRoom(initialState: RoomState): Promise<CreateRoomResult> {
    this.setStatus('CONNECTING');

    let roomCode = initialState.roomCode || generateRoomCode();
    let hostPeer: Peer | null = null;

    // Eğer 4 haneli kod başka biri tarafından kullanılıyorsa yeni kod dene
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        hostPeer = await this.openPeer(`${PEER_ID_PREFIX}${roomCode}`);
        break;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('unavailable-id') || msg.includes('taken')) {
          roomCode = generateRoomCode();
          continue;
        }
        this.setStatus('DISCONNECTED');
        throw new Error(
          'Online oda kurulamadı. İnternet bağlantınızı kontrol edin veya tekrar deneyin.'
        );
      }
    }

    if (!hostPeer) {
      this.setStatus('DISCONNECTED');
      throw new Error('Benzersiz oda kodu alınamadı, lütfen tekrar deneyin.');
    }

    this.peer = hostPeer;
    this.playerId = 'PLAYER_A';
    const reconnectToken = `cloud_${roomCode}_A_${Math.random().toString(36).slice(2, 8)}`;

    const stateWithCode: RoomState = {
      ...initialState,
      roomCode,
      connectedPlayers: {
        PLAYER_A: true,
        PLAYER_B: false,
      },
      phase: 'LOBBY',
    };
    this.latestHostState = stateWithCode;
    this.setStatus('CONNECTED');

    hostPeer.on('connection', (incomingConn) => {
      incomingConn.on('open', () => {
        this.attachConnection(incomingConn, true);

        const nextState = markPlayerConnected(
          this.latestHostState ?? stateWithCode,
          'PLAYER_B',
          true
        );
        this.latestHostState = nextState;

        // Önce Oyuncu B'ye oda bilgilerini ve güncel durumu gönder
        const joinedPayload: GameEvent = {
          type: 'ROOM_JOINED',
          roomCode,
          playerId: 'PLAYER_B',
          reconnectToken: `cloud_${roomCode}_B`,
          state: nextState,
        };
        incomingConn.send(joinedPayload);

        // Oyuncu A tarafındaki dinleyicilere bildir
        this.emitEvent({
          type: 'PEER_CONNECTION_CHANGED',
          playerId: 'PLAYER_B',
          connected: true,
        });
        this.emitEvent({
          type: 'STATE_SYNC',
          state: nextState,
        });
      });
    });

    const cloudJoinUrl = `${window.location.origin}${window.location.pathname}?room=${roomCode}&mode=cloud`;

    return {
      roomCode,
      playerId: 'PLAYER_A',
      reconnectToken,
      lanJoinUrl: cloudJoinUrl,
      initialState: stateWithCode,
    };
  }

  async joinRoom(roomCode: string): Promise<JoinRoomResult> {
    const normalized = roomCode.trim().toUpperCase();
    this.setStatus('CONNECTING');

    const guestPeer = await this.openPeer();
    this.peer = guestPeer;
    this.playerId = 'PLAYER_B';

    return new Promise<JoinRoomResult>((resolve, reject) => {
      const targetPeerId = `${PEER_ID_PREFIX}${normalized}`;
      const conn = guestPeer.connect(targetPeerId, { reliable: true });

      const timeout = window.setTimeout(() => {
        this.disconnect();
        reject(
          new Error(
            `"${normalized}" kodlu online odaya ulaşılamadı. Oda kodunu veya Oyuncu A'nın bağlantısını kontrol edin.`
          )
        );
      }, 12000);

      conn.on('data', (raw) => {
        const msg = (typeof raw === 'string' ? JSON.parse(raw) : raw) as GameEvent;
        if (msg && msg.type === 'ROOM_JOINED') {
          window.clearTimeout(timeout);
          this.attachConnection(conn, false);
          this.setStatus('CONNECTED');
          resolve({
            roomCode: msg.roomCode,
            playerId: msg.playerId,
            reconnectToken: msg.reconnectToken,
            state: msg.state,
          });
        }
      });

      conn.on('error', () => {
        window.clearTimeout(timeout);
        this.disconnect();
        reject(new Error(`"${normalized}" odasına P2P bağlantı kurulamadı.`));
      });
    });
  }

  async reconnectRoom(
    roomCode: string,
    playerId: PlayerId,
    _reconnectToken: string
  ): Promise<JoinRoomResult> {
    if (playerId === 'PLAYER_B') {
      return this.joinRoom(roomCode);
    }
    throw new Error(
      'Online P2P oda kurucusu (Oyuncu A) sayfayı kapattığında yeni bir oda açılmalıdır.'
    );
  }

  sendEvent(event: GameEvent): void {
    if (this.playerId === 'PLAYER_A' && event.type === 'STATE_SYNC') {
      this.latestHostState = event.state;
    }
    if (this.conn && this.conn.open) {
      this.conn.send(event);
    }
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
}

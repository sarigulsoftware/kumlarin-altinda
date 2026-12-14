import { GAME_CONFIG } from '../config/gameConfig';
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

interface BroadcastEnvelope {
  roomCode: string;
  senderInstanceId: string;
  event: GameEvent;
}

const DEBUG_ROOM_STORAGE_PREFIX = 'kumlarin_altinda_debug_room_';

/**
 * Sunucu gerektirmeden çalışan yerel test taşıyıcısı:
 * 1) Split-Screen (Tek ekranda Oyuncu A | Oyuncu B yan yana) bellek içi eşli kanal
 * 2) Çift Sekme (Aynı tarayıcıda iki ayrı sekme arası BroadcastChannel) haberleşmesi
 */
export class LocalDebugTransport implements INetworkTransport {
  public readonly mode: TransportMode;
  private readonly instanceId: string;
  private status: TransportConnectionStatus = 'DISCONNECTED';
  private roomCode: string | null = null;
  private playerId: PlayerId | null = null;
  private peerInstance: LocalDebugTransport | null = null;
  private channel: BroadcastChannel | null = null;
  private latestState: RoomState | null = null;

  private readonly eventHandlers = new Set<EventHandler>();
  private readonly statusHandlers = new Set<StatusHandler>();

  constructor(mode: 'LOCAL_DEBUG_SPLIT' | 'LOCAL_DEBUG_TAB' = 'LOCAL_DEBUG_TAB') {
    this.mode = mode;
    this.instanceId = `${mode}_${Math.random().toString(36).slice(2, 10)}`;
  }

  /**
   * Tek pencerede Oyuncu A ve Oyuncu B'yi birbirine bağlayan bellek içi çift oluşturur.
   */
  public static createSplitScreenPair(): {
    transportA: LocalDebugTransport;
    transportB: LocalDebugTransport;
  } {
    const transportA = new LocalDebugTransport('LOCAL_DEBUG_SPLIT');
    const transportB = new LocalDebugTransport('LOCAL_DEBUG_SPLIT');
    transportA.peerInstance = transportB;
    transportB.peerInstance = transportA;
    return { transportA, transportB };
  }

  private setStatus(next: TransportConnectionStatus): void {
    this.status = next;
    for (const fn of this.statusHandlers) {
      fn(next);
    }
  }

  private emitLocal(event: GameEvent): void {
    for (const fn of this.eventHandlers) {
      fn(event);
    }
  }

  async connect(): Promise<void> {
    if (this.mode === 'LOCAL_DEBUG_TAB' && typeof BroadcastChannel !== 'undefined') {
      if (!this.channel) {
        this.channel = new BroadcastChannel(
          GAME_CONFIG.NETWORK.BROADCAST_CHANNEL_NAME
        );
        this.channel.onmessage = (ev: MessageEvent<BroadcastEnvelope>) => {
          const data = ev.data;
          if (!data || data.senderInstanceId === this.instanceId) return;
          if (this.roomCode && data.roomCode !== this.roomCode) return;

          if (data.event.type === 'STATE_SYNC') {
            this.latestState = data.event.state;
            this.saveRoomSnapshot(data.roomCode, data.event.state);
          }

          this.emitLocal(data.event);
        };
      }
    }
    this.setStatus('CONNECTED');
  }

  disconnect(): void {
    if (this.channel) {
      this.channel.close();
      this.channel = null;
    }
    this.setStatus('DISCONNECTED');
  }

  private saveRoomSnapshot(roomCode: string, state: RoomState): void {
    try {
      localStorage.setItem(
        `${DEBUG_ROOM_STORAGE_PREFIX}${roomCode}`,
        JSON.stringify(state)
      );
      localStorage.setItem(`${DEBUG_ROOM_STORAGE_PREFIX}LATEST`, roomCode);
    } catch {
      // Gizli sekme kotalarında sessizce geç
    }
  }

  private loadRoomSnapshot(roomCode: string): RoomState | null {
    try {
      const raw = localStorage.getItem(`${DEBUG_ROOM_STORAGE_PREFIX}${roomCode}`);
      if (!raw) return null;
      return JSON.parse(raw) as RoomState;
    } catch {
      return null;
    }
  }

  public static getLatestDebugRoomCode(): string | null {
    try {
      return localStorage.getItem(`${DEBUG_ROOM_STORAGE_PREFIX}LATEST`);
    } catch {
      return null;
    }
  }

  async createRoom(initialState: RoomState): Promise<CreateRoomResult> {
    await this.connect();
    const roomCode = initialState.roomCode || generateRoomCode();
    const reconnectToken = `dbg_${roomCode}_A`;
    this.roomCode = roomCode;
    this.playerId = 'PLAYER_A';

    const stateWithCode: RoomState = {
      ...initialState,
      roomCode,
      connectedPlayers: {
        PLAYER_A: true,
        PLAYER_B: this.mode === 'LOCAL_DEBUG_SPLIT',
      },
      phase: this.mode === 'LOCAL_DEBUG_SPLIT' ? 'ROLE_INTRO' : 'LOBBY',
    };

    this.latestState = stateWithCode;
    if (this.mode === 'LOCAL_DEBUG_TAB') {
      this.saveRoomSnapshot(roomCode, stateWithCode);
    }

    if (this.peerInstance) {
      this.peerInstance.roomCode = roomCode;
      this.peerInstance.playerId = 'PLAYER_B';
      this.peerInstance.latestState = stateWithCode;
      this.peerInstance.setStatus('CONNECTED');
    }

    return {
      roomCode,
      playerId: 'PLAYER_A',
      reconnectToken,
      initialState: stateWithCode,
    };
  }

  async joinRoom(
    roomCode: string,
    preferredPlayer: PlayerId = 'PLAYER_B'
  ): Promise<JoinRoomResult> {
    await this.connect();
    const normalized = roomCode.trim().toUpperCase();
    this.roomCode = normalized;
    this.playerId = preferredPlayer;
    const reconnectToken = `dbg_${normalized}_${preferredPlayer}`;

    let state =
      this.peerInstance?.latestState ?? this.loadRoomSnapshot(normalized);

    if (!state) {
      throw new Error(
        `"${normalized}" kodlu yerel test odası bulunamadı. Önce 1. sekmede oda oluşturun.`
      );
    }

    state = markPlayerConnected(state, preferredPlayer, true);
    this.latestState = state;

    if (this.mode === 'LOCAL_DEBUG_TAB') {
      this.saveRoomSnapshot(normalized, state);
      this.sendEvent({
        type: 'PEER_CONNECTION_CHANGED',
        playerId: preferredPlayer,
        connected: true,
      });
      this.sendEvent({
        type: 'STATE_SYNC',
        state,
      });
    }

    return {
      roomCode: normalized,
      playerId: preferredPlayer,
      reconnectToken,
      state,
    };
  }

  async reconnectRoom(
    roomCode: string,
    playerId: PlayerId,
    reconnectToken: string
  ): Promise<JoinRoomResult> {
    await this.connect();
    const normalized = roomCode.trim().toUpperCase();
    const snapshot = this.loadRoomSnapshot(normalized) ?? this.latestState;
    if (!snapshot) {
      throw new Error('Yerel test oturumu bulunamadı.');
    }
    this.roomCode = normalized;
    this.playerId = playerId;
    const updated = markPlayerConnected(snapshot, playerId, true);
    this.latestState = updated;
    this.saveRoomSnapshot(normalized, updated);
    this.sendEvent({ type: 'STATE_SYNC', state: updated });
    return {
      roomCode: normalized,
      playerId,
      reconnectToken,
      state: updated,
    };
  }

  sendEvent(event: GameEvent): void {
    if (!this.roomCode) return;

    if (event.type === 'STATE_SYNC') {
      this.latestState = event.state;
      if (this.mode === 'LOCAL_DEBUG_TAB') {
        this.saveRoomSnapshot(this.roomCode, event.state);
      }
    }

    if (this.peerInstance) {
      const peer = this.peerInstance;
      queueMicrotask(() => {
        if (event.type === 'STATE_SYNC') {
          peer.latestState = event.state;
        }
        peer.emitLocal(event);
      });
      return;
    }

    if (this.channel) {
      const envelope: BroadcastEnvelope = {
        roomCode: this.roomCode,
        senderInstanceId: this.instanceId,
        event,
      };
      this.channel.postMessage(envelope);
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

  getAssignedPlayer(): PlayerId | null {
    return this.playerId;
  }
}


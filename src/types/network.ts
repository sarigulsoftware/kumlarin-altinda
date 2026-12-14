import type { PlayerId, RoomState, TransportMode } from './game';
import type { GridCoord, WeightSymbol } from './puzzles';

export type GameAction =
  | { type: 'READY_FOR_CHAPTER' }
  | { type: 'MOVE_STEP'; target: GridCoord }
  | { type: 'ROTATE_OBELISK'; obeliskIndex: number; clockwise?: boolean }
  | {
      type: 'TOGGLE_WEIGHT';
      operation: 'ADD' | 'REMOVE' | 'CLEAR';
      symbol?: WeightSymbol;
      panIndex?: number;
    }
  | { type: 'SET_VALVE_LEVEL'; valveIndex: number; level: number }
  | { type: 'TOGGLE_MIRROR'; row: number; col: number }
  | { type: 'CYCLE_CANOPIC_LID'; jarIndex: number }
  | { type: 'ADJUST_FLOOD_GATE'; gateIndex: number; delta: -1 | 1 }
  | { type: 'ROTATE_STAR_RING'; ringIndex: number; delta: -1 | 1 }
  | { type: 'SET_PIPE_PITCH'; pipeIndex: number; pitch: number }
  | { type: 'CYCLE_DUAL_DIAL'; dialIndex: number }
  | { type: 'TOGGLE_DUAL_LOCK' }
  | { type: 'SUBMIT_PUZZLE' }
  | { type: 'RESET_CHAPTER' }
  | { type: 'NEXT_CHAPTER' }
  | { type: 'RESTART_GAME' };

export type WebRtcSignalPayload =
  | { kind: 'OFFER'; sdp: RTCSessionDescriptionInit }
  | { kind: 'ANSWER'; sdp: RTCSessionDescriptionInit }
  | { kind: 'ICE'; candidate: RTCIceCandidateInit }
  | { kind: 'READY_FOR_AUDIO' };

export type GameEvent =
  | {
      type: 'ROOM_CREATED';
      roomCode: string;
      playerId: PlayerId;
      reconnectToken: string;
      lanJoinUrl?: string;
      state: RoomState;
    }
  | {
      type: 'ROOM_JOINED';
      roomCode: string;
      playerId: PlayerId;
      reconnectToken: string;
      lanJoinUrl?: string;
      state: RoomState;
    }
  | {
      type: 'STATE_SYNC';
      state: RoomState;
    }
  | {
      type: 'GAME_ACTION';
      sender: PlayerId;
      action: GameAction;
    }
  | {
      type: 'PEER_CONNECTION_CHANGED';
      playerId: PlayerId;
      connected: boolean;
    }
  | {
      type: 'PTT_STATE';
      sender: PlayerId;
      speaking: boolean;
    }
  | {
      type: 'WEBRTC_SIGNAL';
      sender: PlayerId;
      target: PlayerId;
      signal: WebRtcSignalPayload;
    }
  | {
      type: 'ERROR';
      code: string;
      message: string;
    };

export type TransportConnectionStatus =
  | 'DISCONNECTED'
  | 'CONNECTING'
  | 'CONNECTED'
  | 'RECONNECTING';

export interface CreateRoomResult {
  roomCode: string;
  playerId: PlayerId;
  reconnectToken: string;
  lanJoinUrl?: string;
  initialState?: RoomState;
}

export interface JoinRoomResult {
  roomCode: string;
  playerId: PlayerId;
  reconnectToken: string;
  state?: RoomState;
}

export interface INetworkTransport {
  readonly mode: TransportMode;
  connect(serverUrl?: string): Promise<void>;
  disconnect(): void;
  createRoom(initialState: RoomState): Promise<CreateRoomResult>;
  joinRoom(roomCode: string, preferredPlayer?: PlayerId): Promise<JoinRoomResult>;
  reconnectRoom(
    roomCode: string,
    playerId: PlayerId,
    reconnectToken: string
  ): Promise<JoinRoomResult>;
  sendEvent(event: GameEvent): void;
  onEvent(handler: (event: GameEvent) => void): () => void;
  onStatusChange(handler: (status: TransportConnectionStatus) => void): () => void;
  getStatus(): TransportConnectionStatus;
}


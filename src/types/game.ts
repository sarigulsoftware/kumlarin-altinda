import type {
  CardinalDirection,
  GridCoord,
  MirrorOrientation,
  ObeliskAnimal,
  WeightSymbol,
} from './puzzles';

export type PlayerId = 'PLAYER_A' | 'PLAYER_B';
export type PlayerRole = 'EXPLORER' | 'GUIDE' | 'DUAL';
export type GamePhase =
  | 'LOBBY'
  | 'ROLE_INTRO'
  | 'PLAYING'
  | 'TRAP_PENALTY'
  | 'CHAPTER_COMPLETE'
  | 'VICTORY'
  | 'GAME_OVER';

export interface Chapter1PuzzleState {
  kind: 'CHAPTER_1';
  currentPos: GridCoord;
  visitedPath: GridCoord[];
  lastFailedCoord: GridCoord | null;
}

export interface Chapter2PuzzleState {
  kind: 'CHAPTER_2';
  directions: CardinalDirection[];
  lastAttemptFailed: boolean;
}

export interface Chapter3PuzzleState {
  kind: 'CHAPTER_3';
  rightPan: WeightSymbol[];
  lastTiltState: 'BALANCED' | 'LEFT_HEAVY' | 'RIGHT_HEAVY' | 'WRONG_COUNT' | null;
}

export interface Chapter4PuzzleState {
  kind: 'CHAPTER_4';
  levels: number[];
}

export interface Chapter5PuzzleState {
  kind: 'CHAPTER_5';
  mirrors: Record<string, MirrorOrientation>;
}

export interface Chapter6PuzzleState {
  kind: 'CHAPTER_6';
  lids: ObeliskAnimal[];
}

export interface Chapter7PuzzleState {
  kind: 'CHAPTER_7';
  levels: number[];
}

export interface Chapter8PuzzleState {
  kind: 'CHAPTER_8';
  rotations: number[];
}

export interface Chapter9PuzzleState {
  kind: 'CHAPTER_9';
  pitches: number[];
}

export interface Chapter10PuzzleState {
  kind: 'CHAPTER_10';
  playerASymbols: WeightSymbol[];
  playerBSymbols: WeightSymbol[];
  locked: {
    PLAYER_A: boolean;
    PLAYER_B: boolean;
  };
}

export type TypedPuzzleState =
  | Chapter1PuzzleState
  | Chapter2PuzzleState
  | Chapter3PuzzleState
  | Chapter4PuzzleState
  | Chapter5PuzzleState
  | Chapter6PuzzleState
  | Chapter7PuzzleState
  | Chapter8PuzzleState
  | Chapter9PuzzleState
  | Chapter10PuzzleState;

export interface RoomState {
  roomCode: string;
  roomSeed: number;
  currentChapter: number; // 1..10
  attemptIndex: number; // Aynı bölümde can kaybedip başa dönüldüğünde artar
  phase: GamePhase;
  remainingLives: number; // Başlangıç: 3 (oyun geneli ortak)
  maxLives: number; // 3
  roles: {
    PLAYER_A: PlayerRole;
    PLAYER_B: PlayerRole;
  };
  readyPlayers: {
    PLAYER_A: boolean;
    PLAYER_B: boolean;
  };
  connectedPlayers: {
    PLAYER_A: boolean;
    PLAYER_B: boolean;
  };
  lastTrapReason?: string;
  puzzleState: Record<string, unknown>;
}

export type TransportMode = 'LOCAL_DEBUG_SPLIT' | 'LOCAL_DEBUG_TAB' | 'LOCAL_LAN' | 'ONLINE_CLOUD';

export interface PersistedSession {
  roomCode: string;
  playerId: PlayerId;
  reconnectToken: string;
  transportMode: TransportMode;
  wsUrl?: string;
}


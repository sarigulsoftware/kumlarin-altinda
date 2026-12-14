import type { PlayerRole } from './game';

export type TileSymbol = 'ANKH' | 'HORUS_EYE' | 'SCARAB' | 'COBRA' | 'PYRAMID';
export type WeightSymbol = TileSymbol | 'FEATHER';
export type StoneColor = 'SANDSTONE' | 'LAPIS_BLUE' | 'GOLD';
export type ObeliskAnimal = 'FALCON' | 'JACKAL' | 'IBIS' | 'LION';
export type CardinalDirection = 'NORTH' | 'EAST' | 'SOUTH' | 'WEST';
export type MirrorOrientation = 'NONE' | 'SLASH' | 'BACKSLASH';

export interface GridCoord {
  row: number;
  col: number;
}

export interface PapyrusRule {
  id: string;
  badge: string;
  title: string;
  body: string;
  symbols?: WeightSymbol[];
  colors?: StoneColor[];
  emphasis?: string;
}

// Bölüm 1: 7x5 Lanetli Zemin
export interface Chapter1Tile {
  row: number;
  col: number;
  symbol: TileSymbol;
  color: StoneColor;
  isStart: boolean;
  isExit: boolean;
}

export interface Chapter1Data {
  chapterNumber: 1;
  rows: number;
  cols: number;
  grid: Chapter1Tile[][];
  startCoord: GridCoord;
  exitCoord: GridCoord;
  safePath: GridCoord[];
  papyrusTitle: string;
  papyrusSubtitle: string;
  papyrusRules: PapyrusRule[];
}

// Bölüm 2: Gölge ve Dikilitaşlar
export interface ObeliskSpec {
  index: number;
  positionLabel: string;
  animal: ObeliskAnimal;
  color: StoneColor;
  initialDirection: CardinalDirection;
  targetDirection: CardinalDirection;
}

export interface Chapter2Data {
  chapterNumber: 2;
  obelisks: ObeliskSpec[];
  papyrusTitle: string;
  papyrusSubtitle: string;
  papyrusRules: PapyrusRule[];
}

// Bölüm 3: Anubis'in Terazisi
export interface ScaleSymbolEntry {
  symbol: WeightSymbol;
  count: number;
}

export interface Chapter3Data {
  chapterNumber: 3;
  leftPan: ScaleSymbolEntry[];
  leftTotalWeight: number;
  symbolWeights: Record<WeightSymbol, number>;
  availableWeights: WeightSymbol[];
  requiredRightCount: number;
  sampleSolution: WeightSymbol[];
  papyrusTitle: string;
  papyrusSubtitle: string;
  papyrusRules: PapyrusRule[];
}

// Bölüm 4: Kum Saati Odaları
export interface HourglassValveSpec {
  index: number;
  label: string;
  symbol: TileSymbol;
  color: StoneColor;
  initialLevel: number;
  targetLevel: number;
}

export interface Chapter4Data {
  chapterNumber: 4;
  valves: HourglassValveSpec[];
  targetTotalFlow: number;
  papyrusTitle: string;
  papyrusSubtitle: string;
  papyrusRules: PapyrusRule[];
}

// Bölüm 5: Thoth'un Ayna Labirenti
export interface MirrorCellSpec {
  row: number;
  col: number;
  symbol: TileSymbol;
  color: StoneColor;
  isMirrorSlot: boolean;
}

export interface Chapter5Data {
  chapterNumber: 5;
  gridSize: number;
  sourceRow: number;
  targetCol: number;
  grid: MirrorCellSpec[][];
  requiredSymbol: TileSymbol;
  forbiddenColor: StoneColor;
  exactMirrorCount: number;
  sampleMirrors: Record<string, MirrorOrientation>;
  papyrusTitle: string;
  papyrusSubtitle: string;
  papyrusRules: PapyrusRule[];
}

// Bölüm 6: Kanopik Küpler
export interface CanopicJarSpec {
  index: number;
  label: string;
  inscriptionSymbol: TileSymbol;
  color: StoneColor;
  initialLid: ObeliskAnimal;
  targetLid: ObeliskAnimal;
}

export interface Chapter6Data {
  chapterNumber: 6;
  jars: CanopicJarSpec[];
  papyrusTitle: string;
  papyrusSubtitle: string;
  papyrusRules: PapyrusRule[];
}

// Bölüm 7: Nil Taşkın Kapakları
export interface FloodGateSpec {
  index: number;
  label: string;
  symbol: TileSymbol;
  color: StoneColor;
  initialLevel: number;
  targetLevel: number;
}

export interface Chapter7Data {
  chapterNumber: 7;
  gates: FloodGateSpec[];
  papyrusTitle: string;
  papyrusSubtitle: string;
  papyrusRules: PapyrusRule[];
}

// Bölüm 8: Yıldız Haritası Kubbesi
export interface StarRingSpec {
  index: number;
  name: string;
  slots: WeightSymbol[];
  initialRotation: number;
  targetRotation: number;
}

export interface Chapter8Data {
  chapterNumber: 8;
  rings: StarRingSpec[];
  papyrusTitle: string;
  papyrusSubtitle: string;
  papyrusRules: PapyrusRule[];
}

// Bölüm 9: Firavunun Sesi
export interface AcousticPipeSpec {
  index: number;
  label: string;
  symbol: TileSymbol;
  color: StoneColor;
  initialPitch: number; // 0..3
  targetPitch: number; // 0..3
}

export interface Chapter9Data {
  chapterNumber: 9;
  pipes: AcousticPipeSpec[];
  papyrusTitle: string;
  papyrusSubtitle: string;
  papyrusRules: PapyrusRule[];
}

// Bölüm 10: Altın Lahit ve Çıkış Kapısı (Çift Taraflı DUAL)
export interface SarcophagusAltarSpec {
  targetSymbols: WeightSymbol[];
  initialSymbols: WeightSymbol[];
  cluesForPartner: PapyrusRule[];
}

export interface Chapter10Data {
  chapterNumber: 10;
  playerAAltar: SarcophagusAltarSpec;
  playerBAltar: SarcophagusAltarSpec;
  availableSymbols: WeightSymbol[];
  papyrusTitle: string;
  papyrusSubtitle: string;
  papyrusRules: PapyrusRule[];
}

export type ActiveChapterPuzzleData =
  | Chapter1Data
  | Chapter2Data
  | Chapter3Data
  | Chapter4Data
  | Chapter5Data
  | Chapter6Data
  | Chapter7Data
  | Chapter8Data
  | Chapter9Data
  | Chapter10Data;

export interface ChapterDefinition {
  chapterNumber: number;
  title: string;
  subtitle: string;
  loreIntro: string;
  isImplemented: boolean;
  roles: {
    PLAYER_A: PlayerRole;
    PLAYER_B: PlayerRole;
  };
  generate?: (roomSeed: number, attemptIndex: number) => ActiveChapterPuzzleData;
}

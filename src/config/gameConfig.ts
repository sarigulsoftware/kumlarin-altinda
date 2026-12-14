import type {
  CardinalDirection,
  ObeliskAnimal,
  StoneColor,
  TileSymbol,
  WeightSymbol,
} from '../types/puzzles';

export const GAME_CONFIG = {
  // Ortak 3 Can (Meşale) Sistemi
  INITIAL_LIVES: 3,
  MAX_LIVES: 3,

  // Bölüm Yapılandırması
  TOTAL_CHAPTERS: 10,
  PLAYABLE_CHAPTERS: 10,

  // Bölüm 1: 7x5 Lanetli Zemin
  CHAPTER_1: {
    ROWS: 7,
    COLS: 5,
    SYMBOLS: ['ANKH', 'HORUS_EYE', 'SCARAB', 'COBRA', 'PYRAMID'] as readonly TileSymbol[],
    COLORS: ['SANDSTONE', 'LAPIS_BLUE', 'GOLD'] as readonly StoneColor[],
  },

  // Bölüm 2: Gölge ve Dikilitaşlar
  CHAPTER_2: {
    OBELISK_COUNT: 4,
    ANIMALS: ['FALCON', 'JACKAL', 'IBIS', 'LION'] as readonly ObeliskAnimal[],
    COLORS: ['SANDSTONE', 'LAPIS_BLUE', 'GOLD'] as readonly StoneColor[],
    DIRECTIONS: ['NORTH', 'EAST', 'SOUTH', 'WEST'] as readonly CardinalDirection[],
  },

  // Bölüm 3: Anubis'in Terazisi
  CHAPTER_3: {
    WEIGHT_SYMBOLS: [
      'ANKH',
      'HORUS_EYE',
      'SCARAB',
      'COBRA',
      'PYRAMID',
      'FEATHER',
    ] as readonly WeightSymbol[],
    MAX_RIGHT_PAN_ITEMS: 6,
    MIN_REQUIRED_STONES: 2,
    MAX_REQUIRED_STONES: 4,
  },

  // Bölüm 4: Kum Saati Odaları
  CHAPTER_4: {
    VALVE_COUNT: 4,
    MAX_LEVEL: 2, // 0: Kapalı, 1: Yarım, 2: Tam Açık
  },

  // Bölüm 5: Thoth'un Ayna Labirenti
  CHAPTER_5: {
    GRID_SIZE: 4,
  },

  // Bölüm 6: Kanopik Küpler
  CHAPTER_6: {
    JAR_COUNT: 4,
  },

  // Bölüm 7: Nil Taşkın Kapakları
  CHAPTER_7: {
    GATE_COUNT: 5,
    MAX_LEVEL: 4,
  },

  // Bölüm 8: Yıldız Haritası Kubbesi
  CHAPTER_8: {
    RING_COUNT: 3,
    SLOTS_PER_RING: 6,
  },

  // Bölüm 9: Firavunun Sesi
  CHAPTER_9: {
    PIPE_COUNT: 4,
    PITCH_FREQS_HZ: [196.0, 246.94, 293.66, 392.0] as readonly number[], // G3, B3, D4, G4
  },

  // Bölüm 10: Altın Lahit ve Çıkış Kapısı
  CHAPTER_10: {
    DIAL_COUNT_PER_PLAYER: 3,
  },

  // Bas-Konuş (Walkie-Talkie) & Web Audio Sentez Frekansları
  AUDIO: {
    PTT_OPEN_FREQ_1: 1180,
    PTT_OPEN_FREQ_2: 1560,
    PTT_CLOSE_FREQ_1: 1420,
    PTT_CLOSE_FREQ_2: 920,
    PTT_BEEP_DURATION_SEC: 0.065,
    STATIC_BURST_DURATION_SEC: 0.08,
    STATIC_GAIN: 0.055,
    STEP_BASE_FREQ: 175,
    ROTATE_BASE_FREQ: 220,
    SCALE_CLINK_FREQ: 640,
    TRAP_RUMBLE_FREQ: 68,
    VICTORY_CHORD_HZ: [261.63, 329.63, 392.0, 523.25] as readonly number[],
  },

  // Ağ ve Oturum Dayanıklılığı Sabitleri
  NETWORK: {
    DEFAULT_LAN_WS_PORT: 8787,
    ROOM_CODE_LENGTH: 4,
    ROOM_SEED_MIN: 100000,
    ROOM_SEED_MAX: 999999,
    RECONNECT_INTERVAL_MS: 1800,
    MAX_RECONNECT_ATTEMPTS: 20,
    HEARTBEAT_INTERVAL_MS: 8000,
    TRAP_PENALTY_DISPLAY_MS: 1900,
    SESSION_STORAGE_KEY: 'kumlarin_altinda_session_v1',
    BROADCAST_CHANNEL_NAME: 'kumlarin_altinda_debug_channel_v1',
    CLOUD_RELAY_PLACEHOLDER_URL: 'wss://relay.kumlarinaltinda.example/ws',
  },

  // Görsel Tema Sabitleri
  THEME: {
    OBSIDIAN_BG: '#120E0A',
    SANDSTONE: '#D4A359',
    LAPIS_BLUE: '#1E4D8C',
    GOLD_FOIL: '#F2B705',
    PAPYRUS_BG: '#E8D5B5',
    PAPYRUS_INK: '#2B1D0E',
  },
} as const;

export const SYMBOL_LABELS_TR: Record<WeightSymbol, string> = {
  ANKH: 'Ankh (Yaşam Anahtarı)',
  HORUS_EYE: 'Horus Gözü',
  SCARAB: 'Bokböceği (Skarabe)',
  COBRA: 'Kraliyet Kobrası',
  PYRAMID: 'Piramit',
  FEATHER: 'Maat Tüyü',
};

export const SYMBOL_SHORT_TR: Record<WeightSymbol, string> = {
  ANKH: 'Ankh',
  HORUS_EYE: 'Horus Gözü',
  SCARAB: 'Skarabe',
  COBRA: 'Kobra',
  PYRAMID: 'Piramit',
  FEATHER: 'Maat Tüyü',
};

export const COLOR_LABELS_TR: Record<StoneColor, string> = {
  SANDSTONE: 'Kumtaşı',
  LAPIS_BLUE: 'Lapis Mavisi',
  GOLD: 'Altın',
};

export const ANIMAL_LABELS_TR: Record<ObeliskAnimal, string> = {
  FALCON: 'Şahin (Horus)',
  JACKAL: 'Çakal (Anubis)',
  IBIS: 'İbis Kuşu (Thoth)',
  LION: 'Aslan (Sekhmet)',
};

export const ANIMAL_SHORT_TR: Record<ObeliskAnimal, string> = {
  FALCON: 'Şahin',
  JACKAL: 'Çakal',
  IBIS: 'İbis',
  LION: 'Aslan',
};

export const DIRECTION_INFO: Record<
  CardinalDirection,
  { label: string; short: string; degrees: number }
> = {
  NORTH: { label: 'KUZEY (0°)', short: 'Kuzey', degrees: 0 },
  EAST: { label: 'DOĞU (90°)', short: 'Doğu', degrees: 90 },
  SOUTH: { label: 'GÜNEY (180°)', short: 'Güney', degrees: 180 },
  WEST: { label: 'BATI (270°)', short: 'Batı', degrees: 270 },
};


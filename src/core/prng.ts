import { GAME_CONFIG } from '../config/gameConfig';

/**
 * Mulberry32 deterministik 32-bit sözde rastgele sayı üreteci (PRNG).
 * Aynı (roomSeed, chapterNumber, attemptIndex) üçlüsü her cihazda birebir aynı diziyi üretir.
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function nextFloat(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Oda seed'i, bölüm numarası ve deneme sayacını tek bir 32-bit karıştırılmış seed değerine dönüştürür.
 */
export function combineSeed(
  roomSeed: number,
  chapterNumber: number,
  attemptIndex: number
): number {
  let h = (roomSeed ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (chapterNumber * 0x85ebca6b), 0xc2b2ae35) >>> 0;
  h = Math.imul(h ^ ((attemptIndex + 1) * 0x27d4eb2f), 0x165667b1) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

export class SeededRandom {
  private readonly nextFn: () => number;

  constructor(seed: number) {
    this.nextFn = mulberry32(seed);
  }

  next(): number {
    return this.nextFn();
  }

  nextInt(minInclusive: number, maxInclusive: number): number {
    const span = maxInclusive - minInclusive + 1;
    return minInclusive + Math.floor(this.next() * span);
  }

  chance(probability: number): boolean {
    return this.next() < probability;
  }

  pick<T>(items: readonly T[]): T {
    if (items.length === 0) {
      throw new Error('SeededRandom.pick: Boş diziden seçim yapılamaz.');
    }
    return items[Math.floor(this.next() * items.length)];
  }

  shuffle<T>(items: readonly T[]): T[] {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }
}

export function generateSixDigitSeed(): number {
  const { ROOM_SEED_MIN, ROOM_SEED_MAX } = GAME_CONFIG.NETWORK;
  const cryptoObj = globalThis.crypto;
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    cryptoObj.getRandomValues(buf);
    const span = ROOM_SEED_MAX - ROOM_SEED_MIN + 1;
    return ROOM_SEED_MIN + (buf[0] % span);
  }
  return (
    ROOM_SEED_MIN +
    Math.floor(Math.random() * (ROOM_SEED_MAX - ROOM_SEED_MIN + 1))
  );
}

export function generateRoomCode(): string {
  const digits = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const len = GAME_CONFIG.NETWORK.ROOM_CODE_LENGTH;
  let code = '';
  for (let i = 0; i < len; i++) {
    code += digits[Math.floor(Math.random() * digits.length)];
  }
  return code;
}


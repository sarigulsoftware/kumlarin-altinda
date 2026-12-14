import {
  GAME_CONFIG,
  SYMBOL_SHORT_TR,
} from '../../config/gameConfig';
import type {
  Chapter7Data,
  FloodGateSpec,
  PapyrusRule,
  StoneColor,
  TileSymbol,
} from '../../types/puzzles';
import { combineSeed, SeededRandom } from '../prng';

const GATE_LABELS = [
  '1. Bent',
  '2. Bent',
  '3. Bent',
  '4. Bent',
  '5. Bent',
] as const;

export function generateChapter7FloodGates(
  roomSeed: number,
  attemptIndex: number
): Chapter7Data {
  const seed = combineSeed(roomSeed, 7, attemptIndex);
  const rng = new SeededRandom(seed);

  const symbols = rng.shuffle(GAME_CONFIG.CHAPTER_1.SYMBOLS) as TileSymbol[];
  const colors = Array.from({ length: 5 }, () =>
    rng.pick(GAME_CONFIG.CHAPTER_1.COLORS)
  ) as StoneColor[];

  const maxLvl = GAME_CONFIG.CHAPTER_7.MAX_LEVEL; // 4
  const targetLevels = Array.from({ length: 5 }, () => rng.nextInt(0, maxLvl));

  const gates: FloodGateSpec[] = symbols.map((sym, idx) => {
    const target = targetLevels[idx];
    const wrong = [0, 1, 2, 3, 4].filter((v) => v !== target);
    return {
      index: idx,
      label: GATE_LABELS[idx],
      symbol: sym,
      color: colors[idx],
      initialLevel: rng.pick(wrong),
      targetLevel: target,
    };
  });

  const colorBonuses: Record<StoneColor, number> = {
    SANDSTONE: 0,
    LAPIS_BLUE: 1,
    GOLD: 2,
  };

  // Her bendin hedef seviyesini sembol temel seviyesi + renk kayması veya doğrudan kural olarak anlat
  const papyrusRules: PapyrusRule[] = [
    {
      id: 'ch7-formula',
      badge: 'HİDROLİK DENKLEM',
      title: 'Nil Taşkın Basınç Hesabı (0–4)',
      body: 'Her bendin hedef su seviyesi, o bendin "Temel Sembol Seviyesi" ile "Taş Rengi Eklentisinin" toplamının 5’e göre kalanıdır (4’ü geçerse 5 çıkarılır).',
      emphasis: 'Renk Eklentisi: Kumtaşı = +0 • Lapis Mavisi = +1 • Altın = +2',
    },
    ...gates.map((gate) => {
      const bonus = colorBonuses[gate.color];
      const baseValue = (((gate.targetLevel - bonus) % 5) + 5) % 5;
      return {
        id: `ch7-gate-${gate.index}`,
        badge: `${SYMBOL_SHORT_TR[gate.symbol].toUpperCase()} BENDİ`,
        title: `${gate.label} (${SYMBOL_SHORT_TR[gate.symbol]})`,
        body: `${SYMBOL_SHORT_TR[gate.symbol]} sembolünün temel seviyesi ${baseValue}’dir. Bu değerin üzerine bendin taş rengi eklentisini koyup sonucu 0–4 aralığına indirge (Hedef: ${gate.targetLevel}).`,
        symbols: [gate.symbol],
        colors: [gate.color],
      };
    }),
  ];

  // Not: Rehberin doğrudan cevabı ezbere okuması yerine Kaşifin rengi söylemesiyle hesaplaması için
  // Rehbere son hedef rakamını vermeden temel değeri verelim!
  const maskedRules: PapyrusRule[] = [
    papyrusRules[0],
    ...gates.map((gate) => {
      const bonus = colorBonuses[gate.color];
      const baseValue = (((gate.targetLevel - bonus) % 5) + 5) % 5;
      return {
        id: `ch7-gate-${gate.index}`,
        badge: `${SYMBOL_SHORT_TR[gate.symbol].toUpperCase()} SEMBOLÜ`,
        title: `${SYMBOL_SHORT_TR[gate.symbol]} Sembollü Bent`,
        body: `Kaşifin ekranında ${SYMBOL_SHORT_TR[gate.symbol]} sembolünü gördüğün bendin temel su seviyesi ${baseValue}’dir. Kaşiften o bendin rengini öğrenip renk eklentisini (+0 / +1 / +2) ekleyerek hedef seviyeyi söyle!`,
        symbols: [gate.symbol],
      };
    }),
  ];

  return {
    chapterNumber: 7,
    gates,
    papyrusTitle: 'VII. Bölüm — Nil Taşkın Kapakları Papirüsü',
    papyrusSubtitle: `Nilometre Mühendislik Kaydı #${(seed % 900) + 100} • Deneme ${attemptIndex + 1}`,
    papyrusRules: maskedRules,
  };
}

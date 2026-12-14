import {
  COLOR_LABELS_TR,
  GAME_CONFIG,
  SYMBOL_SHORT_TR,
} from '../../config/gameConfig';
import type {
  Chapter4Data,
  HourglassValveSpec,
  PapyrusRule,
  StoneColor,
  TileSymbol,
} from '../../types/puzzles';
import { combineSeed, SeededRandom } from '../prng';

const VALVE_LABELS = ['I. Kanal', 'II. Kanal', 'III. Kanal', 'IV. Kanal'] as const;
const LEVEL_NAMES = ['KAPALI (0)', 'YARIM (1)', 'TAM AÇIK (2)'] as const;

export function generateChapter4Hourglass(
  roomSeed: number,
  attemptIndex: number
): Chapter4Data {
  const seed = combineSeed(roomSeed, 4, attemptIndex);
  const rng = new SeededRandom(seed);

  const symbols = rng.shuffle(GAME_CONFIG.CHAPTER_1.SYMBOLS).slice(0, 4) as TileSymbol[];
  const colors = rng.shuffle([
    'SANDSTONE',
    'LAPIS_BLUE',
    'GOLD',
    rng.pick(GAME_CONFIG.CHAPTER_1.COLORS),
  ]) as StoneColor[];

  // Her vana için 0..2 arası hedef seviye üret (en az 1 tane 0, 1 tane 1, 1 tane 2 olsun ki çeşitlilik yüksek olsun)
  const targetLevels = rng.shuffle([0, 1, 2, rng.nextInt(0, 2)]);
  const targetTotalFlow = targetLevels.reduce((sum, lvl) => sum + lvl, 0);

  const valves: HourglassValveSpec[] = symbols.map((sym, idx) => {
    const targetLevel = targetLevels[idx];
    const wrongLevels = [0, 1, 2].filter((l) => l !== targetLevel);
    return {
      index: idx,
      label: VALVE_LABELS[idx],
      symbol: sym,
      color: colors[idx],
      initialLevel: rng.pick(wrongLevels),
      targetLevel,
    };
  });

  // Her vana için kesin ve belirsizliğe yer bırakmayan dinamik papirüs kuralları üret
  const papyrusRules: PapyrusRule[] = [
    {
      id: 'ch4-total',
      badge: 'TOPLAM AKIŞ',
      title: `Kum ve Su Toplam Debisi: ${targetTotalFlow} Birim`,
      body: `Dört kanalın toplam akış seviyesi tam olarak ${targetTotalFlow} birim olmalıdır (Kapalı = 0, Yarım = 1, Tam Açık = 2).`,
      emphasis: 'Kaşiften kanalların üzerindeki sembol ve taş renklerini öğren.',
    },
    ...valves.map((v, idx) => {
      const prev = idx > 0 ? valves[idx - 1] : null;
      const relationHint =
        prev && prev.targetLevel === v.targetLevel
          ? ` (Önceki kanal ${SYMBOL_SHORT_TR[prev.symbol]} ile aynı seviyede)`
          : prev && v.targetLevel > prev.targetLevel
            ? ` (Önceki kanal ${SYMBOL_SHORT_TR[prev.symbol]} seviyesinden daha yüksek)`
            : '';

      return {
        id: `ch4-valve-${idx}`,
        badge: `${idx + 1}. KANAL YASASI`,
        title: `${COLOR_LABELS_TR[v.color]} ${SYMBOL_SHORT_TR[v.symbol]} Kanalı`,
        body: `${COLOR_LABELS_TR[v.color]} renkli ${SYMBOL_SHORT_TR[v.symbol]} vanası ${LEVEL_NAMES[v.targetLevel]} konumuna getirilmelidir${relationHint}.`,
        symbols: [v.symbol],
        colors: [v.color],
      };
    }),
  ];

  return {
    chapterNumber: 4,
    valves,
    targetTotalFlow,
    papyrusTitle: 'IV. Bölüm — Kum Saati Odaları Papirüsü',
    papyrusSubtitle: `Hidrolik Zaman Kaydı #${(seed % 900) + 100} • Deneme ${attemptIndex + 1}`,
    papyrusRules,
  };
}


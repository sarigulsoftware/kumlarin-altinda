import {
  COLOR_LABELS_TR,
  GAME_CONFIG,
  SYMBOL_SHORT_TR,
} from '../../config/gameConfig';
import type {
  AcousticPipeSpec,
  Chapter9Data,
  PapyrusRule,
  StoneColor,
  TileSymbol,
} from '../../types/puzzles';
import { combineSeed, SeededRandom } from '../prng';

const PIPE_LABELS = ['1. Boru', '2. Boru', '3. Boru', '4. Boru'] as const;
const PITCH_NAMES = ['1 - Kalın (Pes)', '2 - Orta Pes', '3 - Orta Tiz', '4 - İnce (Tiz)'] as const;

export function generateChapter9Acoustic(
  roomSeed: number,
  attemptIndex: number
): Chapter9Data {
  const seed = combineSeed(roomSeed, 9, attemptIndex);
  const rng = new SeededRandom(seed);

  const symbols = rng.shuffle(GAME_CONFIG.CHAPTER_1.SYMBOLS).slice(0, 4) as TileSymbol[];
  const colors = rng.shuffle([
    'SANDSTONE',
    'LAPIS_BLUE',
    'GOLD',
    rng.pick(GAME_CONFIG.CHAPTER_1.COLORS),
  ]) as StoneColor[];

  // 4 boru için 0..3 perdeleri (4 farklı perde)
  const targetPitches = rng.shuffle([0, 1, 2, 3]);

  const pipes: AcousticPipeSpec[] = symbols.map((sym, idx) => {
    const targetPitch = targetPitches[idx];
    const wrongPitches = [0, 1, 2, 3].filter((p) => p !== targetPitch);
    return {
      index: idx,
      label: PIPE_LABELS[idx],
      symbol: sym,
      color: colors[idx],
      initialPitch: rng.pick(wrongPitches),
      targetPitch,
    };
  });

  const papyrusRules: PapyrusRule[] = [
    {
      id: 'ch9-intro',
      badge: 'AKUSTİK ARMONİ',
      title: 'Rüzgar Perdesi Ayarı (1’den 4’e)',
      body: 'Kaşif her taş boruyu ayarlayıp rüzgar sesini dinleyebilir. Kaşiften her borunun sembolünü ve rengini öğrenip doğru perde numarasını (1: En Kalın → 4: En İnce) söyle.',
    },
    ...rng.shuffle(pipes).map((pipe, idx) => ({
      id: `ch9-pipe-${pipe.index}`,
      badge: `PERDE ${idx + 1}`,
      title: `${COLOR_LABELS_TR[pipe.color]} ${SYMBOL_SHORT_TR[pipe.symbol]} Borusu`,
      body: `Üzerinde ${SYMBOL_SHORT_TR[pipe.symbol]} oyması bulunan ${COLOR_LABELS_TR[pipe.color]} boru "${PITCH_NAMES[pipe.targetPitch]}" perdesine ayarlanmalıdır.`,
      symbols: [pipe.symbol],
      colors: [pipe.color],
    })),
  ];

  return {
    chapterNumber: 9,
    pipes,
    papyrusTitle: 'IX. Bölüm — Firavunun Sesi Papirüsü',
    papyrusSubtitle: `Akustik Rezonans Kaydı #${(seed % 900) + 100} • Deneme ${attemptIndex + 1}`,
    papyrusRules,
  };
}


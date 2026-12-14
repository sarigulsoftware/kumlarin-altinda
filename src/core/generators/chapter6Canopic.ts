import {
  ANIMAL_SHORT_TR,
  COLOR_LABELS_TR,
  GAME_CONFIG,
  SYMBOL_SHORT_TR,
} from '../../config/gameConfig';
import type {
  CanopicJarSpec,
  Chapter6Data,
  ObeliskAnimal,
  PapyrusRule,
  StoneColor,
  TileSymbol,
} from '../../types/puzzles';
import { combineSeed, SeededRandom } from '../prng';

const JAR_LABELS = [
  '1. Kanopik Küp',
  '2. Kanopik Küp',
  '3. Kanopik Küp',
  '4. Kanopik Küp',
] as const;

export function generateChapter6Canopic(
  roomSeed: number,
  attemptIndex: number
): Chapter6Data {
  const seed = combineSeed(roomSeed, 6, attemptIndex);
  const rng = new SeededRandom(seed);

  const symbols = rng.shuffle(GAME_CONFIG.CHAPTER_1.SYMBOLS).slice(0, 4) as TileSymbol[];
  const colors = rng.shuffle([
    'SANDSTONE',
    'LAPIS_BLUE',
    'GOLD',
    rng.pick(GAME_CONFIG.CHAPTER_1.COLORS),
  ]) as StoneColor[];
  const targetLids = rng.shuffle(GAME_CONFIG.CHAPTER_2.ANIMALS) as ObeliskAnimal[];

  // Başlangıç kapakları hedeflerden farklı olsun
  const initialLids: ObeliskAnimal[] = targetLids.map((target) => {
    const others = GAME_CONFIG.CHAPTER_2.ANIMALS.filter((a) => a !== target);
    return rng.pick(others);
  });

  const jars: CanopicJarSpec[] = symbols.map((sym, idx) => ({
    index: idx,
    label: JAR_LABELS[idx],
    inscriptionSymbol: sym,
    color: colors[idx],
    initialLid: initialLids[idx],
    targetLid: targetLids[idx],
  }));

  // Mantıksal çıkarım kuralları (sembol + renk -> koruyucu başlık)
  const papyrusRules: PapyrusRule[] = [
    {
      id: 'ch6-intro',
      badge: 'HORUS EVLATLARI',
      title: 'Dört Küpün Kutsal Kapakları',
      body: 'Her bir kanopik küpün üzerinde farklı bir koruyucu hayvan başlığı (Şahin, Çakal, İbis, Aslan) bulunmalıdır. Kaşiften her küpün gövde rengini ve yazıt sembolünü öğren.',
    },
    ...rng.shuffle(jars).map((jar, orderIdx) => ({
      id: `ch6-jar-${jar.index}`,
      badge: `YAZIT ${orderIdx + 1}`,
      title: `${COLOR_LABELS_TR[jar.color]} ${SYMBOL_SHORT_TR[jar.inscriptionSymbol]} Küpü`,
      body: `Üzerinde ${SYMBOL_SHORT_TR[jar.inscriptionSymbol]} yazıtı kazılı olan ${COLOR_LABELS_TR[jar.color]} küpün üzerine mutlaka "${ANIMAL_SHORT_TR[jar.targetLid]}" başlığı kapatılmalıdır.`,
      symbols: [jar.inscriptionSymbol],
      colors: [jar.color],
    })),
  ];

  return {
    chapterNumber: 6,
    jars,
    papyrusTitle: 'VI. Bölüm — Kanopik Küpler Papirüsü',
    papyrusSubtitle: `Mumyalama Odası Kaydı #${(seed % 900) + 100} • Deneme ${attemptIndex + 1}`,
    papyrusRules,
  };
}


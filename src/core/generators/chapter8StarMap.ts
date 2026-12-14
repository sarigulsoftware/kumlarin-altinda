import { GAME_CONFIG, SYMBOL_SHORT_TR } from '../../config/gameConfig';
import type {
  Chapter8Data,
  PapyrusRule,
  StarRingSpec,
  WeightSymbol,
} from '../../types/puzzles';
import { combineSeed, SeededRandom } from '../prng';

const RING_NAMES = ['Dış Halka (Gökyüzü)', 'Orta Halka (Orion)', 'İç Halka (Sirius)'] as const;

export function generateChapter8StarMap(
  roomSeed: number,
  attemptIndex: number
): Chapter8Data {
  const seed = combineSeed(roomSeed, 8, attemptIndex);
  const rng = new SeededRandom(seed);

  const pool = [...GAME_CONFIG.CHAPTER_3.WEIGHT_SYMBOLS];
  const rings: StarRingSpec[] = RING_NAMES.map((name, idx) => {
    const slots = rng.shuffle(pool) as WeightSymbol[]; // 6 benzersiz sembol
    const targetRotation = rng.nextInt(0, slots.length - 1);
    const wrongRotations = [0, 1, 2, 3, 4, 5].filter((r) => r !== targetRotation);
    const initialRotation = rng.pick(wrongRotations);

    return {
      index: idx,
      name,
      slots,
      initialRotation,
      targetRotation,
    };
  });

  const papyrusRules: PapyrusRule[] = [
    {
      id: 'ch8-intro',
      badge: '12 YÖNÜ HİZALAMASI',
      title: 'Kutup Yıldızı Nişangahı (Tepe Noktası)',
      body: 'Her üç astronomi halkası döndürülerek tepe noktasındaki altın nişangaha (12 yönü) aşağıdaki takımyıldız sembolleri getirilmelidir.',
    },
    ...rings.map((ring, idx) => {
      const targetSym = ring.slots[ring.targetRotation];
      return {
        id: `ch8-ring-${idx}`,
        badge: `${idx + 1}. HALKA`,
        title: ring.name,
        body: `${ring.name} tepe noktasında (▲) mutlaka "${SYMBOL_SHORT_TR[targetSym]}" takımyıldızı hizalanmalıdır.`,
        symbols: [targetSym],
      };
    }),
  ];

  return {
    chapterNumber: 8,
    rings,
    papyrusTitle: 'VIII. Bölüm — Yıldız Haritası Kubbesi Papirüsü',
    papyrusSubtitle: `Dendera Zodyak Kaydı #${(seed % 900) + 100} • Deneme ${attemptIndex + 1}`,
    papyrusRules,
  };
}


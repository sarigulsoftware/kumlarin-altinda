import {
  ANIMAL_SHORT_TR,
  COLOR_LABELS_TR,
  DIRECTION_INFO,
  GAME_CONFIG,
} from '../../config/gameConfig';
import type {
  CardinalDirection,
  Chapter2Data,
  ObeliskAnimal,
  ObeliskSpec,
  PapyrusRule,
  StoneColor,
} from '../../types/puzzles';
import { combineSeed, SeededRandom } from '../prng';

const POSITION_LABELS = [
  '1. Dikilitaş (Sol Baş)',
  '2. Dikilitaş (Sol Orta)',
  '3. Dikilitaş (Sağ Orta)',
  '4. Dikilitaş (Sağ Baş)',
] as const;

function rotateDirection(
  dir: CardinalDirection,
  stepsClockwise: number
): CardinalDirection {
  const dirs = GAME_CONFIG.CHAPTER_2.DIRECTIONS;
  const idx = dirs.indexOf(dir);
  const nextIdx = (((idx + stepsClockwise) % 4) + 4) % 4;
  return dirs[nextIdx];
}

function describeRotation(steps: number): string {
  const normalized = ((steps % 4) + 4) % 4;
  if (normalized === 1) return 'saat yönünde 90° daha çevrilmelidir';
  if (normalized === 2) return '180° tam tersi yöne çevrilmelidir';
  if (normalized === 3) return 'saat yönünün tersine 90° çevrilmelidir';
  return 'olduğu yönde sabit bırakılmalıdır';
}

export function generateChapter2Obelisk(
  roomSeed: number,
  attemptIndex: number
): Chapter2Data {
  const seed = combineSeed(roomSeed, 2, attemptIndex);
  const rng = new SeededRandom(seed);

  const animals = rng.shuffle(GAME_CONFIG.CHAPTER_2.ANIMALS);
  const colorsPool = GAME_CONFIG.CHAPTER_2.COLORS;
  const directionsPool = GAME_CONFIG.CHAPTER_2.DIRECTIONS;

  // 4 dikilitaşın hayvan kabartmalarını ve renklerini belirle (en az 2 farklı renk garanti olsun)
  const obeliskAnimals: ObeliskAnimal[] = [
    animals[0],
    animals[1],
    animals[2],
    rng.chance(0.65) ? animals[3] : rng.pick(animals.slice(0, 3)),
  ];

  const baseColors = rng.shuffle(colorsPool);
  const obeliskColors: StoneColor[] = rng.shuffle([
    baseColors[0],
    baseColors[1],
    rng.pick(colorsPool),
    rng.pick(colorsPool),
  ]);

  // 1. Katman: Her hayvan kabartması için temel yön
  const shuffledDirs = rng.shuffle(directionsPool);
  const animalBaseDir: Record<ObeliskAnimal, CardinalDirection> = {
    FALCON: shuffledDirs[0],
    JACKAL: shuffledDirs[1],
    IBIS: shuffledDirs[2],
    LION: shuffledDirs[3],
  };

  // 2. Katman: Hayvana özel komşu renk koşulu (Introduction.md örneğine birebir sadık yapı)
  const triggerNeighborColorByAnimal: Record<
    ObeliskAnimal,
    { neighborColor: StoneColor; shiftSteps: number }
  > = {
    FALCON: {
      neighborColor: rng.pick(colorsPool),
      shiftSteps: rng.pick([1, 3]),
    },
    JACKAL: {
      neighborColor: rng.pick(colorsPool),
      shiftSteps: rng.pick([1, 2]),
    },
    IBIS: {
      neighborColor: rng.pick(colorsPool),
      shiftSteps: rng.pick([2, 3]),
    },
    LION: {
      neighborColor: rng.pick(colorsPool),
      shiftSteps: rng.pick([1, 2, 3]),
    },
  };

  // 3. Katman: Dikilitaşın kendi taş rengi ve uç sıra (1. veya 4. sıra) gölge yasası
  const specialSelfColor = rng.pick(colorsPool);
  const selfColorShift = rng.pick([1, 2, 3]);
  const edgeThresholdColor = rng.pick(
    colorsPool.filter((c) => c !== specialSelfColor)
  );
  const edgeShift = rng.pick([1, 3]);

  const countOfEdgeThresholdColor = obeliskColors.filter(
    (c) => c === edgeThresholdColor
  ).length;

  // Her dikilitaşın hedef yönünü 3 katmanlı kuralları sırayla işleterek hesapla
  const obelisks: ObeliskSpec[] = [];

  for (let i = 0; i < GAME_CONFIG.CHAPTER_2.OBELISK_COUNT; i++) {
    const animal = obeliskAnimals[i];
    const color = obeliskColors[i];

    // Adım A: Temel hayvan yönü
    let target = animalBaseDir[animal];

    // Adım B: Hemen bitişiğinde (sol veya sağ komşuda) tetikleyici renkte dikilitaş var mı?
    const leftColor = i > 0 ? obeliskColors[i - 1] : null;
    const rightColor =
      i < GAME_CONFIG.CHAPTER_2.OBELISK_COUNT - 1 ? obeliskColors[i + 1] : null;
    const neighborRule = triggerNeighborColorByAnimal[animal];
    if (
      leftColor === neighborRule.neighborColor ||
      rightColor === neighborRule.neighborColor
    ) {
      target = rotateDirection(target, neighborRule.shiftSteps);
    }

    // Adım C: Dikilitaşın kendi taş rengi kuralı
    if (color === specialSelfColor) {
      target = rotateDirection(target, selfColorShift);
    }

    // Adım D: Sıralama / Konum Kuralı (1. veya 4. uç dikilitaşlar)
    const isEdgeObelisk =
      i === 0 || i === GAME_CONFIG.CHAPTER_2.OBELISK_COUNT - 1;
    if (isEdgeObelisk && countOfEdgeThresholdColor >= 2) {
      target = rotateDirection(target, edgeShift);
    }

    // Başlangıç yönü hedeften farklı olsun ki doğrudan onaylanamasın
    const wrongDirs = directionsPool.filter((d) => d !== target);
    const initialDirection = rng.pick(wrongDirs);

    obelisks.push({
      index: i,
      positionLabel: POSITION_LABELS[i],
      animal,
      color,
      initialDirection,
      targetDirection: target,
    });
  }

  const orderedAnimals: ObeliskAnimal[] = ['FALCON', 'JACKAL', 'IBIS', 'LION'];

  const papyrusRules: PapyrusRule[] = [
    {
      id: 'ch2-intro',
      badge: 'OKUMA SIRASI',
      title: 'Gölge Hizalama Yöntemi',
      body: 'Kaşiften soldan sağa 4 dikilitaşın üzerindeki hayvan kabartmasını ve taş rengini öğren. Her dikilitaş için önce kendi hayvan kuralını uygula, ardından sırasıyla Kendi Rengi ve Uç Konum yasalarını ekle.',
      emphasis: '0° Kuzey • 90° Doğu • 180° Güney • 270° Batı (Saat yönü: Kuzey → Doğu → Güney → Batı)',
    },
    ...orderedAnimals.map((animal, idx) => {
      const base = animalBaseDir[animal];
      const nRule = triggerNeighborColorByAnimal[animal];
      return {
        id: `ch2-animal-${animal}`,
        badge: `KABARTMA ${idx + 1}`,
        title: `${ANIMAL_SHORT_TR[animal]} Dikilitaşı`,
        body: `${ANIMAL_SHORT_TR[animal]} kabartması temel olarak ${DIRECTION_INFO[base].short} (${DIRECTION_INFO[base].degrees}°) yönüne bakmalıdır; ancak hemen sağında veya solunda ${COLOR_LABELS_TR[nRule.neighborColor]} bir dikilitaş varsa ${describeRotation(nRule.shiftSteps)}.`,
        colors: [nRule.neighborColor],
      };
    }),
    {
      id: 'ch2-self-color',
      badge: 'TAŞ YASASI',
      title: `${COLOR_LABELS_TR[specialSelfColor]} Gövde Kayması`,
      body: `Kabartma ve komşu kuralı uygulandıktan sonra: Dikilitaşın kendi gövdesi ${COLOR_LABELS_TR[specialSelfColor]} rengindeyse bulduğun yönden itibaren ${describeRotation(selfColorShift)}.`,
      colors: [specialSelfColor],
    },
    {
      id: 'ch2-edge-order',
      badge: 'KONUM YASASI',
      title: '1. ve 4. Uç Dikilitaş Mührü',
      body: `Son olarak: Odadaki 4 dikilitaş arasında toplamda en az 2 adet ${COLOR_LABELS_TR[edgeThresholdColor]} dikilitaş bulunuyorsa, yalnızca uçlardaki (1. Sol Baş ve 4. Sağ Baş) dikilitaşlar ek olarak ${describeRotation(edgeShift)}.`,
      colors: [edgeThresholdColor],
    },
  ];

  return {
    chapterNumber: 2,
    obelisks,
    papyrusTitle: 'II. Bölüm — Gölge ve Dikilitaşlar Papirüsü',
    papyrusSubtitle: `Ra Tapınağı Güneş Kaydı #${(seed % 900) + 100} • Deneme ${attemptIndex + 1}`,
    papyrusRules,
  };
}


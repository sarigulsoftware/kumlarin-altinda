import { GAME_CONFIG, SYMBOL_SHORT_TR } from '../../config/gameConfig';
import type {
  Chapter3Data,
  PapyrusRule,
  ScaleSymbolEntry,
  WeightSymbol,
} from '../../types/puzzles';
import { combineSeed, SeededRandom } from '../prng';

interface WeightScheme {
   ladder: [number, number, number, number, number, number];
}

const WEIGHT_SCHEMES: readonly WeightScheme[] = [
  { ladder: [1, 2, 3, 4, 5, 7] },
  { ladder: [1, 2, 3, 5, 6, 8] },
  { ladder: [1, 2, 4, 5, 7, 9] },
  { ladder: [1, 3, 4, 5, 7, 10] },
];

/**
 * Her ağır taşın değerini daha hafif taşların toplamı olarak ifade eden hiyeroglif denklemi üretir.
 * Böylece papirüste rakamlı ağırlık yerine tamamen sembol denklikleri yer alır.
 */
function buildEquivalenceEquation(
  targetSym: WeightSymbol,
  targetWeight: number,
  lighterSymbols: WeightSymbol[],
  weights: Record<WeightSymbol, number>,
  featherSym: WeightSymbol
): { text: string; involved: WeightSymbol[] } {
  // Önce iki hafif sembolün toplamı (örn. 1 SCARAB = 1 PYRAMID + 1 ANKH) olarak yazılabiliyor mu bak
  for (let i = lighterSymbols.length - 1; i >= 0; i--) {
    for (let j = i; j >= 0; j--) {
      const sA = lighterSymbols[i];
      const sB = lighterSymbols[j];
      if (sA === featherSym && sB === featherSym) continue;
      if (weights[sA] + weights[sB] === targetWeight) {
        if (sA === sB) {
          return {
            text: `1 ${SYMBOL_SHORT_TR[targetSym]} = 2 ${SYMBOL_SHORT_TR[sA]}`,
            involved: [targetSym, sA],
          };
        }
        return {
          text: `1 ${SYMBOL_SHORT_TR[targetSym]} = 1 ${SYMBOL_SHORT_TR[sA]} + 1 ${SYMBOL_SHORT_TR[sB]}`,
          involved: [targetSym, sA, sB],
        };
      }
    }
  }

  // Bir hafif sembol + birkaç Maat Tüyü
  for (let i = lighterSymbols.length - 1; i >= 0; i--) {
    const sA = lighterSymbols[i];
    if (sA === featherSym) continue;
    const rem = targetWeight - weights[sA];
    if (rem >= 1 && rem <= 3) {
      return {
        text: `1 ${SYMBOL_SHORT_TR[targetSym]} = 1 ${SYMBOL_SHORT_TR[sA]} + ${rem} ${SYMBOL_SHORT_TR[featherSym]}`,
        involved: [targetSym, sA, featherSym],
      };
    }
  }

  // Doğrudan Maat Tüyü katı (örn. 1 PYRAMID = 3 FEATHER)
  return {
    text: `1 ${SYMBOL_SHORT_TR[targetSym]} = ${targetWeight} ${SYMBOL_SHORT_TR[featherSym]}`,
    involved: [targetSym, featherSym],
  };
}

function groupSymbols(items: WeightSymbol[]): ScaleSymbolEntry[] {
  const counts = new Map<WeightSymbol, number>();
  for (const sym of items) {
    counts.set(sym, (counts.get(sym) ?? 0) + 1);
  }
  return Array.from(counts.entries()).map(([symbol, count]) => ({
    symbol,
    count,
  }));
}

export function generateChapter3Scale(
  roomSeed: number,
  attemptIndex: number
): Chapter3Data {
  const seed = combineSeed(roomSeed, 3, attemptIndex);
  const rng = new SeededRandom(seed);

  const scheme = rng.pick(WEIGHT_SCHEMES);
  const nonFeatherPool: WeightSymbol[] = [
    'ANKH',
    'HORUS_EYE',
    'SCARAB',
    'COBRA',
    'PYRAMID',
  ];
  const shuffledOthers = rng.shuffle(nonFeatherPool);

  // FEATHER her zaman en temel birim (1), diğer 5 sembol merdivenin artan basamaklarına atanır
  const orderedByWeight: WeightSymbol[] = ['FEATHER', ...shuffledOthers];
  const symbolWeights = {} as Record<WeightSymbol, number>;
  orderedByWeight.forEach((sym, idx) => {
    symbolWeights[sym] = scheme.ladder[idx];
  });

  // Sağ kefede istenen tam taş sayısı (3 veya 4) ve sol kefede FARKLI taş sayısı (2 veya 3) seçilir
  // Böylece Kaşif sol kefedeki taşları birebir kopyalayarak hile yapamaz!
  const requiredRightCount = rng.pick([3, 4]);
  const leftStoneCount = requiredRightCount === 3 ? 2 : rng.pick([2, 3]);

  // Olası tüm kombinasyonları üret ve ortak ağırlığa sahip bir (sol kefe, sağ kefe) çifti bul
  function allMultisets(count: number, pool: WeightSymbol[]): WeightSymbol[][] {
    const results: WeightSymbol[][] = [];
    function backtrack(startIdx: number, current: WeightSymbol[]): void {
      if (current.length === count) {
        results.push([...current]);
        return;
      }
      for (let i = startIdx; i < pool.length; i++) {
        current.push(pool[i]);
        backtrack(i, current);
        current.pop();
      }
    }
    backtrack(0, []);
    return results;
  }

  const allSymbols = [...GAME_CONFIG.CHAPTER_3.WEIGHT_SYMBOLS];
  const rightCombos = rng.shuffle(allMultisets(requiredRightCount, allSymbols));
  const leftCombos = rng.shuffle(
    allMultisets(leftStoneCount, orderedByWeight.slice(1)) // Sol kefede orta/ağır taşlar tercih edilir
  );

  let chosenLeft: WeightSymbol[] | null = null;
  let chosenRight: WeightSymbol[] | null = null;
  let targetWeight = 0;

  for (const lCombo of leftCombos) {
    const lSum = lCombo.reduce((acc, s) => acc + symbolWeights[s], 0);
    const matchingRight = rightCombos.find(
      (rCombo) => rCombo.reduce((acc, s) => acc + symbolWeights[s], 0) === lSum
    );
    if (matchingRight) {
      chosenLeft = lCombo;
      chosenRight = matchingRight;
      targetWeight = lSum;
      break;
    }
  }

  if (!chosenLeft || !chosenRight) {
    // Güvenli yedek (her zaman eşleşir)
    chosenRight = [orderedByWeight[1], orderedByWeight[2], 'FEATHER'];
    targetWeight = chosenRight.reduce((acc, s) => acc + symbolWeights[s], 0);
    chosenLeft = [orderedByWeight[3], orderedByWeight[1]];
    const diff =
      targetWeight - chosenLeft.reduce((acc, s) => acc + symbolWeights[s], 0);
    if (diff > 0) {
      for (let k = 0; k < diff; k++) chosenLeft.push('FEATHER');
    }
  }

  // Rehber papirüsü için hiyeroglif denklik tablosu üret
  const equivalenceRules: PapyrusRule[] = [];

  for (let idx = 1; idx < orderedByWeight.length; idx++) {
    const sym = orderedByWeight[idx];
    const w = symbolWeights[sym];
    const lighter = orderedByWeight.slice(0, idx);

    // İlk iki sembol doğrudan Maat Tüyü cinsinden yazılsın ki temel birim hemen çözülsün
    const eq =
      idx <= 2
        ? {
            text: `1 ${SYMBOL_SHORT_TR[sym]} = ${w} ${SYMBOL_SHORT_TR['FEATHER']}`,
            involved: [sym, 'FEATHER' as WeightSymbol],
          }
        : buildEquivalenceEquation(sym, w, lighter, symbolWeights, 'FEATHER');

    equivalenceRules.push({
      id: `ch3-eq-${sym}`,
      badge: `DENKLİK ${idx}`,
      title: `${SYMBOL_SHORT_TR[sym]} Ağırlık Mührü`,
      body: eq.text,
      symbols: eq.involved,
    });
  }

  // Denklik kartlarının sırasını hafifçe karıştır ama ilk temel tüy denkliklerini üstte tut
  const baseEquations = equivalenceRules.slice(0, 2);
  const derivedEquations = rng.shuffle(equivalenceRules.slice(2));

  const papyrusRules: PapyrusRule[] = [
    {
      id: 'ch3-constraint',
      badge: 'KRİTİK KISIT',
      title: `Sağ Kefe Taş Sayısı Yasası: TAM ${requiredRightCount} TAŞ`,
      body: `Anubis'in terazisini dengelemek için sağ kefeye TAM OLARAK ${requiredRightCount} adet ağırlık taşı yerleştirilmelidir. Toplam ağırlık eşit olsa bile sağ kefedeki taş adedi ${requiredRightCount} değilse terazi mührü kırılır ve devrilir!`,
      emphasis: `Zorunlu Taş Sayısı: ${requiredRightCount} Adet (Aynı taştan birden fazla kullanılabilir)`,
    },
    {
      id: 'ch3-guide-tip',
      badge: 'YÖNTEM',
      title: 'Maat Tüyü Birim Hesabı',
      body: 'Kaşiften sol kefede kilitli duran sembolleri öğren. Aşağıdaki hiyeroglif denkliklerini kullanarak sol kefenin toplam "Maat Tüyü" karşılığını hesapla ve bu toplama tam istenen taş adediyle ulaşacak kombinasyonu Kaşife söyle.',
      symbols: ['FEATHER'],
    },
    ...baseEquations,
    ...derivedEquations,
  ];

  return {
    chapterNumber: 3,
    leftPan: groupSymbols(chosenLeft),
    leftTotalWeight: targetWeight,
    symbolWeights,
    availableWeights: rng.shuffle(allSymbols),
    requiredRightCount,
    sampleSolution: chosenRight,
    papyrusTitle: "III. Bölüm — Anubis'in Terazisi Papirüsü",
    papyrusSubtitle: `Ölüler Kitabı Tartı Kaydı #${(seed % 900) + 100} • Deneme ${attemptIndex + 1}`,
    papyrusRules,
  };
}


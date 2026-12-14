import { GAME_CONFIG, SYMBOL_SHORT_TR } from '../../config/gameConfig';
import type {
  Chapter10Data,
  PapyrusRule,
  SarcophagusAltarSpec,
  WeightSymbol,
} from '../../types/puzzles';
import { combineSeed, SeededRandom } from '../prng';

function buildAltarSpec(
  rng: SeededRandom,
  ownerLabel: string,
  pool: readonly WeightSymbol[]
): SarcophagusAltarSpec {
  const targetSymbols = rng.shuffle(pool).slice(0, 3);
  const initialSymbols = targetSymbols.map((t) => {
    const others = pool.filter((s) => s !== t);
    return rng.pick(others);
  });

  const cluesForPartner: PapyrusRule[] = targetSymbols.map((sym, idx) => ({
    id: `ch10-clue-${ownerLabel}-${idx}`,
    badge: `${ownerLabel} ${idx + 1}. KADRAN`,
    title: `${ownerLabel} — ${idx + 1}. Mühür Yuvası`,
    body: `Eşinin ekranındaki ${ownerLabel} ${idx + 1}. kilit kadranını "${SYMBOL_SHORT_TR[sym]}" sembolüne çevirmesini söyle.`,
    symbols: [sym],
  }));

  return {
    targetSymbols,
    initialSymbols,
    cluesForPartner,
  };
}

export function generateChapter10Sarcophagus(
  roomSeed: number,
  attemptIndex: number
): Chapter10Data {
  const seed = combineSeed(roomSeed, 10, attemptIndex);
  const rng = new SeededRandom(seed);
  const pool = [...GAME_CONFIG.CHAPTER_3.WEIGHT_SYMBOLS];

  const playerAAltar = buildAltarSpec(rng, 'OYUNCU A (SOL SUNAK)', pool);
  const playerBAltar = buildAltarSpec(rng, 'OYUNCU B (SAĞ SUNAK)', pool);

  return {
    chapterNumber: 10,
    playerAAltar,
    playerBAltar,
    availableSymbols: pool,
    papyrusTitle: 'X. Bölüm — Altın Lahit ve Çıkış Kapısı',
    papyrusSubtitle: `Son Firavun Kilidi #${(seed % 900) + 100} • Deneme ${attemptIndex + 1}`,
    papyrusRules: [
      ...playerAAltar.cluesForPartner,
      ...playerBAltar.cluesForPartner,
    ],
  };
}


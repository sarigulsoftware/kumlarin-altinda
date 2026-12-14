import {
  COLOR_LABELS_TR,
  GAME_CONFIG,
  SYMBOL_SHORT_TR,
} from '../../config/gameConfig';
import type {
  Chapter1Data,
  Chapter1Tile,
  GridCoord,
  PapyrusRule,
  StoneColor,
  TileSymbol,
} from '../../types/puzzles';
import { combineSeed, SeededRandom } from '../prng';

interface SymbolTransitionRule {
  triggerSymbol: TileSymbol;
  primaryColor: StoneColor;
  fallbackColor: StoneColor;
  fallbackSymbol: TileSymbol;
}

function coordKey(c: GridCoord): string {
  return `${c.row},${c.col}`;
}

function getOrthogonalNeighbors(
  coord: GridCoord,
  rows: number,
  cols: number
): GridCoord[] {
  const deltas = [
    { row: -1, col: 0 },
    { row: 1, col: 0 },
    { row: 0, col: -1 },
    { row: 0, col: 1 },
  ];
  const result: GridCoord[] = [];
  for (const d of deltas) {
    const nr = coord.row + d.row;
    const nc = coord.col + d.col;
    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
      result.push({ row: nr, col: nc });
    }
  }
  return result;
}

/**
 * Satır 7'den (row=6) başlayıp Satır 1'e (row=0) kendi yoluna komşuluk kısayolu yapmadan ulaşan
 * kesintisiz güvenli bir rota üretir.
 */
function generateSafePath(rng: SeededRandom, rows: number, cols: number): GridCoord[] {
  const path: GridCoord[] = [];
  let currentCol = rng.nextInt(0, cols - 1);

  for (let r = rows - 1; r >= 0; r--) {
    path.push({ row: r, col: currentCol });

    if (r === 0) {
      break;
    }

    // Bu satırda yatay kayma miktarı (0..2 adım)
    const possibleTargets: number[] = [];
    for (let c = 0; c < cols; c++) {
      if (Math.abs(c - currentCol) <= 2) {
        possibleTargets.push(c);
      }
    }
    // Çoğunlukla yatay hareket de olsun ki rota düz çizgi olmasın
    const nonSame = possibleTargets.filter((c) => c !== currentCol);
    const targetCol =
      nonSame.length > 0 && rng.chance(0.75)
        ? rng.pick(nonSame)
        : currentCol;

    const dir = targetCol > currentCol ? 1 : -1;
    while (currentCol !== targetCol) {
      currentCol += dir;
      path.push({ row: r, col: currentCol });
    }
  }

  return path;
}

function createRuleSet(rng: SeededRandom): Map<TileSymbol, SymbolTransitionRule> {
  const symbols = [...GAME_CONFIG.CHAPTER_1.SYMBOLS];
  const colors = [...GAME_CONFIG.CHAPTER_1.COLORS];
  const map = new Map<TileSymbol, SymbolTransitionRule>();

  for (const sym of symbols) {
    const shuffledColors = rng.shuffle(colors);
    const primaryColor = shuffledColors[0];
    const fallbackColor = shuffledColors[1];
    const fallbackSymbol = rng.pick(symbols);
    map.set(sym, {
      triggerSymbol: sym,
      primaryColor,
      fallbackColor,
      fallbackSymbol,
    });
  }

  return map;
}

/**
 * Üretilen ızgaranın ve kural setinin her adımda tekil (belirsizliğe yer bırakmayan)
 * bir sonraki karoyu işaret ettiğini doğrular.
 */
function verifyUniqueSolvability(
  grid: Chapter1Tile[][],
  safePath: GridCoord[],
  rules: Map<TileSymbol, SymbolTransitionRule>,
  rows: number,
  cols: number
): { valid: boolean; usedFallbackCount: number } {
  // 1. En alt satırda (Satır 7 / row = rows - 1) başlangıç taşının (renk + sembol) tekil olmalı
  const start = safePath[0];
  const startTile = grid[start.row][start.col];
  let bottomRowMatches = 0;
  for (let c = 0; c < cols; c++) {
    const t = grid[rows - 1][c];
    if (t.color === startTile.color && t.symbol === startTile.symbol) {
      bottomRowMatches++;
    }
  }
  if (bottomRowMatches !== 1) {
    return { valid: false, usedFallbackCount: 0 };
  }

  let usedFallbackCount = 0;

  // 2. Her adımda önceki karo hariç tüm ortogonal komşular içinde kural tam olarak 1 karoyu seçmeli
  for (let i = 0; i < safePath.length - 1; i++) {
    const curr = safePath[i];
    const next = safePath[i + 1];
    const prev = i > 0 ? safePath[i - 1] : null;
    const currTile = grid[curr.row][curr.col];
    const rule = rules.get(currTile.symbol);
    if (!rule) {
      return { valid: false, usedFallbackCount: 0 };
    }

    const candidates = getOrthogonalNeighbors(curr, rows, cols).filter(
      (n) => !prev || n.row !== prev.row || n.col !== prev.col
    );

    const primaryMatches = candidates.filter(
      (n) => grid[n.row][n.col].color === rule.primaryColor
    );

    if (primaryMatches.length > 0) {
      if (
        primaryMatches.length !== 1 ||
        primaryMatches[0].row !== next.row ||
        primaryMatches[0].col !== next.col
      ) {
        return { valid: false, usedFallbackCount: 0 };
      }
    } else {
      const fallbackMatches = candidates.filter((n) => {
        const t = grid[n.row][n.col];
        return (
          t.color === rule.fallbackColor && t.symbol === rule.fallbackSymbol
        );
      });
      if (
        fallbackMatches.length !== 1 ||
        fallbackMatches[0].row !== next.row ||
        fallbackMatches[0].col !== next.col
      ) {
        return { valid: false, usedFallbackCount: 0 };
      }
      usedFallbackCount++;
    }
  }

  return { valid: true, usedFallbackCount };
}

function tryBuildChapter1Attempt(rng: SeededRandom): {
  grid: Chapter1Tile[][];
  safePath: GridCoord[];
  rules: Map<TileSymbol, SymbolTransitionRule>;
  usedFallbackCount: number;
} | null {
  const rows = GAME_CONFIG.CHAPTER_1.ROWS;
  const cols = GAME_CONFIG.CHAPTER_1.COLS;
  const symbols = GAME_CONFIG.CHAPTER_1.SYMBOLS;
  const colors = GAME_CONFIG.CHAPTER_1.COLORS;

  const safePath = generateSafePath(rng, rows, cols);
  const rules = createRuleSet(rng);

  // Rota üzerindeki her adım için sembol ve renk atamasını geriye izleme (backtracking) ile bul
  const pathLen = safePath.length;
  const assigned: Array<{ symbol: TileSymbol; color: StoneColor } | null> =
    new Array(pathLen).fill(null);

  const pathIndexByKey = new Map<string, number>();
  safePath.forEach((coord, idx) => pathIndexByKey.set(coordKey(coord), idx));

  const allPairs: Array<{ symbol: TileSymbol; color: StoneColor }> = [];
  for (const symbol of symbols) {
    for (const color of colors) {
      allPairs.push({ symbol, color });
    }
  }

  // Adım bazında kısmi komşuluk tutarlılık kontrolü (atanmış rota düğümleri arasında çakışma olmasın)
  function isPrefixConsistent(upToIdx: number): boolean {
    for (let i = 0; i < upToIdx; i++) {
      const curr = safePath[i];
      const next = safePath[i + 1];
      const prev = i > 0 ? safePath[i - 1] : null;
      const currData = assigned[i];
      const nextData = assigned[i + 1];
      if (!currData || !nextData) continue;

      const rule = rules.get(currData.symbol)!;
      const nextIsPrimary = nextData.color === rule.primaryColor;
      const nextIsFallback =
        nextData.color === rule.fallbackColor &&
        nextData.symbol === rule.fallbackSymbol;

      if (!nextIsPrimary && !nextIsFallback) {
        return false;
      }

      // Halihazırda atanmış diğer rota komşuları (örn. kıvrımlarda çapraz komşu olan rota taşları) kuralı bozmamalı
      const candidates = getOrthogonalNeighbors(curr, rows, cols).filter(
        (n) => !prev || n.row !== prev.row || n.col !== prev.col
      );

      for (const cand of candidates) {
        if (cand.row === next.row && cand.col === next.col) continue;
        const pIdx = pathIndexByKey.get(coordKey(cand));
        if (pIdx !== undefined && pIdx <= upToIdx && assigned[pIdx]) {
          const other = assigned[pIdx]!;
          if (other.color === rule.primaryColor) {
            return false;
          }
          if (
            !nextIsPrimary &&
            other.color === rule.fallbackColor &&
            other.symbol === rule.fallbackSymbol
          ) {
            return false;
          }
        }
      }
    }
    return true;
  }

  function assignPathNode(idx: number): boolean {
    if (idx === pathLen) {
      return true;
    }

    let candidatePairs = rng.shuffle(allPairs);

    if (idx > 0) {
      const prevAssigned = assigned[idx - 1]!;
      const rule = rules.get(prevAssigned.symbol)!;
      // Hem birincil hem ikincil ("eğer yoksa") dalların oyunda aktif kullanılmasını teşvik et
      const preferFallback = rng.chance(0.42);
      candidatePairs = candidatePairs.filter(
        (p) =>
          p.color === rule.primaryColor ||
          (p.color === rule.fallbackColor && p.symbol === rule.fallbackSymbol)
      );
      candidatePairs.sort((a, b) => {
        const aIsFallback =
          a.color === rule.fallbackColor && a.symbol === rule.fallbackSymbol;
        const bIsFallback =
          b.color === rule.fallbackColor && b.symbol === rule.fallbackSymbol;
        if (aIsFallback === bIsFallback) return 0;
        return preferFallback ? (aIsFallback ? -1 : 1) : aIsFallback ? 1 : -1;
      });
    }

    for (const pair of candidatePairs) {
      assigned[idx] = pair;
      if (isPrefixConsistent(idx)) {
        if (assignPathNode(idx + 1)) {
          return true;
        }
      }
      assigned[idx] = null;
    }
    return false;
  }

  if (!assignPathNode(0)) {
    return null;
  }

  // Izgarayı oluştur ve önce rota karolarını yerleştir
  const grid: Array<Array<Chapter1Tile | null>> = Array.from(
    { length: rows },
    () => new Array<Chapter1Tile | null>(cols).fill(null)
  );

  const startCoord = safePath[0];
  const exitCoord = safePath[safePath.length - 1];

  safePath.forEach((coord, idx) => {
    const data = assigned[idx]!;
    grid[coord.row][coord.col] = {
      row: coord.row,
      col: coord.col,
      symbol: data.symbol,
      color: data.color,
      isStart: coord.row === startCoord.row && coord.col === startCoord.col,
      isExit: coord.row === exitCoord.row && coord.col === exitCoord.col,
    };
  });

  // Rota dışı (tuzak) karoları, komşu oldukları rota adımlarında belirsizlik yaratmayacak şekilde doldur
  const startData = assigned[0]!;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== null) continue;

      const validTrapPairs = rng.shuffle(allPairs).filter((pair) => {
        // Satır 7'deki diğer karolar başlangıç taşıyla aynı (renk + sembol) olamaz
        if (
          r === rows - 1 &&
          pair.color === startData.color &&
          pair.symbol === startData.symbol
        ) {
          return false;
        }

        // Bu tuzak karosu herhangi bir rota karosunun (son karo hariç) komşusuysa onun kuralını tetiklememeli
        for (let i = 0; i < safePath.length - 1; i++) {
          const pCoord = safePath[i];
          const prev = i > 0 ? safePath[i - 1] : null;
          if (prev && prev.row === r && prev.col === c) continue;

          const dist = Math.abs(pCoord.row - r) + Math.abs(pCoord.col - c);
          if (dist === 1) {
            const pTile = assigned[i]!;
            const nextTile = assigned[i + 1]!;
            const rule = rules.get(pTile.symbol)!;

            // Birincil rengi asla taşıyamaz (aksi halde ya birincil çakışır ya da ikincil dalı gölgeler)
            if (pair.color === rule.primaryColor) {
              return false;
            }

            // Eğer o adımda ikincil dal kullanılıyorsa ikincil (renk + sembol) çiftini de taşıyamaz
            const stepUsesPrimary = nextTile.color === rule.primaryColor;
            if (
              !stepUsesPrimary &&
              pair.color === rule.fallbackColor &&
              pair.symbol === rule.fallbackSymbol
            ) {
              return false;
            }
          }
        }
        return true;
      });

      if (validTrapPairs.length === 0) {
        return null;
      }

      const chosen = validTrapPairs[0];
      grid[r][c] = {
        row: r,
        col: c,
        symbol: chosen.symbol,
        color: chosen.color,
        isStart: false,
        isExit: false,
      };
    }
  }

  const finalGrid = grid as Chapter1Tile[][];
  const check = verifyUniqueSolvability(finalGrid, safePath, rules, rows, cols);
  if (!check.valid) {
    return null;
  }

  return {
    grid: finalGrid,
    safePath,
    rules,
    usedFallbackCount: check.usedFallbackCount,
  };
}

export function generateChapter1Floor(
  roomSeed: number,
  attemptIndex: number
): Chapter1Data {
  const baseSeed = combineSeed(roomSeed, 1, attemptIndex);
  const rows = GAME_CONFIG.CHAPTER_1.ROWS;
  const cols = GAME_CONFIG.CHAPTER_1.COLS;

  let chosenResult: ReturnType<typeof tryBuildChapter1Attempt> = null;

  for (let salt = 0; salt < 80; salt++) {
    const rng = new SeededRandom((baseSeed + salt * 7919) >>> 0);
    const candidate = tryBuildChapter1Attempt(rng);
    if (candidate) {
      chosenResult = candidate;
      // En az 2 kez "eğer yoksa" ikincil dalını kullanan zengin bulmacayı tercih et
      if (candidate.usedFallbackCount >= 2) {
        break;
      }
    }
  }

  if (!chosenResult) {
    throw new Error('Bölüm 1 çözülebilir zemin üretilemedi.');
  }

  const { grid, safePath, rules } = chosenResult;
  const startCoord = safePath[0];
  const exitCoord = safePath[safePath.length - 1];
  const startTile = grid[startCoord.row][startCoord.col];

  const papyrusRules: PapyrusRule[] = [
    {
      id: 'ch1-start',
      badge: 'BAŞLANGIÇ MÜHRÜ',
      title: 'Giriş Taşı ve Hareket Yasası',
      body: `Kaşif en alt sıradaki (7. Satır) "${COLOR_LABELS_TR[startTile.color]} ${SYMBOL_SHORT_TR[startTile.symbol]}" taşının üzerinde durmaktadır. Sadece yatay veya dikey komşu taşlara basılabilir; çapraz adım atılamaz ve az önce gelinen taşa geri bakılmaz.`,
      symbols: [startTile.symbol],
      colors: [startTile.color],
      emphasis: 'Satır 1 (en üst sıra) üzerindeki doğru mühürlü taşa ulaştığında kapı açılır.',
    },
  ];

  const displayOrder: TileSymbol[] = [
    'ANKH',
    'HORUS_EYE',
    'SCARAB',
    'COBRA',
    'PYRAMID',
  ];

  displayOrder.forEach((sym, index) => {
    const rule = rules.get(sym)!;
    papyrusRules.push({
      id: `ch1-rule-${sym}`,
      badge: `YASA ${index + 1}`,
      title: `Üzerinde Durduğun Taş: ${SYMBOL_SHORT_TR[sym]}`,
      body: `Bulunduğun taş ${SYMBOL_SHORT_TR[sym]} ise bir sonraki adımın komşulardaki ${COLOR_LABELS_TR[rule.primaryColor]} renkli taşa olmalıdır; eğer ileri komşularında ${COLOR_LABELS_TR[rule.primaryColor]} taş yoksa ${COLOR_LABELS_TR[rule.fallbackColor]} ${SYMBOL_SHORT_TR[rule.fallbackSymbol]} taşına bas.`,
      symbols: [sym, rule.fallbackSymbol],
      colors: [rule.primaryColor, rule.fallbackColor],
    });
  });

  return {
    chapterNumber: 1,
    rows,
    cols,
    grid,
    startCoord,
    exitCoord,
    safePath,
    papyrusTitle: 'I. Bölüm — Lanetli Zemin Papirüsü',
    papyrusSubtitle: `Tapınak Kaydı #${(baseSeed % 900) + 100} • Deneme ${attemptIndex + 1}`,
    papyrusRules,
  };
}


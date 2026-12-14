import {
  COLOR_LABELS_TR,
  GAME_CONFIG,
  SYMBOL_SHORT_TR,
} from '../../config/gameConfig';
import type {
  Chapter5Data,
  GridCoord,
  MirrorCellSpec,
  MirrorOrientation,
  PapyrusRule,
  StoneColor,
  TileSymbol,
} from '../../types/puzzles';
import { combineSeed, SeededRandom } from '../prng';

export interface RayTraceResult {
  path: GridCoord[];
  reachedTarget: boolean;
  hitCells: MirrorCellSpec[];
  usedMirrorCount: number;
}

type RayDir = 'RIGHT' | 'LEFT' | 'UP' | 'DOWN';

export function traceMirrorRay(
  data: Pick<Chapter5Data, 'gridSize' | 'sourceRow' | 'targetCol' | 'grid'>,
  mirrors: Record<string, MirrorOrientation>
): RayTraceResult {
  const { gridSize, sourceRow, targetCol, grid } = data;
  let r = sourceRow;
  let c = 0;
  let dir: RayDir = 'RIGHT';

  const path: GridCoord[] = [];
  const hitCells: MirrorCellSpec[] = [];
  const visitedStates = new Set<string>();
  let reachedTarget = false;

  for (let step = 0; step < gridSize * gridSize * 4; step++) {
    if (r < 0 || r >= gridSize || c < 0 || c >= gridSize) {
      // Üst kenardan (r === -1) ve hedef sütundan çıktıysa sunağa ulaşmıştır!
      if (r === -1 && c === targetCol && dir === 'UP') {
        reachedTarget = true;
      }
      break;
    }

    const stateKey = `${r},${c},${dir}`;
    if (visitedStates.has(stateKey)) {
      break;
    }
    visitedStates.add(stateKey);

    path.push({ row: r, col: c });
    hitCells.push(grid[r][c]);

    const key = `${r},${c}`;
    const mirror = mirrors[key] ?? 'NONE';
    if (mirror === 'SLASH') {
      // '/' aynası: RIGHT->UP, DOWN->LEFT, LEFT->DOWN, UP->RIGHT
      if (dir === 'RIGHT') dir = 'UP';
      else if (dir === 'DOWN') dir = 'LEFT';
      else if (dir === 'LEFT') dir = 'DOWN';
      else dir = 'RIGHT';
    } else if (mirror === 'BACKSLASH') {
      // '\' aynası: RIGHT->DOWN, UP->LEFT, LEFT->UP, DOWN->RIGHT
      if (dir === 'RIGHT') dir = 'DOWN';
      else if (dir === 'UP') dir = 'LEFT';
      else if (dir === 'LEFT') dir = 'UP';
      else dir = 'RIGHT';
    }

    if (dir === 'RIGHT') c++;
    else if (dir === 'LEFT') c--;
    else if (dir === 'UP') r--;
    else r++;
  }

  const usedMirrorCount = Object.values(mirrors).filter((m) => m !== 'NONE').length;
  return { path, reachedTarget, hitCells, usedMirrorCount };
}

export function generateChapter5Mirrors(
  roomSeed: number,
  attemptIndex: number
): Chapter5Data {
  const seed = combineSeed(roomSeed, 5, attemptIndex);
  const rng = new SeededRandom(seed);
  const size = GAME_CONFIG.CHAPTER_5.GRID_SIZE; // 4x4

  const sourceRow = rng.nextInt(1, size - 1); // 1..3
  const targetCol = rng.nextInt(1, size - 1); // 1..3

  // Tek veya 3 aynalı garantili çözüm yolu kur:
  // En basit ve şık 3-aynalı veya 1-aynalı rota:
  // 1-aynalı: (sourceRow, targetCol) üzerine '/' koy -> RIGHT -> UP ile (0, targetCol) -> sunak!
  // Ama 3-aynalı rota çok daha zengin: (sourceRow, pivotCol) -> yukarı veya aşağı -> (turnRow, targetCol) -> yukarı!
  const useThreeMirrors = rng.chance(0.75);
  const sampleMirrors: Record<string, MirrorOrientation> = {};

  let pivotCol = targetCol;
  let turnRow = sourceRow;

  if (useThreeMirrors) {
    const otherCols = [0, 1, 2, 3].filter((c) => c !== targetCol && c > 0);
    pivotCol = rng.pick(otherCols);
    const otherRows = [0, 1, 2, 3].filter((r) => r !== sourceRow);
    turnRow = rng.pick(otherRows);

    if (turnRow < sourceRow) {
      // sourceRow'da yukarı dön ('/'), turnRow'da hedef sütuna dön (pivotCol < targetCol ise '/', yoksa '\'), targetCol'da yukarı dön
      sampleMirrors[`${sourceRow},${pivotCol}`] = 'SLASH';
      sampleMirrors[`${turnRow},${pivotCol}`] =
        pivotCol < targetCol ? 'SLASH' : 'BACKSLASH';
      sampleMirrors[`${turnRow},${targetCol}`] =
        pivotCol < targetCol ? 'SLASH' : 'BACKSLASH';
    } else {
      // sourceRow'da aşağı dön ('\')
      sampleMirrors[`${sourceRow},${pivotCol}`] = 'BACKSLASH';
      sampleMirrors[`${turnRow},${pivotCol}`] =
        pivotCol < targetCol ? 'BACKSLASH' : 'SLASH';
      // Üçüncü ayna daima hedef sütunda yukarı (UP) kırmalı:
      sampleMirrors[`${turnRow},${targetCol}`] =
        pivotCol < targetCol ? 'SLASH' : 'BACKSLASH';
    }
  } else {
    sampleMirrors[`${sourceRow},${targetCol}`] = 'SLASH';
  }

  const symbols = GAME_CONFIG.CHAPTER_1.SYMBOLS;
  const colors = GAME_CONFIG.CHAPTER_1.COLORS;

  const forbiddenColor: StoneColor = rng.pick(colors);
  const safeColors = colors.filter((c) => c !== forbiddenColor);
  const requiredSymbol: TileSymbol = rng.pick(symbols);

  // Önce geçici boş grid ile ışının uğradığı hücreleri bul
  const tempGrid: MirrorCellSpec[][] = Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => ({
      row: r,
      col: c,
      symbol: rng.pick(symbols),
      color: rng.pick(colors),
      isMirrorSlot: true,
    }))
  );

  const trace = traceMirrorRay(
    { gridSize: size, sourceRow, targetCol, grid: tempGrid },
    sampleMirrors
  );

  const onPathSet = new Set(trace.path.map((p) => `${p.row},${p.col}`));
  // Işın yolu üzerindeki hücreler yasaklı renkte olamaz!
  for (const coord of trace.path) {
    tempGrid[coord.row][coord.col].color = rng.pick(safeColors);
  }
  // Işın yolu üzerinde en az bir hücreye requiredSymbol yerleştir (giriş hücresi hariç)
  const midCoord = trace.path[Math.min(trace.path.length - 1, 1)];
  tempGrid[midCoord.row][midCoord.col].symbol = requiredSymbol;

  // Yol dışındaki bazı hücrelere yasaklı renk ve tuzak sembolleri koy ki alternatif kısa yollar yasaklansın
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!onPathSet.has(`${r},${c}`) && rng.chance(0.5)) {
        tempGrid[r][c].color = forbiddenColor;
      }
    }
  }

  const exactMirrorCount = Object.keys(sampleMirrors).length;

  const papyrusRules: PapyrusRule[] = [
    {
      id: 'ch5-forbidden',
      badge: 'YASAKLI TAŞ RENGİ',
      title: `${COLOR_LABELS_TR[forbiddenColor]} Karolar Işını Bozar!`,
      body: `Ay ışığı huzmesi hiçbir ${COLOR_LABELS_TR[forbiddenColor]} karodan geçmemelidir. Işın bu renkteki bir taşa dokunursa sunak mührü yanar.`,
      colors: [forbiddenColor],
    },
    {
      id: 'ch5-required',
      badge: 'KUTSAL DURAK',
      title: `${SYMBOL_SHORT_TR[requiredSymbol]} Taşından Geçiş Zorunlu`,
      body: `Işın sunağa ulaşmadan önce mutlaka üzerinde ${SYMBOL_SHORT_TR[requiredSymbol]} sembolü bulunan bir karodan geçmelidir.`,
      symbols: [requiredSymbol],
    },
    {
      id: 'ch5-count',
      badge: 'AYNA KISITI',
      title: `Tam ${exactMirrorCount} Bronz Ayna Kullanılmalı`,
      body: `Izgarada tam olarak ${exactMirrorCount} adet ayna ("/" veya "\\") aktif bırakılmalıdır. Fazla veya eksik ayna ile mühür onaylanamaz.`,
      emphasis: `Hedef: Üst Kenardaki ${targetCol + 1}. Sütun Altın Sunağı`,
    },
  ];

  return {
    chapterNumber: 5,
    gridSize: size,
    sourceRow,
    targetCol,
    grid: tempGrid,
    requiredSymbol,
    forbiddenColor,
    exactMirrorCount,
    sampleMirrors,
    papyrusTitle: "V. Bölüm — Thoth'un Ayna Labirenti Papirüsü",
    papyrusSubtitle: `Ay Işığı Kırılma Kaydı #${(seed % 900) + 100} • Deneme ${attemptIndex + 1}`,
    papyrusRules,
  };
}

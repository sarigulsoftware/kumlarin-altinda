import React from 'react';
import { COLOR_LABELS_TR, SYMBOL_SHORT_TR } from '../../config/gameConfig';
import { traceMirrorRay } from '../../core/generators/chapter5Mirrors';
import type { Chapter5PuzzleState } from '../../types/game';
import type { Chapter5Data } from '../../types/puzzles';
import { SymbolIcon } from '../icons/EgyptianIcons';

interface Chapter5ExplorerProps {
  data: Chapter5Data;
  puzzleState: Chapter5PuzzleState;
  onToggleMirror: (row: number, col: number) => void;
  onSubmit: () => void;
}

export const Chapter5Explorer: React.FC<Chapter5ExplorerProps> = ({
  data,
  puzzleState,
  onToggleMirror,
  onSubmit,
}) => {
  const trace = traceMirrorRay(data, puzzleState.mirrors);
  const pathSet = new Set(trace.path.map((p) => `${p.row},${p.col}`));

  return (
    <section className="explorer-screen ch5-screen" aria-label="Bölüm 5 Thoth'un Ayna Labirenti">
      <div className="explorer-status-card">
        <div>
          <span className="status-eyebrow">AKTİF BRONZ AYNA</span>
          <strong style={{ color: 'var(--gold-soft)', fontSize: '0.92rem' }}>
            {trace.usedMirrorCount} Ayna Yerleştirildi
          </strong>
        </div>
        <span className="coord-badge">
          {trace.reachedTarget ? '☀ Işın Sunağa Ulaştı!' : 'Işın Yönlendiriliyor'}
        </span>
      </div>

      <div className="temple-exit-arch">
        <span>▲ HEDEF SUNAK: {data.targetCol + 1}. SÜTUN ▲</span>
      </div>

      <div
        className="mirror-grid"
        style={{ gridTemplateColumns: `repeat(${data.gridSize}, minmax(0, 1fr))` }}
      >
        {data.grid.map((rowCells, rIdx) =>
          rowCells.map((cell, cIdx) => {
            const key = `${rIdx},${cIdx}`;
            const mirror = puzzleState.mirrors[key] ?? 'NONE';
            const isLit = pathSet.has(key);
            const isEntry = rIdx === data.sourceRow && cIdx === 0;
            const iconColor = cell.color === 'LAPIS_BLUE' ? '#F6E7C1' : '#1F1409';

            return (
              <button
                key={key}
                type="button"
                onClick={() => onToggleMirror(rIdx, cIdx)}
                className={[
                  'floor-tile',
                  'mirror-cell',
                  `tile-color-${cell.color.toLowerCase()}`,
                  isLit ? 'mirror-cell-lit' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                aria-label={`Satır ${rIdx + 1} Sütun ${cIdx + 1}: ${COLOR_LABELS_TR[cell.color]} ${SYMBOL_SHORT_TR[cell.symbol]}`}
              >
                {isEntry && <span className="ray-entry-arrow">☀→</span>}
                <SymbolIcon symbol={cell.symbol} size={22} color={iconColor} />
                {mirror !== 'NONE' && (
                  <span className="mirror-slash-badge">
                    {mirror === 'SLASH' ? '／' : '＼'}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>

      <div className="temple-start-threshold">
        <span>Giriş: {data.sourceRow + 1}. Satır Sol Kenar • Dokun: ／ → ＼ → Boş</span>
      </div>

      <div className="explorer-action-footer">
        <button type="button" className="primary-gold-btn" onClick={onSubmit}>
          ☀ Işını Odakla ve Onayla
        </button>
      </div>
    </section>
  );
};


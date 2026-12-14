import React from 'react';
import { COLOR_LABELS_TR, SYMBOL_SHORT_TR } from '../../config/gameConfig';
import type { Chapter1PuzzleState } from '../../types/game';
import type { Chapter1Data, GridCoord } from '../../types/puzzles';
import { SymbolIcon } from '../icons/EgyptianIcons';

interface Chapter1ExplorerProps {
  data: Chapter1Data;
  puzzleState: Chapter1PuzzleState;
  onMoveStep: (target: GridCoord) => void;
}

export const Chapter1Explorer: React.FC<Chapter1ExplorerProps> = ({
  data,
  puzzleState,
  onMoveStep,
}) => {
  const { currentPos, visitedPath } = puzzleState;
  const currentTile = data.grid[currentPos.row][currentPos.col];

  const isVisited = (r: number, c: number) =>
    visitedPath.some((p) => p.row === r && p.col === c);

  const isAdjacent = (r: number, c: number) =>
    Math.abs(r - currentPos.row) + Math.abs(c - currentPos.col) === 1;

  // Satır numarası gösterimi: Üst satır = Satır 1, Alt satır = Satır 7
  const humanRow = currentPos.row + 1;
  const humanCol = currentPos.col + 1;

  return (
    <section className="explorer-screen ch1-screen" aria-label="Bölüm 1 Lanetli Zemin">
      <div className="explorer-status-card">
        <div className="status-card-left">
          <span className="status-eyebrow">ÜZERİNDE DURDUĞUN TAŞ</span>
          <div className="status-current-stone">
            <span className={`color-pill pill-${currentTile.color.toLowerCase()}`}>
              {COLOR_LABELS_TR[currentTile.color]}
            </span>
            <span className="stone-sym-inline">
              <SymbolIcon symbol={currentTile.symbol} size={20} />
              <strong>{SYMBOL_SHORT_TR[currentTile.symbol]}</strong>
            </span>
          </div>
        </div>
        <div className="status-card-right">
          <span className="coord-badge">
            Satır {humanRow} • Sütun {humanCol}
          </span>
          <span className="step-count-sub">Adım: {visitedPath.length}</span>
        </div>
      </div>

      <div className="temple-exit-arch">
        <span>▲ TAPINAK ÇIKIŞ SINIRI (1. SATIR) ▲</span>
      </div>

      <div
        className="floor-grid"
        style={{
          gridTemplateColumns: `repeat(${data.cols}, minmax(0, 1fr))`,
        }}
      >
        {data.grid.map((rowTiles, rIdx) =>
          rowTiles.map((tile, cIdx) => {
            const isCurrent =
              currentPos.row === rIdx && currentPos.col === cIdx;
            const reachable = isAdjacent(rIdx, cIdx);
            const visited = isVisited(rIdx, cIdx);
            const iconColor =
              tile.color === 'LAPIS_BLUE' ? '#F6E7C1' : '#1F1409';

            return (
              <button
                key={`${rIdx}-${cIdx}`}
                type="button"
                disabled={!reachable}
                onClick={() => reachable && onMoveStep({ row: rIdx, col: cIdx })}
                className={[
                  'floor-tile',
                  `tile-color-${tile.color.toLowerCase()}`,
                  isCurrent ? 'tile-current' : '',
                  reachable ? 'tile-reachable' : '',
                  visited && !isCurrent ? 'tile-visited' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                aria-label={`Satır ${rIdx + 1} Sütun ${cIdx + 1}: ${COLOR_LABELS_TR[tile.color]} ${SYMBOL_SHORT_TR[tile.symbol]}`}
              >
                <span className="tile-row-tag">
                  {cIdx === 0 ? `S${rIdx + 1}` : ''}
                </span>
                <SymbolIcon symbol={tile.symbol} size={26} color={iconColor} />
                {isCurrent && <span className="explorer-pawn-ring" />}
                {visited && !isCurrent && <span className="visited-footprint" />}
              </button>
            );
          })
        )}
      </div>

      <div className="temple-start-threshold">
        <span>▼ GİRİŞ EŞİĞİ (7. SATIR) — PARLAYAN KOMŞU TAŞA DOKUN ▼</span>
      </div>
    </section>
  );
};


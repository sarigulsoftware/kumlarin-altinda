import React from 'react';
import { COLOR_LABELS_TR, SYMBOL_SHORT_TR } from '../../config/gameConfig';
import type { Chapter4PuzzleState } from '../../types/game';
import type { Chapter4Data } from '../../types/puzzles';
import { SymbolIcon } from '../icons/EgyptianIcons';

interface Chapter4ExplorerProps {
  data: Chapter4Data;
  puzzleState: Chapter4PuzzleState;
  onSetValveLevel: (valveIndex: number, level: number) => void;
  onSubmit: () => void;
}

const LEVEL_LABELS = ['KAPALI (0)', 'YARIM (1)', 'TAM (2)'] as const;

export const Chapter4Explorer: React.FC<Chapter4ExplorerProps> = ({
  data,
  puzzleState,
  onSetValveLevel,
  onSubmit,
}) => {
  const totalFlow = puzzleState.levels.reduce((sum, lvl) => sum + lvl, 0);

  return (
    <section className="explorer-screen ch4-screen" aria-label="Bölüm 4 Kum Saati Odaları">
      <div className="explorer-status-card">
        <div>
          <span className="status-eyebrow">TOPLAM KUM/SU DEBİSİ</span>
          <strong style={{ color: 'var(--gold-soft)', fontSize: '0.95rem' }}>
            {totalFlow} Birim
          </strong>
        </div>
        <span className="coord-badge">4 Hidrolik Vana</span>
      </div>

      <div className="valve-list">
        {data.valves.map((valve, idx) => {
          const currentLevel = puzzleState.levels[idx] ?? valve.initialLevel;
          return (
            <div
              key={valve.index}
              className={`valve-card obelisk-stone-${valve.color.toLowerCase()}`}
            >
              <div className="valve-card-top">
                <div className="valve-identity">
                  <SymbolIcon symbol={valve.symbol} size={22} color="#F6E7C1" />
                  <div>
                    <div className="valve-title">{valve.label}</div>
                    <div className="valve-sub">
                      {COLOR_LABELS_TR[valve.color]} • {SYMBOL_SHORT_TR[valve.symbol]}
                    </div>
                  </div>
                </div>
                <span className={`color-pill pill-${valve.color.toLowerCase()}`}>
                  {COLOR_LABELS_TR[valve.color]}
                </span>
              </div>

              <div className="valve-segment-row">
                {[0, 1, 2].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    className={`valve-seg-btn ${currentLevel === lvl ? 'active' : ''}`}
                    onClick={() => onSetValveLevel(idx, lvl)}
                  >
                    {LEVEL_LABELS[lvl]}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="explorer-action-footer">
        <button type="button" className="primary-gold-btn" onClick={onSubmit}>
          ⏳ Kanalları Mühürle
        </button>
      </div>
    </section>
  );
};


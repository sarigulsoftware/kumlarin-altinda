import React from 'react';
import {
  COLOR_LABELS_TR,
  GAME_CONFIG,
  SYMBOL_SHORT_TR,
} from '../../config/gameConfig';
import type { Chapter7PuzzleState } from '../../types/game';
import type { Chapter7Data } from '../../types/puzzles';
import { SymbolIcon } from '../icons/EgyptianIcons';

interface Chapter7ExplorerProps {
  data: Chapter7Data;
  puzzleState: Chapter7PuzzleState;
  onAdjustGate: (gateIndex: number, delta: -1 | 1) => void;
  onSubmit: () => void;
}

export const Chapter7Explorer: React.FC<Chapter7ExplorerProps> = ({
  data,
  puzzleState,
  onAdjustGate,
  onSubmit,
}) => {
  const maxLvl = GAME_CONFIG.CHAPTER_7.MAX_LEVEL;

  return (
    <section className="explorer-screen ch7-screen" aria-label="Bölüm 7 Nil Taşkın Kapakları">
      <div className="explorer-status-card">
        <div>
          <span className="status-eyebrow">NİLOMETRE SU BENTLERİ</span>
          <strong style={{ color: 'var(--gold-soft)', fontSize: '0.88rem' }}>
            Her Bendi 0–4 Seviyesine Ayarla
          </strong>
        </div>
      </div>

      <div className="flood-gates-grid">
        {data.gates.map((gate, idx) => {
          const level = puzzleState.levels[idx] ?? gate.initialLevel;
          return (
            <div
              key={gate.index}
              className={`flood-gate-card obelisk-stone-${gate.color.toLowerCase()}`}
            >
              <div className="gate-top-info">
                <SymbolIcon symbol={gate.symbol} size={20} color="#F6E7C1" />
                <span className="gate-sym-name">{SYMBOL_SHORT_TR[gate.symbol]}</span>
                <span className={`color-pill pill-${gate.color.toLowerCase()}`}>
                  {COLOR_LABELS_TR[gate.color]}
                </span>
              </div>

              <div className="gate-meter-bar">
                {Array.from({ length: maxLvl }, (_, barIdx) => {
                  const active = maxLvl - barIdx <= level;
                  return (
                    <div
                      key={barIdx}
                      className={`gate-meter-seg ${active ? 'filled' : ''}`}
                    />
                  );
                })}
              </div>

              <div className="gate-controls-row">
                <button
                  type="button"
                  className="rot-step-btn"
                  disabled={level <= 0}
                  onClick={() => onAdjustGate(idx, -1)}
                >
                  −
                </button>
                <span className="gate-level-num">{level}</span>
                <button
                  type="button"
                  className="rot-step-btn"
                  disabled={level >= maxLvl}
                  onClick={() => onAdjustGate(idx, 1)}
                >
                  +
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="explorer-action-footer">
        <button type="button" className="primary-gold-btn" onClick={onSubmit}>
          🌊 Bentleri Kilitle
        </button>
      </div>
    </section>
  );
};


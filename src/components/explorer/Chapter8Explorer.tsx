import React from 'react';
import { SYMBOL_SHORT_TR } from '../../config/gameConfig';
import type { Chapter8PuzzleState } from '../../types/game';
import type { Chapter8Data } from '../../types/puzzles';
import { SymbolIcon } from '../icons/EgyptianIcons';

interface Chapter8ExplorerProps {
  data: Chapter8Data;
  puzzleState: Chapter8PuzzleState;
  onRotateRing: (ringIndex: number, delta: -1 | 1) => void;
  onSubmit: () => void;
}

export const Chapter8Explorer: React.FC<Chapter8ExplorerProps> = ({
  data,
  puzzleState,
  onRotateRing,
  onSubmit,
}) => {
  return (
    <section className="explorer-screen ch8-screen" aria-label="Bölüm 8 Yıldız Haritası Kubbesi">
      <div className="explorer-status-card">
        <div>
          <span className="status-eyebrow">GÖK KUBBE HALKALARI</span>
          <strong style={{ color: 'var(--gold-soft)', fontSize: '0.88rem' }}>
            Her Halkada ▲ Nişangahına Doğru Yıldızı Getir
          </strong>
        </div>
      </div>

      <div className="star-rings-list">
        {data.rings.map((ring, idx) => {
          const rot = puzzleState.rotations[idx] ?? ring.initialRotation;
          const total = ring.slots.length;
          const prevSym = ring.slots[(rot - 1 + total) % total];
          const currSym = ring.slots[rot];
          const nextSym = ring.slots[(rot + 1) % total];

          return (
            <div key={ring.index} className="star-ring-card">
              <div className="star-ring-title">{ring.name}</div>

              <div className="star-dial-row">
                <button
                  type="button"
                  className="rot-step-btn"
                  onClick={() => onRotateRing(idx, -1)}
                  aria-label={`${ring.name} sola döndür`}
                >
                  ◀
                </button>

                <div className="star-slots-strip">
                  <div className="star-slot-side">
                    <SymbolIcon symbol={prevSym} size={18} color="#9c8669" />
                  </div>
                  <div className="star-slot-center">
                    <span className="star-pointer-top">▲</span>
                    <SymbolIcon symbol={currSym} size={28} color="#FFE875" />
                    <span className="star-center-name">
                      {SYMBOL_SHORT_TR[currSym]}
                    </span>
                  </div>
                  <div className="star-slot-side">
                    <SymbolIcon symbol={nextSym} size={18} color="#9c8669" />
                  </div>
                </div>

                <button
                  type="button"
                  className="rot-step-btn"
                  onClick={() => onRotateRing(idx, 1)}
                  aria-label={`${ring.name} sağa döndür`}
                >
                  ▶
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="explorer-action-footer">
        <button type="button" className="primary-gold-btn" onClick={onSubmit}>
          ✦ Takımyıldızı Kilitle
        </button>
      </div>
    </section>
  );
};


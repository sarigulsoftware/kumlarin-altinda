import React from 'react';
import {
  ANIMAL_SHORT_TR,
  COLOR_LABELS_TR,
  DIRECTION_INFO,
} from '../../config/gameConfig';
import type { Chapter2PuzzleState } from '../../types/game';
import type { Chapter2Data } from '../../types/puzzles';
import { AnimalReliefIcon } from '../icons/EgyptianIcons';

interface Chapter2ExplorerProps {
  data: Chapter2Data;
  puzzleState: Chapter2PuzzleState;
  onRotateObelisk: (index: number, clockwise: boolean) => void;
  onSubmitSeal: () => void;
}

export const Chapter2Explorer: React.FC<Chapter2ExplorerProps> = ({
  data,
  puzzleState,
  onRotateObelisk,
  onSubmitSeal,
}) => {
  return (
    <section className="explorer-screen ch2-screen" aria-label="Bölüm 2 Gölge ve Dikilitaşlar">
      {/* Soldan sağa 1-2-3-4 komşuluk dizilim şeridi */}
      <div className="obelisk-order-strip" aria-label="Soldan Sağa Dikilitaş Dizilimi">
        {data.obelisks.map((ob, idx) => (
          <React.Fragment key={ob.index}>
            <div className={`order-mini-pill mini-${ob.color.toLowerCase()}`}>
              <span className="mini-idx">{idx + 1}.</span>
              <span>{ANIMAL_SHORT_TR[ob.animal]}</span>
            </div>
            {idx < data.obelisks.length - 1 && (
              <span className="order-link-arrow">↔</span>
            )}
          </React.Fragment>
        ))}
      </div>

      <div className="obelisk-grid">
        {data.obelisks.map((ob, idx) => {
          const currentDir =
            puzzleState.directions[idx] ?? ob.initialDirection;
          const dirMeta = DIRECTION_INFO[currentDir];
          const reliefColor =
            ob.color === 'LAPIS_BLUE' ? '#F8E8C0' : '#241608';

          return (
            <div
              key={ob.index}
              className={`obelisk-card obelisk-stone-${ob.color.toLowerCase()}`}
            >
              <div className="obelisk-card-header">
                <span className="obelisk-pos-label">{ob.positionLabel}</span>
                <span className="obelisk-color-tag">
                  {COLOR_LABELS_TR[ob.color]}
                </span>
              </div>

              <button
                type="button"
                className="obelisk-pedestal-btn"
                onClick={() => onRotateObelisk(idx, true)}
                title="Saat yönünde 90° döndürmek için dokun"
              >
                <div className="compass-ring">
                  <span className="compass-mark mark-n">K</span>
                  <span className="compass-mark mark-e">D</span>
                  <span className="compass-mark mark-s">G</span>
                  <span className="compass-mark mark-w">B</span>

                  <div
                    className="compass-pointer-needle"
                    style={{
                      transform: `rotate(${dirMeta.degrees}deg)`,
                    }}
                  >
                    <span className="needle-tip">▲</span>
                  </div>

                  <div className="obelisk-relief-core">
                    <AnimalReliefIcon
                      animal={ob.animal}
                      size={34}
                      color={reliefColor}
                    />
                  </div>
                </div>
              </button>

              <div className="obelisk-animal-name">
                {ANIMAL_SHORT_TR[ob.animal]} Kabartması
              </div>

              <div className="obelisk-rotate-controls">
                <button
                  type="button"
                  className="rot-step-btn"
                  onClick={() => onRotateObelisk(idx, false)}
                  aria-label={`${ob.positionLabel} saat yönü tersine çevir`}
                >
                  ↺
                </button>
                <div className="obelisk-dir-readout">{dirMeta.label}</div>
                <button
                  type="button"
                  className="rot-step-btn"
                  onClick={() => onRotateObelisk(idx, true)}
                  aria-label={`${ob.positionLabel} saat yönünde çevir`}
                >
                  ↻
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="explorer-action-footer">
        <button
          type="button"
          className="primary-gold-btn seal-submit-btn"
          onClick={onSubmitSeal}
        >
          ☀ Mührü Onayla
        </button>
      </div>
    </section>
  );
};


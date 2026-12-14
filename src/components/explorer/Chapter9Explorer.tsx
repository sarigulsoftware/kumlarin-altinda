import React from 'react';
import { soundEffects } from '../../audio/soundEffects';
import { COLOR_LABELS_TR, SYMBOL_SHORT_TR } from '../../config/gameConfig';
import type { Chapter9PuzzleState } from '../../types/game';
import type { Chapter9Data } from '../../types/puzzles';
import { SymbolIcon } from '../icons/EgyptianIcons';

interface Chapter9ExplorerProps {
  data: Chapter9Data;
  puzzleState: Chapter9PuzzleState;
  onSetPipePitch: (pipeIndex: number, pitch: number) => void;
  onSubmit: () => void;
}

const PITCH_LABELS = ['1 (Pes)', '2', '3', '4 (Tiz)'] as const;

export const Chapter9Explorer: React.FC<Chapter9ExplorerProps> = ({
  data,
  puzzleState,
  onSetPipePitch,
  onSubmit,
}) => {
  const handleListenAll = () => {
    soundEffects.unlockAudio();
    data.pipes.forEach((pipe, idx) => {
      const p = puzzleState.pitches[idx] ?? pipe.initialPitch;
      soundEffects.playOrganPipeNote(p, idx * 0.28);
    });
  };

  return (
    <section className="explorer-screen ch9-screen" aria-label="Bölüm 9 Firavunun Sesi">
      <div className="explorer-status-card">
        <div>
          <span className="status-eyebrow">TAŞ ORG BORULARI</span>
          <strong style={{ color: 'var(--gold-soft)', fontSize: '0.88rem' }}>
            Rüzgar Perdelerini Akort Et (1–4)
          </strong>
        </div>
        <button
          type="button"
          className="secondary-lapis-btn"
          style={{ minHeight: '34px', padding: '4px 10px', fontSize: '0.75rem' }}
          onClick={handleListenAll}
        >
          🔊 Dinle
        </button>
      </div>

      <div className="valve-list">
        {data.pipes.map((pipe, idx) => {
          const pitch = puzzleState.pitches[idx] ?? pipe.initialPitch;
          return (
            <div
              key={pipe.index}
              className={`valve-card obelisk-stone-${pipe.color.toLowerCase()}`}
            >
              <div className="valve-card-top">
                <div className="valve-identity">
                  <SymbolIcon symbol={pipe.symbol} size={22} color="#F6E7C1" />
                  <div>
                    <div className="valve-title">{pipe.label}</div>
                    <div className="valve-sub">
                      {COLOR_LABELS_TR[pipe.color]} • {SYMBOL_SHORT_TR[pipe.symbol]}
                    </div>
                  </div>
                </div>
                <span className={`color-pill pill-${pipe.color.toLowerCase()}`}>
                  {COLOR_LABELS_TR[pipe.color]}
                </span>
              </div>

              <div className="pipe-pitch-row">
                {[0, 1, 2, 3].map((pIdx) => (
                  <button
                    key={pIdx}
                    type="button"
                    className={`valve-seg-btn ${pitch === pIdx ? 'active' : ''}`}
                    onClick={() => {
                      soundEffects.unlockAudio();
                      soundEffects.playOrganPipeNote(pIdx);
                      onSetPipePitch(idx, pIdx);
                    }}
                  >
                    {PITCH_LABELS[pIdx]}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="explorer-action-footer">
        <button type="button" className="primary-gold-btn" onClick={onSubmit}>
          🎵 Akordu Onayla
        </button>
      </div>
    </section>
  );
};


import React from 'react';
import {
  ANIMAL_SHORT_TR,
  COLOR_LABELS_TR,
  SYMBOL_SHORT_TR,
} from '../../config/gameConfig';
import type { Chapter6PuzzleState } from '../../types/game';
import type { Chapter6Data } from '../../types/puzzles';
import { AnimalReliefIcon, SymbolIcon } from '../icons/EgyptianIcons';

interface Chapter6ExplorerProps {
  data: Chapter6Data;
  puzzleState: Chapter6PuzzleState;
  onCycleLid: (jarIndex: number) => void;
  onSubmit: () => void;
}

export const Chapter6Explorer: React.FC<Chapter6ExplorerProps> = ({
  data,
  puzzleState,
  onCycleLid,
  onSubmit,
}) => {
  return (
    <section className="explorer-screen ch6-screen" aria-label="Bölüm 6 Kanopik Küpler">
      <div className="explorer-status-card">
        <div>
          <span className="status-eyebrow">KANOPİK MÜHÜR ODASI</span>
          <strong style={{ color: 'var(--gold-soft)', fontSize: '0.88rem' }}>
            Kapakları Değiştirmek İçin Küplere Dokun
          </strong>
        </div>
      </div>

      <div className="obelisk-grid">
        {data.jars.map((jar, idx) => {
          const currentLid = puzzleState.lids[idx] ?? jar.initialLid;
          return (
            <button
              key={jar.index}
              type="button"
              className={`obelisk-card canopic-jar-btn obelisk-stone-${jar.color.toLowerCase()}`}
              onClick={() => onCycleLid(idx)}
            >
              <div className="obelisk-card-header">
                <span className="obelisk-pos-label">{jar.label}</span>
                <span className={`color-pill pill-${jar.color.toLowerCase()}`}>
                  {COLOR_LABELS_TR[jar.color]}
                </span>
              </div>

              <div className="canopic-lid-box">
                <AnimalReliefIcon animal={currentLid} size={36} color="#FFE875" />
                <span className="canopic-lid-name">
                  Başlık: {ANIMAL_SHORT_TR[currentLid]}
                </span>
              </div>

              <div className="canopic-inscription-row">
                <SymbolIcon symbol={jar.inscriptionSymbol} size={20} color="#F5EAD6" />
                <span>Yazıt: {SYMBOL_SHORT_TR[jar.inscriptionSymbol]}</span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="explorer-action-footer">
        <button type="button" className="primary-gold-btn" onClick={onSubmit}>
          🏺 Küpleri Mühürle
        </button>
      </div>
    </section>
  );
};


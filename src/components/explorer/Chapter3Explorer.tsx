import React from 'react';
import { GAME_CONFIG, SYMBOL_SHORT_TR } from '../../config/gameConfig';
import type { Chapter3PuzzleState } from '../../types/game';
import type { Chapter3Data, WeightSymbol } from '../../types/puzzles';
import { SymbolIcon } from '../icons/EgyptianIcons';

interface Chapter3ExplorerProps {
  data: Chapter3Data;
  puzzleState: Chapter3PuzzleState;
  onAddWeight: (symbol: WeightSymbol) => void;
  onRemoveWeight: (panIndex: number) => void;
  onClearRightPan: () => void;
  onWeighScale: () => void;
}

export const Chapter3Explorer: React.FC<Chapter3ExplorerProps> = ({
  data,
  puzzleState,
  onAddWeight,
  onRemoveWeight,
  onClearRightPan,
  onWeighScale,
}) => {
  const { rightPan } = puzzleState;
  const maxItems = GAME_CONFIG.CHAPTER_3.MAX_RIGHT_PAN_ITEMS;

  return (
    <section className="explorer-screen ch3-screen" aria-label="Bölüm 3 Anubis'in Terazisi">
      {/* Antik Çift Kefeli Terazi Görünümü */}
      <div className="anubis-scale-stage">
        <div className="scale-beam-header">
          <span className="scale-lock-badge">
            ⚖ ANUBİS KİLİDİ — TARTANA DEK SABİT
          </span>
        </div>

        <svg
          className="scale-beam-svg"
          viewBox="0 0 320 54"
          fill="none"
          aria-hidden="true"
        >
          {/* Merkez sütun ve dayanak */}
          <polygon points="160,8 168,26 152,26" fill="#F2B705" />
          <line
            x1="160"
            y1="26"
            x2="160"
            y2="54"
            stroke="#D4A359"
            strokeWidth="5"
          />
          {/* Yatay terazi kolu */}
          <line
            x1="44"
            y1="18"
            x2="276"
            y2="18"
            stroke="#F2B705"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx="160" cy="18" r="5.5" fill="#1E4D8C" stroke="#F2B705" strokeWidth="2" />
          {/* Sol ve Sağ Zincirler */}
          <line x1="48" y1="18" x2="26" y2="52" stroke="#D4A359" strokeWidth="1.8" />
          <line x1="48" y1="18" x2="70" y2="52" stroke="#D4A359" strokeWidth="1.8" />
          <line x1="272" y1="18" x2="250" y2="52" stroke="#D4A359" strokeWidth="1.8" />
          <line x1="272" y1="18" x2="294" y2="52" stroke="#D4A359" strokeWidth="1.8" />
        </svg>

        <div className="scale-pans-row">
          {/* SOL KEFE: KİLİTLİ */}
          <div className="scale-pan-box pan-locked">
            <div className="pan-header">
              <span>🔒 SOL KEFE (SABİT)</span>
            </div>
            <div className="pan-items-wrap">
              {data.leftPan.map((entry) => (
                <div key={entry.symbol} className="locked-weight-chip">
                  <SymbolIcon symbol={entry.symbol} size={22} color="#F2B705" />
                  <span className="locked-weight-text">
                    {entry.count}x {SYMBOL_SHORT_TR[entry.symbol]}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* SAĞ KEFE: KAŞİFİN YERLEŞTİRDİĞİ TAŞLAR */}
          <div className="scale-pan-box pan-interactive">
            <div className="pan-header">
              <span>SAĞ KEFE ({rightPan.length} Taş)</span>
              {rightPan.length > 0 && (
                <button
                  type="button"
                  className="pan-clear-btn"
                  onClick={onClearRightPan}
                >
                  Boşalt
                </button>
              )}
            </div>

            <div className="pan-items-wrap">
              {rightPan.length === 0 ? (
                <span className="pan-empty-hint">
                  Alt tepsiden ağırlık taşı ekleyin
                </span>
              ) : (
                rightPan.map((sym, idx) => (
                  <button
                    key={`${sym}-${idx}`}
                    type="button"
                    className="placed-weight-token"
                    onClick={() => onRemoveWeight(idx)}
                    title={`${SYMBOL_SHORT_TR[sym]} taşını kefeden çıkar`}
                  >
                    <SymbolIcon symbol={sym} size={20} color="#120E0A" />
                    <span>{SYMBOL_SHORT_TR[sym]}</span>
                    <span className="remove-x">✕</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Alt Ağırlık Tepsisi: Üzerinde rakam bulunmayan 6 farklı taş */}
      <div className="weights-tray-panel">
        <div className="tray-header">
          <span>AĞIRLIK TAŞI TEPSİSİ (SAĞ KEFEYE EKLEMEK İÇİN DOKUN)</span>
        </div>
        <div className="weights-tray-grid">
          {data.availableWeights.map((sym) => (
            <button
              key={sym}
              type="button"
              disabled={rightPan.length >= maxItems}
              className="tray-stone-btn"
              onClick={() => onAddWeight(sym)}
            >
              <SymbolIcon symbol={sym} size={26} color="#F2B705" />
              <span className="tray-stone-label">{SYMBOL_SHORT_TR[sym]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="explorer-action-footer">
        <button
          type="button"
          className="primary-gold-btn seal-submit-btn"
          disabled={rightPan.length === 0}
          onClick={onWeighScale}
        >
          ⚖ Teraziyi Tart
        </button>
      </div>
    </section>
  );
};


import React from 'react';
import { SYMBOL_SHORT_TR } from '../../config/gameConfig';
import type { Chapter10PuzzleState, PlayerId } from '../../types/game';
import type { Chapter10Data } from '../../types/puzzles';
import { SymbolIcon } from '../icons/EgyptianIcons';

interface Chapter10DualProps {
  data: Chapter10Data;
  puzzleState: Chapter10PuzzleState;
  playerId: PlayerId;
  onCycleDial: (dialIndex: number) => void;
  onToggleLock: () => void;
}

export const Chapter10Dual: React.FC<Chapter10DualProps> = ({
  data,
  puzzleState,
  playerId,
  onCycleDial,
  onToggleLock,
}) => {
  const isPlayerA = playerId === 'PLAYER_A';
  const mySymbols = isPlayerA
    ? puzzleState.playerASymbols
    : puzzleState.playerBSymbols;
  const myLocked = puzzleState.locked[playerId];
  const partnerId: PlayerId = isPlayerA ? 'PLAYER_B' : 'PLAYER_A';
  const partnerLocked = puzzleState.locked[partnerId];

  // Her oyuncu kendi sunağını çözerken eşinin sunağını çözecek şifre kartlarını görür
  const cluesForPartner = isPlayerA
    ? data.playerBAltar.cluesForPartner
    : data.playerAAltar.cluesForPartner;

  return (
    <section className="explorer-screen ch10-screen" aria-label="Bölüm 10 Altın Lahit Çift Taraflı Mühür">
      {/* ÜST KISIM: KENDİ SUNAK KİLİDİN */}
      <div className="dual-altar-box">
        <div className="dual-altar-header">
          <span>
            {isPlayerA ? '🗝 SOL SUNAK (SENİN KİLİDİN)' : '🗝 SAĞ SUNAK (SENİN KİLİDİN)'}
          </span>
          <span className={partnerLocked ? 'ready-ok' : 'ready-wait'}>
            Eşin: {partnerLocked ? 'Kilitledi ✓' : 'Ayarlıyor...'}
          </span>
        </div>

        <div className="dual-dials-row">
          {mySymbols.map((sym, idx) => (
            <button
              key={idx}
              type="button"
              className={`dual-dial-btn ${myLocked ? 'dial-locked' : ''}`}
              onClick={() => onCycleDial(idx)}
            >
              <span className="dial-slot-num">{idx + 1}. Kadran</span>
              <SymbolIcon symbol={sym} size={30} color="#FFE875" />
              <span className="dial-sym-name">{SYMBOL_SHORT_TR[sym]}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          className={myLocked ? 'secondary-lapis-btn' : 'primary-gold-btn'}
          onClick={onToggleLock}
        >
          {myLocked ? '🔒 Kilitlendi (Değiştirmek İçin Dokun)' : '⚡ Tarafımı Kilitle'}
        </button>
      </div>

      {/* ALT KISIM: EŞİNİN KİLİDİNİ ÇÖZECEK PAPİRÜS YAZITI */}
      <div className="dual-papyrus-drawer">
        <div className="dual-papyrus-title">
          📜 {isPlayerA ? 'OYUNCU B (SAĞ SUNAK) ŞİFRELERİ' : 'OYUNCU A (SOL SUNAK) ŞİFRELERİ'}
        </div>
        <div className="dual-clues-list">
          {cluesForPartner.map((clue) => (
            <div key={clue.id} className="dual-clue-row">
              <span className="papyrus-badge">{clue.badge}</span>
              <div className="dual-clue-sym">
                {clue.symbols?.[0] && (
                  <SymbolIcon symbol={clue.symbols[0]} size={18} color="#2B1D0E" />
                )}
                <strong>
                  {clue.symbols?.[0] ? SYMBOL_SHORT_TR[clue.symbols[0]] : clue.body}
                </strong>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};


import React from 'react';
import type { PlayerId, PlayerRole } from '../../types/game';
import type { TransportConnectionStatus } from '../../types/network';
import { TorchFlameIcon } from '../icons/EgyptianIcons';

interface TorchHealthBarProps {
  remainingLives: number;
  maxLives: number;
  currentChapter: number;
  playerId: PlayerId;
  role: PlayerRole;
  roomCode: string;
  peerConnected: boolean;
  connectionStatus: TransportConnectionStatus;
  onExitToLobby?: () => void;
}

export const TorchHealthBar: React.FC<TorchHealthBarProps> = ({
  remainingLives,
  maxLives,
  currentChapter,
  playerId,
  role,
  roomCode,
  peerConnected,
  connectionStatus,
  onExitToLobby,
}) => {
  const torches = Array.from({ length: maxLives }, (_, idx) => idx < remainingLives);
  const roleLabel =
    role === 'EXPLORER'
      ? 'KAŞİF (SAHADA)'
      : role === 'GUIDE'
        ? 'REHBER (PAPİRÜS)'
        : 'ORTAK MÜHÜR';

  const playerBadge = playerId === 'PLAYER_A' ? 'OYUNCU A' : 'OYUNCU B';

  return (
    <header className="hud-topbar">
      <div className="hud-left">
        {onExitToLobby && (
          <button
            type="button"
            className="hud-exit-btn"
            onClick={onExitToLobby}
            title="Ana Lobiye Dön"
          >
            ✕
          </button>
        )}
        <div className="hud-chapter-pill">
          <span className="hud-chapter-num">BÖLÜM {currentChapter}</span>
          <span className="hud-room-code">ODA: {roomCode}</span>
        </div>
      </div>

      <div className="hud-torches" aria-label={`Kalan Ortak Can: ${remainingLives} / ${maxLives}`}>
        {torches.map((isLit, idx) => (
          <div
            key={idx}
            className={`torch-slot ${isLit ? 'torch-lit' : 'torch-out'}`}
          >
            <TorchFlameIcon lit={isLit} size={24} />
          </div>
        ))}
      </div>

      <div className="hud-right">
        <span className={`hud-role-tag role-${role.toLowerCase()}`}>
          {playerBadge} • {roleLabel}
        </span>
        <span
          className={`hud-conn-dot ${
            connectionStatus === 'RECONNECTING'
              ? 'conn-warn'
              : peerConnected
                ? 'conn-ok'
                : 'conn-wait'
          }`}
          title={
            connectionStatus === 'RECONNECTING'
              ? 'Yeniden bağlanıyor...'
              : peerConnected
                ? 'Eş oyuncu bağlı'
                : 'Eş oyuncu bekleniyor'
          }
        />
      </div>
    </header>
  );
};


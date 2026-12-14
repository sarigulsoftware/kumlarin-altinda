import React, { useEffect, useState } from 'react';
import type { WalkieStateSnapshot, WalkieTalkieManager } from '../../audio/walkieTalkie';
import type { PlayerId } from '../../types/game';
import { WalkieMicIcon } from '../icons/EgyptianIcons';

interface WalkieTalkieBarProps {
  manager: WalkieTalkieManager | null;
  playerId: PlayerId;
}

export const WalkieTalkieBar: React.FC<WalkieTalkieBarProps> = ({
  manager,
  playerId,
}) => {
  const [snapshot, setSnapshot] = useState<WalkieStateSnapshot>({
    micPermission: 'IDLE',
    rtcConnected: false,
    isTransmitting: false,
    peerSpeaking: false,
  });

  useEffect(() => {
    if (!manager) return;
    return manager.subscribe(setSnapshot);
  }, [manager]);

  const handlePressStart = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Bazı sentetik olaylarda pointerCapture desteklenmeyebilir
    }
    void manager?.startTransmitting();
  };

  const handlePressEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    manager?.stopTransmitting();
  };

  const peerLabel = playerId === 'PLAYER_A' ? 'Oyuncu B' : 'Oyuncu A';

  return (
    <footer className="walkie-bar">
      <div className="walkie-status-row">
        {snapshot.errorMessage ? (
          <span className="walkie-error-hint" title={snapshot.errorMessage}>
            ⚠ {snapshot.errorMessage}
          </span>
        ) : snapshot.peerSpeaking ? (
          <span className="walkie-incoming-badge">
            <span className="pulse-wave" />
            {peerLabel} Telsizden Konuşuyor...
          </span>
        ) : snapshot.isTransmitting ? (
          <span className="walkie-outgoing-badge">
            <span className="pulse-wave active" />
            Ses İletiliyor — Konuşun...
          </span>
        ) : (
          <span className="walkie-idle-hint">
            {snapshot.rtcConnected
              ? 'P2P Telsiz Hattı Açık'
              : 'Telsiz Kanalı Hazır (Basılı Tut)'}
          </span>
        )}
      </div>

      <button
        type="button"
        className={`walkie-ptt-btn ${
          snapshot.isTransmitting
            ? 'ptt-transmitting'
            : snapshot.peerSpeaking
              ? 'ptt-receiving'
              : ''
        }`}
        onPointerDown={handlePressStart}
        onPointerUp={handlePressEnd}
        onPointerCancel={handlePressEnd}
        onContextMenu={(e) => e.preventDefault()}
      >
        <WalkieMicIcon active={snapshot.isTransmitting} size={22} />
        <span className="ptt-btn-label">
          {snapshot.isTransmitting ? 'KONUŞULUYOR (BIRAK: KAPAT)' : 'BAS VE KONUŞ'}
        </span>
      </button>
    </footer>
  );
};


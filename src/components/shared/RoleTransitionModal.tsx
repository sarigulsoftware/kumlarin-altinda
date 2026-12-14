import React from 'react';
import {
  getChapterDefinition,
} from '../../core/generators/chapterRegistry';
import { GAME_CONFIG } from '../../config/gameConfig';
import type { PlayerId, RoomState } from '../../types/game';
import { SymbolIcon, TorchFlameIcon } from '../icons/EgyptianIcons';

interface RoleTransitionModalProps {
  state: RoomState;
  playerId: PlayerId;
  onReadyForChapter: () => void;
  onNextChapter: () => void;
  onRecoverFromTrap: () => void;
  onRestartGame: () => void;
  onReturnLobby: () => void;
}

export const RoleTransitionModal: React.FC<RoleTransitionModalProps> = ({
  state,
  playerId,
  onReadyForChapter,
  onNextChapter,
  onRecoverFromTrap,
  onRestartGame,
  onReturnLobby,
}) => {
  const chapterDef = getChapterDefinition(state.currentChapter);
  const myRole = state.roles[playerId];
  const partnerId: PlayerId = playerId === 'PLAYER_A' ? 'PLAYER_B' : 'PLAYER_A';
  const isReady = state.readyPlayers[playerId];
  const partnerReady = state.readyPlayers[partnerId];

  // 1. ROL DEĞİŞİMİ / BÖLÜM GİRİŞ EKRANI
  if (state.phase === 'ROLE_INTRO') {
    const isRoleSwapped = state.currentChapter > 1;
    return (
      <div className="modal-backdrop">
        <div className="modal-card modal-gold">
          <div className="modal-eyebrow">
            {isRoleSwapped
              ? `⚡ ROLLER YER DEĞİŞTİRDİ • BÖLÜM ${state.currentChapter}`
              : `🏺 MACERA BAŞLIYOR • BÖLÜM ${state.currentChapter}`}
          </div>
          <h2 className="modal-title">{chapterDef.title}</h2>
          <p className="modal-subtitle">{chapterDef.subtitle}</p>
          <p className="modal-lore">{chapterDef.loreIntro}</p>

          <div className="role-assignment-box">
            <div className="role-badge-label">BU BÖLÜMDEKİ GÖREVİN</div>
            <div className={`role-hero-pill role-hero-${myRole.toLowerCase()}`}>
              {myRole === 'EXPLORER'
                ? '🧭 KAŞİF — Tuzak Odasındasın'
                : myRole === 'GUIDE'
                  ? '📜 REHBER — Antik Papirüs Sende'
                  : '🤝 ÇİFT TARAFLI MÜHÜR — İkiniz de Sunağın Başındasınız'}
            </div>
            <p className="role-desc">
              {myRole === 'EXPLORER'
                ? 'Ekranındaki taşları, sembolleri ve renkleri telsizden Rehbere tarif et; onun talimatı olmadan hamle yapma!'
                : myRole === 'GUIDE'
                  ? 'Ekranındaki papirüs kurallarını dikkatle oku; Kaşiften sahadaki sembolleri öğrenip doğru adımı ona tarif et!'
                  : 'Hem kendi sunağındaki kadranları eşinden duyduğun şifrelere göre çevir hem de kendi ekranındaki yazıtları eşine oku!'}
            </p>
          </div>

          <div className="ready-status-strip">
            <span className={isReady ? 'ready-ok' : 'ready-wait'}>
              Sen ({playerId === 'PLAYER_A' ? 'Oyuncu A' : 'Oyuncu B'}):{' '}
              {isReady ? 'Hazır ✓' : 'Onay Bekleniyor'}
            </span>
            <span className={partnerReady ? 'ready-ok' : 'ready-wait'}>
              Eşin ({partnerId === 'PLAYER_A' ? 'Oyuncu A' : 'Oyuncu B'}):{' '}
              {partnerReady ? 'Hazır ✓' : 'Bekleniyor...'}
            </span>
          </div>

          <button
            type="button"
            className="primary-gold-btn"
            disabled={isReady}
            onClick={onReadyForChapter}
          >
            {isReady ? 'Eş Oyuncu Bekleniyor...' : 'Meşaleyi Yak ve Odaya Gir'}
          </button>
        </div>
      </div>
    );
  }

  // 2. TUZAK TETİKLENDİ (CAN KAYBI) EKRANI
  if (state.phase === 'TRAP_PENALTY') {
    return (
      <div className="modal-backdrop modal-danger-bg">
        <div className="modal-card modal-danger">
          <div className="modal-eyebrow">🔥 TUZAK TETİKLENDİ!</div>
          <h2 className="modal-title">1 Ortak Meşale Söndü</h2>
          <p className="modal-lore">
            {state.lastTrapReason ??
              'Yanlış mühür tetiklendi! Oda mekanizması sıfırlanıyor.'}
          </p>

          <div className="trap-torches-preview">
            {Array.from({ length: state.maxLives }, (_, i) => (
              <TorchFlameIcon
                key={i}
                lit={i < state.remainingLives}
                size={34}
              />
            ))}
          </div>
          <p className="trap-lives-note">
            Kalan Ortak Can: <strong>{state.remainingLives} / {state.maxLives}</strong> •
            Yeni Mühür Düzeni (Deneme #{state.attemptIndex + 2}) yükleniyor.
          </p>

          <button
            type="button"
            className="primary-gold-btn"
            onClick={onRecoverFromTrap}
          >
            Bölüm Başlangıcına Dön
          </button>
        </div>
      </div>
    );
  }

  // 3. BÖLÜM TAMAMLANDI EKRANI
  if (state.phase === 'CHAPTER_COMPLETE') {
    const isLastChapter = state.currentChapter >= GAME_CONFIG.TOTAL_CHAPTERS;
    return (
      <div className="modal-backdrop">
        <div className="modal-card modal-gold">
          <div className="modal-eyebrow">✨ MÜHÜR ÇÖZÜLDÜ</div>
          <h2 className="modal-title">
            Bölüm {state.currentChapter}: {chapterDef.title} Aşıldı!
          </h2>
          <p className="modal-lore">
            Taş kapılar ağır bir gürültüyle aralandı. Korunan ortak meşale sayısı:{' '}
            <strong>{state.remainingLives} / {state.maxLives}</strong>.
          </p>

          <button
            type="button"
            className="primary-gold-btn"
            onClick={onNextChapter}
          >
            {isLastChapter
              ? 'Altın Lahit Kapısını Aç (Büyük Zafer!)'
              : `Bölüm ${state.currentChapter + 1}'e Geç (Rolleri Değiştir)`}
          </button>
        </div>
      </div>
    );
  }

  // 4. BÜYÜK ZAFER EKRANI (10. BÖLÜM SONRASI)
  if (state.phase === 'VICTORY') {
    return (
      <div className="modal-backdrop">
        <div className="modal-card modal-victory">
          <div className="victory-icon-burst">
            <SymbolIcon symbol="ANKH" size={44} color="#F2B705" />
          </div>
          <div className="modal-eyebrow">🏆 PİRAMİTTEN ÇIKIŞ BAŞARILI</div>
          <h2 className="modal-title">10 Mührün Tamamı Kırıldı!</h2>
          <p className="modal-lore">
            Tebrikler! İki hazine avcısı da kusursuz telsiz iletişimiyle antik
            piramidin tüm 10 ölümcül odasını aşıp{' '}
            <strong>{state.remainingLives} yanan meşaleyle</strong> gün ışığına
            ulaştı!
          </p>

          <div className="modal-actions-row">
            <button
              type="button"
              className="primary-gold-btn"
              onClick={onRestartGame}
            >
              Yeni Seed ile Tekrar Oyna
            </button>
            <button
              type="button"
              className="secondary-stone-btn"
              onClick={onReturnLobby}
            >
              Ana Lobiye Dön
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 5. OYUN BİTTİ (3 MEŞALE DE SÖNDÜ)
  if (state.phase === 'GAME_OVER') {
    return (
      <div className="modal-backdrop modal-danger-bg">
        <div className="modal-card modal-danger">
          <div className="modal-eyebrow">💀 KARANLIK ÇÖKTÜ</div>
          <h2 className="modal-title">Üç Meşale de Söndü!</h2>
          <p className="modal-lore">
            {state.lastTrapReason ?? 'Son meşale de söndü.'} Piramidin taş kapıları
            sonsuza dek kapandı. Yeni bir keşif oturumuyla 1. Bölümden tekrar
            deneyin!
          </p>

          <div className="trap-torches-preview">
            <TorchFlameIcon lit={false} size={34} />
            <TorchFlameIcon lit={false} size={34} />
            <TorchFlameIcon lit={false} size={34} />
          </div>

          <div className="modal-actions-row">
            <button
              type="button"
              className="primary-gold-btn"
              onClick={onRestartGame}
            >
              Bölüm 1&apos;den Yeni Oturum Başlat
            </button>
            <button
              type="button"
              className="secondary-stone-btn"
              onClick={onReturnLobby}
            >
              Lobiye Çık
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};


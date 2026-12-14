import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { LocalDebugTransport } from '../../network/LocalDebugTransport';
import { getDefaultLanWsUrl } from '../../network/LocalLanTransport';
import { SymbolIcon, TorchFlameIcon } from '../icons/EgyptianIcons';

interface LobbyScreenProps {
  waitingRoomCode: string | null;
  lanJoinUrl: string | null;
  errorMessage: string | null;
  isBusy: boolean;
  onStartSplitDebug: () => void;
  onCreateTabDebugRoom: () => void;
  onJoinTabDebugRoom: (code: string) => void;
  onCreateCloudRoom: () => void;
  onJoinCloudRoom: (code: string) => void;
  onCreateLanRoom: (wsUrl: string) => void;
  onJoinLanRoom: (code: string, wsUrl: string) => void;
  onCancelWaitingRoom: () => void;
}

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  waitingRoomCode,
  lanJoinUrl,
  errorMessage,
  isBusy,
  onStartSplitDebug,
  onCreateTabDebugRoom,
  onJoinTabDebugRoom,
  onCreateCloudRoom,
  onJoinCloudRoom,
  onCreateLanRoom,
  onJoinLanRoom,
  onCancelWaitingRoom,
}) => {
  const [joinCode, setJoinCode] = useState('');
  const [cloudJoinCode, setCloudJoinCode] = useState('');
  const [wsUrl, setWsUrl] = useState(() => getDefaultLanWsUrl());
  const [showAdvancedLan, setShowAdvancedLan] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [latestDebugCode, setLatestDebugCode] = useState<string | null>(null);

  // URL üzerinde ?room=XXXX&mode=cloud veya ?room=XXXX&ws=... ile gelindiyse otomatik doldur
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    const modeParam = params.get('mode');
    const wsParam = params.get('ws');
    if (roomParam) {
      const clean = roomParam.toUpperCase().slice(0, 4);
      if (modeParam === 'cloud') {
        setCloudJoinCode(clean);
      } else {
        setJoinCode(clean);
      }
    }
    if (wsParam) {
      setWsUrl(wsParam);
    }
    setLatestDebugCode(LocalDebugTransport.getLatestDebugRoomCode());
  }, []);

  // Oda kurulduğunda Oyuncu B'nin kamerayla okutabileceği QR kodu üret
  useEffect(() => {
    if (!waitingRoomCode) {
      setQrDataUrl(null);
      return;
    }

    const fallbackUrl = `${window.location.origin}${window.location.pathname}?room=${waitingRoomCode}&ws=${encodeURIComponent(wsUrl)}`;
    const isHttpsTunnel = window.location.protocol === 'https:';
    const targetUrl = isHttpsTunnel ? fallbackUrl : lanJoinUrl || fallbackUrl;

    QRCode.toDataURL(targetUrl, {
      width: 220,
      margin: 2,
      color: {
        dark: '#2B1D0E',
        light: '#E8D5B5',
      },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(null));
  }, [waitingRoomCode, lanJoinUrl, wsUrl]);

  // ODA KURULDUYSA VE OYUNCU B BEKLENİYORSA
  if (waitingRoomCode) {
    return (
      <main className="lobby-screen">
        <div className="lobby-container">
          <div className="lobby-brand-header">
            <SymbolIcon symbol="PYRAMID" size={38} color="#F2B705" />
            <h1 className="lobby-title">ODA HAZIR — EŞ BEKLENİYOR</h1>
            <p className="lobby-tagline">
              Oyuncu B aşağıdaki QR kodu telefon kamerasıyla okutarak veya 4 haneli
              oda kodunu girerek katılabilir.
            </p>
          </div>

          <div className="waiting-room-card">
            <div className="room-code-showcase">
              <span className="showcase-label">4 HANELİ ODA KODU</span>
              <div className="showcase-digits">{waitingRoomCode}</div>
            </div>

            {qrDataUrl && (
              <div className="qr-frame">
                <img
                  src={qrDataUrl}
                  alt={`Oda ${waitingRoomCode} bağlantı QR kodu`}
                  className="qr-image"
                />
                <span className="qr-caption">
                  Aynı Wi-Fi veya Telefon Hotspot Ağında Okutun
                </span>
              </div>
            )}

            {lanJoinUrl && (
              <div className="lan-url-box">
                <span>Bağlantı Adresi:</span>
                <code>{lanJoinUrl}</code>
              </div>
            )}

            <div className="waiting-pulse-row">
              <span className="pulse-dot" />
              <span>Oyuncu B odaya katıldığında macera otomatik başlayacak...</span>
            </div>

            <button
              type="button"
              className="secondary-stone-btn"
              onClick={onCancelWaitingRoom}
            >
              Odayı Kapat ve Geri Dön
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="lobby-screen">
      <div className="lobby-container">
        <div className="lobby-brand-header">
          <div className="brand-emblem-row">
            <TorchFlameIcon lit size={28} />
            <SymbolIcon symbol="HORUS_EYE" size={42} color="#F2B705" />
            <TorchFlameIcon lit size={28} />
          </div>
          <h1 className="lobby-title">KUMLARIN ALTINDA</h1>
          <p className="lobby-tagline">
            İki Kişilik Asimetrik Eşli Bulmaca ve Telsiz İletişim Oyunu
          </p>
          <div className="rules-mini-pills">
            <span>🔥 Ortak 3 Meşale</span>
            <span>🔄 Değişen Roller</span>
            <span>📻 P2P Bas-Konuş</span>
          </div>
        </div>

        {errorMessage && (
          <div className="lobby-error-alert" role="alert">
            <strong>Bağlantı Uyarısı:</strong> {errorMessage}
          </div>
        )}

        {/* BÖLÜM 1: ONLINE P2P (SUNUCUSUZ / VERCEL / İNTERNET ÜZERİNDEN) */}
        <section className="lobby-panel">
          <h2>🌐 Online Oyna (İki Telefon — Sunucu Gerektirmez)</h2>
          <p className="panel-subtext">
            Farklı Wi-Fi veya mobil veri üzerinden bile iki telefon arasında doğrudan
            P2P bağlantı ve sesli telsiz kurar.
          </p>

          <button
            type="button"
            className="primary-gold-btn"
            disabled={isBusy}
            onClick={onCreateCloudRoom}
          >
            {isBusy ? 'Bağlanılıyor...' : '🌍 Online Oda Kur ve QR Üret (Oyuncu A)'}
          </button>

          <div className="lobby-divider">
            <span>VEYA ONLINE KODA KATIL (OYUNCU B)</span>
          </div>

          <form
            className="join-code-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (cloudJoinCode.trim().length >= 4) {
                onJoinCloudRoom(cloudJoinCode.trim().toUpperCase());
              }
            }}
          >
            <input
              type="text"
              maxLength={4}
              value={cloudJoinCode}
              onChange={(e) => setCloudJoinCode(e.target.value.toUpperCase())}
              placeholder="4 HANELİ KOD"
              className="ancient-input code-input"
              aria-label="Online 4 Haneli Oda Kodu"
            />
            <button
              type="submit"
              className="secondary-lapis-btn"
              disabled={isBusy || cloudJoinCode.trim().length < 4}
            >
              Online Katıl
            </button>
          </form>
        </section>

        {/* BÖLÜM 2: YEREL AĞ (WI-FI / HOTSPOT) İKİ TELEFON MODU */}
        <section className="lobby-panel">
          <div className="panel-header-row">
            <h2>📱 Yerel Ağ / Hotspot Sunucusu</h2>
            <button
              type="button"
              className="link-settings-btn"
              onClick={() => setShowAdvancedLan((s) => !s)}
            >
              {showAdvancedLan ? 'Sunucu Ayarını Gizle' : 'Sunucu Adresi'}
            </button>
          </div>

          {showAdvancedLan && (
            <div className="ws-config-row">
              <label htmlFor="ws-url-input">Yerel WebSocket Adresi:</label>
              <input
                id="ws-url-input"
                type="text"
                value={wsUrl}
                onChange={(e) => setWsUrl(e.target.value)}
                placeholder="ws://192.168.1.x:8787"
                className="ancient-input"
              />
            </div>
          )}

          <button
            type="button"
            className="primary-gold-btn"
            disabled={isBusy}
            onClick={() => onCreateLanRoom(wsUrl)}
          >
            {isBusy ? 'Bağlanılıyor...' : '🏺 Yeni Oda Kur ve QR Üret (Oyuncu A)'}
          </button>

          <div className="lobby-divider">
            <span>VEYA KOD İLE KATIL (OYUNCU B)</span>
          </div>

          <form
            className="join-code-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (joinCode.trim().length >= 4) {
                onJoinLanRoom(joinCode.trim().toUpperCase(), wsUrl);
              }
            }}
          >
            <input
              type="text"
              maxLength={4}
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="4 HANELİ KOD"
              className="ancient-input code-input"
              aria-label="4 Haneli Oda Kodu"
            />
            <button
              type="submit"
              className="secondary-lapis-btn"
              disabled={isBusy || joinCode.trim().length < 4}
            >
              Odaya Katıl
            </button>
          </form>
        </section>

        {/* BÖLÜM 2: SUNUCUSUZ GELİŞTİRİCİ TEST MODLARI */}
        <section className="lobby-panel debug-panel">
          <h2>⚡ Hızlı Test Modu (Sunucu Gerektirmez)</h2>
          <p className="panel-subtext">
            Yerel sunucu başlatmadan tüm bulmacaları, ortak 3 can sistemini ve rol
            değişimlerini anında test edin.
          </p>

          <button
            type="button"
            className="debug-split-btn"
            onClick={onStartSplitDebug}
          >
            🖥 Geliştirici Test Modu (Oyuncu A | Oyuncu B Yan Yana)
          </button>

          <div className="tab-debug-row">
            <button
              type="button"
              className="secondary-stone-btn"
              onClick={onCreateTabDebugRoom}
            >
              Çift Sekme: Oda Aç (Sekme 1)
            </button>
            <button
              type="button"
              className="secondary-stone-btn"
              onClick={() => {
                const target =
                  joinCode.trim() ||
                  LocalDebugTransport.getLatestDebugRoomCode() ||
                  '';
                if (target) {
                  onJoinTabDebugRoom(target);
                }
              }}
              disabled={!joinCode.trim() && !latestDebugCode}
            >
              {latestDebugCode && !joinCode.trim()
                ? `Çift Sekme: Katıl (${latestDebugCode})`
                : 'Çift Sekme: Koda Katıl (Sekme 2)'}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
};


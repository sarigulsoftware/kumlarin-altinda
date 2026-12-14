# PROJE ADI: KUMLARIN ALTINDA (Under the Sands)
# TÜR: İki Kişilik Asimetrik Eşli (Co-op) Bulmaca ve İletişim Oyunu
# HEDEF PLATFORMLAR: iOS Safari ve Android Chrome uyumlu Mobil Web / PWA (İleride Capacitor ile native iOS/Android uygulamasına ve Android TV WebView ortamına paketlenmeye tam uyumlu mimari)

## 1. PROJE ÖZETİ VE TEMEL KURALLAR
"Kumların Altında", Antik Mısır piramitlerinde mahsur kalan iki hazine avcısının (Oyuncu A ve Oyuncu B) yalnızca sesli iletişim kurarak tuzakları aştığı, bölümler ilerledikçe rollerin yer değiştirdiği asimetrik bir eşli bulmaca oyunudur.

### Kesinleşmiş Ürün Kararları (Uygulanması Zorunlu)
1. **Ortak 3 Can (Meşale) Sistemi:** İki oyuncu **tüm oyun boyunca ortak 3 can hakkını** paylaşır (`remainingLives = 3`). Herhangi bir bölümde tuzak tetiklendiğinde veya yanlış çözüm onaylandığında ortak candan **1 can düşer** ve oyuncular o bölümün başlangıç durumuna döner. 3 canın tamamı tükendiğinde oyun komple kaybedilir (`GAME_OVER`) ve yeni bir oturumla Bölüm 1'den başlanır.
2. **Önce Yerel Ağ (LAN / Hotspot), Sonra Online Uyumlu Mimari:** Oyun motoru haberleşme katmanından tamamen izoledir. İlk aşamada aynı Wi-Fi veya telefon Kişisel Erişim Noktası (Hotspot) üzerinden iki telefonun birbirine bağlanmasını sağlayan yerel WebSocket sunucusu (`server/lanServer.js`) + tek ekranda/sekmede test imkânı veren `LocalDebugTransport` eksiksiz çalışacaktır. İleride bulut sunucuya geçildiğinde oyun koduna dokunmadan yalnızca `OnlineCloudTransport` adaptörü aktif edilecektir.
3. **İlk Sürüm Kapsamı (Tam Altyapı + Oynanabilir İlk 3 Bölüm):** Tüm çekirdek motor, oda/QR sistemi, yerel sunucu, 3 can mekaniği, telsiz ses modülü ve 10 bölümlük modüler bölüm kayıt defteri (`chapterRegistry`) kurulacak; **Bölüm 1, Bölüm 2 ve Bölüm 3** tüm prosedürel bulmaca algoritmaları ve dinamik papirüs kurallarıyla eksiksiz, oynanabilir şekilde kodlanacaktır (Bölüm 4–10 modüler şablon olarak tanımlanacak, Bölüm 3 tamamlandığında test zafer ekranı açılacaktır).
4. **Tarayıcıdan Native Uygulamaya (Capacitor) Hazır Yapı:** Uygulama ilk etapta iPhone Safari ve Android Chrome'da doğrudan link üzerinden ve PWA ("Ana Ekrana Ekle") olarak çalışacaktır. İleride `Capacitor` ile iOS/Android mağaza paketine dönüştürüleceği için mutlak URL yolları (`/assets/...` yerine göreceli yollar) kullanılmayacak, `100dvh` ve `env(safe-area-inset-*)` mobil çentik boşlukları en baştan uygulanacaktır.

---

## 2. MİMARİ VE KODLAMA STANDARTLARI
1. **Parametrik Yapı (`src/config/gameConfig.ts`):** Can sayısı (`3`), ızgara boyutları (`7x5`), taş/sembol havuzları, telsiz ses frekansları ve yeniden bağlanma süreleri bileşen içine gömülmeyecek; tamamı `gameConfig.ts` üzerinden yönetilecektir.
2. **Deterministik Seed Motoru (`Mulberry32`):** Oda kurulduğunda üretilen 6 haneli `roomSeed` ile `chapterNumber` ve `attemptIndex` birleştirilerek her iki cihazda da birbirini tamamlayan bulmaca verisi yerel olarak üretilir. Ağ üzerinden ağır harita nesneleri değil, yalnızca küçük aksiyon paketleri (`MOVE_STEP`, `ROTATE_OBELISK`, `TOGGLE_WEIGHT`, `SUBMIT_PUZZLE`, `RESET_CHAPTER`) aktarılır.
3. **Mobil Oturum Dayanıklılığı:**
   - Ekranın oyun sırasında kapanmaması için `Screen Wake Lock API` (destekleyen tarayıcılarda güvenli fallback ile) kullanılacaktır.
   - iPhone Safari'de ekran kilitlendiğinde veya uygulama arka plana atıldığında kopmayı önlemek için `sessionStorage` içinde `roomCode`, `playerId` ve `reconnectToken` saklanacak; bağlantı döndüğünde mevcut oda durumu otomatik senkronize edilecektir.
   - iOS Safari ses kısıtlamaları nedeniyle `AudioContext` ve mikrofon izinleri ilk kullanıcı dokunuşunda (`user gesture`) başlatılacaktır.

---

## 3. AĞ KATMANI VE YEREL SUNUCU (`INetworkTransport`)
`src/types/network.ts` içinde tanımlanan `INetworkTransport` arayüzünü uygulayan üç sınıf oluşturulacaktır:
1. **`LocalDebugTransport`:** Tek tarayıcı penceresinde ekranı ikiye bölen **"Geliştirici Test Modu (Oyuncu A | Oyuncu B Yan Yana)"** veya aynı cihazda iki sekme arası `BroadcastChannel` haberleşmesi sağlar. Sunucu başlatmadan tüm akışı saniyeler içinde test etmeyi mümkün kılar.
2. **`LocalLanTransport` + `server/lanServer.js`:**
   - Projeye sıfır karmaşıklıkta, yalnızca `ws` kütüphanesi kullanan hafif bir Node.js WebSocket sunucusu (`server/lanServer.js`) eklenecektir.
   - Sunucu başlatıldığında bilgisayarın/cihazın yerel IP adresini terminale yazdırır. Oyuncu A odayı kurduğunda 4 haneli oda kodu ve yerel bağlantı adresini içeren bir **QR Kod** üretilir; Oyuncu B kendi telefonundan QR kodu okutarak veya oda kodunu girerek katılır.
3. **`OnlineCloudTransport`:** İleride bulut WebSocket Relay veya Supabase Realtime bağlamak için arayüzü ve event sözleşmesi hazır adaptör sınıfı.

---

## 4. BAS-KONUŞ (WALKIE-TALKIE) SES MODÜLÜ
- **Sıfır Harici Sunucu Bağımlılığı:** Ses iletişimi için Native `WebRTC (RTCPeerConnection)` kullanılacak; SDP Offer/Answer ve ICE adayları doğrudan mevcut `INetworkTransport` kanalı üzerinden iletilecektir. Böylece aynı Wi-Fi/Hotspot ağında internet olmasa dahi iki telefon arasında gecikmesiz ses aktarımı çalışacaktır.
- **Bas-Konuş (Push-to-Talk) Arayüzü:** Ekranın en altında sabit **"BAS VE KONUŞ"** butonu yer alır. Kullanıcı basılı tuttuğunda ses kanalı açılır, parmağını çektiğinde kapanır.
- **Sentezlenmiş Telsiz Efekti:** `Web Audio API` ile tuşa basıldığında ve bırakıldığında kısa telsiz açılış/kapanış bip ve hafif parazit efekti üretilir (harici MP3/WAV dosyası gerektirmez).

---

## 5. OYNANABİLİR İLK 3 BÖLÜMÜN DETAYLI TASARIMI

### Rol Dağılımı
- **Bölüm 1:** Oyuncu A = **Kaşif (Sahada)** | Oyuncu B = **Rehber (Dinamik Papirüs)**
- **Bölüm 2:** Oyuncu B = **Kaşif (Sahada)** | Oyuncu A = **Rehber (Dinamik Papirüs)**
- **Bölüm 3:** Oyuncu A = **Kaşif (Sahada)** | Oyuncu B = **Rehber (Dinamik Papirüs)**

### Bölüm 1: 7x5 Lanetli Zemin
- **Kaşif Ekranı:** 7 satır x 5 sütunluk (`rows: 7, cols: 5`) antik taş ızgara. Kaşif en alt satırdaki (Satır 7) başlangıç taşından başlayıp en üst satırdaki (Satır 1) çıkış kapısına ulaşmalıdır. Sadece yatay veya dikey komşu karolara adım atabilir.
- **Taş Özellikleri:** Her karoda 5 sembolden biri (`ANKH`, `HORUS_EYE`, `SCARAB`, `COBRA`, `PYRAMID`) ve 3 renkten biri (`SANDSTONE`, `LAPIS_BLUE`, `GOLD`) bulunur.
- **Çözülebilirlik Garantili Prosedürel Üretim:**
  - Algoritma önce Satır 7'den başlayıp kendi yolunu kesmeden Satır 1'e ulaşan kesintisiz bir güvenli rota (`safePath`) üretir.
  - Her adımda Kaşifin bulunduğu taşın üzerindeki sembol/renk ile bir sonraki doğru komşu taşın sembol/renk eşleşmesi tekil (belirsizliğe yer bırakmayacak) şekilde atanır.
  - **Rehber Ekranı (Dinamik Papirüs):** Bu tura özel üretilmiş başlangıç taşı tarifini ve koşullu geçiş kurallarını (örn. *"Bulunduğun taş Kobra ise bir sonraki adımın Altın renkli taşa olmalıdır; eğer komşularda Altın yoksa Lapis Mavisi Ankh taşına bas"*) adım adım kartlar halinde gösterir.
  - **Hata Durumu:** Kaşif `safePath` dışındaki bir karoya basarsa tuzak tetiklenir, ortak 3 candan 1 can düşer ve Kaşif Satır 7'deki başlangıç noktasına geri döner.

### Bölüm 2: Gölge ve Dikilitaşlar (Rol Değişimi: B Kaşif, A Rehber)
- **Kaşif Ekranı:** Odada 4 adet döndürülebilir dikilitaş bulunur. Her dikilitaşın üzerinde 4 hayvan kabartmasından biri (`FALCON`, `JACKAL`, `IBIS`, `LION`), 3 taş renginden biri (`SANDSTONE`, `LAPIS_BLUE`, `GOLD`) ve dokunarak değiştirilebilen 4 yön (`KUZEY / 0°`, `DOĞU / 90°`, `GÜNEY / 180°`, `BATI / 270°`) vardır. Alt kısımda **"Mührü Onayla"** butonu yer alır.
- **Rehber Ekranı (Dinamik Papirüs):** Hayvan kabartması ve taş rengi kombinasyonlarına göre her dikilitaşın hangi yöne bakması gerektiğini belirleyen kuralları ve sıralama koşullarını (örn. *"Şahin kabartması Doğu'ya bakmalıdır; ancak yanında Lapis Mavisi bir dikilitaş varsa saat yönünde 90° daha çevrilmelidir"*) listeler.
- **Hata Durumu:** Kaşif "Mührü Onayla" dediğinde 4 dikilitaştan biri bile yanlış yöndeyse tuzak tetiklenir, ortak candan 1 can düşer ve dikilitaşlar başlangıç açılarına sıfırlanır.

### Bölüm 3: Anubis'in Terazisi (Rol Değişimi: A Kaşif, B Rehber)
- **Kaşif Ekranı:** Çift kefeli antik bir terazi görünümü. Sol kefede o tura özel sabit bir sembol grubu (örneğin `1x SCARAB + 2x ANKH`) kilitlidir. Alt tepside üzerinde rakam yazmayan 6 farklı ağırlık taşı (`ANKH`, `HORUS_EYE`, `SCARAB`, `COBRA`, `PYRAMID`, `FEATHER`) bulunur. Kaşif sağ kefeye taş ekleyip çıkarabilir ve **"Teraziyi Tart"** butonuna basar.
- **Rehber Ekranı (Dinamik Papirüs):** O tura özel üretilmiş hiyeroglif ağırlık denklik tablosunu (örneğin `1 PYRAMID = 3 FEATHER`, `1 ANKH = 2 FEATHER`, `1 SCARAB = 1 PYRAMID + 1 ANKH`) ve sağ kefede kullanılması gereken **tam taş sayısı kısıtını** (örneğin *"Dengeyi sağ kefeye tam olarak 3 taş koyarak kur"*) gösterir.
- **Hata Durumu:** Sağ kefenin toplam değeri sol kefeye eşit değilse veya taş sayısı kısıtına uyulmadıysa terazi devrilir, ortak candan 1 can düşer ve sağ kefe boşaltılır.

---

## 6. PROJE KLASÖR YAPISI VE VERİ MODELİ

```text
kumlarin-altinda/
├── server/
│   └── lanServer.js              # Yerel Wi-Fi / Hotspot WebSocket oda sunucusu
├── src/
│   ├── config/
│   │   └── gameConfig.ts         # INITIAL_LIVES=3, ızgara boyutları, ses ve ağ sabitleri
│   ├── types/
│   │   ├── game.ts               # RoomState, PlayerId, PlayerRole, GamePhase
│   │   ├── network.ts            # GameEvent, INetworkTransport
│   │   └── puzzles.ts            # Chapter1Data, Chapter2Data, Chapter3Data, PapyrusRule
│   ├── core/
│   │   ├── prng.ts               # Mulberry32 deterministik seed üreteci
│   │   ├── gameEngine.ts         # Oyun durum makinesi, ortak 3 can yönetimi ve bölüm geçişleri
│   │   └── generators/
│   │       ├── chapterRegistry.ts# 1..10 bölüm kayıt defteri (1-3 aktif, 4-10 genişletilebilir)
│   │       ├── chapter1Floor.ts  # 7x5 Lanetli Zemin + dinamik papirüs üreticisi
│   │       ├── chapter2Obelisk.ts# Gölge ve Dikilitaşlar + dinamik papirüs üreticisi
│   │       └── chapter3Scale.ts  # Anubis'in Terazisi + dinamik papirüs üreticisi
│   ├── network/
│   │   ├── LocalDebugTransport.ts# Tek ekranda yan yana / çift sekme test modu
│   │   ├── LocalLanTransport.ts  # Yerel WebSocket istemcisi
│   │   └── OnlineCloudTransport.ts# İleride online geçiş için hazır adaptör
│   ├── audio/
│   │   ├── soundEffects.ts       # Web Audio API taş, tuzak, zafer ve telsiz ses sentezi
│   │   └── walkieTalkie.ts       # WebRTC P2P Bas-Konuş yöneticisi
│   └── components/
│       ├── icons/
│       │   └── EgyptianIcons.tsx # Özel SVG Mısır hiyeroglif ikon seti
│       ├── lobby/
│       │   └── LobbyScreen.tsx   # Oda kur, QR/4 haneli kodla katıl, Debug Modu başlat
│       ├── explorer/
│       │   ├── Chapter1Explorer.tsx
│       │   ├── Chapter2Explorer.tsx
│       │   └── Chapter3Explorer.tsx
│       ├── guide/
│       │   └── PapyrusViewer.tsx # Dokulu antik parşömen kural kartları arayüzü
│       └── shared/
│           ├── TorchHealthBar.tsx# Ortak 3 meşale (can) göstergesi
│           ├── WalkieTalkieBar.tsx# Sabit alt Bas-Konuş butonu
│           └── RoleTransitionModal.tsx # Bölümler arası rol değişimi bildirim ekranı
```

### Temel Veri Sözleşmesi (`src/types/game.ts`)
```typescript
export type PlayerId = 'PLAYER_A' | 'PLAYER_B';
export type PlayerRole = 'EXPLORER' | 'GUIDE' | 'DUAL';
export type GamePhase =
  | 'LOBBY'
  | 'ROLE_INTRO'
  | 'PLAYING'
  | 'TRAP_PENALTY'
  | 'CHAPTER_COMPLETE'
  | 'VICTORY'
  | 'GAME_OVER';

export interface RoomState {
  roomCode: string;
  roomSeed: number;
  currentChapter: number; // 1..10
  attemptIndex: number; // Aynı bölümde can kaybedip başa dönüldüğünde artar
  phase: GamePhase;
  remainingLives: number; // Başlangıç: 3 (oyun geneli ortak)
  maxLives: number; // 3
  roles: {
    PLAYER_A: PlayerRole;
    PLAYER_B: PlayerRole;
  };
  puzzleState: Record<string, unknown>;
}
```

---

## 7. GÖRSEL TASARIM, MOBİL UX KURALLARI VE TESLİMAT BEKLENTİSİ
- **Tema:** Koyu bazalt/obsidyen zemin (`#120E0A`), kumtaşı (`#D4A359`), Lapis Lazuli mavisi (`#1E4D8C`), altın varak (`#F2B705`) ve yanan meşale efektleri.
- **Papirüs Rehber Ekranı:** Parşömen dokulu kartlar (`#E8D5B5`), yüksek kontrastlı koyu mürekkep tipografi (`#2B1D0E`) ve telefon ekranında tek elle kaydırılabilen kural kartları.
- **Mobil Ergonomi:** `100dvh` ekran yüksekliği, çentikli telefonlar için `env(safe-area-inset-*)` boşlukları, yanlış dokunuşları önleyen net karo boşlukları ve ekranın en altında sabit erişilebilir Bas-Konuş telsiz çubuğu.
- **Teslimat Beklentisi:** Tüm dosya yapısını oluştur, eksik veya yer tutucu (`TODO`) kod bırakmadan çalışan bir Vite + React + TypeScript uygulaması üret ve projeyi hem yerel bilgisayarda (`npm run dev` + `node server/lanServer.js`) hem iki telefonda aynı ağda nasıl çalıştıracağımızı adım adım kısaca açıkla.
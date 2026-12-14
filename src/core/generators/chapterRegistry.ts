import type { ActiveChapterPuzzleData, ChapterDefinition } from '../../types/puzzles';
import { generateChapter1Floor } from './chapter1Floor';
import { generateChapter2Obelisk } from './chapter2Obelisk';
import { generateChapter3Scale } from './chapter3Scale';
import { generateChapter4Hourglass } from './chapter4Hourglass';
import { generateChapter5Mirrors } from './chapter5Mirrors';
import { generateChapter6Canopic } from './chapter6Canopic';
import { generateChapter7FloodGates } from './chapter7FloodGates';
import { generateChapter8StarMap } from './chapter8StarMap';
import { generateChapter9Acoustic } from './chapter9Acoustic';
import { generateChapter10Sarcophagus } from './chapter10Sarcophagus';

/**
 * 1..10 bölümlük modüler bölüm kayıt defteri.
 * Tüm 10 bölüm tam prosedürel üreteçlerle aktiftir.
 */
export const CHAPTER_REGISTRY: readonly ChapterDefinition[] = [
  {
    chapterNumber: 1,
    title: 'Lanetli Zemin',
    subtitle: '7x5 Antik Taş Izgara',
    loreIntro:
      'Piramidin dış dehlizi çöktü! Oyuncu A tuzaklı taşların ortasında kaldı, Oyuncu B ise duvar çatlağından düşen antik geçiş papirüsünü buldu.',
    isImplemented: true,
    roles: { PLAYER_A: 'EXPLORER', PLAYER_B: 'GUIDE' },
    generate: (roomSeed, attemptIndex) => generateChapter1Floor(roomSeed, attemptIndex),
  },
  {
    chapterNumber: 2,
    title: 'Gölge ve Dikilitaşlar',
    subtitle: '4 Döner Güneş Dikilitaşı',
    loreIntro:
      'Üst galeriye çıkan merdiven iki odayı ayırdı! Bu kez Oyuncu B dört dikilitaşın bulunduğu mühür odasında, Oyuncu A ise güneş hizalama yazıtlarının önünde.',
    isImplemented: true,
    roles: { PLAYER_A: 'GUIDE', PLAYER_B: 'EXPLORER' },
    generate: (roomSeed, attemptIndex) => generateChapter2Obelisk(roomSeed, attemptIndex),
  },
  {
    chapterNumber: 3,
    title: "Anubis'in Terazisi",
    subtitle: 'Hiyeroglif Ağırlık Dengesi',
    loreIntro:
      'Yargı Odası! Roller yeniden değişti: Oyuncu A altın terazinin başında mühürlü ağırlık taşlarıyla, Oyuncu B ise Ölüler Kitabı denklik tablosuyla baş başa.',
    isImplemented: true,
    roles: { PLAYER_A: 'EXPLORER', PLAYER_B: 'GUIDE' },
    generate: (roomSeed, attemptIndex) => generateChapter3Scale(roomSeed, attemptIndex),
  },
  {
    chapterNumber: 4,
    title: 'Kum Saati Odaları',
    subtitle: '4 Hidrolik Akış Vanası',
    loreIntro:
      'İki odadaki kum akışını senkronize eden yeraltı kanalları açıldı! Oyuncu B vana basınçlarını ayarlarken, Oyuncu A akış papirüsünü okuyor.',
    isImplemented: true,
    roles: { PLAYER_A: 'GUIDE', PLAYER_B: 'EXPLORER' },
    generate: (roomSeed, attemptIndex) => generateChapter4Hourglass(roomSeed, attemptIndex),
  },
  {
    chapterNumber: 5,
    title: "Thoth'un Ayna Labirenti",
    subtitle: '4x4 Işık Kırılma Izgarası',
    loreIntro:
      'Bilgelik Salonu! Oyuncu A bronz aynaları çevirerek ay ışığını sunağa yönlendirirken, Oyuncu B yasaklı taşları ve kutsal durağı bildiriyor.',
    isImplemented: true,
    roles: { PLAYER_A: 'EXPLORER', PLAYER_B: 'GUIDE' },
    generate: (roomSeed, attemptIndex) => generateChapter5Mirrors(roomSeed, attemptIndex),
  },
  {
    chapterNumber: 6,
    title: 'Kanopik Küpler',
    subtitle: 'Dört Koruyucu Evlat Mührü',
    loreIntro:
      'Mumyalama Mahzeni! Oyuncu B dört kutsal küpün kapaklarını eşleştirirken, Oyuncu A duvarlardaki yazıtları çözüyor.',
    isImplemented: true,
    roles: { PLAYER_A: 'GUIDE', PLAYER_B: 'EXPLORER' },
    generate: (roomSeed, attemptIndex) => generateChapter6Canopic(roomSeed, attemptIndex),
  },
  {
    chapterNumber: 7,
    title: 'Nil Taşkın Kapakları',
    subtitle: '5 Hidrolik Bent Seviyesi',
    loreIntro:
      'Yeraltı su bentleri dolmaya başladı! Oyuncu A bentlerin su seviyelerini ayarlarken, Oyuncu B Nilometre taş hesaplarını aktarıyor.',
    isImplemented: true,
    roles: { PLAYER_A: 'EXPLORER', PLAYER_B: 'GUIDE' },
    generate: (roomSeed, attemptIndex) => generateChapter7FloodGates(roomSeed, attemptIndex),
  },
  {
    chapterNumber: 8,
    title: 'Yıldız Haritası Kubbesi',
    subtitle: '3 Döner Takımyıldız Halkası',
    loreIntro:
      'Gök Kubbe Odası! Oyuncu B devasa taş halkaları Kutup Yıldızına hizalarken, Oyuncu A Dendera gökyüzü haritasını okuyor.',
    isImplemented: true,
    roles: { PLAYER_A: 'GUIDE', PLAYER_B: 'EXPLORER' },
    generate: (roomSeed, attemptIndex) => generateChapter8StarMap(roomSeed, attemptIndex),
  },
  {
    chapterNumber: 9,
    title: 'Firavunun Sesi',
    subtitle: '4 Akustik Taş Org Borusu',
    loreIntro:
      'Yankı Koridoru! Oyuncu A taş borulardan yükselen rüzgar perdelerini dinleyip akort ederken, Oyuncu B armoni mühürlerini bildiriyor.',
    isImplemented: true,
    roles: { PLAYER_A: 'EXPLORER', PLAYER_B: 'GUIDE' },
    generate: (roomSeed, attemptIndex) => generateChapter9Acoustic(roomSeed, attemptIndex),
  },
  {
    chapterNumber: 10,
    title: 'Altın Lahit ve Çıkış Kapısı',
    subtitle: 'Çift Taraflı Son Mühür',
    loreIntro:
      'Büyük Final! İki hazine avcısı da lahit odasının iki yanında: Her oyuncu hem kendi kilidini çevirecek hem de eşinin kilidinin şifresini okuyacak!',
    isImplemented: true,
    roles: { PLAYER_A: 'DUAL', PLAYER_B: 'DUAL' },
    generate: (roomSeed, attemptIndex) => generateChapter10Sarcophagus(roomSeed, attemptIndex),
  },
];

export function getChapterDefinition(chapterNumber: number): ChapterDefinition {
  const found = CHAPTER_REGISTRY.find((c) => c.chapterNumber === chapterNumber);
  if (!found) {
    throw new Error(`Bölüm ${chapterNumber} kayıt defterinde bulunamadı.`);
  }
  return found;
}

export function generateChapterPuzzle(
  chapterNumber: number,
  roomSeed: number,
  attemptIndex: number
): ActiveChapterPuzzleData {
  const def = getChapterDefinition(chapterNumber);
  if (!def.isImplemented || !def.generate) {
    throw new Error(`Bölüm ${chapterNumber} henüz aktif bir üretece sahip değil.`);
  }
  return def.generate(roomSeed, attemptIndex);
}

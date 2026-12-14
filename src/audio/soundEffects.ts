import { GAME_CONFIG } from '../config/gameConfig';

/**
 * Harici MP3/WAV dosyası gerektirmeden Web Audio API ile taş adımı, dikilitaş dönüşü,
 * terazi metal tınısı, tuzak çöküşü, zafer akoru ve telsiz (PTT) bip/parazit seslerini sentezler.
 * iOS Safari kısıtlamalarına uyum için ilk kullanıcı dokunuşunda (unlockAudio) etkinleştirilir.
 */
class SoundEffectsEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlockAudio(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playNoiseBurst(durationSec: number, gainAmount: number, bandpassHz = 1800): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      channel[i] = Math.random() * 2 - 1;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = bandpassHz;
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(gainAmount, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    source.start(now);
    source.stop(now + durationSec);
  }

  /**
   * Bas-Konuş tuşuna basıldığında telsiz açılış çift tonlu bip + kısa statik parazit sesi
   */
  public playPttOpen(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const { PTT_OPEN_FREQ_1, PTT_OPEN_FREQ_2, PTT_BEEP_DURATION_SEC, STATIC_BURST_DURATION_SEC, STATIC_GAIN } =
      GAME_CONFIG.AUDIO;
    const now = ctx.currentTime;

    this.playNoiseBurst(STATIC_BURST_DURATION_SEC, STATIC_GAIN, 2100);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(PTT_OPEN_FREQ_1, now);
    osc.frequency.setValueAtTime(PTT_OPEN_FREQ_2, now + PTT_BEEP_DURATION_SEC * 0.5);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + PTT_BEEP_DURATION_SEC);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + PTT_BEEP_DURATION_SEC);
  }

  /**
   * Bas-Konuş tuşu bırakıldığında telsiz kapanış ("roger beep") ve parazit kesilme sesi
   */
  public playPttClose(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const { PTT_CLOSE_FREQ_1, PTT_CLOSE_FREQ_2, PTT_BEEP_DURATION_SEC, STATIC_BURST_DURATION_SEC, STATIC_GAIN } =
      GAME_CONFIG.AUDIO;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(PTT_CLOSE_FREQ_1, now);
    osc.frequency.setValueAtTime(PTT_CLOSE_FREQ_2, now + PTT_BEEP_DURATION_SEC * 0.55);

    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + PTT_BEEP_DURATION_SEC);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + PTT_BEEP_DURATION_SEC);

    this.playNoiseBurst(STATIC_BURST_DURATION_SEC, STATIC_GAIN * 1.1, 1650);
  }

  /**
   * Bölüm 1 taş karoya basma sesi
   */
  public playStoneStep(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(GAME_CONFIG.AUDIO.STEP_BASE_FREQ, now);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.11);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);

    this.playNoiseBurst(0.045, 0.03, 700);
  }

  /**
   * Bölüm 2 dikilitaş döndürme taş sürtünme sesi
   */
  public playObeliskRotate(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(130, now);
    osc.frequency.linearRampToValueAtTime(GAME_CONFIG.AUDIO.ROTATE_BASE_FREQ, now + 0.14);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);

    this.playNoiseBurst(0.11, 0.035, 520);
  }

  /**
   * Bölüm 3 altın teraziye ağırlık koyma/alma tınısı
   */
  public playWeightClink(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(GAME_CONFIG.AUDIO.SCALE_CLINK_FREQ, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.09);

    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  /**
   * Bölüm 9 taş org borusu rüzgar/nota sesi
   */
  public playOrganPipeNote(pitchIndex: number, delaySec = 0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const freqs = GAME_CONFIG.CHAPTER_9.PITCH_FREQS_HZ;
    const freq = freqs[Math.max(0, Math.min(freqs.length - 1, pitchIndex))];
    const start = ctx.currentTime + delaySec;

    const osc = ctx.createOscillator();
    const oscOver = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);

    oscOver.type = 'sine';
    oscOver.frequency.setValueAtTime(freq * 2, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.14, start + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);

    osc.connect(gain);
    oscOver.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    oscOver.start(start);
    osc.stop(start + 0.36);
    oscOver.stop(start + 0.36);
  }

  /**
   * Tuzak tetiklenme ve meşale sönme uğultusu
   */
  public playTrapTriggered(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(
      GAME_CONFIG.AUDIO.TRAP_RUMBLE_FREQ,
      now + 0.55
    );

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.58);

    this.playNoiseBurst(0.32, 0.09, 600);
  }

  /**
   * Bölüm geçme / zafer antik akoru
   */
  public playVictoryChord(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    GAME_CONFIG.AUDIO.VICTORY_CHORD_HZ.forEach((freq, idx) => {
      const start = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.65);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.68);
    });
  }
}

export const soundEffects = new SoundEffectsEngine();


import type { PlayerId } from '../types/game';
import type { INetworkTransport, WebRtcSignalPayload } from '../types/network';
import { soundEffects } from './soundEffects';

export type WalkieMicPermission = 'IDLE' | 'GRANTED' | 'DENIED' | 'UNSUPPORTED';

export interface WalkieStateSnapshot {
  micPermission: WalkieMicPermission;
  rtcConnected: boolean;
  isTransmitting: boolean;
  peerSpeaking: boolean;
  errorMessage?: string;
}

/**
 * Sıfır Harici Sunucu Bağımlılıklı WebRTC P2P Bas-Konuş (Walkie-Talkie) Yöneticisi.
 * SDP Offer/Answer ve ICE adayları mevcut INetworkTransport üzerinden taşınır;
 * iceServers boş dizi olduğu için aynı Wi-Fi / Hotspot ağında internet olmadan dahi ses iletir.
 */
export class WalkieTalkieManager {
  private readonly localPlayer: PlayerId;
  private readonly remotePlayer: PlayerId;
  private readonly transport: INetworkTransport;

  private pc: RTCPeerConnection | null = null;
  private localStream: MediaStream | null = null;
  private remoteAudioEl: HTMLAudioElement | null = null;
  private pendingCandidates: RTCIceCandidateInit[] = [];
  private unsubTransport: (() => void) | null = null;

  private state: WalkieStateSnapshot = {
    micPermission: 'IDLE',
    rtcConnected: false,
    isTransmitting: false,
    peerSpeaking: false,
  };

  private readonly listeners = new Set<(snapshot: WalkieStateSnapshot) => void>();

  constructor(localPlayer: PlayerId, transport: INetworkTransport) {
    this.localPlayer = localPlayer;
    this.remotePlayer = localPlayer === 'PLAYER_A' ? 'PLAYER_B' : 'PLAYER_A';
    this.transport = transport;

    this.unsubTransport = this.transport.onEvent((event) => {
      if (event.type === 'PTT_STATE' && event.sender === this.remotePlayer) {
        if (event.speaking !== this.state.peerSpeaking) {
          if (event.speaking) {
            soundEffects.playPttOpen();
          } else {
            soundEffects.playPttClose();
          }
          this.updateState({ peerSpeaking: event.speaking });
        }
      }

      if (
        event.type === 'WEBRTC_SIGNAL' &&
        event.target === this.localPlayer &&
        event.sender === this.remotePlayer
      ) {
        void this.handleSignal(event.signal);
      }
    });
  }

  private updateState(patch: Partial<WalkieStateSnapshot>): void {
    this.state = { ...this.state, ...patch };
    for (const fn of this.listeners) {
      fn(this.state);
    }
  }

  public subscribe(listener: (snapshot: WalkieStateSnapshot) => void): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): WalkieStateSnapshot {
    return this.state;
  }

  private sendSignal(signal: WebRtcSignalPayload): void {
    this.transport.sendEvent({
      type: 'WEBRTC_SIGNAL',
      sender: this.localPlayer,
      target: this.remotePlayer,
      signal,
    });
  }

  private ensurePeerConnection(): RTCPeerConnection | null {
    if (typeof RTCPeerConnection === 'undefined') {
      this.updateState({ micPermission: 'UNSUPPORTED' });
      return null;
    }

    if (this.pc) {
      return this.pc;
    }

    const iceServers: RTCIceServer[] =
      this.transport.mode === 'ONLINE_CLOUD'
        ? [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
          ]
        : [];
    const pc = new RTCPeerConnection({ iceServers });
    this.pc = pc;

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        this.sendSignal({
          kind: 'ICE',
          candidate: ev.candidate.toJSON(),
        });
      }
    };

    pc.onconnectionstatechange = () => {
      const connected =
        pc.connectionState === 'connected' || pc.iceConnectionState === 'connected';
      this.updateState({ rtcConnected: connected });
    };

    pc.oniceconnectionstatechange = () => {
      const connected =
        pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed';
      this.updateState({ rtcConnected: connected });
    };

    pc.ontrack = (ev) => {
      const [stream] = ev.streams;
      if (!stream) return;
      if (!this.remoteAudioEl) {
        const audio = document.createElement('audio');
        audio.autoplay = true;
        audio.setAttribute('playsinline', 'true');
        this.remoteAudioEl = audio;
      }
      this.remoteAudioEl.srcObject = stream;
      void this.remoteAudioEl.play().catch(() => {});
    };

    if (this.localStream) {
      for (const track of this.localStream.getAudioTracks()) {
        pc.addTrack(track, this.localStream);
      }
    } else if (typeof pc.addTransceiver === 'function') {
      // İlk Offer/Answer el sıkışmasında ses m-line'ının hazır olması için sendrecv transceiver ekle
      pc.addTransceiver('audio', { direction: 'sendrecv' });
    }

    return pc;
  }

  /**
   * iOS Safari / Android Chrome kullanıcı dokunuşuyla (user gesture) mikrofonu hazırlar.
   */
  public async ensureMicrophoneReady(): Promise<boolean> {
    soundEffects.unlockAudio();

    // Tek ekranda yan yana (Split-Screen Debug) modunda aynı cihazda yankı olmaması için simüle telsiz
    if (this.transport.mode === 'LOCAL_DEBUG_SPLIT') {
      this.updateState({
        micPermission: 'GRANTED',
        rtcConnected: true,
        errorMessage: undefined,
      });
      return true;
    }

    if (this.localStream) {
      return true;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      // HTTP LAN ortamında tarayıcı getUserMedia kısıtı varsa görsel/bip PTT yine çalışır
      this.updateState({
        micPermission: 'UNSUPPORTED',
        errorMessage:
          'Tarayıcı güvenli olmayan HTTP bağlantısında mikrofona izin vermedi (telsiz sinyali aktif).',
      });
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });

      for (const track of stream.getAudioTracks()) {
        track.enabled = false; // Basılı tutana kadar kapalı
      }

      this.localStream = stream;
      this.updateState({
        micPermission: 'GRANTED',
        errorMessage: undefined,
      });

      const pc = this.ensurePeerConnection();
      if (pc) {
        const audioTrack = stream.getAudioTracks()[0];
        if (audioTrack) {
          const audioSender = pc
            .getSenders()
            .find((s) => s.track?.kind === 'audio' || !s.track);
          if (audioSender && typeof audioSender.replaceTrack === 'function') {
            await audioSender.replaceTrack(audioTrack);
            if (pc.connectionState !== 'connected' && pc.signalingState === 'stable') {
              await this.initiateOffer();
            }
          } else {
            pc.addTrack(audioTrack, stream);
            await this.initiateOffer();
          }
        }
      }

      return true;
    } catch {
      this.updateState({
        micPermission: 'DENIED',
        errorMessage: 'Mikrofon izni reddedildi. Telsiz uyarı sinyali modunda çalışıyor.',
      });
      return false;
    }
  }

  private async initiateOffer(): Promise<void> {
    const pc = this.ensurePeerConnection();
    if (!pc) return;
    try {
      const offer = await pc.createOffer({
        offerToReceiveAudio: true,
      });
      await pc.setLocalDescription(offer);
      this.sendSignal({
        kind: 'OFFER',
        sdp: offer,
      });
    } catch {
      // Eş zamanlı offer çakışmalarında sessizce devam et
    }
  }

  private async handleSignal(signal: WebRtcSignalPayload): Promise<void> {
    if (this.transport.mode === 'LOCAL_DEBUG_SPLIT') return;

    const pc = this.ensurePeerConnection();
    if (!pc) return;

    try {
      if (signal.kind === 'READY_FOR_AUDIO') {
        if (this.localPlayer === 'PLAYER_A') {
          await this.initiateOffer();
        }
        return;
      }

      if (signal.kind === 'OFFER') {
        await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
        await this.flushPendingIce();
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        this.sendSignal({
          kind: 'ANSWER',
          sdp: answer,
        });
        return;
      }

      if (signal.kind === 'ANSWER') {
        if (pc.signalingState === 'have-local-offer') {
          await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
          await this.flushPendingIce();
        }
        return;
      }

      if (signal.kind === 'ICE') {
        if (pc.remoteDescription) {
          await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
        } else {
          this.pendingCandidates.push(signal.candidate);
        }
      }
    } catch {
      // Ağ geçişi sırasında oluşabilecek geçici SDP hatalarını yut
    }
  }

  private async flushPendingIce(): Promise<void> {
    if (!this.pc || !this.pc.remoteDescription) return;
    while (this.pendingCandidates.length > 0) {
      const cand = this.pendingCandidates.shift();
      if (cand) {
        await this.pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
      }
    }
  }

  /**
   * "BAS VE KONUŞ" butonuna basılı tutulduğunda çağrılır.
   */
  public async startTransmitting(): Promise<void> {
    if (this.state.isTransmitting) return;

    soundEffects.unlockAudio();
    soundEffects.playPttOpen();

    if (this.state.micPermission === 'IDLE') {
      await this.ensureMicrophoneReady();
    }

    if (this.localStream) {
      for (const track of this.localStream.getAudioTracks()) {
        track.enabled = true;
      }
    }

    if (this.remoteAudioEl) {
      void this.remoteAudioEl.play().catch(() => {});
    }

    this.updateState({ isTransmitting: true });
    this.transport.sendEvent({
      type: 'PTT_STATE',
      sender: this.localPlayer,
      speaking: true,
    });
  }

  /**
   * "BAS VE KONUŞ" butonundan parmak çekildiğinde çağrılır.
   */
  public stopTransmitting(): void {
    if (!this.state.isTransmitting) return;

    if (this.localStream) {
      for (const track of this.localStream.getAudioTracks()) {
        track.enabled = false;
      }
    }

    soundEffects.playPttClose();
    this.updateState({ isTransmitting: false });
    this.transport.sendEvent({
      type: 'PTT_STATE',
      sender: this.localPlayer,
      speaking: false,
    });
  }

  public announceReady(): void {
    if (this.transport.mode === 'LOCAL_DEBUG_SPLIT') return;
    this.ensurePeerConnection();
    this.sendSignal({ kind: 'READY_FOR_AUDIO' });
  }

  public destroy(): void {
    this.stopTransmitting();
    if (this.unsubTransport) {
      this.unsubTransport();
      this.unsubTransport = null;
    }
    if (this.localStream) {
      for (const track of this.localStream.getTracks()) {
        track.stop();
      }
      this.localStream = null;
    }
    if (this.pc) {
      this.pc.close();
      this.pc = null;
    }
    if (this.remoteAudioEl) {
      this.remoteAudioEl.srcObject = null;
      this.remoteAudioEl = null;
    }
  }
}


import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEffects } from './audio/soundEffects';
import { WalkieTalkieManager } from './audio/walkieTalkie';
import { Chapter1Explorer } from './components/explorer/Chapter1Explorer';
import { Chapter2Explorer } from './components/explorer/Chapter2Explorer';
import { Chapter3Explorer } from './components/explorer/Chapter3Explorer';
import { Chapter4Explorer } from './components/explorer/Chapter4Explorer';
import { Chapter5Explorer } from './components/explorer/Chapter5Explorer';
import { Chapter6Explorer } from './components/explorer/Chapter6Explorer';
import { Chapter7Explorer } from './components/explorer/Chapter7Explorer';
import { Chapter8Explorer } from './components/explorer/Chapter8Explorer';
import { Chapter9Explorer } from './components/explorer/Chapter9Explorer';
import { Chapter10Dual } from './components/explorer/Chapter10Dual';
import { PapyrusViewer } from './components/guide/PapyrusViewer';
import { LobbyScreen } from './components/lobby/LobbyScreen';
import { RoleTransitionModal } from './components/shared/RoleTransitionModal';
import { TorchHealthBar } from './components/shared/TorchHealthBar';
import { WalkieTalkieBar } from './components/shared/WalkieTalkieBar';
import { GAME_CONFIG } from './config/gameConfig';
import {
  applyGameAction,
  createInitialRoomState,
  markPlayerConnected,
} from './core/gameEngine';
import { generateChapterPuzzle } from './core/generators/chapterRegistry';
import { LocalDebugTransport } from './network/LocalDebugTransport';
import { getDefaultLanWsUrl, LocalLanTransport } from './network/LocalLanTransport';
import { OnlineCloudTransport } from './network/OnlineCloudTransport';
import type {
  Chapter10PuzzleState,
  Chapter1PuzzleState,
  Chapter2PuzzleState,
  Chapter3PuzzleState,
  Chapter4PuzzleState,
  Chapter5PuzzleState,
  Chapter6PuzzleState,
  Chapter7PuzzleState,
  Chapter8PuzzleState,
  Chapter9PuzzleState,
  PersistedSession,
  PlayerId,
  RoomState,
} from './types/game';
import type {
  GameAction,
  INetworkTransport,
  TransportConnectionStatus,
} from './types/network';
import type {
  Chapter10Data,
  Chapter1Data,
  Chapter2Data,
  Chapter3Data,
  Chapter4Data,
  Chapter5Data,
  Chapter6Data,
  Chapter7Data,
  Chapter8Data,
  Chapter9Data,
} from './types/puzzles';

/**
 * Oyun sırasında mobil ekranın kapanmasını önleyen Screen Wake Lock kancası
 * (desteklemeyen tarayıcılarda güvenli fallback ile çalışır).
 */
function useScreenWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    let sentinel: WakeLockSentinel | null = null;
    let cancelled = false;

    const requestLock = async () => {
      try {
        if ('wakeLock' in navigator && navigator.wakeLock) {
          sentinel = await navigator.wakeLock.request('screen');
          if (cancelled && sentinel) {
            await sentinel.release();
          }
        }
      } catch {
        // iOS düşük güç modu vb. durumlarda sessizce devam et
      }
    };

    void requestLock();

    const onVisibility = () => {
      if (document.visibilityState === 'visible' && active) {
        void requestLock();
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibility);
      if (sentinel) {
        void sentinel.release().catch(() => {});
      }
    };
  }, [active]);
}

function saveSessionToStorage(session: PersistedSession | null): void {
  try {
    if (!session) {
      sessionStorage.removeItem(GAME_CONFIG.NETWORK.SESSION_STORAGE_KEY);
    } else {
      sessionStorage.setItem(
        GAME_CONFIG.NETWORK.SESSION_STORAGE_KEY,
        JSON.stringify(session)
      );
    }
  } catch {
    // Depolama erişim kısıtlarında yoksay
  }
}

function loadSessionFromStorage(): PersistedSession | null {
  try {
    const raw = sessionStorage.getItem(GAME_CONFIG.NETWORK.SESSION_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedSession;
  } catch {
    return null;
  }
}

function playSoundCue(
  cue?: 'STEP' | 'ROTATE' | 'WEIGHT' | 'TRAP' | 'VICTORY' | 'GAME_OVER'
): void {
  if (!cue) return;
  switch (cue) {
    case 'STEP':
      soundEffects.playStoneStep();
      break;
    case 'ROTATE':
      soundEffects.playObeliskRotate();
      break;
    case 'WEIGHT':
      soundEffects.playWeightClink();
      break;
    case 'TRAP':
    case 'GAME_OVER':
      soundEffects.playTrapTriggered();
      break;
    case 'VICTORY':
      soundEffects.playVictoryChord();
      break;
  }
}

interface PlayerSessionViewportProps {
  playerId: PlayerId;
  transport: INetworkTransport;
  initialRoomState: RoomState;
  mutePassiveSyncSounds?: boolean;
  onExitSession?: () => void;
}

const PlayerSessionViewport: React.FC<PlayerSessionViewportProps> = ({
  playerId,
  transport,
  initialRoomState,
  mutePassiveSyncSounds = false,
  onExitSession,
}) => {
  const [roomState, setRoomState] = useState<RoomState>(initialRoomState);
  const [connStatus, setConnStatus] = useState<TransportConnectionStatus>(
    transport.getStatus()
  );
  const stateRef = useRef<RoomState>(initialRoomState);
  stateRef.current = roomState;

  const walkieManager = useMemo(
    () => new WalkieTalkieManager(playerId, transport),
    [playerId, transport]
  );

  useEffect(() => {
    walkieManager.announceReady();
    return () => {
      walkieManager.destroy();
    };
  }, [walkieManager]);

  useEffect(() => {
    const unsubStatus = transport.onStatusChange(setConnStatus);
    const unsubEvent = transport.onEvent((event) => {
      if (event.type === 'STATE_SYNC') {
        const prev = stateRef.current;
        const next = event.state;

        if (!mutePassiveSyncSounds) {
          if (next.remainingLives < prev.remainingLives) {
            soundEffects.playTrapTriggered();
          } else if (
            (prev.phase !== 'CHAPTER_COMPLETE' &&
              next.phase === 'CHAPTER_COMPLETE') ||
            (prev.phase !== 'VICTORY' && next.phase === 'VICTORY')
          ) {
            soundEffects.playVictoryChord();
          }
        }

        stateRef.current = next;
        setRoomState(next);
        return;
      }

      if (event.type === 'PEER_CONNECTION_CHANGED') {
        if (playerId === 'PLAYER_A') {
          const updated = markPlayerConnected(
            stateRef.current,
            event.playerId,
            event.connected
          );
          stateRef.current = updated;
          setRoomState(updated);
          transport.sendEvent({ type: 'STATE_SYNC', state: updated });
        }
        return;
      }

      // PLAYER_A oda otoritesidir: PLAYER_B'den gelen aksiyonları işler ve kesin durumu yayınlar
      if (event.type === 'GAME_ACTION' && playerId === 'PLAYER_A') {
        const result = applyGameAction(
          stateRef.current,
          event.sender,
          event.action
        );
        stateRef.current = result.state;
        setRoomState(result.state);
        if (!mutePassiveSyncSounds) {
          playSoundCue(result.soundCue);
        }
        transport.sendEvent({
          type: 'STATE_SYNC',
          state: result.state,
        });
      }
    });

    return () => {
      unsubStatus();
      unsubEvent();
    };
  }, [playerId, transport, mutePassiveSyncSounds]);

  // Tuzak cezası ekranında belirli süre sonra otomatik bölüm sıfırlaması da desteklenir
  useEffect(() => {
    if (playerId !== 'PLAYER_A' || roomState.phase !== 'TRAP_PENALTY') {
      return;
    }
    const timer = window.setTimeout(() => {
      if (stateRef.current.phase === 'TRAP_PENALTY') {
        const res = applyGameAction(stateRef.current, 'PLAYER_A', {
          type: 'RESET_CHAPTER',
        });
        stateRef.current = res.state;
        setRoomState(res.state);
        transport.sendEvent({ type: 'STATE_SYNC', state: res.state });
      }
    }, GAME_CONFIG.NETWORK.TRAP_PENALTY_DISPLAY_MS + 1600);

    return () => window.clearTimeout(timer);
  }, [playerId, roomState.phase, transport]);

  const dispatchAction = useCallback(
    (action: GameAction) => {
      walkieManager.unlockPlayback();

      if (playerId === 'PLAYER_A') {
        const result = applyGameAction(stateRef.current, 'PLAYER_A', action);
        stateRef.current = result.state;
        setRoomState(result.state);
        playSoundCue(result.soundCue);
        transport.sendEvent({
          type: 'STATE_SYNC',
          state: result.state,
        });
        return;
      }

      // PLAYER_B: Yeni rastgele seed üreten RESTART_GAME dışındaki aksiyonları sıfır gecikme için iyimser uygular
      if (action.type !== 'RESTART_GAME') {
        const optimistic = applyGameAction(
          stateRef.current,
          'PLAYER_B',
          action
        );
        stateRef.current = optimistic.state;
        setRoomState(optimistic.state);
        playSoundCue(optimistic.soundCue);
      }

      transport.sendEvent({
        type: 'GAME_ACTION',
        sender: 'PLAYER_B',
        action,
      });
    },
    [playerId, transport]
  );

  // Deterministik yerel bulmaca üretimi: Ağdan harita taşınmaz, (roomSeed, currentChapter, attemptIndex) ile üretilir
  const puzzleData = useMemo(
    () =>
      generateChapterPuzzle(
        roomState.currentChapter,
        roomState.roomSeed,
        roomState.attemptIndex
      ),
    [roomState.currentChapter, roomState.roomSeed, roomState.attemptIndex]
  );

  const myRole = roomState.roles[playerId];
  const partnerId: PlayerId = playerId === 'PLAYER_A' ? 'PLAYER_B' : 'PLAYER_A';
  const peerConnected = roomState.connectedPlayers[partnerId];

  return (
    <div className="device-viewport">
      <TorchHealthBar
        remainingLives={roomState.remainingLives}
        maxLives={roomState.maxLives}
        currentChapter={roomState.currentChapter}
        playerId={playerId}
        role={myRole}
        roomCode={roomState.roomCode}
        peerConnected={peerConnected}
        connectionStatus={connStatus}
        onExitToLobby={onExitSession}
      />

      <div className="viewport-body">
        {myRole === 'GUIDE' ? (
          <PapyrusViewer
            title={puzzleData.papyrusTitle}
            subtitle={puzzleData.papyrusSubtitle}
            rules={puzzleData.papyrusRules}
          />
        ) : (
          <>
            {puzzleData.chapterNumber === 1 && (
              <Chapter1Explorer
                data={puzzleData as Chapter1Data}
                puzzleState={
                  roomState.puzzleState as unknown as Chapter1PuzzleState
                }
                onMoveStep={(target) =>
                  dispatchAction({ type: 'MOVE_STEP', target })
                }
              />
            )}

            {puzzleData.chapterNumber === 2 && (
              <Chapter2Explorer
                data={puzzleData as Chapter2Data}
                puzzleState={
                  roomState.puzzleState as unknown as Chapter2PuzzleState
                }
                onRotateObelisk={(obeliskIndex, clockwise) =>
                  dispatchAction({
                    type: 'ROTATE_OBELISK',
                    obeliskIndex,
                    clockwise,
                  })
                }
                onSubmitSeal={() => dispatchAction({ type: 'SUBMIT_PUZZLE' })}
              />
            )}

            {puzzleData.chapterNumber === 3 && (
              <Chapter3Explorer
                data={puzzleData as Chapter3Data}
                puzzleState={
                  roomState.puzzleState as unknown as Chapter3PuzzleState
                }
                onAddWeight={(symbol) =>
                  dispatchAction({
                    type: 'TOGGLE_WEIGHT',
                    operation: 'ADD',
                    symbol,
                  })
                }
                onRemoveWeight={(panIndex) =>
                  dispatchAction({
                    type: 'TOGGLE_WEIGHT',
                    operation: 'REMOVE',
                    panIndex,
                  })
                }
                onClearRightPan={() =>
                  dispatchAction({
                    type: 'TOGGLE_WEIGHT',
                    operation: 'CLEAR',
                  })
                }
                onWeighScale={() => dispatchAction({ type: 'SUBMIT_PUZZLE' })}
              />
            )}

            {puzzleData.chapterNumber === 4 && (
              <Chapter4Explorer
                data={puzzleData as Chapter4Data}
                puzzleState={
                  roomState.puzzleState as unknown as Chapter4PuzzleState
                }
                onSetValveLevel={(valveIndex, level) =>
                  dispatchAction({
                    type: 'SET_VALVE_LEVEL',
                    valveIndex,
                    level,
                  })
                }
                onSubmit={() => dispatchAction({ type: 'SUBMIT_PUZZLE' })}
              />
            )}

            {puzzleData.chapterNumber === 5 && (
              <Chapter5Explorer
                data={puzzleData as Chapter5Data}
                puzzleState={
                  roomState.puzzleState as unknown as Chapter5PuzzleState
                }
                onToggleMirror={(row, col) =>
                  dispatchAction({ type: 'TOGGLE_MIRROR', row, col })
                }
                onSubmit={() => dispatchAction({ type: 'SUBMIT_PUZZLE' })}
              />
            )}

            {puzzleData.chapterNumber === 6 && (
              <Chapter6Explorer
                data={puzzleData as Chapter6Data}
                puzzleState={
                  roomState.puzzleState as unknown as Chapter6PuzzleState
                }
                onCycleLid={(jarIndex) =>
                  dispatchAction({ type: 'CYCLE_CANOPIC_LID', jarIndex })
                }
                onSubmit={() => dispatchAction({ type: 'SUBMIT_PUZZLE' })}
              />
            )}

            {puzzleData.chapterNumber === 7 && (
              <Chapter7Explorer
                data={puzzleData as Chapter7Data}
                puzzleState={
                  roomState.puzzleState as unknown as Chapter7PuzzleState
                }
                onAdjustGate={(gateIndex, delta) =>
                  dispatchAction({ type: 'ADJUST_FLOOD_GATE', gateIndex, delta })
                }
                onSubmit={() => dispatchAction({ type: 'SUBMIT_PUZZLE' })}
              />
            )}

            {puzzleData.chapterNumber === 8 && (
              <Chapter8Explorer
                data={puzzleData as Chapter8Data}
                puzzleState={
                  roomState.puzzleState as unknown as Chapter8PuzzleState
                }
                onRotateRing={(ringIndex, delta) =>
                  dispatchAction({ type: 'ROTATE_STAR_RING', ringIndex, delta })
                }
                onSubmit={() => dispatchAction({ type: 'SUBMIT_PUZZLE' })}
              />
            )}

            {puzzleData.chapterNumber === 9 && (
              <Chapter9Explorer
                data={puzzleData as Chapter9Data}
                puzzleState={
                  roomState.puzzleState as unknown as Chapter9PuzzleState
                }
                onSetPipePitch={(pipeIndex, pitch) =>
                  dispatchAction({ type: 'SET_PIPE_PITCH', pipeIndex, pitch })
                }
                onSubmit={() => dispatchAction({ type: 'SUBMIT_PUZZLE' })}
              />
            )}

            {puzzleData.chapterNumber === 10 && (
              <Chapter10Dual
                data={puzzleData as Chapter10Data}
                puzzleState={
                  roomState.puzzleState as unknown as Chapter10PuzzleState
                }
                playerId={playerId}
                onCycleDial={(dialIndex) =>
                  dispatchAction({ type: 'CYCLE_DUAL_DIAL', dialIndex })
                }
                onToggleLock={() => dispatchAction({ type: 'TOGGLE_DUAL_LOCK' })}
              />
            )}
          </>
        )}

        <RoleTransitionModal
          state={roomState}
          playerId={playerId}
          onReadyForChapter={() =>
            dispatchAction({ type: 'READY_FOR_CHAPTER' })
          }
          onNextChapter={() => dispatchAction({ type: 'NEXT_CHAPTER' })}
          onRecoverFromTrap={() => dispatchAction({ type: 'RESET_CHAPTER' })}
          onRestartGame={() => dispatchAction({ type: 'RESTART_GAME' })}
          onReturnLobby={() => onExitSession?.()}
        />
      </div>

      <WalkieTalkieBar manager={walkieManager} playerId={playerId} />
    </div>
  );
};

interface ActiveSingleSession {
  kind: 'SINGLE';
  playerId: PlayerId;
  transport: INetworkTransport;
  initialState: RoomState;
  lanJoinUrl?: string;
}

interface ActiveSplitDebugSession {
  kind: 'SPLIT_DEBUG';
  transportA: LocalDebugTransport;
  transportB: LocalDebugTransport;
  initialState: RoomState;
}

type ActiveSession = ActiveSingleSession | ActiveSplitDebugSession;

export const App: React.FC = () => {
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [waitingState, setWaitingState] = useState<{
    roomCode: string;
    lanJoinUrl: string | null;
    transport: INetworkTransport;
  } | null>(null);
  const [lobbyError, setLobbyError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [mobileSplitFocus, setMobileSplitFocus] = useState<'BOTH' | 'PLAYER_A' | 'PLAYER_B'>('BOTH');

  useScreenWakeLock(session !== null || waitingState !== null);

  // İlk kullanıcı dokunuşunda iOS Safari Web Audio motorunu uyandır
  useEffect(() => {
    const unlock = () => soundEffects.unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  // Sayfa yenilendiğinde veya iOS Safari arka plandan döndüğünde sessionStorage üzerinden otomatik kurtarma
  useEffect(() => {
    const persisted = loadSessionFromStorage();
    if (!persisted) return;

    let cancelled = false;
    const restore = async () => {
      setIsBusy(true);
      try {
        if (persisted.transportMode === 'LOCAL_LAN') {
          const lan = new LocalLanTransport();
          await lan.connect(persisted.wsUrl ?? getDefaultLanWsUrl());
          const res = await lan.reconnectRoom(
            persisted.roomCode,
            persisted.playerId,
            persisted.reconnectToken
          );
          if (!cancelled && res.state) {
            setSession({
              kind: 'SINGLE',
              playerId: res.playerId,
              transport: lan,
              initialState: res.state,
            });
          }
        } else if (persisted.transportMode === 'LOCAL_DEBUG_TAB') {
          const dbg = new LocalDebugTransport('LOCAL_DEBUG_TAB');
          const res = await dbg.reconnectRoom(
            persisted.roomCode,
            persisted.playerId,
            persisted.reconnectToken
          );
          if (!cancelled && res.state) {
            setSession({
              kind: 'SINGLE',
              playerId: res.playerId,
              transport: dbg,
              initialState: res.state,
            });
          }
        }
      } catch {
        saveSessionToStorage(null);
      } finally {
        if (!cancelled) setIsBusy(false);
      }
    };

    void restore();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleExitToLobby = useCallback(() => {
    if (session) {
      if (session.kind === 'SINGLE') {
        session.transport.disconnect();
      } else {
        session.transportA.disconnect();
        session.transportB.disconnect();
      }
    }
    if (waitingState) {
      waitingState.transport.disconnect();
    }
    saveSessionToStorage(null);
    setWaitingState(null);
    setSession(null);
    setLobbyError(null);
  }, [session, waitingState]);

  // 1. GELİŞTİRİCİ TEST MODU: TEK EKRANDA YAN YANA (OYUNCU A | OYUNCU B)
  const handleStartSplitDebug = async () => {
    soundEffects.unlockAudio();
    setLobbyError(null);
    const { transportA, transportB } =
      LocalDebugTransport.createSplitScreenPair();
    const seedState = createInitialRoomState(undefined, undefined, true);
    const created = await transportA.createRoom(seedState);
    const joined = await transportB.joinRoom(created.roomCode, 'PLAYER_B');

    saveSessionToStorage(null);
    setSession({
      kind: 'SPLIT_DEBUG',
      transportA,
      transportB,
      initialState: joined.state ?? created.initialState ?? seedState,
    });
  };

  // 2. ÇİFT SEKME TEST MODU (BROADCAST CHANNEL)
  const handleCreateTabDebugRoom = async () => {
    soundEffects.unlockAudio();
    setLobbyError(null);
    const transport = new LocalDebugTransport('LOCAL_DEBUG_TAB');
    const seedState = createInitialRoomState();
    const res = await transport.createRoom(seedState);
    const initial = res.initialState ?? seedState;

    saveSessionToStorage({
      roomCode: res.roomCode,
      playerId: 'PLAYER_A',
      reconnectToken: res.reconnectToken,
      transportMode: 'LOCAL_DEBUG_TAB',
    });

    const unsub = transport.onEvent((ev) => {
      if (
        (ev.type === 'STATE_SYNC' && ev.state.connectedPlayers.PLAYER_B) ||
        (ev.type === 'PEER_CONNECTION_CHANGED' &&
          ev.playerId === 'PLAYER_B' &&
          ev.connected)
      ) {
        unsub();
        const activeState =
          ev.type === 'STATE_SYNC'
            ? ev.state
            : markPlayerConnected(initial, 'PLAYER_B', true);
        setWaitingState(null);
        setSession({
          kind: 'SINGLE',
          playerId: 'PLAYER_A',
          transport,
          initialState: activeState,
        });
      }
    });

    setWaitingState({
      roomCode: res.roomCode,
      lanJoinUrl: `${window.location.origin}${window.location.pathname}?room=${res.roomCode}`,
      transport,
    });
  };

  const handleJoinTabDebugRoom = async (code: string) => {
    soundEffects.unlockAudio();
    setLobbyError(null);
    try {
      const transport = new LocalDebugTransport('LOCAL_DEBUG_TAB');
      const res = await transport.joinRoom(code, 'PLAYER_B');
      if (!res.state) {
        throw new Error('Oda durumu okunamadı.');
      }
      saveSessionToStorage({
        roomCode: res.roomCode,
        playerId: res.playerId,
        reconnectToken: res.reconnectToken,
        transportMode: 'LOCAL_DEBUG_TAB',
      });
      setSession({
        kind: 'SINGLE',
        playerId: res.playerId,
        transport,
        initialState: res.state,
      });
    } catch (err) {
      setLobbyError(
        err instanceof Error ? err.message : 'Test odasına katılınamadı.'
      );
    }
  };

  // 3. ONLINE BULUT P2P (SUNUCUSUZ / VERCEL) ODA KURMA & KATILMA
  const handleCreateCloudRoom = async () => {
    soundEffects.unlockAudio();
    setLobbyError(null);
    setIsBusy(true);

    try {
      const transport = new OnlineCloudTransport();
      const seedState = createInitialRoomState();
      const res = await transport.createRoom(seedState);

      saveSessionToStorage(null);

      const unsub = transport.onEvent((ev) => {
        if (
          ev.type === 'STATE_SYNC' &&
          ev.state.connectedPlayers.PLAYER_A &&
          ev.state.connectedPlayers.PLAYER_B
        ) {
          unsub();
          setWaitingState(null);
          setSession({
            kind: 'SINGLE',
            playerId: 'PLAYER_A',
            transport,
            initialState: ev.state,
            lanJoinUrl: res.lanJoinUrl,
          });
        }
      });

      setWaitingState({
        roomCode: res.roomCode,
        lanJoinUrl: res.lanJoinUrl ?? null,
        transport,
      });
    } catch (err) {
      setLobbyError(
        err instanceof Error ? err.message : 'Online P2P oda kurulamadı.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleJoinCloudRoom = async (code: string) => {
    soundEffects.unlockAudio();
    setLobbyError(null);
    setIsBusy(true);

    try {
      const transport = new OnlineCloudTransport();
      const res = await transport.joinRoom(code);
      if (!res.state) {
        throw new Error('Online oda verisi alınamadı.');
      }

      saveSessionToStorage(null);
      setSession({
        kind: 'SINGLE',
        playerId: res.playerId,
        transport,
        initialState: res.state,
      });
    } catch (err) {
      setLobbyError(
        err instanceof Error ? err.message : 'Online odaya katılınamadı.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  // 4. YEREL AĞ (WI-FI / HOTSPOT) ODA KURMA & KATILMA
  const handleCreateLanRoom = async (wsUrl: string) => {
    soundEffects.unlockAudio();
    setLobbyError(null);
    setIsBusy(true);

    try {
      const transport = new LocalLanTransport();
      await transport.connect(wsUrl);
      const seedState = createInitialRoomState();
      const res = await transport.createRoom(seedState);

      saveSessionToStorage({
        roomCode: res.roomCode,
        playerId: res.playerId,
        reconnectToken: res.reconnectToken,
        transportMode: 'LOCAL_LAN',
        wsUrl,
      });

      const unsub = transport.onEvent((ev) => {
        if (
          ev.type === 'STATE_SYNC' &&
          ev.state.connectedPlayers.PLAYER_A &&
          ev.state.connectedPlayers.PLAYER_B
        ) {
          unsub();
          setWaitingState(null);
          setSession({
            kind: 'SINGLE',
            playerId: 'PLAYER_A',
            transport,
            initialState: ev.state,
            lanJoinUrl: res.lanJoinUrl,
          });
        }
      });

      setWaitingState({
        roomCode: res.roomCode,
        lanJoinUrl: res.lanJoinUrl ?? null,
        transport,
      });
    } catch (err) {
      setLobbyError(
        err instanceof Error
          ? err.message
          : 'Yerel sunucuya bağlanılamadı.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleJoinLanRoom = async (code: string, wsUrl: string) => {
    soundEffects.unlockAudio();
    setLobbyError(null);
    setIsBusy(true);

    try {
      const transport = new LocalLanTransport();
      await transport.connect(wsUrl);
      const res = await transport.joinRoom(code);
      if (!res.state) {
        throw new Error('Oda verisi alınamadı.');
      }

      saveSessionToStorage({
        roomCode: res.roomCode,
        playerId: res.playerId,
        reconnectToken: res.reconnectToken,
        transportMode: 'LOCAL_LAN',
        wsUrl,
      });

      setSession({
        kind: 'SINGLE',
        playerId: res.playerId,
        transport,
        initialState: res.state,
      });
    } catch (err) {
      setLobbyError(
        err instanceof Error ? err.message : 'Odaya katılırken hata oluştu.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  // SPLIT-SCREEN GELİŞTİRİCİ TEST GÖRÜNÜMÜ (OYUNCU A | OYUNCU B YAN YANA)
  if (session?.kind === 'SPLIT_DEBUG') {
    return (
      <div className="split-debug-shell">
        <div className="split-debug-toolbar">
          <span className="split-debug-title">
            ⚡ GELİŞTİRİCİ TEST MODU — ODA #{session.initialState.roomCode} (SEED:{' '}
            {session.initialState.roomSeed})
          </span>
          <div className="split-view-switcher">
            <button
              type="button"
              className={mobileSplitFocus === 'BOTH' ? 'active' : ''}
              onClick={() => setMobileSplitFocus('BOTH')}
            >
              Yan Yana (A | B)
            </button>
            <button
              type="button"
              className={mobileSplitFocus === 'PLAYER_A' ? 'active' : ''}
              onClick={() => setMobileSplitFocus('PLAYER_A')}
            >
              Sadece A
            </button>
            <button
              type="button"
              className={mobileSplitFocus === 'PLAYER_B' ? 'active' : ''}
              onClick={() => setMobileSplitFocus('PLAYER_B')}
            >
              Sadece B
            </button>
          </div>
          <button
            type="button"
            className="split-close-btn"
            onClick={handleExitToLobby}
          >
            Lobiye Dön
          </button>
        </div>

        <div className={`split-panes-grid focus-${mobileSplitFocus.toLowerCase()}`}>
          <div className="split-pane pane-a">
            <PlayerSessionViewport
              playerId="PLAYER_A"
              transport={session.transportA}
              initialRoomState={session.initialState}
              mutePassiveSyncSounds
              onExitSession={handleExitToLobby}
            />
          </div>
          <div className="split-pane pane-b">
            <PlayerSessionViewport
              playerId="PLAYER_B"
              transport={session.transportB}
              initialRoomState={session.initialState}
              mutePassiveSyncSounds
              onExitSession={handleExitToLobby}
            />
          </div>
        </div>
      </div>
    );
  }

  // TEK CİHAZ TAM EKRAN OYUN GÖRÜNÜMÜ (MOBİL / PWA / ÇİFT SEKME)
  if (session?.kind === 'SINGLE') {
    return (
      <div className="single-device-shell">
        <PlayerSessionViewport
          playerId={session.playerId}
          transport={session.transport}
          initialRoomState={session.initialState}
          onExitSession={handleExitToLobby}
        />
      </div>
    );
  }

  return (
    <LobbyScreen
      waitingRoomCode={waitingState?.roomCode ?? null}
      lanJoinUrl={waitingState?.lanJoinUrl ?? null}
      errorMessage={lobbyError}
      isBusy={isBusy}
      onStartSplitDebug={handleStartSplitDebug}
      onCreateTabDebugRoom={handleCreateTabDebugRoom}
      onJoinTabDebugRoom={handleJoinTabDebugRoom}
      onCreateCloudRoom={handleCreateCloudRoom}
      onJoinCloudRoom={handleJoinCloudRoom}
      onCreateLanRoom={handleCreateLanRoom}
      onJoinLanRoom={handleJoinLanRoom}
      onCancelWaitingRoom={handleExitToLobby}
    />
  );
};

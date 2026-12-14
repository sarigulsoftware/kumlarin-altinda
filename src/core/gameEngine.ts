import { GAME_CONFIG } from '../config/gameConfig';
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
  PlayerId,
  RoomState,
} from '../types/game';
import type { GameAction } from '../types/network';
import type {
  CardinalDirection,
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
  MirrorOrientation,
} from '../types/puzzles';
import { traceMirrorRay } from './generators/chapter5Mirrors';
import {
  generateChapterPuzzle,
  getChapterDefinition,
} from './generators/chapterRegistry';
import { generateRoomCode, generateSixDigitSeed } from './prng';

export function buildInitialPuzzleState(
  chapterNumber: number,
  roomSeed: number,
  attemptIndex: number
): Record<string, unknown> {
  const puzzle = generateChapterPuzzle(chapterNumber, roomSeed, attemptIndex);

  if (puzzle.chapterNumber === 1) {
    const state: Chapter1PuzzleState = {
      kind: 'CHAPTER_1',
      currentPos: { ...puzzle.startCoord },
      visitedPath: [{ ...puzzle.startCoord }],
      lastFailedCoord: null,
    };
    return state as unknown as Record<string, unknown>;
  }

  if (puzzle.chapterNumber === 2) {
    const state: Chapter2PuzzleState = {
      kind: 'CHAPTER_2',
      directions: puzzle.obelisks.map((o) => o.initialDirection),
      lastAttemptFailed: false,
    };
    return state as unknown as Record<string, unknown>;
  }

  if (puzzle.chapterNumber === 3) {
    const state: Chapter3PuzzleState = {
      kind: 'CHAPTER_3',
      rightPan: [],
      lastTiltState: null,
    };
    return state as unknown as Record<string, unknown>;
  }

  if (puzzle.chapterNumber === 4) {
    const state: Chapter4PuzzleState = {
      kind: 'CHAPTER_4',
      levels: puzzle.valves.map((v) => v.initialLevel),
    };
    return state as unknown as Record<string, unknown>;
  }

  if (puzzle.chapterNumber === 5) {
    const state: Chapter5PuzzleState = {
      kind: 'CHAPTER_5',
      mirrors: {},
    };
    return state as unknown as Record<string, unknown>;
  }

  if (puzzle.chapterNumber === 6) {
    const state: Chapter6PuzzleState = {
      kind: 'CHAPTER_6',
      lids: puzzle.jars.map((j) => j.initialLid),
    };
    return state as unknown as Record<string, unknown>;
  }

  if (puzzle.chapterNumber === 7) {
    const state: Chapter7PuzzleState = {
      kind: 'CHAPTER_7',
      levels: puzzle.gates.map((g) => g.initialLevel),
    };
    return state as unknown as Record<string, unknown>;
  }

  if (puzzle.chapterNumber === 8) {
    const state: Chapter8PuzzleState = {
      kind: 'CHAPTER_8',
      rotations: puzzle.rings.map((r) => r.initialRotation),
    };
    return state as unknown as Record<string, unknown>;
  }

  if (puzzle.chapterNumber === 9) {
    const state: Chapter9PuzzleState = {
      kind: 'CHAPTER_9',
      pitches: puzzle.pipes.map((p) => p.initialPitch),
    };
    return state as unknown as Record<string, unknown>;
  }

  const ch10 = puzzle as Chapter10Data;
  const state: Chapter10PuzzleState = {
    kind: 'CHAPTER_10',
    playerASymbols: [...ch10.playerAAltar.initialSymbols],
    playerBSymbols: [...ch10.playerBAltar.initialSymbols],
    locked: { PLAYER_A: false, PLAYER_B: false },
  };
  return state as unknown as Record<string, unknown>;
}

export function createInitialRoomState(
  customRoomCode?: string,
  customSeed?: number,
  bothConnected = false
): RoomState {
  const roomCode = customRoomCode ?? generateRoomCode();
  const roomSeed = customSeed ?? generateSixDigitSeed();
  const chapterDef = getChapterDefinition(1);

  return {
    roomCode,
    roomSeed,
    currentChapter: 1,
    attemptIndex: 0,
    phase: bothConnected ? 'ROLE_INTRO' : 'LOBBY',
    remainingLives: GAME_CONFIG.INITIAL_LIVES,
    maxLives: GAME_CONFIG.MAX_LIVES,
    roles: { ...chapterDef.roles },
    readyPlayers: {
      PLAYER_A: false,
      PLAYER_B: false,
    },
    connectedPlayers: {
      PLAYER_A: true,
      PLAYER_B: bothConnected,
    },
    puzzleState: buildInitialPuzzleState(1, roomSeed, 0),
  };
}

export function markPlayerConnected(
  state: RoomState,
  playerId: PlayerId,
  connected: boolean
): RoomState {
  const nextConnected = {
    ...state.connectedPlayers,
    [playerId]: connected,
  };

  let nextPhase = state.phase;
  if (
    state.phase === 'LOBBY' &&
    nextConnected.PLAYER_A &&
    nextConnected.PLAYER_B
  ) {
    nextPhase = 'ROLE_INTRO';
  }

  return {
    ...state,
    phase: nextPhase,
    connectedPlayers: nextConnected,
  };
}

function triggerTrap(state: RoomState, reason: string): RoomState {
  const nextLives = Math.max(0, state.remainingLives - 1);
  if (nextLives <= 0) {
    return {
      ...state,
      remainingLives: 0,
      phase: 'GAME_OVER',
      lastTrapReason: reason,
    };
  }

  return {
    ...state,
    remainingLives: nextLives,
    phase: 'TRAP_PENALTY',
    lastTrapReason: reason,
  };
}

function rotateCardinal(
  current: CardinalDirection,
  clockwise = true
): CardinalDirection {
  const dirs = GAME_CONFIG.CHAPTER_2.DIRECTIONS;
  const idx = dirs.indexOf(current);
  const delta = clockwise ? 1 : -1;
  return dirs[(((idx + delta) % 4) + 4) % 4];
}

export interface EngineStepResult {
  state: RoomState;
  soundCue?: 'STEP' | 'ROTATE' | 'WEIGHT' | 'TRAP' | 'VICTORY' | 'GAME_OVER';
}

export function applyGameAction(
  state: RoomState,
  sender: PlayerId,
  action: GameAction
): EngineStepResult {
  // Yeni oyun başlatma (GAME_OVER veya VICTORY sonrası)
  if (action.type === 'RESTART_GAME') {
    const newSeed = generateSixDigitSeed();
    const fresh = createInitialRoomState(
      state.roomCode,
      newSeed,
      state.connectedPlayers.PLAYER_A && state.connectedPlayers.PLAYER_B
    );
    return {
      state: {
        ...fresh,
        connectedPlayers: { ...state.connectedPlayers },
        phase: 'ROLE_INTRO',
      },
    };
  }

  // Tuzak cezası ekranından bölüm başlangıcına dönüş (RESET_CHAPTER)
  if (action.type === 'RESET_CHAPTER') {
    if (state.phase !== 'TRAP_PENALTY' && state.phase !== 'PLAYING') {
      return { state };
    }
    const nextAttempt =
      state.phase === 'TRAP_PENALTY'
        ? state.attemptIndex + 1
        : state.attemptIndex;
    return {
      state: {
        ...state,
        attemptIndex: nextAttempt,
        phase: 'PLAYING',
        lastTrapReason: undefined,
        puzzleState: buildInitialPuzzleState(
          state.currentChapter,
          state.roomSeed,
          nextAttempt
        ),
      },
    };
  }

  // Bölüm başı rol tanıtım onayı
  if (action.type === 'READY_FOR_CHAPTER') {
    if (state.phase !== 'ROLE_INTRO') {
      return { state };
    }
    const nextReady = {
      ...state.readyPlayers,
      [sender]: true,
    };
    const bothReady = nextReady.PLAYER_A && nextReady.PLAYER_B;
    return {
      state: {
        ...state,
        readyPlayers: nextReady,
        phase: bothReady ? 'PLAYING' : 'ROLE_INTRO',
      },
    };
  }

  // Bölüm tamamlandığında sonraki bölüme geçiş
  if (action.type === 'NEXT_CHAPTER') {
    if (state.phase !== 'CHAPTER_COMPLETE') {
      return { state };
    }
    const nextChapterNum = state.currentChapter + 1;
    if (nextChapterNum > GAME_CONFIG.TOTAL_CHAPTERS) {
      return {
        state: { ...state, phase: 'VICTORY' },
        soundCue: 'VICTORY',
      };
    }

    const nextDef = getChapterDefinition(nextChapterNum);
    if (!nextDef.isImplemented) {
      // İlk sürüm kapsamı: Bölüm 3 tamamlandığında test zafer ekranı açılır
      return {
        state: { ...state, phase: 'VICTORY' },
        soundCue: 'VICTORY',
      };
    }

    return {
      state: {
        ...state,
        currentChapter: nextChapterNum,
        attemptIndex: 0,
        phase: 'ROLE_INTRO',
        roles: { ...nextDef.roles },
        readyPlayers: {
          PLAYER_A: false,
          PLAYER_B: false,
        },
        lastTrapReason: undefined,
        puzzleState: buildInitialPuzzleState(nextChapterNum, state.roomSeed, 0),
      },
    };
  }

  // Buradan sonraki aksiyonlar yalnızca PLAYING aşamasında ve Kaşif (EXPLORER / DUAL) tarafından yapılabilir
  if (state.phase !== 'PLAYING') {
    return { state };
  }

  const senderRole = state.roles[sender];
  if (senderRole !== 'EXPLORER' && senderRole !== 'DUAL') {
    return { state };
  }

  // --- BÖLÜM 1: 7x5 LANETLİ ZEMİN ---
  if (state.currentChapter === 1 && action.type === 'MOVE_STEP') {
    const pState = state.puzzleState as unknown as Chapter1PuzzleState;
    const ch1 = generateChapterPuzzle(
      1,
      state.roomSeed,
      state.attemptIndex
    ) as Chapter1Data;

    const { currentPos, visitedPath } = pState;
    const { target } = action;

    // Yalnızca yatay veya dikey komşu karoya adım atılabilir
    const manhattan =
      Math.abs(target.row - currentPos.row) +
      Math.abs(target.col - currentPos.col);
    if (
      manhattan !== 1 ||
      target.row < 0 ||
      target.row >= ch1.rows ||
      target.col < 0 ||
      target.col >= ch1.cols
    ) {
      return { state };
    }

    const currentStepIdx = visitedPath.length - 1;
    const expectedNext = ch1.safePath[currentStepIdx + 1];
    const previousStep =
      currentStepIdx > 0 ? ch1.safePath[currentStepIdx - 1] : null;

    // Bir adım geri çekilme kontrolü
    if (
      previousStep &&
      target.row === previousStep.row &&
      target.col === previousStep.col
    ) {
      const nextPuzzleState: Chapter1PuzzleState = {
        ...pState,
        currentPos: { ...target },
        visitedPath: visitedPath.slice(0, -1),
        lastFailedCoord: null,
      };
      return {
        state: {
          ...state,
          puzzleState: nextPuzzleState as unknown as Record<string, unknown>,
        },
        soundCue: 'STEP',
      };
    }

    // Doğru ileri adım kontrolü
    if (
      expectedNext &&
      target.row === expectedNext.row &&
      target.col === expectedNext.col
    ) {
      const updatedVisited = [...visitedPath, { ...target }];
      const reachedExit = updatedVisited.length === ch1.safePath.length;

      const nextPuzzleState: Chapter1PuzzleState = {
        ...pState,
        currentPos: { ...target },
        visitedPath: updatedVisited,
        lastFailedCoord: null,
      };

      if (reachedExit) {
        return {
          state: {
            ...state,
            phase: 'CHAPTER_COMPLETE',
            puzzleState: nextPuzzleState as unknown as Record<string, unknown>,
          },
          soundCue: 'VICTORY',
        };
      }

      return {
        state: {
          ...state,
          puzzleState: nextPuzzleState as unknown as Record<string, unknown>,
        },
        soundCue: 'STEP',
      };
    }

    // Yanlış karo -> Tuzak tetiklenir!
    const failedState: Chapter1PuzzleState = {
      ...pState,
      lastFailedCoord: { ...target },
    };
    const trapped = triggerTrap(
      {
        ...state,
        puzzleState: failedState as unknown as Record<string, unknown>,
      },
      'Lanetli bir karoya basıldı! Zemin çöktü ve meşalelerden biri söndü.'
    );
    return {
      state: trapped,
      soundCue: trapped.phase === 'GAME_OVER' ? 'GAME_OVER' : 'TRAP',
    };
  }

  // --- BÖLÜM 2: GÖLGE VE DİKİLİTAŞLAR ---
  if (state.currentChapter === 2) {
    const pState = state.puzzleState as unknown as Chapter2PuzzleState;
    const ch2 = generateChapterPuzzle(
      2,
      state.roomSeed,
      state.attemptIndex
    ) as Chapter2Data;

    if (action.type === 'ROTATE_OBELISK') {
      const idx = action.obeliskIndex;
      if (idx < 0 || idx >= pState.directions.length) {
        return { state };
      }
      const nextDirs = [...pState.directions];
      nextDirs[idx] = rotateCardinal(nextDirs[idx], action.clockwise ?? true);
      const nextPuzzleState: Chapter2PuzzleState = {
        ...pState,
        directions: nextDirs,
        lastAttemptFailed: false,
      };
      return {
        state: {
          ...state,
          puzzleState: nextPuzzleState as unknown as Record<string, unknown>,
        },
        soundCue: 'ROTATE',
      };
    }

    if (action.type === 'SUBMIT_PUZZLE') {
      const allCorrect = ch2.obelisks.every(
        (ob, idx) => pState.directions[idx] === ob.targetDirection
      );

      if (allCorrect) {
        return {
          state: {
            ...state,
            phase: 'CHAPTER_COMPLETE',
          },
          soundCue: 'VICTORY',
        };
      }

      const failedPuzzleState: Chapter2PuzzleState = {
        ...pState,
        lastAttemptFailed: true,
      };
      const trapped = triggerTrap(
        {
          ...state,
          puzzleState: failedPuzzleState as unknown as Record<string, unknown>,
        },
        'Güneş mührü yanlış hizalandı! Odadaki tuzak okları ateşlendi.'
      );
      return {
        state: trapped,
        soundCue: trapped.phase === 'GAME_OVER' ? 'GAME_OVER' : 'TRAP',
      };
    }
  }

  // --- BÖLÜM 3: ANUBİS'İN TERAZİSİ ---
  if (state.currentChapter === 3) {
    const pState = state.puzzleState as unknown as Chapter3PuzzleState;
    const ch3 = generateChapterPuzzle(
      3,
      state.roomSeed,
      state.attemptIndex
    ) as Chapter3Data;

    if (action.type === 'TOGGLE_WEIGHT') {
      let nextRight = [...pState.rightPan];

      if (action.operation === 'ADD' && action.symbol) {
        if (nextRight.length >= GAME_CONFIG.CHAPTER_3.MAX_RIGHT_PAN_ITEMS) {
          return { state };
        }
        nextRight.push(action.symbol);
      } else if (action.operation === 'REMOVE') {
        if (
          typeof action.panIndex === 'number' &&
          action.panIndex >= 0 &&
          action.panIndex < nextRight.length
        ) {
          nextRight.splice(action.panIndex, 1);
        } else if (action.symbol) {
          const lastIdx = nextRight.lastIndexOf(action.symbol);
          if (lastIdx >= 0) nextRight.splice(lastIdx, 1);
        }
      } else if (action.operation === 'CLEAR') {
        nextRight = [];
      }

      const nextPuzzleState: Chapter3PuzzleState = {
        kind: 'CHAPTER_3',
        rightPan: nextRight,
        lastTiltState: null,
      };

      return {
        state: {
          ...state,
          puzzleState: nextPuzzleState as unknown as Record<string, unknown>,
        },
        soundCue: 'WEIGHT',
      };
    }

    if (action.type === 'SUBMIT_PUZZLE') {
      const rightWeight = pState.rightPan.reduce(
        (sum, sym) => sum + ch3.symbolWeights[sym],
        0
      );
      const countMatches = pState.rightPan.length === ch3.requiredRightCount;
      const weightMatches = rightWeight === ch3.leftTotalWeight;

      if (weightMatches && countMatches) {
        const balancedState: Chapter3PuzzleState = {
          ...pState,
          lastTiltState: 'BALANCED',
        };
        return {
          state: {
            ...state,
            phase: 'CHAPTER_COMPLETE',
            puzzleState: balancedState as unknown as Record<string, unknown>,
          },
          soundCue: 'VICTORY',
        };
      }

      let reason = 'Terazi dengesi kurulamadı!';
      let tilt: Chapter3PuzzleState['lastTiltState'] = 'LEFT_HEAVY';

      if (!weightMatches) {
        if (rightWeight > ch3.leftTotalWeight) {
          tilt = 'RIGHT_HEAVY';
          reason = 'Sağ kefe daha ağır bastı ve Anubis terazisi devrildi!';
        } else {
          tilt = 'LEFT_HEAVY';
          reason = 'Sağ kefe hafif kaldı ve Anubis terazisi devrildi!';
        }
      } else {
        tilt = 'WRONG_COUNT';
        reason = `Ağırlık eşitti fakat taş sayısı yasası (${ch3.requiredRightCount} taş) ihlal edildi!`;
      }

      const failedState: Chapter3PuzzleState = {
        ...pState,
        lastTiltState: tilt,
      };

      const trapped = triggerTrap(
        {
          ...state,
          puzzleState: failedState as unknown as Record<string, unknown>,
        },
        reason
      );
      return {
        state: trapped,
        soundCue: trapped.phase === 'GAME_OVER' ? 'GAME_OVER' : 'TRAP',
      };
    }
  }

  // --- BÖLÜM 4: KUM SAATİ ODALARI ---
  if (state.currentChapter === 4) {
    const pState = state.puzzleState as unknown as Chapter4PuzzleState;
    const ch4 = generateChapterPuzzle(4, state.roomSeed, state.attemptIndex) as Chapter4Data;

    if (action.type === 'SET_VALVE_LEVEL') {
      const nextLevels = [...pState.levels];
      if (action.valveIndex >= 0 && action.valveIndex < nextLevels.length) {
        nextLevels[action.valveIndex] = Math.max(0, Math.min(2, action.level));
      }
      return {
        state: {
          ...state,
          puzzleState: { kind: 'CHAPTER_4', levels: nextLevels } as unknown as Record<string, unknown>,
        },
        soundCue: 'ROTATE',
      };
    }

    if (action.type === 'SUBMIT_PUZZLE') {
      const ok = ch4.valves.every((v, idx) => pState.levels[idx] === v.targetLevel);
      if (ok) {
        return { state: { ...state, phase: 'CHAPTER_COMPLETE' }, soundCue: 'VICTORY' };
      }
      const trapped = triggerTrap(state, 'Kum kanalları yanlış basınçla tıkandı!');
      return { state: trapped, soundCue: trapped.phase === 'GAME_OVER' ? 'GAME_OVER' : 'TRAP' };
    }
  }

  // --- BÖLÜM 5: THOTH'UN AYNA LABİRENTİ ---
  if (state.currentChapter === 5) {
    const pState = state.puzzleState as unknown as Chapter5PuzzleState;
    const ch5 = generateChapterPuzzle(5, state.roomSeed, state.attemptIndex) as Chapter5Data;

    if (action.type === 'TOGGLE_MIRROR') {
      const key = `${action.row},${action.col}`;
      const curr = pState.mirrors[key] ?? 'NONE';
      const next: MirrorOrientation =
        curr === 'NONE' ? 'SLASH' : curr === 'SLASH' ? 'BACKSLASH' : 'NONE';
      const nextMirrors = { ...pState.mirrors };
      if (next === 'NONE') {
        delete nextMirrors[key];
      } else {
        nextMirrors[key] = next;
      }
      return {
        state: {
          ...state,
          puzzleState: { kind: 'CHAPTER_5', mirrors: nextMirrors } as unknown as Record<string, unknown>,
        },
        soundCue: 'ROTATE',
      };
    }

    if (action.type === 'SUBMIT_PUZZLE') {
      const trace = traceMirrorRay(ch5, pState.mirrors);
      const hitForbidden = trace.hitCells.some((c) => c.color === ch5.forbiddenColor);
      const hitRequired = trace.hitCells.some((c) => c.symbol === ch5.requiredSymbol);
      const exactCountOk = trace.usedMirrorCount === ch5.exactMirrorCount;

      if (trace.reachedTarget && !hitForbidden && hitRequired && exactCountOk) {
        return { state: { ...state, phase: 'CHAPTER_COMPLETE' }, soundCue: 'VICTORY' };
      }

      let reason = 'Ay ışığı sunağa ulaşamadı!';
      if (hitForbidden) reason = 'Işın yasaklı taş renginden geçerek mührü yaktı!';
      else if (trace.reachedTarget && !hitRequired) reason = 'Işın zorunlu kutsal sembol taşından geçmedi!';
      else if (trace.reachedTarget && !exactCountOk) reason = `Tam olarak ${ch5.exactMirrorCount} ayna kullanılmalıydı!`;

      const trapped = triggerTrap(state, reason);
      return { state: trapped, soundCue: trapped.phase === 'GAME_OVER' ? 'GAME_OVER' : 'TRAP' };
    }
  }

  // --- BÖLÜM 6: KANOPİK KÜPLER ---
  if (state.currentChapter === 6) {
    const pState = state.puzzleState as unknown as Chapter6PuzzleState;
    const ch6 = generateChapterPuzzle(6, state.roomSeed, state.attemptIndex) as Chapter6Data;

    if (action.type === 'CYCLE_CANOPIC_LID') {
      const animals = GAME_CONFIG.CHAPTER_2.ANIMALS;
      const nextLids = [...pState.lids];
      if (action.jarIndex >= 0 && action.jarIndex < nextLids.length) {
        const curIdx = animals.indexOf(nextLids[action.jarIndex]);
        nextLids[action.jarIndex] = animals[(curIdx + 1) % animals.length];
      }
      return {
        state: {
          ...state,
          puzzleState: { kind: 'CHAPTER_6', lids: nextLids } as unknown as Record<string, unknown>,
        },
        soundCue: 'STEP',
      };
    }

    if (action.type === 'SUBMIT_PUZZLE') {
      const ok = ch6.jars.every((j, idx) => pState.lids[idx] === j.targetLid);
      if (ok) {
        return { state: { ...state, phase: 'CHAPTER_COMPLETE' }, soundCue: 'VICTORY' };
      }
      const trapped = triggerTrap(state, 'Kanopik küp kapakları yanlış koruyucuya kapatıldı!');
      return { state: trapped, soundCue: trapped.phase === 'GAME_OVER' ? 'GAME_OVER' : 'TRAP' };
    }
  }

  // --- BÖLÜM 7: NİL TAŞKIN KAPAKLARI ---
  if (state.currentChapter === 7) {
    const pState = state.puzzleState as unknown as Chapter7PuzzleState;
    const ch7 = generateChapterPuzzle(7, state.roomSeed, state.attemptIndex) as Chapter7Data;

    if (action.type === 'ADJUST_FLOOD_GATE') {
      const nextLevels = [...pState.levels];
      if (action.gateIndex >= 0 && action.gateIndex < nextLevels.length) {
        nextLevels[action.gateIndex] = Math.max(
          0,
          Math.min(GAME_CONFIG.CHAPTER_7.MAX_LEVEL, nextLevels[action.gateIndex] + action.delta)
        );
      }
      return {
        state: {
          ...state,
          puzzleState: { kind: 'CHAPTER_7', levels: nextLevels } as unknown as Record<string, unknown>,
        },
        soundCue: 'STEP',
      };
    }

    if (action.type === 'SUBMIT_PUZZLE') {
      const ok = ch7.gates.every((g, idx) => pState.levels[idx] === g.targetLevel);
      if (ok) {
        return { state: { ...state, phase: 'CHAPTER_COMPLETE' }, soundCue: 'VICTORY' };
      }
      const trapped = triggerTrap(state, 'Su bentleri taşkın basıncına dayanamadı!');
      return { state: trapped, soundCue: trapped.phase === 'GAME_OVER' ? 'GAME_OVER' : 'TRAP' };
    }
  }

  // --- BÖLÜM 8: YILDIZ HARİTASI KUBBESİ ---
  if (state.currentChapter === 8) {
    const pState = state.puzzleState as unknown as Chapter8PuzzleState;
    const ch8 = generateChapterPuzzle(8, state.roomSeed, state.attemptIndex) as Chapter8Data;

    if (action.type === 'ROTATE_STAR_RING') {
      const slotsCount = GAME_CONFIG.CHAPTER_8.SLOTS_PER_RING;
      const nextRot = [...pState.rotations];
      if (action.ringIndex >= 0 && action.ringIndex < nextRot.length) {
        nextRot[action.ringIndex] =
          (((nextRot[action.ringIndex] + action.delta) % slotsCount) + slotsCount) % slotsCount;
      }
      return {
        state: {
          ...state,
          puzzleState: { kind: 'CHAPTER_8', rotations: nextRot } as unknown as Record<string, unknown>,
        },
        soundCue: 'ROTATE',
      };
    }

    if (action.type === 'SUBMIT_PUZZLE') {
      const ok = ch8.rings.every((r, idx) => pState.rotations[idx] === r.targetRotation);
      if (ok) {
        return { state: { ...state, phase: 'CHAPTER_COMPLETE' }, soundCue: 'VICTORY' };
      }
      const trapped = triggerTrap(state, 'Takımyıldız halkaları yanlış hizalandı!');
      return { state: trapped, soundCue: trapped.phase === 'GAME_OVER' ? 'GAME_OVER' : 'TRAP' };
    }
  }

  // --- BÖLÜM 9: FİRAVUNUN SESİ ---
  if (state.currentChapter === 9) {
    const pState = state.puzzleState as unknown as Chapter9PuzzleState;
    const ch9 = generateChapterPuzzle(9, state.roomSeed, state.attemptIndex) as Chapter9Data;

    if (action.type === 'SET_PIPE_PITCH') {
      const nextPitches = [...pState.pitches];
      if (action.pipeIndex >= 0 && action.pipeIndex < nextPitches.length) {
        nextPitches[action.pipeIndex] = Math.max(0, Math.min(3, action.pitch));
      }
      return {
        state: {
          ...state,
          puzzleState: { kind: 'CHAPTER_9', pitches: nextPitches } as unknown as Record<string, unknown>,
        },
      };
    }

    if (action.type === 'SUBMIT_PUZZLE') {
      const ok = ch9.pipes.every((p, idx) => pState.pitches[idx] === p.targetPitch);
      if (ok) {
        return { state: { ...state, phase: 'CHAPTER_COMPLETE' }, soundCue: 'VICTORY' };
      }
      const trapped = triggerTrap(state, 'Akort uyumsuz! Ses dalgaları tavan taşlarını sarstı.');
      return { state: trapped, soundCue: trapped.phase === 'GAME_OVER' ? 'GAME_OVER' : 'TRAP' };
    }
  }

  // --- BÖLÜM 10: ALTIN LAHİT VE ÇIKIŞ KAPISI (DUAL) ---
  if (state.currentChapter === 10) {
    const pState = state.puzzleState as unknown as Chapter10PuzzleState;
    const ch10 = generateChapterPuzzle(10, state.roomSeed, state.attemptIndex) as Chapter10Data;

    if (action.type === 'CYCLE_DUAL_DIAL') {
      const pool = ch10.availableSymbols;
      const isA = sender === 'PLAYER_A';
      const arr = isA ? [...pState.playerASymbols] : [...pState.playerBSymbols];
      if (action.dialIndex >= 0 && action.dialIndex < arr.length) {
        const curIdx = pool.indexOf(arr[action.dialIndex]);
        arr[action.dialIndex] = pool[(curIdx + 1) % pool.length];
      }
      const nextState: Chapter10PuzzleState = {
        ...pState,
        playerASymbols: isA ? arr : pState.playerASymbols,
        playerBSymbols: !isA ? arr : pState.playerBSymbols,
        locked: {
          ...pState.locked,
          [sender]: false,
        },
      };
      return {
        state: {
          ...state,
          puzzleState: nextState as unknown as Record<string, unknown>,
        },
        soundCue: 'ROTATE',
      };
    }

    if (action.type === 'TOGGLE_DUAL_LOCK') {
      const nextLocked = {
        ...pState.locked,
        [sender]: !pState.locked[sender],
      };
      const nextState: Chapter10PuzzleState = {
        ...pState,
        locked: nextLocked,
      };

      if (nextLocked.PLAYER_A && nextLocked.PLAYER_B) {
        const aOk = ch10.playerAAltar.targetSymbols.every(
          (sym, idx) => pState.playerASymbols[idx] === sym
        );
        const bOk = ch10.playerBAltar.targetSymbols.every(
          (sym, idx) => pState.playerBSymbols[idx] === sym
        );

        if (aOk && bOk) {
          return {
            state: {
              ...state,
              phase: 'CHAPTER_COMPLETE',
              puzzleState: nextState as unknown as Record<string, unknown>,
            },
            soundCue: 'VICTORY',
          };
        }

        const trapped = triggerTrap(
          {
            ...state,
            puzzleState: {
              ...nextState,
              locked: { PLAYER_A: false, PLAYER_B: false },
            } as unknown as Record<string, unknown>,
          },
          'Altın lahit kadranlarından en az biri yanlış sembolde kilitlendi!'
        );
        return { state: trapped, soundCue: trapped.phase === 'GAME_OVER' ? 'GAME_OVER' : 'TRAP' };
      }

      return {
        state: {
          ...state,
          puzzleState: nextState as unknown as Record<string, unknown>,
        },
        soundCue: 'WEIGHT',
      };
    }
  }

  return { state };
}


/**
 * Kumların Altında — Birleşik Oda Sunucusu (Statik PWA + WebSocket)
 * Tek port üzerinden hem derlenmiş oyun arayüzünü (dist/) hem WebSocket oda sunucusunu sunar.
 * Hem yerel Wi-Fi/Hotspot (veya Android Termux) hem Render/Railway gibi bulut servisleriyle uyumludur.
 *
 * Çalıştırma:
 *   npm run build
 *   npm start   (veya: node server/lanServer.js)
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.resolve(__dirname, '..', 'dist');

const PORT = Number(process.env.PORT || 8787);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function getLocalIPv4Addresses() {
  const interfaces = os.networkInterfaces();
  const addresses = [];

  for (const [name, list] of Object.entries(interfaces)) {
    if (!list) continue;
    for (const iface of list) {
      const family = typeof iface.family === 'string' ? iface.family : String(iface.family);
      if (family === 'IPv4' && !iface.internal) {
        addresses.push({ name, address: iface.address });
      }
    }
  }

  return addresses;
}

function generateRoomCode() {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function generateToken() {
  return crypto.randomBytes(12).toString('hex');
}

const rooms = new Map();

function sendJson(ws, payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastToRoom(room, payload, excludePlayerId = null) {
  for (const playerId of ['PLAYER_A', 'PLAYER_B']) {
    if (playerId === excludePlayerId) continue;
    const sock = room.sockets[playerId];
    sendJson(sock, payload);
  }
}

function buildLanJoinUrl(roomCode, req) {
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const hostHeader = req.headers.host || '';
  const isHttps = forwardedProto === 'https';

  if (isHttps && hostHeader) {
    return `https://${hostHeader}/?room=${roomCode}&ws=wss://${hostHeader}/ws`;
  }

  if (hostHeader && !hostHeader.startsWith('localhost') && !hostHeader.startsWith('127.')) {
    return `http://${hostHeader}/?room=${roomCode}&ws=ws://${hostHeader}/ws`;
  }

  const lanIps = getLocalIPv4Addresses();
  const primaryIp = lanIps.length > 0 ? lanIps[0].address : 'localhost';
  return `http://${primaryIp}:${PORT}/?room=${roomCode}&ws=ws://${primaryIp}:${PORT}/ws`;
}

// =========================================================
// HTTP STATİK SUNUCU (dist/ klasörünü tek porttan sunar)
// =========================================================
const httpServer = http.createServer((req, res) => {
  if (!req.url) {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

  // Sağlık kontrolü (Render / Railway / Fly.io için)
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, activeRooms: rooms.size }));
    return;
  }

  if (!fs.existsSync(DIST_DIR)) {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(
      'Kumların Altında WebSocket sunucusu aktif. Arayüzü tek porttan sunmak için önce "npm run build" çalıştırın.'
    );
    return;
  }

  const cleanUrl = req.url.split('?')[0];
  const relativePath = cleanUrl === '/' ? 'index.html' : cleanUrl.replace(/^\/+/, '');
  const candidatePath = path.resolve(DIST_DIR, relativePath);

  // Dizin dışına çıkma (path traversal) engeli
  if (!candidatePath.startsWith(DIST_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  let fileToServe = candidatePath;
  if (!fs.existsSync(fileToServe) || fs.statSync(fileToServe).isDirectory()) {
    fileToServe = path.join(DIST_DIR, 'index.html');
  }

  const ext = path.extname(fileToServe).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(fileToServe, (err, content) => {
    if (err) {
      res.writeHead(500);
      res.end('Sunucu dosya okuma hatası');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  });
});

// =========================================================
// WEBSOCKET SUNUCUSU (Aynı HTTP sunucusu üzerine bağlı)
// =========================================================
const wss = new WebSocketServer({ server: httpServer });

wss.on('connection', (ws, req) => {
  let boundRoomCode = null;
  let boundPlayerId = null;

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      sendJson(ws, {
        type: 'ERROR',
        code: 'INVALID_JSON',
        message: 'Geçersiz mesaj formatı.',
      });
      return;
    }

    if (msg.type === 'PING') {
      sendJson(ws, { type: 'PONG' });
      return;
    }

    // 1. ODA OLUŞTURMA (PLAYER_A)
    if (msg.type === 'CREATE_ROOM') {
      let roomCode = generateRoomCode();
      while (rooms.has(roomCode)) {
        roomCode = generateRoomCode();
      }

      const reconnectToken = generateToken();
      const initialState = {
        ...msg.initialState,
        roomCode,
        connectedPlayers: {
          PLAYER_A: true,
          PLAYER_B: false,
        },
      };

      const room = {
        roomCode,
        state: initialState,
        tokens: { PLAYER_A: reconnectToken },
        sockets: { PLAYER_A: ws },
        updatedAt: Date.now(),
      };

      rooms.set(roomCode, room);
      boundRoomCode = roomCode;
      boundPlayerId = 'PLAYER_A';

      const lanJoinUrl = buildLanJoinUrl(roomCode, req);

      console.log(`[ODA KURULDU] Kod: ${roomCode} | Oyuncu A bağlandı.`);

      sendJson(ws, {
        type: 'ROOM_CREATED',
        roomCode,
        playerId: 'PLAYER_A',
        reconnectToken,
        lanJoinUrl,
        state: initialState,
      });
      return;
    }

    // 2. ODAYA KATILMA (PLAYER_B)
    if (msg.type === 'JOIN_ROOM') {
      const roomCode = String(msg.roomCode || '').trim().toUpperCase();
      const room = rooms.get(roomCode);

      if (!room) {
        sendJson(ws, {
          type: 'ERROR',
          code: 'ROOM_NOT_FOUND',
          message: `"${roomCode}" kodlu aktif bir oda bulunamadı.`,
        });
        return;
      }

      const bSocketOpen =
        room.sockets.PLAYER_B && room.sockets.PLAYER_B.readyState === WebSocket.OPEN;
      const aSocketOpen =
        room.sockets.PLAYER_A && room.sockets.PLAYER_A.readyState === WebSocket.OPEN;

      let assignedPlayer = null;
      if (!bSocketOpen) {
        assignedPlayer = 'PLAYER_B';
      } else if (!aSocketOpen) {
        assignedPlayer = 'PLAYER_A';
      }

      if (!assignedPlayer) {
        sendJson(ws, {
          type: 'ERROR',
          code: 'ROOM_FULL',
          message: 'Bu odada zaten 2 aktif hazine avcısı bulunuyor.',
        });
        return;
      }

      const reconnectToken = generateToken();
      room.tokens[assignedPlayer] = reconnectToken;
      room.sockets[assignedPlayer] = ws;
      room.updatedAt = Date.now();

      boundRoomCode = roomCode;
      boundPlayerId = assignedPlayer;

      const nextConnected = {
        ...room.state.connectedPlayers,
        [assignedPlayer]: true,
      };
      const nextPhase =
        room.state.phase === 'LOBBY' &&
        nextConnected.PLAYER_A &&
        nextConnected.PLAYER_B
          ? 'ROLE_INTRO'
          : room.state.phase;

      room.state = {
        ...room.state,
        phase: nextPhase,
        connectedPlayers: nextConnected,
      };

      const lanJoinUrl = buildLanJoinUrl(roomCode, req);

      console.log(`[ODAYA KATILIM] Kod: ${roomCode} | ${assignedPlayer} bağlandı.`);

      sendJson(ws, {
        type: 'ROOM_JOINED',
        roomCode,
        playerId: assignedPlayer,
        reconnectToken,
        lanJoinUrl,
        state: room.state,
      });

      broadcastToRoom(
        room,
        {
          type: 'PEER_CONNECTION_CHANGED',
          playerId: assignedPlayer,
          connected: true,
        },
        assignedPlayer
      );
      broadcastToRoom(room, {
        type: 'STATE_SYNC',
        state: room.state,
      });
      return;
    }

    // 3. OTURUM KURTARMA / YENİDEN BAĞLANMA
    if (msg.type === 'RECONNECT_ROOM') {
      const roomCode = String(msg.roomCode || '').trim().toUpperCase();
      const playerId = msg.playerId;
      const token = msg.reconnectToken;
      const room = rooms.get(roomCode);

      if (
        !room ||
        (playerId !== 'PLAYER_A' && playerId !== 'PLAYER_B') ||
        room.tokens[playerId] !== token
      ) {
        sendJson(ws, {
          type: 'ERROR',
          code: 'RECONNECT_FAILED',
          message: 'Önceki oda oturumu sona ermiş veya geçersiz.',
        });
        return;
      }

      room.sockets[playerId] = ws;
      room.updatedAt = Date.now();
      boundRoomCode = roomCode;
      boundPlayerId = playerId;

      room.state = {
        ...room.state,
        connectedPlayers: {
          ...room.state.connectedPlayers,
          [playerId]: true,
        },
      };

      console.log(`[YENİDEN BAĞLANDI] Kod: ${roomCode} | ${playerId}`);

      sendJson(ws, {
        type: 'ROOM_JOINED',
        roomCode,
        playerId,
        reconnectToken: token,
        lanJoinUrl: buildLanJoinUrl(roomCode, req),
        state: room.state,
      });

      broadcastToRoom(
        room,
        {
          type: 'PEER_CONNECTION_CHANGED',
          playerId,
          connected: true,
        },
        playerId
      );
      broadcastToRoom(room, {
        type: 'STATE_SYNC',
        state: room.state,
      });
      return;
    }

    // 4. ODA İÇİ OYUN OLAYLARI VE WEBRTC TELSİZ SİNYALLEŞMESİ
    if (!boundRoomCode || !boundPlayerId) {
      return;
    }

    const room = rooms.get(boundRoomCode);
    if (!room) return;
    room.updatedAt = Date.now();

    if (msg.type === 'STATE_SYNC' && msg.state) {
      room.state = msg.state;
      broadcastToRoom(room, { type: 'STATE_SYNC', state: room.state }, boundPlayerId);
      return;
    }

    if (msg.type === 'GAME_ACTION') {
      broadcastToRoom(
        room,
        {
          type: 'GAME_ACTION',
          sender: boundPlayerId,
          action: msg.action,
        },
        boundPlayerId
      );
      return;
    }

    if (msg.type === 'PTT_STATE') {
      broadcastToRoom(
        room,
        {
          type: 'PTT_STATE',
          sender: boundPlayerId,
          speaking: Boolean(msg.speaking),
        },
        boundPlayerId
      );
      return;
    }

    if (msg.type === 'WEBRTC_SIGNAL' && msg.target) {
      const targetSock = room.sockets[msg.target];
      sendJson(targetSock, {
        type: 'WEBRTC_SIGNAL',
        sender: boundPlayerId,
        target: msg.target,
        signal: msg.signal,
      });
    }
  });

  ws.on('close', () => {
    if (!boundRoomCode || !boundPlayerId) return;
    const room = rooms.get(boundRoomCode);
    if (!room) return;

    if (room.sockets[boundPlayerId] === ws) {
      room.sockets[boundPlayerId] = undefined;
      room.state = {
        ...room.state,
        connectedPlayers: {
          ...room.state.connectedPlayers,
          [boundPlayerId]: false,
        },
      };

      console.log(`[BAĞLANTI KOPTU] Kod: ${boundRoomCode} | ${boundPlayerId} (Yeniden bağlanabilir)`);

      broadcastToRoom(
        room,
        {
          type: 'PEER_CONNECTION_CHANGED',
          playerId: boundPlayerId,
          connected: false,
        },
        boundPlayerId
      );
      broadcastToRoom(room, {
        type: 'STATE_SYNC',
        state: room.state,
      });
    }
  });
});

setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    const anyOpen =
      (room.sockets.PLAYER_A && room.sockets.PLAYER_A.readyState === WebSocket.OPEN) ||
      (room.sockets.PLAYER_B && room.sockets.PLAYER_B.readyState === WebSocket.OPEN);
    if (!anyOpen && now - room.updatedAt > 2 * 60 * 60 * 1000) {
      rooms.delete(code);
    }
  }
}, 10 * 60 * 1000);

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log('\n============================================================');
  console.log(' 🏺 KUMLARIN ALTINDA — BİRLEŞİK OYUN + ODA SUNUCUSU');
  console.log('============================================================');
  console.log(` Yerel Adres : http://localhost:${PORT}`);
  const lanList = getLocalIPv4Addresses();
  if (lanList.length > 0) {
    console.log(' Aynı Wi-Fi / Hotspot Ağındaki Telefonlardan Açılacak Adres:');
    for (const item of lanList) {
      console.log(`   • [${item.name}] http://${item.address}:${PORT}`);
    }
  }
  console.log('============================================================\n');
});

'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const zlib = require('zlib');
const { SimpleWSServer } = require('./ws_server.js');
const { RoomSimulation, Characters } = require('./room_sim.js');
const Maps = require('../js/maps.js');

const PORT = parseInt(process.env.PORT || '3000', 10);
const HOST = process.env.HOST || '0.0.0.0';
const ROOT_DIR = path.resolve(__dirname, '..');

const VALID_CHAR_IDS = new Set(Characters.LIST.map((c) => c.id));
const VALID_MAP_IDS = new Set(Maps.LIST.map((m) => m.id));
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};

// Block server source, tools, and hidden dotfiles from HTTP access
const BLOCKED_PREFIXES = ['/server/', '/tools/', '/.', '/package.json', '/DEPLOY_VPS.md', '/start_server.bat'];
const COMPRESSIBLE_EXTS = new Set(['.html', '.css', '.js', '.json', '.svg']);
const gzipCache = new Map(); // filePath -> { mtimeMs, size, buf }

// Quick match waits this long for a real opponent before offering a bot
const BOT_MATCH_DELAY_MS = Math.max(100, parseInt(process.env.BOT_MATCH_DELAY_MS, 10) || 20000);
const BOT_NAME = '🤖 BOT';
const BOT_ACTION_DELAY_MS = process.env.BOT_ACTION_DELAY_MS
  ? Math.max(20, parseInt(process.env.BOT_ACTION_DELAY_MS, 10))
  : 0;

const players = new Map(); // playerId -> playerObj
const rooms = new Map();   // code -> roomObj
const matchQueue = [];     // array of playerIds waiting for quick match
const botQueueTimers = new Map(); // playerId -> timeout handle
let nextPlayerSeq = 1;
const startedAt = Date.now();


function clearBotTimers(room) {
  if (!room || !Array.isArray(room.botTimers)) return;
  for (let i = 0; i < room.botTimers.length; i++) {
    clearTimeout(room.botTimers[i]);
  }
  room.botTimers = [];
}

function addBotTimer(room, fn, delayMs) {
  if (!room) return;
  if (!Array.isArray(room.botTimers)) room.botTimers = [];
  const t = setTimeout(() => {
    const idx = room.botTimers.indexOf(t);
    if (idx !== -1) room.botTimers.splice(idx, 1);
    if (rooms.get(room.code) !== room) return;
    fn();
  }, delayMs);
  if (t.unref) t.unref();
  room.botTimers.push(t);
  return t;
}

function scheduleBotLobbyBehavior(room) {
  if (!room || !room.isBotRoom || !room.bot || room.status !== 'lobby') return;
  clearBotTimers(room);
  const allIds = Characters.LIST.map((c) => c.id);
  const swapCount = 1 + (Math.random() < 0.55 ? 1 : 0);
  const firstSwapDelay = BOT_ACTION_DELAY_MS > 0 ? BOT_ACTION_DELAY_MS : (600 + Math.floor(Math.random() * 1000));
  const readyDelay = BOT_ACTION_DELAY_MS > 0 ? (BOT_ACTION_DELAY_MS * 2) : (1800 + Math.floor(Math.random() * 1800));

  for (let s = 0; s < swapCount; s++) {
    const d = s === 0 ? firstSwapDelay : (BOT_ACTION_DELAY_MS > 0 ? Math.round(BOT_ACTION_DELAY_MS * 1.4) : (1100 + Math.floor(Math.random() * 900)));
    addBotTimer(room, () => {
      if (room.status !== 'lobby' || room.ready.p2) return;
      const slot = Math.floor(Math.random() * 3);
      const cur = room.teams.p2;
      const candidates = allIds.filter((id) => cur.indexOf(id) === -1);
      if (candidates.length > 0) {
        cur[slot] = candidates[Math.floor(Math.random() * candidates.length)];
        room.chars.p2 = cur[0];
        broadcastRoomState(room);
      }
    }, d);
  }

  addBotTimer(room, () => {
    if (room.status !== 'lobby' || room.ready.p2) return;
    room.ready.p2 = true;
    broadcastRoomState(room);
    if (room.ready.p1 && room.ready.p2) {
      startRoomMatch(room);
    }
  }, readyDelay);
}

function rollBotDifficulty() {
  const r = Math.random();
  if (r < 0.30) return { key: 'easy', label: '🐣 Dễ' };
  if (r < 0.65) return { key: 'normal', label: '⚡ Vừa' };
  if (r < 0.90) return { key: 'hard', label: '🔥 Gắt' };
  return { key: 'boss', label: '💀 Trùm Cuối' };
}

function pickRandomTeam() {
  const pool = Characters.LIST.map((c) => c.id);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
  }
  return pool.slice(0, 3);
}

function sanitizeName(raw) {
  let s = typeof raw === 'string' ? raw : '';
  s = s.replace(/[\u0000-\u001F\u007F<>]/g, '').trim();
  if (s.length > 18) s = s.slice(0, 18).trim();
  if (!s) {
    s = 'Chiến Binh #' + String(100 + Math.floor(Math.random() * 900));
  }
  return s;
}

function generateRoomCode() {
  for (let tries = 0; tries < 50; tries++) {
    let code = '';
    for (let i = 0; i < 5; i++) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return String(Date.now()).slice(-5);
}

function send(player, obj) {
  if (!player || !player.ws || player.ws.closed) return;
  player.ws.sendJSON(obj);
}

function broadcastStats() {
  const payload = { type: 'stats', onlineCount: players.size };
  for (const p of players.values()) {
    send(p, payload);
  }
}

function removeFromQueue(playerId) {
  const idx = matchQueue.indexOf(playerId);
  if (idx !== -1) matchQueue.splice(idx, 1);
  const timer = botQueueTimers.get(playerId);
  if (timer) {
    clearTimeout(timer);
    botQueueTimers.delete(playerId);
  }
}

function matchPlayerWithBot(playerId) {
  botQueueTimers.delete(playerId);
  const player = players.get(playerId);
  if (!player || player.ws.closed || player.roomCode) {
    removeFromQueue(playerId);
    return;
  }
  if (matchQueue.indexOf(playerId) === -1) return;
  removeFromQueue(playerId);

  const code = generateRoomCode();
  const botTeam = pickRandomTeam();
  const diff = rollBotDifficulty();
  const botId = 'bot_' + code;
  const p1Team = normalizeTeam(null, 'doge');

  const room = {
    code,
    status: 'lobby',
    mapId: 'colosseum',
    isBotRoom: true,
    bot: {
      id: botId,
      name: BOT_NAME,
      difficulty: diff.key,
      diffLabel: diff.label
    },
    players: { p1: player.id, p2: botId },
    chars: { p1: p1Team[0], p2: botTeam[0] },
    teams: { p1: p1Team, p2: botTeam },
    ready: { p1: false, p2: false },
    rematch: { p1: false, p2: false },
    botTimers: [],
    sim: null
  };
  rooms.set(code, room);
  player.roomCode = code;
  player.side = 'p1';

  send(player, { type: 'queue_status', waiting: false });
  sendRoomJoined(player, room);
  broadcastRoomState(room);
  scheduleBotLobbyBehavior(room);
}

function normalizeTeam(rawTeam, fallbackChar) {
  const defaults = ['doge', 'beluga', 'lizard'];
  const out = [];
  if (Array.isArray(rawTeam)) {
    for (let i = 0; i < 3; i++) {
      const id = rawTeam[i];
      out.push(VALID_CHAR_IDS.has(id) ? id : (VALID_CHAR_IDS.has(fallbackChar) ? fallbackChar : defaults[i]));
    }
  } else {
    const first = VALID_CHAR_IDS.has(fallbackChar) ? fallbackChar : defaults[0];
    out.push(first);
    for (let i = 0; i < Characters.LIST.length && out.length < 3; i++) {
      if (Characters.LIST[i].id !== first) out.push(Characters.LIST[i].id);
    }
  }
  return out;
}

function getRoomSnapshot(room) {
  const p1 = room.players.p1 ? players.get(room.players.p1) : null;
  const p2 = (room.isBotRoom && room.bot) ? null : (room.players.p2 ? players.get(room.players.p2) : null);
  return {
    code: room.code,
    status: room.status,
    mapId: room.mapId || 'colosseum',
    p1: p1 ? {
      id: p1.id,
      name: p1.name,
      charId: room.chars.p1,
      team: room.teams.p1,
      ready: !!room.ready.p1
    } : null,
    p2: (room.isBotRoom && room.bot) ? {
      id: room.bot.id,
      name: room.bot.name,
      charId: room.chars.p2,
      team: room.teams.p2,
      ready: !!room.ready.p2
    } : (p2 ? {
      id: p2.id,
      name: p2.name,
      charId: room.chars.p2,
      team: room.teams.p2,
      ready: !!room.ready.p2
    } : null)
  };
}

function broadcastRoom(room, obj) {
  const isRedundantState = obj && obj.type === 'state' && (!obj.ev || obj.ev.length === 0);
  const sendTo = (p) => {
    if (!p || !p.ws || p.ws.closed) return;
    if (isRedundantState && p.ws.getBufferedBytes && p.ws.getBufferedBytes() > 16384) return;
    p.ws.sendJSON(obj);
  };
  if (room.players.p1) sendTo(players.get(room.players.p1));
  if (!room.isBotRoom && room.players.p2) sendTo(players.get(room.players.p2));
}

function broadcastRoomState(room) {
  const state = getRoomSnapshot(room);
  broadcastRoom(room, { type: 'room_state', room: state });
}

function sendRoomJoined(player, room) {
  send(player, {
    type: 'room_joined',
    code: room.code,
    yourSide: player.side,
    room: getRoomSnapshot(room)
  });
}

function startRoomMatch(room) {
  if (!room.players.p1 || !room.players.p2) return;
  const p1 = players.get(room.players.p1);
  const isBot = !!(room.isBotRoom && room.bot);
  const p2 = isBot ? room.bot : players.get(room.players.p2);
  if (!p1 || !p2) return;

  if (room.sim) {
    room.sim.stop();
    room.sim = null;
  }
  clearBotTimers(room);

  room.status = 'playing';
  room.rematch = { p1: false, p2: false };

  const matchInfo = {
    type: 'match_start',
    code: room.code,
    mapId: room.mapId || 'colosseum',
    p1: { id: p1.id, name: p1.name, charId: room.chars.p1, team: room.teams.p1 },
    p2: { id: p2.id, name: p2.name, charId: room.chars.p2, team: room.teams.p2 }
  };

  send(p1, Object.assign({}, matchInfo, { yourSide: 'p1' }));
  if (!isBot) send(p2, Object.assign({}, matchInfo, { yourSide: 'p2' }));

  room.sim = new RoomSimulation({
    roomCode: room.code,
    p1: { name: p1.name, charId: room.chars.p1, team: room.teams.p1 },
    p2: { name: p2.name, charId: room.chars.p2, team: room.teams.p2 },
    p2Bot: isBot ? { difficulty: p2.difficulty } : null,
    onSnapshot: (snap) => {
      broadcastRoom(room, snap);
    },
    onMatchOver: () => {
      room.status = 'match_over';
      room.ready = { p1: false, p2: false };
      room.rematch = { p1: false, p2: false };
    }
  });
  room.sim.start();
}

function leaveCurrentRoom(player, isDisconnect) {
  removeFromQueue(player.id);
  if (!player.roomCode) return;

  const room = rooms.get(player.roomCode);
  const side = player.side;
  player.roomCode = null;
  player.side = null;

  if (!room) return;

  if (room.isBotRoom) {
    clearBotTimers(room);
    if (room.sim) {
      room.sim.stop();
      room.sim = null;
    }
    rooms.delete(room.code);
    return;
  }

  const otherSide = side === 'p1' ? 'p2' : 'p1';
  const otherId = room.players[otherSide];
  const other = otherId ? players.get(otherId) : null;

  if (room.players[side] === player.id) {
    room.players[side] = null;
  }
  room.ready[side] = false;
  room.rematch[side] = false;

  if (room.status === 'playing' && room.sim) {
    room.sim.forfeit(side);
    room.sim = null;
    room.status = 'match_over';
    if (other) {
      send(other, {
        type: 'opponent_left',
        winnerSide: otherSide,
        reason: isDisconnect ? 'Đối thủ mất kết nối' : 'Đối thủ đã rời phòng'
      });
    }
  } else if (room.status === 'match_over' && other) {
    send(other, {
      type: 'opponent_left',
      winnerSide: otherSide,
      reason: isDisconnect ? 'Đối thủ đã ngắt kết nối' : 'Đối thủ đã rời phòng'
    });
  }

  if (!other) {
    if (room.sim) {
      room.sim.stop();
      room.sim = null;
    }
    rooms.delete(room.code);
    return;
  }

  // Promote remaining player to p1 so host slot stays tidy when back in lobby
  if (room.status === 'lobby' && side === 'p1' && other) {
    room.players.p1 = other.id;
    room.players.p2 = null;
    room.chars.p1 = room.chars.p2;
    room.chars.p2 = 'panda';
    room.ready.p1 = false;
    room.ready.p2 = false;
    other.side = 'p1';
    sendRoomJoined(other, room);
  }

  if (room.status === 'lobby') {
    room.ready.p1 = false;
    room.ready.p2 = false;
    broadcastRoomState(room);
  }
}

function handleMessage(player, rawText) {
  let msg;
  try {
    msg = JSON.parse(rawText);
  } catch (_) {
    return;
  }
  if (!msg || typeof msg.type !== 'string') return;

  switch (msg.type) {
    case 'ping': {
      send(player, { type: 'pong', ts: msg.ts || Date.now() });
      return;
    }

    case 'hello': {
      player.name = sanitizeName(msg.name);
      send(player, {
        type: 'welcome',
        playerId: player.id,
        name: player.name,
        onlineCount: players.size,
        supportedChars: Array.from(VALID_CHAR_IDS)
      });
      if (player.roomCode) {
        const room = rooms.get(player.roomCode);
        if (room && room.status === 'lobby') broadcastRoomState(room);
      }
      return;
    }

    case 'create_room': {
      if (msg.name) player.name = sanitizeName(msg.name);
      leaveCurrentRoom(player, false);

      const code = generateRoomCode();
      const charId = VALID_CHAR_IDS.has(msg.charId) ? msg.charId : 'pepe';
      const p1Team = normalizeTeam(msg.team, charId);
      const p2Team = ['flork', 'carrot', 'stork'];
      const mapId = VALID_MAP_IDS.has(msg.mapId) ? msg.mapId : 'colosseum';
      const room = {
        code,
        status: 'lobby',
        mapId,
        players: { p1: player.id, p2: null },
        chars: { p1: p1Team[0], p2: p2Team[0] },
        teams: { p1: p1Team, p2: p2Team },
        ready: { p1: false, p2: false },
        rematch: { p1: false, p2: false },
        sim: null
      };
      rooms.set(code, room);
      player.roomCode = code;
      player.side = 'p1';

      sendRoomJoined(player, room);
      broadcastRoomState(room);
      return;
    }

    case 'join_room': {
      if (msg.name) player.name = sanitizeName(msg.name);
      const code = String(msg.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      if (!code) {
        send(player, { type: 'error_msg', message: 'Vui lòng nhập mã phòng!' });
        return;
      }
      const room = rooms.get(code);
      if (!room) {
        send(player, { type: 'error_msg', message: 'Không tìm thấy phòng ' + code + '!' });
        return;
      }
      if (room.players.p1 === player.id || room.players.p2 === player.id) {
        sendRoomJoined(player, room);
        broadcastRoomState(room);
        return;
      }
      if (room.players.p1 && room.players.p2) {
        send(player, { type: 'error_msg', message: 'Phòng ' + code + ' đã đầy!' });
        return;
      }
      if (room.status === 'playing') {
        send(player, { type: 'error_msg', message: 'Phòng ' + code + ' đang trong trận đấu!' });
        return;
      }

      leaveCurrentRoom(player, false);

      const slot = !room.players.p1 ? 'p1' : 'p2';
      room.players[slot] = player.id;
      room.status = 'lobby';
      room.ready = { p1: false, p2: false };
      if (VALID_CHAR_IDS.has(msg.charId) || Array.isArray(msg.team)) {
        room.teams[slot] = normalizeTeam(msg.team, msg.charId || room.chars[slot]);
        room.chars[slot] = room.teams[slot][0];
      }
      player.roomCode = code;
      player.side = slot;

      sendRoomJoined(player, room);
      broadcastRoomState(room);
      return;
    }

    case 'quick_match': {
      if (msg.name) player.name = sanitizeName(msg.name);
      leaveCurrentRoom(player, false);

      // Clean stale entries from queue
      while (matchQueue.length > 0) {
        const oppId = matchQueue.shift();
        removeFromQueue(oppId);
        if (oppId === player.id) continue;
        const opp = players.get(oppId);
        if (!opp || opp.ws.closed || opp.roomCode) continue;

        const code = generateRoomCode();
        const room = {
          code,
          status: 'lobby',
          mapId: 'colosseum',
          players: { p1: opp.id, p2: player.id },
          chars: { p1: 'doge', p2: 'flork' },
          teams: { p1: ['doge', 'beluga', 'lizard'], p2: ['flork', 'carrot', 'stork'] },
          ready: { p1: false, p2: false },
          rematch: { p1: false, p2: false },
          sim: null
        };
        rooms.set(code, room);
        opp.roomCode = code;
        opp.side = 'p1';
        player.roomCode = code;
        player.side = 'p2';

        send(opp, { type: 'queue_status', waiting: false });
        send(player, { type: 'queue_status', waiting: false });
        sendRoomJoined(opp, room);
        sendRoomJoined(player, room);
        broadcastRoomState(room);
        return;
      }

      matchQueue.push(player.id);
      const botTimer = setTimeout(() => matchPlayerWithBot(player.id), BOT_MATCH_DELAY_MS);
      if (botTimer.unref) botTimer.unref();
      botQueueTimers.set(player.id, botTimer);
      send(player, { type: 'queue_status', waiting: true, botAfterSec: Math.round(BOT_MATCH_DELAY_MS / 1000) });
      return;
    }

    case 'cancel_match': {
      removeFromQueue(player.id);
      send(player, { type: 'queue_status', waiting: false });
      return;
    }

    case 'leave_room': {
      leaveCurrentRoom(player, false);
      send(player, { type: 'left_room' });
      return;
    }

    case 'select_char': {
      if (!player.roomCode || !player.side) return;
      const room = rooms.get(player.roomCode);
      if (!room) return;
      if (!VALID_CHAR_IDS.has(msg.charId)) {
        send(player, {
          type: 'error_msg',
          message: 'Server chưa có tướng "' + msg.charId + '" — hãy tắt và chạy lại server!'
        });
        return;
      }
      if (room.status === 'playing') return;
      if (room.status === 'match_over') {
        room.status = 'lobby';
        room.ready = { p1: false, p2: false };
        room.rematch = { p1: false, p2: false };
      }

      const slotIdx = (typeof msg.slot === 'number' && msg.slot >= 0 && msg.slot < 3) ? Math.floor(msg.slot) : 0;
      if (!room.teams[player.side]) room.teams[player.side] = normalizeTeam(null, room.chars[player.side]);
      room.teams[player.side][slotIdx] = msg.charId;
      room.chars[player.side] = room.teams[player.side][0];
      room.ready[player.side] = false;
      broadcastRoomState(room);
      return;
    }

    case 'select_team': {
      if (!player.roomCode || !player.side) return;
      const room = rooms.get(player.roomCode);
      if (!room || room.status === 'playing') return;
      if (!Array.isArray(msg.team) || msg.team.length !== 3) return;
      for (let i = 0; i < 3; i++) {
        if (!VALID_CHAR_IDS.has(msg.team[i])) {
          send(player, { type: 'error_msg', message: 'Tướng không hợp lệ: ' + msg.team[i] });
          return;
        }
      }
      if (room.status === 'match_over') {
        room.status = 'lobby';
        room.ready = { p1: false, p2: false };
        room.rematch = { p1: false, p2: false };
      }
      room.teams[player.side] = msg.team.slice(0, 3);
      room.chars[player.side] = room.teams[player.side][0];
      room.ready[player.side] = false;
      broadcastRoomState(room);
      return;
    }

    case 'select_map': {
      if (!player.roomCode || !player.side) return;
      const room = rooms.get(player.roomCode);
      if (!room || room.status !== 'lobby') return;
      if (!VALID_MAP_IDS.has(msg.mapId)) return;

      if (room.mapId !== msg.mapId) {
        room.mapId = msg.mapId;
        broadcastRoomState(room);
      }
      return;
    }

    case 'set_ready': {
      if (!player.roomCode || !player.side) return;
      const room = rooms.get(player.roomCode);
      if (!room || room.status !== 'lobby') return;
      if (!room.players.p1 || !room.players.p2) {
        send(player, { type: 'error_msg', message: 'Đang chờ đối thủ vào phòng!' });
        return;
      }

      room.ready[player.side] = !!msg.ready;
      broadcastRoomState(room);

      if (room.ready.p1 && room.ready.p2) {
        startRoomMatch(room);
      } else if (room.isBotRoom && room.ready.p1 && !room.ready.p2) {
        clearBotTimers(room);
        const fastReady = BOT_ACTION_DELAY_MS > 0 ? BOT_ACTION_DELAY_MS : (600 + Math.floor(Math.random() * 700));
        addBotTimer(room, () => {
          if (room.status !== 'lobby' || !room.ready.p1) return;
          room.ready.p2 = true;
          broadcastRoomState(room);
          startRoomMatch(room);
        }, fastReady);
      }
      return;
    }

    case 'input': {
      if (!player.roomCode || !player.side) return;
      const room = rooms.get(player.roomCode);
      if (!room || !room.sim || room.status !== 'playing') return;
      room.sim.setPlayerInput(player.side, msg);
      return;
    }

    case 'rematch': {
      if (!player.roomCode || !player.side) return;
      const room = rooms.get(player.roomCode);
      if (!room || room.status !== 'match_over') return;
      if (room.isBotRoom && room.bot) {
        clearBotTimers(room);
        room.rematch.p1 = true;
        room.rematch.p2 = false;
        broadcastRoom(room, { type: 'rematch_status', p1: true, p2: false });
        const rematchDelay = BOT_ACTION_DELAY_MS > 0 ? BOT_ACTION_DELAY_MS : (800 + Math.floor(Math.random() * 1100));
        addBotTimer(room, () => {
          if (room.status !== 'match_over') return;
          const newDiff = rollBotDifficulty();
          room.bot.difficulty = newDiff.key;
          room.bot.diffLabel = newDiff.label;
          if (Math.random() < 0.45) {
            const newTeam = pickRandomTeam();
            room.teams.p2 = newTeam;
            room.chars.p2 = newTeam[0];
          }
          room.rematch = { p1: true, p2: true };
          broadcastRoom(room, { type: 'rematch_status', p1: true, p2: true });
          startRoomMatch(room);
        }, rematchDelay);
        return;
      }
      if (!room.players.p1 || !room.players.p2) {
        send(player, { type: 'error_msg', message: 'Đối thủ đã rời phòng!' });
        return;
      }
      room.rematch[player.side] = true;
      broadcastRoom(room, {
        type: 'rematch_status',
        p1: !!room.rematch.p1,
        p2: !!room.rematch.p2
      });
      if (room.rematch.p1 && room.rematch.p2) {
        startRoomMatch(room);
      }
      return;
    }

    case 'back_lobby': {
      if (!player.roomCode || !player.side) return;
      const room = rooms.get(player.roomCode);
      if (!room) return;
      clearBotTimers(room);
      if (room.sim) {
        room.sim.stop();
        room.sim = null;
      }
      room.status = 'lobby';
      if (room.isBotRoom && room.bot) {
        const newDiff = rollBotDifficulty();
        room.bot.difficulty = newDiff.key;
        room.bot.diffLabel = newDiff.label;
        room.ready = { p1: false, p2: false };
        room.rematch = { p1: false, p2: false };
        broadcastRoomState(room);
        scheduleBotLobbyBehavior(room);
        return;
      }
      room.ready = { p1: false, p2: false };
      room.rematch = { p1: false, p2: false };

      if (!room.players.p1 && room.players.p2) {
        const p2 = players.get(room.players.p2);
        if (p2) {
          room.players.p1 = p2.id;
          room.players.p2 = null;
          room.chars.p1 = room.chars.p2;
          p2.side = 'p1';
          sendRoomJoined(p2, room);
        }
      }
      broadcastRoomState(room);
      return;
    }
  }
}

function handleStatic(req, res) {
  let reqUrl;
  try {
    reqUrl = new URL(req.url, 'http://localhost');
  } catch (_) {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(reqUrl.pathname);
  } catch (_) {
    pathname = '\0'; // malformed escape such as "/%"
  }
  if (pathname.indexOf('\0') !== -1) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  if (pathname === '/api/health') {
    const body = JSON.stringify({
      ok: true,
      onlinePlayers: players.size,
      activeRooms: rooms.size,
      waitingQueue: matchQueue.length,
      supportedChars: Array.from(VALID_CHAR_IDS),
      uptime: Math.floor((Date.now() - startedAt) / 1000)
    });
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(body);
    return;
  }

  if (pathname === '/') pathname = '/index.html';

  // Normalize and block sensitive paths
  const normalized = path.posix.normalize(pathname).replace(/\\/g, '/');
  for (const prefix of BLOCKED_PREFIXES) {
    if (normalized === prefix || normalized.startsWith(prefix)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }
  }

  const filePath = path.resolve(ROOT_DIR, '.' + normalized);
  if (!filePath.startsWith(ROOT_DIR + path.sep) && filePath !== path.join(ROOT_DIR, 'index.html')) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    const isAsset = ext === '.png' || ext === '.jpg' || ext === '.jpeg' || ext === '.webp';
    const etag = 'W/"' + stat.size + '-' + Math.floor(stat.mtimeMs) + '"';
    const cacheControl = isAsset ? 'public, max-age=604800' : 'no-cache';

    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, { ETag: etag, 'Cache-Control': cacheControl });
      res.end();
      return;
    }

    const acceptEnc = String(req.headers['accept-encoding'] || '');
    const canGzip = COMPRESSIBLE_EXTS.has(ext) && /\bgzip\b/i.test(acceptEnc);
    if (canGzip) {
      let cached = gzipCache.get(filePath);
      if (!cached || cached.mtimeMs !== stat.mtimeMs || cached.size !== stat.size) {
        try {
          const rawBuf = fs.readFileSync(filePath);
          cached = { mtimeMs: stat.mtimeMs, size: stat.size, buf: zlib.gzipSync(rawBuf, { level: 6 }) };
          gzipCache.set(filePath, cached);
        } catch (_) {
          res.writeHead(500);
          res.end('Read Error');
          return;
        }
      }
      res.writeHead(200, {
        'Content-Type': mime,
        'Content-Encoding': 'gzip',
        'Vary': 'Accept-Encoding',
        'Content-Length': cached.buf.length,
        'ETag': etag,
        'Cache-Control': cacheControl
      });
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      res.end(cached.buf);
      return;
    }

    res.writeHead(200, {
      'Content-Type': mime,
      'Content-Length': stat.size,
      'ETag': etag,
      'Cache-Control': cacheControl
    });

    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    fs.createReadStream(filePath).on('error', () => res.destroy()).pipe(res);
  });
}

const server = http.createServer(handleStatic);

const wss = new SimpleWSServer(server, (ws) => {
  const player = {
    id: 'p_' + (nextPlayerSeq++),
    name: 'Chiến Binh #' + String(100 + Math.floor(Math.random() * 900)),
    roomCode: null,
    side: null,
    ws
  };

  players.set(player.id, player);
  broadcastStats();

  ws.onMessage = (text) => {
    // One malformed message must never take down everyone else's matches
    try {
      handleMessage(player, text);
    } catch (err) {
      console.error('[message error]', player.id, err);
    }
  };
  ws.onClose = () => {
    leaveCurrentRoom(player, true);
    players.delete(player.id);
    broadcastStats();
  };
});

function getLanUrls(port) {
  const urls = [];
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const info of nets[name] || []) {
      if (info.family === 'IPv4' && !info.internal) {
        urls.push('http://' + info.address + ':' + port);
      }
    }
  }
  return urls;
}

server.listen(PORT, HOST, () => {
  console.log('===============================================');
  console.log('  DAI CHIEN MEME - ONLINE PK SERVER READY');
  console.log('===============================================');
  console.log('  Local : http://localhost:' + PORT);
  const lans = getLanUrls(PORT);
  for (const u of lans) {
    console.log('  LAN   : ' + u);
  }
  console.log('  Health: http://localhost:' + PORT + '/api/health');
  console.log('===============================================');
});

function shutdown() {
  for (const r of rooms.values()) {
    clearBotTimers(r);
    if (r.sim) r.sim.stop();
  }
  wss.close();
  server.close(() => process.exit(0));
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown); // sent by hosts such as Render on redeploy

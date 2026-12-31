(function () {
  window.MemePK = window.MemePK || {};

  class NetClient {
    constructor() {
      this.ws = null;
      this.connected = false;
      this.manualClose = false;
      this.reconnectDelay = 1500;
      this.reconnectTimer = null;
      this.pingTimer = null;
      this.pingMs = null;
      this.handlers = {};
      this.playerName = '';
      this.playerId = null;
      this.onlineCount = 0;
      this.supportedChars = null;
      this.wsUrl = this._resolveUrl();
    }

    _resolveUrl() {
      const proto = window.location.protocol;
      // GitHub Pages only hosts static files, so the match server lives elsewhere
      if (window.location.hostname.endsWith('.github.io')) {
        return window.MEME_PK_SERVER_URL || '';
      }
      if (proto === 'http:' || proto === 'https:') {
        const wsProto = proto === 'https:' ? 'wss:' : 'ws:';
        return wsProto + '//' + window.location.host;
      }
      return 'ws://localhost:3000';
    }

    offlineHint() {
      if (!this.wsUrl) return 'Chưa cấu hình địa chỉ máy chủ (js/server_url.js)';
      if (window.location.hostname.endsWith('.github.io')) {
        return 'Đang đánh thức máy chủ, có thể mất khoảng 1 phút...';
      }
      return 'Chưa kết nối được máy chủ! Hãy chạy: node server/server.js';
    }

    on(type, fn) {
      if (!this.handlers[type]) this.handlers[type] = [];
      this.handlers[type].push(fn);
    }

    _emit(type, data) {
      const list = this.handlers[type];
      if (!list) return;
      for (let i = 0; i < list.length; i++) {
        try {
          list[i](data);
        } catch (err) {
          console.error('[NetClient handler error]', type, err);
        }
      }
    }

    connect(initialName) {
      if (initialName) this.playerName = initialName;
      if (!this.wsUrl) return;
      if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
        return;
      }
      this.manualClose = false;
      clearTimeout(this.reconnectTimer);

      let ws;
      try {
        ws = new WebSocket(this.wsUrl);
      } catch (_) {
        this._scheduleReconnect();
        return;
      }
      this.ws = ws;

      ws.onopen = () => {
        this.connected = true;
        this.reconnectDelay = 1500;
        this.send({ type: 'hello', name: this.playerName });
        this._startPing();
        this._emit('connected', { url: this.wsUrl });
      };

      ws.onmessage = (evt) => {
        let msg;
        try {
          msg = JSON.parse(evt.data);
        } catch (_) {
          return;
        }
        if (!msg || typeof msg.type !== 'string') return;

        if (msg.type === 'welcome') {
          this.playerId = msg.playerId;
          this.onlineCount = msg.onlineCount || 0;
          this.supportedChars = Array.isArray(msg.supportedChars) ? msg.supportedChars : null;
        } else if (msg.type === 'stats') {
          this.onlineCount = msg.onlineCount || 0;
        } else if (msg.type === 'pong' && typeof msg.ts === 'number') {
          this.pingMs = Math.max(1, Math.round(Date.now() - msg.ts));
        }

        this._emit(msg.type, msg);
      };

      ws.onclose = () => {
        const wasConnected = this.connected;
        this.connected = false;
        this.pingMs = null;
        this.supportedChars = null;
        this._stopPing();
        this.ws = null;
        if (wasConnected) {
          this._emit('disconnected', {});
        } else {
          this._emit('connect_failed', {});
        }
        if (!this.manualClose) this._scheduleReconnect();
      };

      ws.onerror = () => {
        // onclose will handle reconnection cleanly
      };
    }

    _scheduleReconnect() {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = setTimeout(() => {
        if (!this.manualClose) this.connect();
      }, this.reconnectDelay);
      this.reconnectDelay = Math.min(5000, Math.round(this.reconnectDelay * 1.4));
    }

    _startPing() {
      this._stopPing();
      const sendPing = () => {
        if (this.connected) this.send({ type: 'ping', ts: Date.now() });
      };
      sendPing();
      this.pingTimer = setInterval(sendPing, 3000);
    }

    _stopPing() {
      if (this.pingTimer) {
        clearInterval(this.pingTimer);
        this.pingTimer = null;
      }
    }

    send(obj) {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
      try {
        this.ws.send(JSON.stringify(obj));
        return true;
      } catch (_) {
        return false;
      }
    }

    setName(name) {
      this.playerName = name;
      return this.send({ type: 'hello', name });
    }

    createRoom(name, charId, mapId, team) {
      if (name) this.playerName = name;
      return this.send({ type: 'create_room', name: this.playerName, charId, mapId, team });
    }

    joinRoom(code, name, charId, team) {
      if (name) this.playerName = name;
      return this.send({ type: 'join_room', code, name: this.playerName, charId, team });
    }

    quickMatch(name) {
      if (name) this.playerName = name;
      return this.send({ type: 'quick_match', name: this.playerName });
    }

    cancelMatch() {
      return this.send({ type: 'cancel_match' });
    }

    leaveRoom() {
      return this.send({ type: 'leave_room' });
    }

    selectChar(charId, slot) {
      const payload = { type: 'select_char', charId };
      if (typeof slot === 'number') payload.slot = slot;
      return this.send(payload);
    }

    selectTeam(team) {
      return this.send({ type: 'select_team', team });
    }

    selectMap(mapId) {
      return this.send({ type: 'select_map', mapId });
    }

    setReady(ready) {
      return this.send({ type: 'set_ready', ready: !!ready });
    }

    sendInput(inp) {
      const payload = Object.assign({ type: 'input' }, inp);
      return this.send(payload);
    }

    requestRematch() {
      return this.send({ type: 'rematch' });
    }

    backToLobby() {
      return this.send({ type: 'back_lobby' });
    }
  }

  window.MemePK.NetClient = NetClient;
})();

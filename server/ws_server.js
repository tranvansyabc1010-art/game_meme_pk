'use strict';

const crypto = require('crypto');

const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX_PAYLOAD_BYTES = 32 * 1024;
const HEARTBEAT_MS = 20000;

function encodeFrame(opcode, payloadBuf) {
  const payload = payloadBuf || Buffer.alloc(0);
  const len = payload.length;
  let header;

  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x80 | opcode;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }

  return Buffer.concat([header, payload]);
}

class WSClient {
  constructor(socket) {
    this.socket = socket;
    this.closed = false;
    this.alive = true;
    this.buffer = Buffer.alloc(0);
    this.fragOpcode = 0;
    this.fragChunks = [];
    this.fragSize = 0;

    this.onMessage = null;
    this.onClose = null;

    socket.setNoDelay(true);
    socket.setKeepAlive(true, 15000);
    socket.on('data', (chunk) => this._handleData(chunk));
    socket.on('close', () => this._handleClose());
    socket.on('end', () => this._handleClose());
    socket.on('error', () => this._handleClose());
  }

  getBufferedBytes() {
    return (this.closed || this.socket.destroyed) ? 0 : (this.socket.writableLength || 0);
  }

  sendText(text) {
    if (this.closed || this.socket.destroyed) return false;
    try {
      const buf = Buffer.from(String(text), 'utf8');
      this.socket.write(encodeFrame(0x1, buf));
      return true;
    } catch (_) {
      this._handleClose();
      return false;
    }
  }

  sendJSON(obj) {
    return this.sendText(JSON.stringify(obj));
  }

  ping() {
    if (this.closed || this.socket.destroyed) return;
    try {
      this.socket.write(encodeFrame(0x9, Buffer.alloc(0)));
    } catch (_) {
      this._handleClose();
    }
  }

  close(code, reason) {
    if (this.closed) return;
    this.closed = true;
    try {
      let body = Buffer.alloc(0);
      if (code) {
        const rBuf = Buffer.from(String(reason || ''), 'utf8');
        body = Buffer.alloc(2 + rBuf.length);
        body.writeUInt16BE(code, 0);
        rBuf.copy(body, 2);
      }
      if (!this.socket.destroyed) {
        this.socket.end(encodeFrame(0x8, body));
      }
    } catch (_) {
      // Ignore write error during close
    }
    this._fireClose();
  }

  terminate() {
    if (this.closed) return;
    this.closed = true;
    try {
      this.socket.destroy();
    } catch (_) {}
    this._fireClose();
  }

  _handleClose() {
    if (this.closed) return;
    this.closed = true;
    this._fireClose();
  }

  _fireClose() {
    if (this._closeFired) return;
    this._closeFired = true;
    if (typeof this.onClose === 'function') {
      this.onClose();
    }
  }

  _handleData(chunk) {
    if (this.closed) return;
    this.buffer = this.buffer.length === 0 ? chunk : Buffer.concat([this.buffer, chunk]);

    // Guard against abusive unparsed buffer growth
    if (this.buffer.length > MAX_PAYLOAD_BYTES * 2) {
      this.close(1009, 'Buffer too large');
      return;
    }

    while (this.buffer.length >= 2 && !this.closed) {
      const b0 = this.buffer[0];
      const b1 = this.buffer[1];
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let payloadLen = b1 & 0x7f;
      let offset = 2;

      if (!masked) {
        // RFC 6455: client frames must be masked
        this.close(1002, 'Unmasked frame');
        return;
      }

      if (payloadLen === 126) {
        if (this.buffer.length < 4) return;
        payloadLen = this.buffer.readUInt16BE(2);
        offset = 4;
      } else if (payloadLen === 127) {
        if (this.buffer.length < 10) return;
        const bigLen = this.buffer.readBigUInt64BE(2);
        if (bigLen > BigInt(MAX_PAYLOAD_BYTES)) {
          this.close(1009, 'Payload too large');
          return;
        }
        payloadLen = Number(bigLen);
        offset = 10;
      }

      if (payloadLen > MAX_PAYLOAD_BYTES) {
        this.close(1009, 'Payload too large');
        return;
      }

      const frameTotal = offset + 4 + payloadLen;
      if (this.buffer.length < frameTotal) return;

      const mask = this.buffer.subarray(offset, offset + 4);
      const maskedPayload = this.buffer.subarray(offset + 4, frameTotal);
      const payload = Buffer.alloc(payloadLen);
      for (let i = 0; i < payloadLen; i++) {
        payload[i] = maskedPayload[i] ^ mask[i & 3];
      }

      this.buffer = this.buffer.subarray(frameTotal);
      this.alive = true;

      if (opcode === 0x8) {
        this.close(1000, 'Bye');
        return;
      } else if (opcode === 0x9) {
        if (!this.socket.destroyed) {
          this.socket.write(encodeFrame(0xA, payload));
        }
      } else if (opcode === 0xA) {
        this.alive = true;
      } else if (opcode === 0x1 || opcode === 0x2 || opcode === 0x0) {
        if (opcode !== 0x0) {
          this.fragOpcode = opcode;
          this.fragChunks = [payload];
          this.fragSize = payload.length;
        } else {
          this.fragSize += payload.length;
          if (this.fragSize > MAX_PAYLOAD_BYTES) {
            this.close(1009, 'Fragment too large');
            return;
          }
          this.fragChunks.push(payload);
        }

        if (fin) {
          const full = this.fragChunks.length === 1
            ? this.fragChunks[0]
            : Buffer.concat(this.fragChunks);
          const msgOpcode = this.fragOpcode;
          this.fragOpcode = 0;
          this.fragChunks = [];
          this.fragSize = 0;

          if (msgOpcode === 0x1 && typeof this.onMessage === 'function') {
            this.onMessage(full.toString('utf8'));
          }
        }
      }
    }
  }
}

class SimpleWSServer {
  constructor(httpServer, onConnection) {
    this.clients = new Set();
    this.onConnection = onConnection;

    httpServer.on('upgrade', (req, socket) => this._handleUpgrade(req, socket));

    this._heartbeatTimer = setInterval(() => {
      for (const c of this.clients) {
        if (!c.alive) {
          c.terminate();
          this.clients.delete(c);
          continue;
        }
        c.alive = false;
        c.ping();
      }
    }, HEARTBEAT_MS);
    if (this._heartbeatTimer.unref) this._heartbeatTimer.unref();
  }

  _handleUpgrade(req, socket) {
    socket.on('error', () => {}); // an unhandled socket error would crash the process
    const upgrade = String(req.headers['upgrade'] || '').toLowerCase();
    const key = req.headers['sec-websocket-key'];
    if (upgrade !== 'websocket' || !key) {
      socket.write('HTTP/1.1 400 Bad Request\r\n\r\n');
      socket.destroy();
      return;
    }

    const accept = crypto
      .createHash('sha1')
      .update(key + WS_GUID)
      .digest('base64');

    const headers = [
      'HTTP/1.1 101 Switching Protocols',
      'Upgrade: websocket',
      'Connection: Upgrade',
      'Sec-WebSocket-Accept: ' + accept,
      '\r\n'
    ].join('\r\n');

    socket.write(headers);

    const client = new WSClient(socket);
    this.clients.add(client);

    const origClose = () => {
      this.clients.delete(client);
    };
    client.onClose = origClose;

    if (typeof this.onConnection === 'function') {
      this.onConnection(client, req);
    }

    // Wrap user-assigned onClose so client set stays clean
    const userOnClose = client.onClose;
    client.onClose = () => {
      this.clients.delete(client);
      if (typeof userOnClose === 'function' && userOnClose !== origClose) {
        userOnClose();
      }
    };
  }

  close() {
    clearInterval(this._heartbeatTimer);
    for (const c of this.clients) {
      c.close(1001, 'Server shutting down');
    }
    this.clients.clear();
  }
}

module.exports = { SimpleWSServer };

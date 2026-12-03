const net = require("node:net");

function encodeVarInt(value) {
  const bytes = [];
  let number = Number(value) >>> 0;
  do {
    let byte = number & 0x7f;
    number >>>= 7;
    if (number) byte |= 0x80;
    bytes.push(byte);
  } while (number);
  return Buffer.from(bytes);
}

function encodeString(value) {
  const body = Buffer.from(String(value), "utf8");
  return Buffer.concat([encodeVarInt(body.length), body]);
}

function packet(...parts) {
  const body = Buffer.concat(parts);
  return Buffer.concat([encodeVarInt(body.length), body]);
}

function readVarInt(buffer, offset = 0) {
  let value = 0;
  let shift = 0;
  for (let index = offset; index < buffer.length && index < offset + 5; index += 1) {
    const byte = buffer[index];
    value |= (byte & 0x7f) << shift;
    if (!(byte & 0x80)) return { value: value >>> 0, next: index + 1 };
    shift += 7;
  }
  return null;
}

function parseStatus(buffer) {
  const length = readVarInt(buffer);
  if (!length || buffer.length < length.next + length.value) throw new Error("Respuesta Minecraft incompleta");
  const packetId = readVarInt(buffer, length.next);
  if (!packetId || packetId.value !== 0) throw new Error("Respuesta Minecraft inválida");
  const jsonLength = readVarInt(buffer, packetId.next);
  if (!jsonLength) throw new Error("JSON de Minecraft incompleto");
  const start = jsonLength.next;
  const end = start + jsonLength.value;
  return JSON.parse(buffer.subarray(start, end).toString("utf8"));
}

function validate({ host, port, timeout = 5000 }) {
  if (!host || !/^[a-zA-Z0-9._:-]+$/.test(host)) throw new Error("MC_SERVER_HOST inválido");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("MC_SERVER_PORT inválido");
  if (!Number.isInteger(timeout) || timeout < 100 || timeout > 30000) throw new Error("timeout inválido");
}

function queryJavaStatus(options) {
  validate(options);
  const { host, port, timeout } = options;
  return new Promise((resolve, reject) => {
    let received = Buffer.alloc(0);
    let settled = false;
    const socket = net.createConnection({ host, port });
    const finish = (error, data) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      if (error) reject(error); else resolve(data);
    };
    const timer = setTimeout(() => finish(new Error("Minecraft status timeout")), timeout);
    socket.once("connect", () => {
      const handshake = packet(
        encodeVarInt(0),
        encodeVarInt(769),
        encodeString(host),
        Buffer.from([(port >> 8) & 0xff, port & 0xff]),
        encodeVarInt(1),
      );
      socket.write(Buffer.concat([handshake, packet(encodeVarInt(0))]));
    });
    socket.on("data", chunk => {
      received = Buffer.concat([received, chunk]);
      try {
        const data = parseStatus(received);
        clearTimeout(timer);
        finish(null, data);
      } catch (error) {
        if (!/incompleta|incompleto/.test(error.message)) {
          clearTimeout(timer);
          finish(error);
        }
      }
    });
    socket.once("error", error => {
      clearTimeout(timer);
      finish(error);
    });
    socket.once("close", () => {
      if (!settled) {
        clearTimeout(timer);
        finish(new Error("Minecraft cerró la conexión antes de responder"));
      }
    });
  });
}

module.exports = { encodeVarInt, parseStatus, queryJavaStatus };

const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const JsonStore = require("../src/storage/JsonStore");
const MariaDbStore = require("../src/storage/MariaDbStore");
const { installMusicAdapter } = require("../src/music-adapter");
const { queuePayload } = require("../src/music-panel");
const economy = require("../src/economy");
const minecraftStatus = require("../commands/🤖 Information Commands/mcstatus");
const Discord = require("../src/discord-compat");
const utils = require("../utils");
const { encodeVarInt, parseStatus } = require("../src/minecraft-status");
const { parseSeconds, parseQueuePosition } = require("../src/music-input");
const { recordsFor } = require("../scripts/migrate-json-to-mariadb");
const { createTranscript } = require("../src/transcript");

async function testJsonStore() {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "titanes-json-"));
  try {
    const store = new JsonStore({ name: "test", dataDir });
    store.ensure("guild", { items: [], count: 0 });
    store.push("guild", "alpha", "items");
    store.inc("guild", "count", 2);
    store.math("guild", "+", 3, "count");
    assert.deepEqual(store.get("guild"), { items: ["alpha"], count: 5 });
    store.remove("guild", "alpha", "items");
    assert.deepEqual(store.get("guild", "items"), []);
    store.ensure("nested", { enabled: false }, "counter");
    assert.deepEqual(store.get("nested", "counter"), { enabled: false });
    store.ensure("nested", { channel: "", options: { enabled: true } });
    assert.deepEqual(store.get("nested"), { counter: { enabled: false }, channel: "", options: { enabled: true } });
    store.delete("guild");
    assert.equal(store.has("guild"), false);
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
}

async function testMariaDbStore() {
  const writes = [];
  const pool = { query: async (sql, params) => {
    writes.push({ sql, params });
    return [];
  } };
  const store = new MariaDbStore({ name: "test", pool });
  await store.ready;
  store.ensure("nested", { enabled: false }, "counter");
  assert.deepEqual(store.get("nested", "counter"), { enabled: false });
  store.ensure("nested", { channel: "", options: { enabled: true } });
  assert.deepEqual(store.get("nested"), { counter: { enabled: false }, channel: "", options: { enabled: true } });
  store.set("guild", { items: [] });
  store.push("guild", "alpha", "items");
  store.delete("guild");
  await store.writeQueue;
  await store.flush();
  assert.equal(store.has("guild"), false);
  assert.ok(writes.some(write => write.sql.startsWith("DELETE FROM bot_store_records")));

  const failingPool = {
    query: async sql => {
      if (sql.startsWith("SELECT")) return [];
      throw new Error("database unavailable");
    },
  };
  const failingStore = new MariaDbStore({ name: "failing", pool: failingPool });
  await failingStore.ready;
  failingStore.set("guild", { count: 1 });
  await assert.rejects(() => failingStore.flush(), /MariaDB persistence failed/);
}

async function testMusicAdapter() {
  const calls = [];
  const queues = new Map();
  const nativePlay = async (voiceChannel, song, options) => {
    calls.push({ voiceChannel, song, options });
  };
  const distube = {
    play: nativePlay,
    getQueue: guild => queues.get(guild.id),
    createCustomPlaylist: async songs => ({ songs }),
    handler: { plugins: [] },
    filters: {},
  };
  const client = { distube };
  installMusicAdapter(client);
  const guild = { id: "guild" };
  const voiceChannel = { guild, id: "voice" };
  const message = { guild, channel: { id: "text" }, member: { voice: { channel: voiceChannel } }, author: { id: "user" } };
  await distube.play(message, "https://example.test/song");
  assert.equal(calls[0].voiceChannel, voiceChannel);
  assert.equal(calls[0].options.message, message);
}

async function testMusicInput() {
  assert.equal(parseSeconds("30"), 30);
  assert.equal(parseSeconds("-1"), null);
  assert.equal(parseSeconds("wat"), null);
  assert.equal(parseQueuePosition("2", 3), 2);
  assert.equal(parseQueuePosition("3", 3), null);
}

async function testMusicPanel() {
  const payload = queuePayload({
    id: "guild",
    paused: false,
    volume: 40,
    songs: [{ name: "Tema actual", url: "https://music.test/current", formattedDuration: "03:00" }, { name: "Siguiente", url: "https://music.test/next" }],
  }, { colors: { yes: "#00ff00" } });
  assert.equal(payload.embeds.length, 1);
  assert.equal(payload.components[0].components.length, 5);
  assert.match(payload.embeds[0].data.title, /TitanesMC Music/);
}

async function testEconomyStoreConfiguration() {
  const calls = [];
  const store = {
    records: {},
    ensure(key, defaults) { calls.push(["ensure", key]); return this.records[key] || (this.records[key] = structuredClone(defaults)); },
    get(key, property) { return property ? this.records[key]?.[property] : this.records[key]; },
    set(key, value, property) { this.records[key] = this.records[key] || {}; this.records[key][property] = value; return value; },
    all() { return Object.entries(this.records).map(([key, value]) => ({ key, value })); },
  };
  economy.configureStore(store);
  await economy.AddToBalance("user", 25);
  assert.equal((await economy.FetchBalance("user")).balance, 25);
  assert.ok(calls.length > 0);
}

async function testMinecraftStatusEndpoint() {
  assert.equal(minecraftStatus.buildEndpoint({ host: "", port: 25565, statusApiUrl: "https://status.test" }), null);
  assert.equal(minecraftStatus.buildEndpoint({ host: "network.example", port: 25565, statusApiUrl: "https://status.test/" }), "https://status.test/network.example%3A25565");
  assert.equal(minecraftStatus.buildEndpoint({ host: "network.example/evil", port: 25565, statusApiUrl: "https://status.test" }), null);
  assert.deepEqual([...encodeVarInt(300)], [172, 2]);
  const status = { version: { name: "Velocity" }, players: { online: 3, max: 100 } };
  const json = Buffer.from(JSON.stringify(status));
  const responseBody = Buffer.concat([encodeVarInt(0), encodeVarInt(json.length), json]);
  const response = Buffer.concat([encodeVarInt(responseBody.length), responseBody]);
  assert.deepEqual(parseStatus(response), status);
}

async function testMigrationRecordDiscovery() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "titanes-migration-"));
  try {
    const storeDir = path.join(root, "settings");
    fs.mkdirSync(storeDir, { recursive: true });
    fs.writeFileSync(path.join(storeDir, "settings.json"), JSON.stringify({ guild: { prefix: "!" } }));
    assert.deepEqual(recordsFor("settings", storeDir), [{
      storeName: "settings",
      recordKey: "guild",
      payload: { prefix: "!" },
    }]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

async function testTranscriptGeneration() {
  const messages = new Discord.Collection([
    ["message", {
      author: { tag: "Tester#0001" },
      createdAt: new Date("2026-01-01T12:00:00Z"),
      content: "Mensaje de prueba",
      attachments: new Discord.Collection(),
    }],
  ]);
  const message = {
    channel: {
      name: "ticket-test",
      id: "channel-test",
      messages: { fetch: async () => messages },
    },
    reply: async () => {},
    react: async () => {},
  };
  let transcriptPath;
  try {
    transcriptPath = await createTranscript({ message, client: { user: { username: "TitanesMC" } }, messageLimit: 100 });
    assert.equal(fs.readFileSync(transcriptPath).subarray(0, 2).toString("hex"), "504b");
  } finally {
    if (transcriptPath) {
      try { fs.unlinkSync(transcriptPath); } catch {}
    }
  }
}

async function testProductionConfigGate() {
  const validator = path.join(__dirname, "validate-config.js");
  const baseEnv = { ...process.env, DISCORD_TOKEN: "", RADIO_GUILD_ID: "", RADIO_VOICE_CHANNEL_ID: "" };
  const jsonResult = spawnSync(process.execPath, [validator, "--allow-missing-token", "--allow-missing-ffmpeg"], {
    env: { ...baseEnv, NODE_ENV: "production", STORAGE_BACKEND: "json" },
    encoding: "utf8",
  });
  assert.notEqual(jsonResult.status, 0);
  assert.match(`${jsonResult.stdout}\n${jsonResult.stderr}`, /STORAGE_BACKEND=json/);

  const mariadbResult = spawnSync(process.execPath, [validator, "--allow-missing-token", "--allow-missing-ffmpeg"], {
    env: {
      ...baseEnv,
      NODE_ENV: "production",
      STORAGE_BACKEND: "mariadb",
      DB_HOST: "db",
      DB_NAME: "titanesmc",
      DB_USER: "titanesmc",
      DB_PASSWORD: "test",
      DB_PORT: "3306",
      DB_CONNECTION_LIMIT: "5",
      DB_CONNECT_TIMEOUT: "5000",
      DB_ACQUIRE_TIMEOUT: "5000",
    },
    encoding: "utf8",
  });
  assert.equal(mariadbResult.status, 0, `${mariadbResult.stdout}\n${mariadbResult.stderr}`);
}

async function testDiscordCompatibilityHelpers() {
  const collection = new Discord.Collection([["one", 1], ["two", 2]]);
  assert.deepEqual(collection.keyArray(), ["one", "two"]);
  assert.deepEqual(collection.array(), [1, 2]);
  assert.deepEqual(Discord.normalizeChannelCreateArgs("general", { type: "text" }), { name: "general", type: Discord.ChannelType.GuildText });
  assert.equal(Discord.normalizeChannelCreateArgs({ name: "voice", type: "voice" }).type, Discord.ChannelType.GuildVoice);
  assert.deepEqual(
    Discord.normalizeChannelCreateArgs({ name: "welcome", permissionOverwrites: [{ allow: ["READ_MESSAGE_HISTORY"], deny: ["SEND_MESSAGES"] }] }).permissionOverwrites[0],
    { allow: [Discord.PermissionFlagsBits.ReadMessageHistory], deny: [Discord.PermissionFlagsBits.SendMessages] },
  );
  const embed = new Discord.MessageEmbed().addField("Estado", "OK", true);
  assert.deepEqual(embed.data.fields, [{ name: "Estado", value: "OK", inline: true }]);
  const member = {
    permissions: new Discord.PermissionsBitField(Discord.PermissionFlagsBits.BanMembers),
  };
  assert.equal(Discord.GuildMember.prototype.hasPermission.call(member, "BAN_MEMBERS"), true);
  assert.equal(Discord.GuildMember.prototype.hasPermission.call(member, "MANAGE_GUILD"), false);
  assert.equal(Discord.User.prototype.__titanesLegacySend, true);
  assert.doesNotThrow(() => utils.embed("Título", "Contenido"));
}

(async () => {
  await testJsonStore();
  await testMariaDbStore();
  await testMusicAdapter();
  await testMusicInput();
  await testMusicPanel();
  await testEconomyStoreConfiguration();
  await testMinecraftStatusEndpoint();
  await testMigrationRecordDiscovery();
  await testProductionConfigGate();
  await testTranscriptGeneration();
  await testDiscordCompatibilityHelpers();
  console.log("Core tests passed.");
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

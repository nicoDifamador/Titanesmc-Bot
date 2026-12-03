const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const JsonStore = require("../src/storage/JsonStore");
const MariaDbStore = require("../src/storage/MariaDbStore");
const { installMusicAdapter } = require("../src/music-adapter");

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
  store.set("guild", { items: [] });
  store.push("guild", "alpha", "items");
  store.delete("guild");
  await store.writeQueue;
  await store.flush();
  assert.equal(store.has("guild"), false);
  assert.ok(writes.some(write => write.sql.startsWith("DELETE FROM bot_store_records")));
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

(async () => {
  await testJsonStore();
  await testMariaDbStore();
  await testMusicAdapter();
  console.log("Core tests passed.");
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

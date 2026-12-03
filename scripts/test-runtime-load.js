const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");

const result = spawnSync(process.execPath, [path.join(__dirname, "..", "index.js")], {
  cwd: path.join(__dirname, ".."),
  env: {
    ...process.env,
    DISCORD_TOKEN: "",
    NODE_ENV: "test",
    STORAGE_BACKEND: "json",
    RADIO_GUILD_ID: "",
    RADIO_VOICE_CHANNEL_ID: "",
  },
  encoding: "utf8",
  timeout: 15_000,
});

assert.equal(result.error, undefined, result.error?.message);
assert.equal(result.status, 1, `${result.stdout}\n${result.stderr}`);
const output = `${result.stdout}\n${result.stderr}`;
assert.match(output, /TitanesMC command handler loaded\./);
assert.match(output, /Setups Loaded/);
assert.match(output, /DISCORD_TOKEN is required/);
console.log("Runtime load check passed: active commands and modules initialize before the expected token gate.");

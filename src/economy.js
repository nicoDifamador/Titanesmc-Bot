const JsonStore = require("./storage/JsonStore");

let store = new JsonStore({ name: "economy", dataDir: "./databases/economy" });
const DAILY_MS = 24 * 60 * 60 * 1000;
const jobs = ["minero", "constructor", "herrero", "granjero", "explorador"];

function amount(value) {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) throw new RangeError("amount must be a positive integer");
  return parsed;
}

function parseAmount(value) {
  try { return amount(value); } catch { return null; }
}

function configureStore(nextStore) {
  if (!nextStore || typeof nextStore.ensure !== "function" || typeof nextStore.set !== "function") {
    throw new TypeError("Economy store must implement the Enmap-compatible store API");
  }
  store = nextStore;
}

function profile(userid) {
  return store.ensure(String(userid), { balance: 0, dailyAt: 0 });
}

function update(userid, delta) {
  const current = profile(userid);
  const balance = current.balance + delta;
  if (balance < 0) throw new RangeError("insufficient balance");
  store.set(userid, balance, "balance");
  return { newbalance: balance, balance };
}

async function FetchBalance(userid) { return profile(userid); }

async function AddToBalance(userid, value) { return update(userid, amount(value)); }

async function Transfer(from, to, value) {
  const valueToTransfer = amount(value);
  update(from, -valueToTransfer);
  const recipient = update(to, valueToTransfer);
  return { FromUser: profile(from).balance, ToUser: recipient.newbalance };
}

async function Daily(userid) {
  const current = profile(userid);
  const elapsed = Date.now() - current.dailyAt;
  if (elapsed < DAILY_MS) return { updated: false, timetowait: `${Math.ceil((DAILY_MS - elapsed) / 3600000)}h` };
  store.set(userid, Date.now(), "dailyAt");
  return { updated: true };
}

async function Work(userid) {
  const earned = Math.random() < 0.5 ? 0 : Math.floor(Math.random() * 100) + 1;
  if (earned) update(userid, earned);
  return { earned, job: jobs[Math.floor(Math.random() * jobs.length)], balance: profile(userid).balance };
}

async function gamble(userid, wager, won, details = {}) {
  const value = amount(wager);
  const result = update(userid, won ? value : -value);
  return { ...details, output: won ? "won" : "lost", newbalance: result.newbalance };
}

async function Coinflip(userid, side, wager) {
  const won = side === (Math.random() < 0.5 ? "heads" : "tails");
  return gamble(userid, wager, won);
}

async function Dice(userid, chosen, wager) {
  const dice = Math.floor(Math.random() * 6) + 1;
  return gamble(userid, wager, dice === Number(chosen), { dice });
}

async function Slots(userid, wager) {
  const symbols = ["🍒", "🍋", "🔔", "⭐"];
  const grid = Array.from({ length: 3 }, () => symbols[Math.floor(Math.random() * symbols.length)]);
  const won = grid.every(symbol => symbol === grid[0]);
  const result = await gamble(userid, wager, won);
  return { ...result, grid: grid.join(" | ") };
}

async function Leaderboard({ limit = 10, filter = () => true, search } = {}) {
  const rows = store.all().map(row => ({ userid: row.key, ...row.value })).filter(filter).sort((a, b) => b.balance - a.balance);
  if (search) return rows.findIndex(row => row.userid === search) + 1;
  return rows.slice(0, limit);
}

module.exports = { configureStore, parseAmount, FetchBalance, AddToBalance, Transfer, Daily, Work, Coinflip, Dice, Slots, Leaderboard };

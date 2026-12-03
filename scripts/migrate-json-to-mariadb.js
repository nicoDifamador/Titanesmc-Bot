const fs = require("node:fs");
const path = require("node:path");
const mariadb = require("mariadb");
const config = require("../config");

const stores = [
  ["settings", "./databases/settings"],
  ["setups", "./databases/setups"],
  ["infos", "./databases/infos"],
  ["custom", "./databases/playlist"],
  ["custom2", "./databases/playlist2"],
  ["points", "./databases/ranking"],
  ["reactionrole", "./databases/reactionrole"],
  ["apply", "./databases/apply"],
  ["economy", "./databases/economy"],
];

function recordsFor(storeName, dataDir) {
  const root = path.resolve(dataDir);
  if (!fs.existsSync(root)) return [];
  return fs.readdirSync(root)
    .filter(file => file.endsWith(".json"))
    .flatMap(file => {
      const data = JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
      return Object.entries(data).map(([recordKey, payload]) => ({ storeName, recordKey, payload }));
    });
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  if (!dryRun && config.storageBackend.toLowerCase() !== "mariadb") {
    throw new Error("Set STORAGE_BACKEND=mariadb before running this migration.");
  }
  const dataRoot = path.resolve(process.env.MIGRATION_DATA_ROOT || process.cwd());
  const records = stores.flatMap(([name, directory]) => recordsFor(name, path.resolve(dataRoot, directory)));
  if (dryRun) {
    console.log(`Migration dry-run: ${records.length} records found in ${stores.length} stores.`);
    return records.length;
  }
  const pool = mariadb.createPool(config.database);
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    for (const record of records) {
      await connection.query(
        `INSERT INTO bot_store_records (store_name, record_key, payload)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE payload = VALUES(payload)`,
        [record.storeName, record.recordKey, JSON.stringify(record.payload)]
      );
    }
    await connection.commit();
    console.log(`Migrated ${records.length} records to MariaDB.`);
  } catch (error) {
    if (connection) await connection.rollback();
    throw error;
  } finally {
    connection?.release();
    await pool.end();
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error("JSON to MariaDB migration failed:", error.message);
    process.exitCode = 1;
  });
}

module.exports = { main, recordsFor, stores };

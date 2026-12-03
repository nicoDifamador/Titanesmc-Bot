function serializeError(error) {
  if (!error) return undefined;
  return error instanceof Error ? error.stack || error.message : String(error);
}

function log(level, event, details = {}) {
  const entry = { time: new Date().toISOString(), level, event, ...details };
  const output = JSON.stringify(entry);
  if (level === "error") console.error(output);
  else console.log(output);
}

function installRuntimeHandlers({ client, getPool = () => undefined, getStores = () => [] }) {
  let shuttingDown = false;
  const shutdown = async signal => {
    if (shuttingDown) return;
    shuttingDown = true;
    log("info", "shutdown_started", { signal });
    try {
      await Promise.all(getStores().filter(store => typeof store?.flush === "function").map(store => store.flush()));
    } catch (error) {
      log("error", "storage_flush_failed", { error: serializeError(error) });
    }
    try { client?.destroy(); } catch (error) {
      log("error", "discord_shutdown_failed", { error: serializeError(error) });
    }
    try {
      const pool = getPool();
      if (pool) await pool.end();
    } catch (error) {
      log("error", "database_shutdown_failed", { error: serializeError(error) });
    }
    log("info", "shutdown_complete");
    process.exit(0);
  };

  process.once("SIGINT", () => void shutdown("SIGINT"));
  process.once("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("unhandledRejection", error => log("error", "unhandled_rejection", { error: serializeError(error) }));
  process.on("uncaughtException", error => {
    log("error", "uncaught_exception", { error: serializeError(error) });
    void shutdown("uncaughtException");
  });
}

module.exports = { installRuntimeHandlers, serializeError };

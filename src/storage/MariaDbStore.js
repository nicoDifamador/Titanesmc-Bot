const clone = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));

function segments(key) {
  return Array.isArray(key) ? key : String(key).split(".").filter(Boolean);
}

function readPath(value, key) {
  return segments(key).reduce((current, part) => current == null ? undefined : current[part], value);
}

function writePath(value, key, next) {
  const parts = segments(key);
  if (!parts.length) return clone(next);
  const target = value && typeof value === "object" ? value : {};
  let cursor = target;
  for (const part of parts.slice(0, -1)) {
    if (!cursor[part] || typeof cursor[part] !== "object") cursor[part] = {};
    cursor = cursor[part];
  }
  cursor[parts.at(-1)] = clone(next);
  return target;
}

function mergeMissing(target, defaults) {
  if (!target || typeof target !== "object" || Array.isArray(target)
    || !defaults || typeof defaults !== "object" || Array.isArray(defaults)) return false;
  let changed = false;
  for (const [key, value] of Object.entries(defaults)) {
    if (target[key] === undefined) {
      target[key] = clone(value);
      changed = true;
    } else if (target[key] && typeof target[key] === "object" && !Array.isArray(target[key])) {
      changed = mergeMissing(target[key], value) || changed;
    }
  }
  return changed;
}

/**
 * Synchronous Enmap-shaped cache backed by MariaDB writes.
 * The cache keeps the legacy command surface usable while the command
 * handlers are migrated to async repositories one subsystem at a time.
 */
class MariaDbStore {
  constructor({ name, pool }) {
    if (!name || !pool) throw new TypeError("MariaDbStore requires name and pool");
    this.name = name;
    this.pool = pool;
    this.data = {};
    this.writeQueue = Promise.resolve();
    this.writeErrors = [];
    this.ready = this.#load();
  }

  async #load() {
    const rows = await this.pool.query(
      "SELECT record_key, payload FROM bot_store_records WHERE store_name = ?",
      [this.name]
    );
    for (const row of rows) {
      this.data[String(row.record_key)] = typeof row.payload === "string" ? JSON.parse(row.payload) : row.payload;
    }
  }

  #enqueue(operation, label) {
    this.writeQueue = this.writeQueue
      .catch(() => undefined)
      .then(operation)
      .catch(error => {
        this.writeErrors.push({ error, label });
        console.error(`MariaDB write failed for ${label}:`, error.message);
      });
    return this.writeQueue;
  }

  #persist(key) {
    const recordKey = String(key);
    const payload = JSON.stringify(this.data[recordKey] ?? null);
    return this.#enqueue(() => this.pool.query(
        `INSERT INTO bot_store_records (store_name, record_key, payload)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE payload = VALUES(payload)`,
        [this.name, recordKey, payload]
      ), `${this.name}/${recordKey}`);
  }

  #removeRecord(key) {
    const recordKey = String(key);
    return this.#enqueue(() => this.pool.query(
        "DELETE FROM bot_store_records WHERE store_name = ? AND record_key = ?",
        [this.name, recordKey]
      ), `${this.name}/${recordKey}`);
  }

  get(key, property) {
    const record = this.data[String(key)];
    return clone(property === undefined ? record : readPath(record, property));
  }

  has(key, property) {
    return this.get(key, property) !== undefined;
  }

  set(key, value, property) {
    const id = String(key);
    this.data[id] = property === undefined ? clone(value) : writePath(this.data[id] || {}, property, value);
    this.#persist(id);
    return clone(property === undefined ? this.data[id] : readPath(this.data[id], property));
  }

  ensure(key, defaults, property) {
    const id = String(key);
    let changed = false;
    if (property === undefined) {
      if (!this.data[id]) {
        this.data[id] = clone(defaults);
        changed = true;
      } else changed = mergeMissing(this.data[id], defaults);
    } else if (readPath(this.data[id], property) === undefined) {
      this.data[id] = writePath(this.data[id] || {}, property, defaults);
      changed = true;
    } else changed = mergeMissing(readPath(this.data[id], property), defaults);
    if (changed) this.#persist(id);
    return clone(property === undefined ? this.data[id] : readPath(this.data[id], property));
  }

  delete(key, property) {
    const id = String(key);
    if (property === undefined) {
      delete this.data[id];
      this.#removeRecord(id);
      return true;
    }
    else {
      const parts = segments(property);
      let cursor = this.data[id];
      for (const part of parts.slice(0, -1)) cursor = cursor?.[part];
      if (cursor && parts.length) delete cursor[parts.at(-1)];
    }
    this.#persist(id);
    return true;
  }

  remove(key, value, property) {
    const current = this.get(key, property);
    if (Array.isArray(current)) this.set(key, current.filter(item => item !== value), property);
    return this.get(key, property);
  }

  push(key, value, property) {
    const current = this.get(key, property);
    const next = Array.isArray(current) ? current : [];
    next.push(clone(value));
    this.set(key, next, property);
    return clone(next);
  }

  inc(key, property, amount = 1) {
    const next = Number(this.get(key, property) || 0) + Number(amount);
    this.set(key, next, property);
    return next;
  }

  dec(key, property, amount = 1) {
    return this.inc(key, property, -Number(amount));
  }

  math(key, operator, amount, property) {
    const current = Number(this.get(key, property) || 0);
    const operand = Number(amount);
    const operations = { "+": current + operand, "-": current - operand, "*": current * operand, "/": current / operand };
    if (!Object.prototype.hasOwnProperty.call(operations, operator)) throw new Error(`Unsupported math operator: ${operator}`);
    this.set(key, operations[operator], property);
    return operations[operator];
  }

  filter(predicate) {
    const values = Object.values(this.data).map(clone).filter(predicate);
    return { array: () => values.slice(), length: values.length };
  }

  all() {
    return Object.entries(this.data).map(([key, value]) => ({ key, value: clone(value) }));
  }

  async flush() {
    await this.writeQueue;
    if (!this.writeErrors.length) return;
    const failures = this.writeErrors.splice(0);
    throw new AggregateError(
      failures.map(({ error }) => error),
      `MariaDB persistence failed for ${failures.length} operation(s)`
    );
  }
}

module.exports = MariaDbStore;

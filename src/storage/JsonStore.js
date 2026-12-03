const fs = require("node:fs");
const path = require("node:path");

function clone(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

function segments(key) {
  if (Array.isArray(key)) return key;
  return String(key).split(".").filter(Boolean);
}

function readPath(value, key) {
  return segments(key).reduce((current, part) => current == null ? undefined : current[part], value);
}

function writePath(value, key, next) {
  const parts = segments(key);
  if (!parts.length) return next;
  let target = value;
  for (const part of parts.slice(0, -1)) {
    if (!target[part] || typeof target[part] !== "object") target[part] = {};
    target = target[part];
  }
  target[parts.at(-1)] = clone(next);
  return value;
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

class JsonStore {
  constructor({ name, dataDir }) {
    if (!name || !dataDir) throw new TypeError("JsonStore requires name and dataDir");
    this.name = name;
    this.dataDir = path.resolve(dataDir);
    this.file = path.join(this.dataDir, `${name}.json`);
    fs.mkdirSync(this.dataDir, { recursive: true });
    this.data = this.#load();
  }

  #load() {
    if (!fs.existsSync(this.file)) return {};
    const parsed = JSON.parse(fs.readFileSync(this.file, "utf8"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error(`Invalid store format: ${this.file}`);
    }
    return parsed;
  }

  #persist() {
    const temporary = `${this.file}.tmp`;
    fs.writeFileSync(temporary, `${JSON.stringify(this.data, null, 2)}\n`, { mode: 0o600 });
    fs.renameSync(temporary, this.file);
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
    this.#persist();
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
    if (changed) this.#persist();
    return clone(property === undefined ? this.data[id] : readPath(this.data[id], property));
  }

  delete(key, property) {
    const id = String(key);
    if (property === undefined) delete this.data[id];
    else {
      const parts = segments(property);
      let target = this.data[id];
      for (const part of parts.slice(0, -1)) target = target?.[part];
      if (target && parts.length) delete target[parts.at(-1)];
    }
    this.#persist();
    return true;
  }

  remove(key, value, property) {
    const current = this.get(key, property);
    if (Array.isArray(current)) {
      this.set(key, current.filter(item => item !== value), property);
    }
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
    const current = Number(this.get(key, property) || 0) + Number(amount);
    this.set(key, current, property);
    return current;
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
}

module.exports = JsonStore;

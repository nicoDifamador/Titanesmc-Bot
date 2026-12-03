const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");

const root = path.resolve(__dirname, "..");
const builtin = new Set(Module.builtinModules);
const packageJson = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const declared = new Set([
  ...Object.keys(packageJson.dependencies || {}),
  ...Object.keys(packageJson.devDependencies || {}),
]);
const missing = [];
const duplicateCommands = [];
const compatibilityProblems = [];
const permissionProblems = [];

const legacyRuntimePatterns = [
  [/channel\.send\(\{\s*embed\s*:/, "Discord.js 12 channel.send({ embed }) payload"],
  [/\.updateOverwrite\(/, "removed updateOverwrite API"],
  [/\.overwritePermissions\(/, "removed overwritePermissions API"],
  [/guild\.owner\b/, "removed guild.owner API"],
  [/client\.setTimeout\(/, "removed client.setTimeout API"],
  [/\b\d{17,20}\b/, "hardcoded Discord/server ID in active runtime"],
  [/ADMINISTRATOR/, "administrator bypass in active runtime; use the minimum scoped permission"],
];

function packageName(request) {
  return request.startsWith("@") ? request.split("/").slice(0, 2).join("/") : request.split("/")[0];
}

function localExists(request, source) {
  const base = path.resolve(path.dirname(source), request);
  return [base, `${base}.js`, `${base}.json`, path.join(base, "index.js")].some(candidate => fs.existsSync(candidate));
}

function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if ([".git", "node_modules"].includes(entry.name)) continue;
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (entry.name.endsWith(".js")) inspect(file);
  }
}

function inspect(file) {
  const source = fs.readFileSync(file, "utf8");
  for (const match of source.matchAll(/require\s*\(\s*["']([^"']+)["']\s*\)/g)) {
    const request = match[1];
    if (request.startsWith(".")) {
      if (!localExists(request, file)) missing.push(`${path.relative(root, file)} -> ${request}`);
      continue;
    }
    if (request.startsWith("node:") || builtin.has(request)) continue;
    if (!declared.has(packageName(request))) missing.push(`${path.relative(root, file)} -> ${request}`);
  }
  const relative = path.relative(root, file);
  const active = !relative.startsWith(`commands${path.sep}🔞 NSFW Commands${path.sep}`);
  if (active && relative !== path.join("scripts", "audit-imports.js")) {
    for (const [pattern, description] of legacyRuntimePatterns) {
      if (pattern.test(source)) compatibilityProblems.push(`${relative} -> ${description}`);
    }
    if ((relative === path.join("commands", "⛔️ Moderation Commands", "embed.js")
      || relative === path.join("commands", "⛔️ Moderation Commands", "advancedembed.js"))
      && source.includes("VIEW_AUDIT_LOG")) {
      permissionProblems.push(`${relative} -> content publishing must not require VIEW_AUDIT_LOG`);
    }
  }
}

walk(root);
const commandNames = new Map();
const commandRoot = path.join(root, "commands");
for (const category of fs.readdirSync(commandRoot, { withFileTypes: true })) {
  if (!category.isDirectory() || category.name === "🔞 NSFW Commands") continue;
  const categoryPath = path.join(commandRoot, category.name);
  for (const entry of fs.readdirSync(categoryPath)) {
    if (!entry.endsWith(".js")) continue;
    const file = path.join(categoryPath, entry);
    try {
      const command = require(file);
      if (!command?.name) continue;
      if (commandNames.has(command.name)) duplicateCommands.push(`${command.name}: ${path.relative(root, commandNames.get(command.name))} and ${path.relative(root, file)}`);
      else commandNames.set(command.name, file);
    } catch (error) {
      missing.push(`${path.relative(root, file)} -> failed to load: ${error.message}`);
    }
  }
}

if (missing.length || duplicateCommands.length || compatibilityProblems.length || permissionProblems.length) {
  console.error("Import audit failed:");
  for (const item of missing) console.error(`- ${item}`);
  for (const item of duplicateCommands) console.error(`- duplicate command: ${item}`);
  for (const item of compatibilityProblems) console.error(`- compatibility regression: ${item}`);
  for (const item of permissionProblems) console.error(`- permission regression: ${item}`);
  process.exitCode = 1;
} else {
  console.log(`Import audit passed: ${commandNames.size} active commands and local/external imports are consistent.`);
}

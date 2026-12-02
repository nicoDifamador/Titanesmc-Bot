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
}

walk(root);
if (missing.length) {
  console.error("Import audit failed:");
  for (const item of missing) console.error(`- ${item}`);
  process.exitCode = 1;
} else {
  console.log("Import audit passed: local paths and external package declarations are consistent.");
}

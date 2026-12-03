#!/usr/bin/env node

const fs = require("node:fs");
const { execFileSync } = require("node:child_process");

const ignored = new Set(["package-lock.json"]);
const candidates = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
  .split("\0")
  .filter(Boolean)
  .filter(file => !ignored.has(file) && !file.startsWith("docs/") && !file.startsWith("handlers/test.css"));

const patterns = [
  [/\b(?:M|N)[A-Za-z\d_-]{23,}\.[A-Za-z\d_-]{6}\.[A-Za-z\d_-]{20,}\b/, "possible Discord bot token"],
  [/-----BEGIN (?:RSA|OPENSSH|EC|DSA|PGP) PRIVATE KEY-----/, "private key block"],
  [/\bAKIA[0-9A-Z]{16}\b/, "possible AWS access key"],
];
const findings = [];

for (const file of candidates) {
  let source;
  try { source = fs.readFileSync(file, "utf8"); } catch { continue; }
  for (const [pattern, label] of patterns) {
    if (pattern.test(source)) findings.push(`${file}: ${label}`);
  }
}

if (findings.length) {
  console.error("Potential secrets found in tracked files:");
  for (const finding of findings) console.error(`- ${finding}`);
  process.exitCode = 1;
} else {
  console.log(`Secret audit passed: ${candidates.length} tracked files scanned.`);
}

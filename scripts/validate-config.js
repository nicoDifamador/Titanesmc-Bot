#!/usr/bin/env node

require("dotenv").config();
const { spawnSync } = require("node:child_process");

const allowMissingToken = process.argv.includes("--allow-missing-token");
const allowMissingFfmpeg = process.argv.includes("--allow-missing-ffmpeg");
const production = process.argv.includes("--production") || process.env.NODE_ENV === "production";
const errors = [];
const warnings = [];

if (!process.env.DISCORD_TOKEN && !allowMissingToken) {
  errors.push("DISCORD_TOKEN no está configurado.");
}

const prefix = process.env.BOT_PREFIX || "!";
if (prefix.length < 1 || prefix.length > 5 || /\s/.test(prefix)) {
  errors.push("BOT_PREFIX debe tener entre 1 y 5 caracteres y no contener espacios.");
}

const storageBackend = (process.env.STORAGE_BACKEND || "json").toLowerCase();
if (!['json', 'mariadb'].includes(storageBackend)) {
  errors.push(`STORAGE_BACKEND no reconocido: ${storageBackend}. Usa json o mariadb.`);
}
if (storageBackend === "json") {
  const message = "STORAGE_BACKEND=json: no usar este backend para producción ni varias réplicas.";
  if (production) errors.push(message);
  else warnings.push(message);
}
if (storageBackend === "mariadb") {
  for (const variable of ["DB_HOST", "DB_NAME", "DB_USER", "DB_PASSWORD"]) {
    if (!process.env[variable]) errors.push(`${variable} es obligatorio con STORAGE_BACKEND=mariadb.`);
  }
  for (const variable of ["DB_PORT", "DB_CONNECTION_LIMIT", "DB_CONNECT_TIMEOUT", "DB_ACQUIRE_TIMEOUT"]) {
    if (process.env[variable] && (!Number.isInteger(Number(process.env[variable])) || Number(process.env[variable]) <= 0)) {
      errors.push(`${variable} debe ser un entero positivo.`);
    }
  }
}

const radioGuild = Boolean(process.env.RADIO_GUILD_ID);
const radioChannel = Boolean(process.env.RADIO_VOICE_CHANNEL_ID);
if (radioGuild !== radioChannel) {
  errors.push("RADIO_GUILD_ID y RADIO_VOICE_CHANNEL_ID deben configurarse juntos.");
}

if (process.env.MC_SERVER_PORT && (!Number.isInteger(Number(process.env.MC_SERVER_PORT)) || Number(process.env.MC_SERVER_PORT) < 1 || Number(process.env.MC_SERVER_PORT) > 65535)) {
  errors.push("MC_SERVER_PORT debe ser un puerto TCP entre 1 y 65535.");
}

const ffmpeg = spawnSync("ffmpeg", ["-version"], { stdio: "ignore" });
if (ffmpeg.error || ffmpeg.status !== 0) {
  if (!allowMissingFfmpeg) errors.push("FFmpeg no está disponible en PATH.");
  else warnings.push("FFmpeg no está disponible; la validación se ejecutó en modo local.");
}

for (const warning of warnings) console.warn(`WARN: ${warning}`);
if (errors.length) {
  console.error("Configuración no válida:");
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log("Configuración operativa válida para las comprobaciones locales solicitadas.");
}

require("dotenv").config();

const fileConfig = require("./config.json");

module.exports = {
  ...fileConfig,
  ERROR_MESSAGES: {
    NO_PERMISSIONS: process.env.NO_PERMISSION_MESSAGE || "No tienes permisos suficientes para usar este comando.",
  },
  maximum_leaderboard: Number(process.env.MAXIMUM_LEADERBOARD || fileConfig.maximum_leaderboard || 50),
  token: process.env.DISCORD_TOKEN || fileConfig.token,
  prefix: process.env.BOT_PREFIX || fileConfig.prefix || "!",
  cookie: process.env.YOUTUBE_COOKIE || fileConfig.cookie,
  brainshopApiKey: process.env.BRAINSHOP_API_KEY || "",
  brainshopBotId: process.env.BRAINSHOP_BOT_ID || "",
  translateApiUrl: process.env.TRANSLATE_API_URL || "https://api.mymemory.translated.net/get",
  minecraft: {
    host: process.env.MC_SERVER_HOST || "",
    port: Number(process.env.MC_SERVER_PORT || 25565),
    statusApiUrl: process.env.MC_STATUS_API_URL || "",
  },
  AVATARURL: process.env.BOT_AVATAR_URL || fileConfig.AVATARURL,
  ownerId: process.env.BOT_OWNER_ID || "",
  supportGuildId: process.env.SUPPORT_GUILD_ID || "",
  commandGuildId: process.env.COMMAND_GUILD_ID || "",
  radioGuildId: process.env.RADIO_GUILD_ID || "",
  radioVoiceChannelId: process.env.RADIO_VOICE_CHANNEL_ID || "",
  storageBackend: process.env.STORAGE_BACKEND || "json",
  database: {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    database: process.env.DB_NAME || "titanesmc",
    user: process.env.DB_USER || "titanesmc",
    password: process.env.DB_PASSWORD || "",
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 5),
    connectTimeout: Number(process.env.DB_CONNECT_TIMEOUT || 5000),
    acquireTimeout: Number(process.env.DB_ACQUIRE_TIMEOUT || 5000),
  },
  links: {
    website: process.env.BOT_WEBSITE_URL || "",
    support: process.env.BOT_SUPPORT_URL || "",
    invite: process.env.BOT_INVITE_URL || "",
    vote: process.env.BOT_VOTE_URL || "",
  },
};

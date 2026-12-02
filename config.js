require("dotenv").config();

const fileConfig = require("./config.json");

module.exports = {
  ...fileConfig,
  token: process.env.DISCORD_TOKEN || fileConfig.token,
  prefix: process.env.BOT_PREFIX || fileConfig.prefix || "!",
  ksoftapi: process.env.KSOFT_API_KEY || fileConfig.ksoftapi,
  cookie: process.env.YOUTUBE_COOKIE || fileConfig.cookie,
  brainshopApiKey: process.env.BRAINSHOP_API_KEY || "",
  brainshopBotId: process.env.BRAINSHOP_BOT_ID || "153861",
  AVATARURL: process.env.BOT_AVATAR_URL || fileConfig.AVATARURL,
  ownerId: process.env.BOT_OWNER_ID || "",
  supportGuildId: process.env.SUPPORT_GUILD_ID || "",
  radioGuildId: process.env.RADIO_GUILD_ID || "",
  radioVoiceChannelId: process.env.RADIO_VOICE_CHANNEL_ID || "",
  links: {
    website: process.env.BOT_WEBSITE_URL || "",
    support: process.env.BOT_SUPPORT_URL || "",
    invite: process.env.BOT_INVITE_URL || "",
  },
};

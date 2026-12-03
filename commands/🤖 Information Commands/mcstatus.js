const Discord = require("discord.js");
const fetch = require("node-fetch");
const config = require("../../config");
const { queryJavaStatus } = require("../../src/minecraft-status");

function buildEndpoint({ host, port, statusApiUrl }) {
  if (!host || !statusApiUrl) return null;
  if (!/^[a-zA-Z0-9._:-]+$/.test(host) || !Number.isInteger(port) || port < 1 || port > 65535) return null;
  return `${statusApiUrl.replace(/\/+$/, "")}/${encodeURIComponent(`${host}:${port}`)}`;
}

function endpoint() { return buildEndpoint(config.minecraft); }

async function fetchStatus() {
  const url = endpoint();
  if (url) {
    const response = await fetch(url, { timeout: 10000, headers: { accept: "application/json" } });
    if (!response.ok) throw new Error(`Minecraft status API returned HTTP ${response.status}`);
    return response.json();
  }
  if (!config.minecraft.host) throw new Error("Minecraft status is not configured");
  return queryJavaStatus({ host: config.minecraft.host, port: config.minecraft.port });
}

module.exports = {
  name: "mcstatus",
  aliases: ["server", "minecraft"],
  category: "🤖 Information Commands",
  description: "Muestra el estado configurable de la network Minecraft.",
  usage: "mcstatus",
  cooldown: 10,
  run: async (client, message) => {
    if (!config.minecraft.host) return message.reply("El estado de Minecraft todavía no está configurado. Define `MC_SERVER_HOST`.");
    const data = await fetchStatus();
    const online = data.online === true;
    const players = data.players && typeof data.players === "object" ? `${data.players.online ?? 0}/${data.players.max ?? "?"}` : "?";
    const motd = Array.isArray(data.motd?.clean) ? data.motd.clean.join(" ") : String(data.motd?.clean || data.motd || "Sin descripción");
    const embed = new Discord.MessageEmbed()
      .setColor(online ? config.colors.yes : config.colors.no)
      .setTitle("Estado de TitanesMC")
      .addField("Estado", online ? "🟢 En línea" : "🔴 Fuera de línea", true)
      .addField("Jugadores", players, true)
      .addField("Versión", String(data.version || "Desconocida").slice(0, 1024), true)
      .setDescription(motd.slice(0, 2000))
      .setFooter(client.user.username, config.AVATARURL || undefined);
    return message.reply(embed);
  },
  buildEndpoint,
  fetchStatus,
};

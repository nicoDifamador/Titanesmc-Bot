const fetch = require("node-fetch");
const { MessageEmbed } = require("discord.js");
const config = require("../../config");
const functions = require("../../functions");

function splitText(text, size = 3800) {
  const chunks = [];
  for (let index = 0; index < text.length; index += size) chunks.push(text.slice(index, index + size));
  return chunks.length ? chunks : ["No se encontraron letras."];
}

module.exports = {
  name: "lyrics",
  cooldown: 5,
  category: "🎶 Music Commmands",
  aliases: ["ly", "songtext"],
  usage: "lyrics",
  description: "Muestra las letras de la canción actual.",
  run: async (client, message) => {
    const queue = client.distube.getQueue(message);
    if (!queue?.playing) return functions.embedbuilder(client, 3000, message, config.colors.no, "Nothing playing!");
    const song = queue.songs[0];
    try {
      const response = await fetch(`https://lrclib.net/api/search?q=${encodeURIComponent(song.name)}`, {
        headers: { "User-Agent": "TitanesMC-Bot/1.0" },
      });
      if (!response.ok) throw new Error(`Lyrics provider returned ${response.status}`);
      const [result] = await response.json();
      const lyrics = result?.plainLyrics || result?.syncedLyrics?.replace(/\[[^\]]+\]/g, "");
      if (!lyrics) return message.reply("No encontré letras para esta canción.");
      for (const [index, chunk] of splitText(lyrics).entries()) {
        await message.channel.send(new MessageEmbed()
          .setColor(config.colors.yes)
          .setTitle(`Letras: ${song.name}`)
          .setDescription(chunk)
          .setFooter(`TitanesMC Bot · Parte ${index + 1}`));
      }
    } catch (error) {
      console.error("Lyrics lookup failed:", error.message);
      return message.reply("No pude consultar las letras en este momento.");
    }
  },
};

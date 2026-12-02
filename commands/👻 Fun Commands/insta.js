const fetch = require("node-fetch");
const { MessageEmbed } = require("discord.js");
const config = require("../../config");

function meta(html, property) {
  const match = html.match(new RegExp(`<meta[^>]+property=["']${property}["'][^>]+content=["']([^"']*)`, "i"));
  return match ? match[1].replace(/&amp;/g, "&").replace(/&quot;/g, '"') : "";
}

module.exports = {
  name: "insta",
  category: "👻 Fun Commands",
  usage: "insta <usuario>",
  description: "Muestra información pública básica de un perfil de Instagram.",
  run: async (client, message, args) => {
    const username = String(args[0] || "").replace(/^@/, "").trim();
    if (!username || !/^[a-zA-Z0-9._]+$/.test(username)) return message.reply("Indica un usuario válido de Instagram.");
    try {
      const url = `https://www.instagram.com/${encodeURIComponent(username)}/`;
      const response = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
      if (!response.ok) throw new Error(`Instagram returned ${response.status}`);
      const html = await response.text();
      const title = meta(html, "og:title") || `@${username}`;
      const description = meta(html, "og:description") || "Perfil público de Instagram";
      const image = meta(html, "og:image");
      const embed = new MessageEmbed()
        .setColor(config.colors.yes)
        .setTitle(title)
        .setURL(url)
        .setDescription(description.slice(0, 4000))
        .setFooter(client.user.username, config.AVATARURL);
      if (image) embed.setThumbnail(image);
      return message.channel.send(embed);
    } catch (error) {
      console.error("Instagram lookup failed:", error.message);
      return message.reply("No pude consultar ese perfil en este momento.");
    }
  },
};

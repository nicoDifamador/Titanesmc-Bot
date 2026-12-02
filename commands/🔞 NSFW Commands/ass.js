const fetch = require("node-fetch");
const { MessageEmbed } = require("discord.js");
const config = require("../../config");

module.exports = {
  name: "ass",
  category: "🔞 NSFW Commands",
  description: "Legacy NSFW command retained for reference only.",
  usage: "ass",
  run: async (client, message) => {
    if (!message.channel.nsfw) return message.reply("This is not an NSFW channel.");
    const response = await fetch("https://api.obutts.ru/butts/0/1/random");
    const [item] = await response.json();
    const image = await fetch(`https://media.obutts.ru/${item.preview}`).then(result => result.buffer());
    return message.channel.send({ embeds: [new MessageEmbed().setTitle("Ass").setColor(config.colors.yes).setImage("attachment://file.png")], files: [{ attachment: image, name: "file.png" }] });
  },
};

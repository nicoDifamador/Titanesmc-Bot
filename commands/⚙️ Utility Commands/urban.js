const Discord = require('discord.js')
const fetch = require('node-fetch')
const config = require("../../config")
module.exports = {
    name: "urban",
    category: "⚙️ Utility Commands",
  description: "Shows you a deffinition from urban dictionary",
  usage: "urban <your word>",
  run: async (client, message, args) => {

  const searchString = args.join(' ').trim()
  if(!searchString)return message.channel.send(`You have to type in word`)
  
  
  
try {
  const response = await fetch(`https://api.urbandictionary.com/v0/define?term=${encodeURIComponent(searchString)}`, {
    headers: { "User-Agent": "TitanesMC-Bot/1.0" },
  });
  if (!response.ok) throw new Error(`Urban Dictionary returned ${response.status}`);
  const result = await response.json();
  const urbans = result.list?.[0];
  if (!urbans) return message.reply("No encontré una definición para ese término.");
  const description = `__**${urbans.word}**__\n\n**Definición**\n${urbans.definition}\n\n**Ejemplo**\n${urbans.example}\n\n👍 **${urbans.thumbs_up}** | 👎 **${urbans.thumbs_down}**`;
  const embed = new Discord.MessageEmbed()
    .setDescription(description.slice(0, 4096))
    .setAuthor(message.author.username, message.author.displayAvatarURL())
    .setColor(config.colors.yes)
    .setTimestamp();
  return message.channel.send({ embeds: [embed] });
} catch {
  return message.reply("No pude obtener esa definición en este momento.");
}

  }
  };

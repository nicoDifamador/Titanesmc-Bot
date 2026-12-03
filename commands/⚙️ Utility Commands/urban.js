const Discord = require('discord.js')
const urban = require('urban.js')
const config = require("../../config")
module.exports = {
    name: "urban",
    category: "⚙️ Utility Commands",
  description: "Shows you a deffinition from urban dictionary",
  usage: "urban <your word>",
  run: async (client, message, args) => {

  const bargs =  message.content.split(' ');
  const searchString = bargs.slice(1).join(' ')
  if(!searchString)return message.channel.send(`You have to type in word`)
  
  
  
try {
  const urbans = await urban(searchString);
  const description = `__**${urbans.word}**__\n\n**Definición**\n${urbans.definition}\n\n**Ejemplo**\n${urbans.example}\n\n**Etiquetas:** ${urbans.tags}\n\n👍 **${urbans.thumbsUp}** | 👎 **${urbans.thumbsDown}**`;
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

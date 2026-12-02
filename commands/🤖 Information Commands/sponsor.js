const { MessageEmbed } = require("discord.js");
const config = require("../../config");

module.exports = {
  name: "sponsor",
  category: "🤖 Information Commands",
  aliases: [],
  description: "Muestra información de patrocinio de TitanesMC.",
  usage: "sponsor",
  run: async (client, message) => {
    const description = config.links.website
      ? `Consulta las oportunidades de colaboración en ${config.links.website}.`
      : "Las oportunidades de colaboración de TitanesMC se publicarán próximamente.";
    return message.channel.send(new MessageEmbed()
      .setColor(config.colors.yes)
      .setTitle("Colaboraciones TitanesMC")
      .setDescription(description)
      .setFooter("TitanesMC Bot", config.AVATARURL));
  },
};

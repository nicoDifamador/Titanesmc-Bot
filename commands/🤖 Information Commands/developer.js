const {MessageEmbed} =require("discord.js")
const config = require("../../config")
module.exports = {
	name: "developer",
	category: "🤖 Information Commands",
  aliases: ["dev"],
  description: "Muestra información sobre el proyecto TitanesMC",
  useage: "developer",
  run: async (client, message, args) => {
	const embed = new MessageEmbed()
	.setColor(config.colors.yes)
	.setFooter("TitanesMC Bot", config.AVATARURL)
  .setTimestamp()
  .setTitle("TitanesMC Bot | Proyecto comunitario")
  .setURL(config.links.website || undefined)
  .setDescription(`
> TitanesMC Bot reúne herramientas de comunidad, moderación, utilidades y música.
> Las integraciones externas y los enlaces públicos se configuran mediante variables de entorno.

`)
	message.channel.send(embed).catch(error => console.log(error));
}
}

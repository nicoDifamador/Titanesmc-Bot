const Discord = require("discord.js")
const config = require("../../config")
module.exports = {
    name: "vote",
	aliases: ["rate"],
    category: "🤖 Information Commands",
    description: "Muestra el enlace de votación oficial de TitanesMC, si está configurado.",
    usage: "vote",
    run: async (client, message, args) => {
        const embed = new Discord.MessageEmbed()
                .setColor(config.colors.yes).setFooter(client.user.username, config.AVATARURL)
                .setTitle("Votar por TitanesMC Bot");
        if (!config.links.vote) return message.reply(embed.setDescription("El enlace de votación todavía no fue configurado."));
        return message.reply(embed.setURL(config.links.vote).setDescription(`[Abrir enlace de votación](${config.links.vote})`));
    }
}

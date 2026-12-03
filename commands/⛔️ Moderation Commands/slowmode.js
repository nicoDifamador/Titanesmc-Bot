const Discord = require("discord.js");
const config = require("../../config")
module.exports = {
    name: "slowmode",
    category: "⛔️ Moderation Commands",
    description: "Sets a SLOWMODE for this server",
    usage: "[COMMAND] + [USER]",
    run: async (client, message, args) => {

     if (!message.member.hasPermission(["MANAGE_CHANNELS"])) return message.reply(`**${message.author.username}**, no tienes permiso para configurar el modo lento.`)

        const seconds = Number(args[0]);
        if (Number.isInteger(seconds) && seconds >= 0 && seconds <= 21600) {
              let embed = new Discord.MessageEmbed()
            .setColor(config.colors.yes).setFooter(client.user.username, config.AVATARURL)
                .setDescription(`✅ Modo lento configurado en ${seconds} segundos.`)
                
            message.reply(embed)
            message.channel.setRateLimitPerUser(seconds)
        } else {
            let embed2 = new Discord.MessageEmbed()
            .setColor(config.colors.yes).setFooter(client.user.username, config.AVATARURL)
                .setDescription(`Thats not an number!`)
                
            message.reply(embed2)
        }

    }
}

const Discord = require("discord.js");
const config = require("../../config")
module.exports = {
    name: "react",
    category: "⛔️ Moderation Commands",
    description: "Reacts to an message",
    usage: "react ID EMOJI",
    run: async (client, message, args) => {
        if (!message.member.hasPermission(["MANAGE_MESSAGES"])) return message.reply(`**${message.author.username}**, no tienes permiso para reaccionar a mensajes.`)
        if(!args[0] || !args[1]) return message.reply("Indica el ID del mensaje y el emoji.");
        try{

        message.channel.messages.fetch(args[0]).then(msg=>msg.react(args[1]))
    }catch (e){ console.log(e.stack.toString().red)}
        
    }
}

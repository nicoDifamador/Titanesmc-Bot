const Discord = require("discord.js");
const config = require("../../config")
module.exports = {
    name: "say",
    category: "⛔️ Moderation Commands",
    description: "Says text",
    usage: ",say TEXT",
    run: async (client, message, args) => {
        if (!message.member.hasPermission(["MANAGE_MESSAGES"])) return message.reply(`**${message.author.username}**, no tienes permiso para usar este comando.`)
        if(!args.length) return message.reply("Indica el texto que quieres publicar.");
        message.channel.send(args.join(" ")).then(msg =>{
            try{
                if(msg.channel.type === "news" || msg.channel.type === "GuildAnnouncement")
                msg.crosspost()
           } catch (error) {
               console.log(error.stack.toString().red)
           }  
        })
    }
}

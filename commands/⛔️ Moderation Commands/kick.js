const Discord = require("discord.js");
const config = require("../../config")
module.exports = {
    name: "kick",
    category: "⛔️ Moderation Commands",
    description: "Expulsa a un usuario mencionado",
    usage: "kick <@USER> [REASON]",
    run: async (client, message, args) => {
        if (!message.member.hasPermission(["KICK_MEMBERS"])) return message.reply(`**${message.author.username}**, no tienes permiso para expulsar usuarios.`)

        let banMember = message.mentions.members.first() || message.guild.members.cache.get(args[0])
        
        if (!banMember) return message.reply(`**${message.author.username}**, please tag a user to kick them!`)
        if (banMember.id === message.author.id || banMember.id === message.guild.ownerId) {
            return message.reply("No puedes expulsarte a ti mismo ni al propietario del servidor.");
        }
        if (banMember.roles.highest.position >= message.member.roles.highest.position) {
            return message.reply("No puedes expulsar a un miembro con jerarquía igual o superior a la tuya.");
        }
        if (banMember.roles.highest.position >= message.guild.me.roles.highest.position) {
            return message.reply("No puedo expulsar a un miembro con jerarquía igual o superior a la mía.");
        }
        let reason = args.slice(1).join(" ").slice(0, 512);
        if (!reason) reason = "no reason"
    
        if (!message.guild.me.hasPermission("KICK_MEMBERS")) return message.reply("I dont have the permissions to kick users!")
    
        let Sembed = new Discord.MessageEmbed()
            .setColor(config.colors.yes).setFooter(client.user.username, config.AVATARURL)
            .setDescription(`> You've been kicked from ${message.guild.name} because of ${reason}.`)
        let i = 0;
        banMember.send(Sembed).catch(err => console.log(err.toString().red))
        banMember.kick(reason).catch(err => {
            console.log(err.toString().red)
            i++
           }).then(
               ()=>{
                let embed = new Discord.MessageEmbed()
                .setColor(config.colors.yes).setFooter(client.user.username, config.AVATARURL)
                .setDescription(`✅ **${banMember.user.tag}** successfully kicked!`)
                if(i==1)
                return message.reply("MISSING PERMISSIONS TO KICK HIM!")
                message.reply(embed).then(msg => {
                    msg.delete({timeout: 10000});
                })
               }
           )
        
    
        
    }
}

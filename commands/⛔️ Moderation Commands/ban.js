const Discord = require("discord.js");
const config = require("../../config")
module.exports = {
    name: "ban",
    category: "⛔️ Moderation Commands",
    description: "bans a mentioned user",
    usage: "ban <@USER> [REASON]",
    run: async (client, message, args) => {
        if (!message.member.hasPermission(["BAN_MEMBERS"])) return message.reply(`**${message.author.username}**, you dont have the missing permissions!`)

        let banMember = message.mentions.members.first() || message.guild.members.cache.get(args[0])
        
        if (!banMember) return message.reply(`**${message.author.username}**, please tag a user to ban them!`)
        if (banMember.id === message.author.id || banMember.id === message.guild.ownerId) {
            return message.reply("No puedes bloquearte a ti mismo ni al propietario del servidor.");
        }
        if (banMember.roles.highest.position >= message.member.roles.highest.position) {
            return message.reply("No puedes bloquear a un miembro con jerarquía igual o superior a la tuya.");
        }
        if (banMember.roles.highest.position >= message.guild.me.roles.highest.position) {
            return message.reply("No puedo bloquear a un miembro con jerarquía igual o superior a la mía.");
        }
        let reason = args.slice(1).join(" ").slice(0, 512);
        if (!reason) reason = "no reason"
    
        if (!message.guild.me.hasPermission("BAN_MEMBERS")) return message.reply("I dont have the permissions to ban users!")
    
        let Sembed = new Discord.MessageEmbed()
            .setColor(config.colors.yes).setFooter(client.user.username, config.AVATARURL)
            .setDescription(`> You've been banned from ${message.guild.name} because of ${reason}. You are permanently banned.`)
        let i = 0;
        banMember.send(Sembed).catch(err => console.log(err.toString().red))
        banMember.ban({ reason }).catch(err => {
            console.log(err.toString().red)
            i++
           }).then(
               ()=>{
                let embed = new Discord.MessageEmbed()
                .setColor(config.colors.yes).setFooter(client.user.username, config.AVATARURL)
                .setDescription(`✅ **${banMember.user.tag}** successfully banned!`)
                if(i==1)
                return message.reply("MISSING PERMISSIONS TO BAN HIM!")
                message.reply(embed).then(msg => {
                    msg.delete({timeout: 10000});
                })
               }
           )
        
    
        
    }
}

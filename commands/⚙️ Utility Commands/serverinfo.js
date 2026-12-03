const Discord = require("discord.js");
const config = require("../../config")
module.exports = {
  name: "serverinfo",
  category: "⚙️ Utility Commands",
description: "Shows info about a server",
usage: "serverinfo",
run: async (client, message, args) => {

//command
const owner = await message.guild.fetchOwner().catch(() => message.guild.members.cache.get(message.guild.ownerId));
let serverembed = new Discord.MessageEmbed()
.setTitle("Server Information")
.setColor(config.colors.yes)

.addField("Server Name", "\`"+message.guild.name+"\`")
.addField("Owner",  `\`${owner?.user?.tag || message.guild.ownerId}\``, true)
.addField("Channels",  "\`"+message.guild.channels.cache.size+"\`", true)
.addField("Roles",  "\`"+message.guild.roles.cache.size+"\`", true)
.addField("Created On",  "\`"+message.guild.createdAt+"\`")
.addField("You Joined",  "\`"+message.member.joinedAt+"\`")
.addField("Total Members",  "\`"+message.guild.memberCount+"\`")
.setThumbnail(message.guild.iconURL({dynamic: true}))
.setTimestamp()
.setFooter(message.guild.name, message.guild.iconURL({dynamic: true}))
message.channel.send(serverembed);
}
};

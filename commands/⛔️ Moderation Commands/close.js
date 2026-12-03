const config = require("../../config")

const discord = require("discord.js");
const {
  Client,
  Collection,
  MessageEmbed,
  MessageAttachment
} = require(`discord.js`);
const fs = require('fs')
const { createTranscript } = require('../../src/transcript')
module.exports = {
  name: "close",
  category: "⛔️ Moderation Commands",
  aliases: ["delete"],
  description: "Closes the ticket, like with the reaction just via cmd",
  useage: "close",
  run: async (client, message, args) => {
    let ticket = client.setups.get(message.guild.id, "ticketsystem")
    if(!ticket.enabled) return message.reply("Ticket is not setup!")
    if (message.channel.parentId === ticket.parentid) {

      if (!message.member.roles.cache.some(r => ticket.adminroles.includes(r.id)) && !message.member.hasPermission("MANAGE_CHANNELS"))
        return message.reply("You are not allowed to close this Ticket!").catch(error => console.log(error));

      if (!message.channel.topic?.includes("ticket")) return console.log("NOT A TICKET");
      let userid = message.channel.topic.slice("ticket-".length);
      const ticketMember = message.guild.members.cache.get(userid);
      try {
        ticketMember?.send(`Your ticket got closed by: \`${message.author.tag}\`! Here is a Transcript:`).catch(error => console.log(error));

      } catch (error) {

      }
      let errortranscript = false;
        await create_transcript(message, client, 500)
        await delay(2000);
        try { // try to send the file
          const buffer = fs.readFileSync(`./transcript.docx`); //get a buffer file
          const attachment = new MessageAttachment(buffer, `./transcript.docx`); //send it as an attachment
          //send the Transcript Into the Channel and then Deleting it again from the FOLDER
          let sendembed = new MessageEmbed()
          .setTitle(`Log for Ticket-Channel: \`#${message.channel.name}\``)
          .setColor(config.colors.yes)
          .setFooter("TitanesMC Bot", config.AVATARURL)
          .setThumbnail(config.AVATARURL)
         try{
          if (!ticketMember) throw new Error("Ticket member is no longer available");
          sendembed.setDescription(`${ticketMember.user}\n**\`${ticketMember.user.username}#${ticketMember.user.discriminator}\`**\n**\`(${ticketMember.user.id})\`**`)
          sendembed.setThumbnail(ticketMember.user.displayAvatarURL({dynamic:true}))
          ticketMember.send(sendembed).catch(() => {});
          ticketMember.send(attachment).catch(() => {});
         } catch{
          sendembed.setDescription(message.channel.topic)
         }
          message.author.send(sendembed).catch(() => {});
          message.author.send(attachment).catch(() => {});

          let embed = new discord.MessageEmbed()
          .setColor(config.colors.yes)
          .setFooter("TitanesMC Bot", config.AVATARURL)
          .setThumbnail(config.AVATARURL)
          .setTitle("Transcript created and sent!")
          .setDescription(`✅ Ticket will get deleted in 5 Seconds!`)
          message.reply(embed) 
          fs.unlinkSync(`./transcript.docx`)
        } catch (error){ //if the file is to big to be sent, then catch it!
         console.log(error)
          message.reply(new MessageEmbed().setAuthor("ERROR! Transcript is to big, to be sent into the Channel!", message.member.user.displayAvatarURL({ dynamic: true })).setFooter("Smaller the maximum amount of Messages!"))
         fs.unlinkSync(`./transcript.docx`) //delete the docx
         errortranscript = true;
        }

        if(errortranscript) {
          //change channel permissions plus overwrite  
          await message.channel.permissionOverwrites.edit(message.guild.roles.everyone, { ViewChannel: false });
          //change channel name
          message.channel.setName("CLOSED!");
          message.channel.setTopic("BECAUSE TRANSCRIPT WAS TOO BIG")
          //return!
          return;
        }
        await delay(5000)
      message.channel.delete().catch(error => console.log(error));
    }
  }
}
async function create_transcript(message, client, msglimit){
  return createTranscript({ message, client, messageLimit: msglimit });
}
function delay(delayInms) {
  return new Promise(resolve => {
      setTimeout(() => {
          resolve(2);
      }, delayInms);
  });
}

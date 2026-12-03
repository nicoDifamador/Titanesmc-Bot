
const config = require("../config")

const discord = require("discord.js");
const {
  Client,
  Collection,
  MessageEmbed,
  MessageAttachment
} = require(`discord.js`);
const fs = require('fs')
const { createTranscript } = require('../src/transcript')
module.exports = (client) => {
  const description = {
    name: "ticketmodule",
    filename: "ticketmodule.js",
    version: "4.3"
}
console.log(` :: ⬜️ Module: ${description.name} | Loaded version ${description.version} from ("${description.filename}")`.bold.green)
  let disabled = new MessageEmbed()
    .setColor(config.colors.no)
    .setTitle("El administrador deshabilitó el sistema de tickets.")
    .setFooter("TitanesMC Bot", config.AVATARURL)  .setColor(config.colors.no)
    .setThumbnail(config.AVATARURL)

    client.on("messageReactionAdd", async (reaction,user) => {
        if (reaction.message.partial) await reaction.message.fetch();
        if (reaction.partial) await reaction.fetch();
        if (user.bot) return;
        if (!reaction.message.guild) return;
        client.setups.ensure(reaction.message.guild.id, 
          {
              enabled: false,
              guildid: reaction.message.guild.id,
              messageid: "",
              channelid: "",
              parentid: "",
              message: "Hola {user}, gracias por abrir un ticket. El equipo te ayudará pronto.",
              adminroles: []
          }, "ticketsystem"
      );
        let ticket = client.setups.get(reaction.message.guild.id, "ticketsystem");
        if (reaction.message.guild.id === ticket.guildid && reaction.message.id === ticket.messageid){
          if(!ticket.enabled)  return user.send(disabled).catch(e=>console.log("TICKET:".underline.red + " :: " + e.stack.toString().red));
        
            let channelname = `ticket-${user.username}`

            let alreadyticket = false;
            let allchannels = reaction.message.guild.channels.cache.map(obj => {var rObj = {}; rObj[obj.name] = obj.id; return rObj; });
            for(const data of allchannels)
                if(Object.keys(data).toString().toLowerCase() === channelname.substr(0,31).toLowerCase())
                    alreadyticket = Object.values(data)
                
            if(alreadyticket) 
                return user.send("Sorry, but you have an already open ticket!<#" + alreadyticket + ">").catch(e=>console.log("TICKET:".underline.red + " :: " + e.stack.toString().red));

            reaction.message.guild.channels.create(channelname.substr(0,31), { parent: ticket.parentid, topic: `ticket-${user.id}` }).then(async ch => {
              await ch.permissionOverwrites.edit(reaction.message.guild.roles.everyone, { //disabling all roles
                  SendMessages: false,
                  ViewChannel: false,
              });
              await ch.permissionOverwrites.edit(user, {
                  SendMessages: true,
                  ViewChannel: true,
              });
              if(reaction.message.guild.roles.cache.some(r=>ticket.adminroles.includes(r.id))){
                  for(let i = 0; i<ticket.adminroles.length; i++){
                        try{
                            await ch.permissionOverwrites.edit(ticket.adminroles[i], { //ticket support role id
                                SendMessages: true,
                                ViewChannel: true,
                            });
                        }catch (error) {
                            console.log(error.stack)
                        }
                }
              }
                ch.send(ticket.message.replace("{user}", `${user}`)).catch(error => console.log(error)).then(msg => msg.react("🔒")).catch(e=>console.log("TICKET:".underline.red + " :: " + e.stack.toString().red));
            })
        }
        if (reaction.message.guild.id === ticket.guildid && reaction.message.channel.parent &&reaction.message.channel.parent.id === ticket.parentid){
        if(reaction.emoji.name === "🔒"){
            let message = reaction.message;
            let ticket = client.setups.get(message.guild.id, "ticketsystem")
            if(!ticket.enabled) return message.reply("Ticket is not setup!")
            if (message.channel.parentId === ticket.parentid) {
        
              if (!message.member.roles.cache.some(r => ticket.adminroles.includes(r.id)) && !message.member.hasPermission("MANAGE_CHANNELS"))
                return message.reply("You are not allowed to close this Ticket!").catch(error => console.log(error));
        
              if (!message.channel.topic?.includes("ticket")) return console.log("NOT A TICKET");
              let userid = message.channel.topic.slice("ticket-".length);
              try {
                let member = message.guild.members.cache.get(userid);
                member.send(`Your ticket got closed by: \`${member.user.tag}\`! Here is a Transcript:`).catch(error => console.log(error)).catch(e=>console.log("TICKET:".underline.red + " :: " + e.stack.toString().red));
        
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
                  let user = message.guild.members.cache.get(userid)
                  sendembed.setDescription(`${user.user}\n**\`${user.user.username}#${user.user.discriminator}\`**\n**\`(${user.user.id})\`**`)
                  sendembed.setThumbnail(user.user.displayAvatarURL({dynamic:true}))
                  try{
                      user.send(sendembed).catch(e=>console.log("TICKET:".underline.red + " :: " + e.stack.toString().red));
                      user.send(attachment).catch(e=>console.log("TICKET:".underline.red + " :: " + e.stack.toString().red));     
                  } catch{
        
                  }
                 } catch{
                  sendembed.setDescription(message.channel.topic)
                 }
                  user.send(sendembed).catch(e=>console.log("TICKET:".underline.red + " :: " + e.stack.toString().red));
                  user.send(attachment).catch(e=>console.log("TICKET:".underline.red + " :: " + e.stack.toString().red));
        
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
      })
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

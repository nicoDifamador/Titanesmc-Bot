const config = require("../config");
const { MessageEmbed } = require("discord.js");

module.exports = function (client, options) {
    const description = {
        name: "counter",
        filename: "counter.js",
        version: "5.2"
    }
    let disabled = new MessageEmbed()
    .setColor(config.colors.no)
    .setTitle("El administrador deshabilitó el contador.")
    .setFooter("TitanesMC Bot", config.AVATARURL)
    .setThumbnail(config.AVATARURL)
    console.log(` :: ⬜️ Module: ${description.name} | Loaded version ${description.version} from ("${description.filename}")`.bold.green)

    client.on("message", message => {
        if(message.author.bot || !message.guild) return;
        client.setups.ensure(message.guild.id,  {
          enabled: false,
          channel: "",
          number: 0,
          author: client.user.id
      },"counter");
        let counter = client.setups.get(message.guild.id, "counter");
        /**
         * counter: {
         *      enabled: false,
         *      channel: "",
         *      number: 0,
         *      author: client.user.id
         *  }
         */
        if(message.channel.id == counter.channel){
        if(!counter.enabled) return message.author.send(disabled).catch(e => console.log("COUNTER:".underline.red + " :: " + e.stack.toString().red));
       
        if (!message.author.bot && message.author.id === counter.author) {
          message.delete().catch(e=> console.log("counter: " + e));
          message.reply("Espera tu turno, por favor").then(m => m.delete({timeout: 3000}).catch(e=>console.log("counter: " + e)));
          return;
        }
        
        if (!message.author.bot && !/^\d+$/.test(message.content.trim())) {
          message.delete().catch(e=> console.log("counter: " + e));
          message.reply("Los mensajes de este canal deben ser un **número entero**").then(m => m.delete({timeout: 3000}).catch(e=>console.log("counter: " + e)));
          return;
        }
        if (!message.author.bot && parseInt(message.content) !== counter.number + 1) {
          message.delete().catch(e=> console.log("counter: " + e));
          message.reply(`Next number must be \`${counter.number + 1}\``).then(m => m.delete({timeout: 3000}).catch(e=>console.log("counter: " + e)));
          return;
        }
        try{
          if((counter.number+1) % 100 === 0){
          message.channel.setTopic(`Current number-Range: **${counter.number+1} - ${counter.number+100}**`).catch(e=>console.log("counter: " + e))}
        }catch (e){
          console.log("counter: " + e)
        }
        if((counter.number+1) % 5 === 0)
        message.react("✅")
        counter = client.setups.set(message.guild.id, counter.number + 1, "counter.number");
        counter = client.setups.set(message.guild.id, message.author.id , "counter.author");
      }
  })
}

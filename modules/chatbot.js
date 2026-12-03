const config = require("../config");
const { MessageEmbed } = require("discord.js");
const fetch = require("node-fetch");
module.exports = function (client, options) {
    const cooldowns = new Map();
    const cooldownMs = 5000;
    const description = {
        name: "chatbot",
        filename: "chatbot.js",
        version: "3.2"
    }
    let disabled = new MessageEmbed()
    .setColor(config.colors.no)
    .setTitle("El administrador deshabilitó el chat de IA.")
    .setFooter("TitanesMC Bot", config.AVATARURL)
    .setThumbnail(config.AVATARURL)
    console.log(` :: ⬜️ Module: ${description.name} | Loaded version ${description.version} from ("${description.filename}")`.bold.green)

    client.on("message", message => {
        if(message.author.bot || !message.guild) return;
        client.setups.ensure(message.guild.id,  {
          enabled: false,
          channel: "",
      }, "aichatsystem");
        let chatbot = client.setups.get(message.guild.id, "aichatsystem");
      
        /**
         *  aichatsystem: {
         *      enabled: false,
         *      channel: "",
         *  },
         */
    if(message.channel.id == chatbot.channel){
      if(!chatbot.enabled) return message.author.send(disabled).catch(e => console.log("CHATBOT:".underline.red + " :: " + e.stack.toString().red));
      if(message.attachments.size > 0)
        return message.channel.send("No puedo procesar archivos adjuntos en el chatbot.");
      const content = String(message.content || "").trim();
      if (!content) return;
      if (content.length > 500) return message.channel.send("El mensaje para el chatbot no puede superar 500 caracteres.");
      const lastRequest = cooldowns.get(message.author.id) || 0;
      if (Date.now() - lastRequest < cooldownMs) return;
      cooldowns.set(message.author.id, Date.now());
      setTimeout(() => cooldowns.delete(message.author.id), cooldownMs);
     
      if (!config.brainshopApiKey) return message.channel.send("El chatbot no está configurado todavía.");
     fetch(`https://api.brainshop.ai/get?bid=${encodeURIComponent(config.brainshopBotId)}&key=${encodeURIComponent(config.brainshopApiKey)}&uid=${encodeURIComponent(message.author.id)}&msg=${encodeURIComponent(content)}`)
     .then(res => {
       if (!res.ok) throw new Error(`Brainshop HTTP ${res.status}`);
       return res.json();
     })
     .then(data => {
       if (typeof data.cnt !== "string" || !data.cnt.trim()) throw new Error("Brainshop returned an empty response");
       return message.channel.send(data.cnt);
     })
     .catch(e => console.log("CHATBOT:".underline.red + " :: " + e.stack.toString().red));
    }
  })
}

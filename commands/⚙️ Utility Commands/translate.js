const Discord = require("discord.js");
const fetch = require("node-fetch");
const config = require("../../config");

function validateLanguage(value) {
  return /^[a-z]{2,3}(?:-[A-Z]{2})?$/.test(value);
}

module.exports = {
  name: "translate",
  aliases: ["tr"],
  category: "⚙️ Utility Commands",
  description: "Traduce un texto usando un servicio HTTP configurable.",
  usage: "translate <desde> <hacia> <texto>",
  cooldown: 5,
  run: async (client, message, args) => {
    if (!args[0] || !args[1] || !args[2]) {
      return message.reply("Uso: `translate <desde> <hacia> <texto>`; ejemplo: `translate en es Hello world`");
    }
    const from = args[0].toLowerCase();
    const to = args[1].toLowerCase();
    const text = args.slice(2).join(" ").trim();
    if (!validateLanguage(from) || !validateLanguage(to)) return message.reply("Los idiomas deben usar códigos ISO, por ejemplo `en` o `es`.");
    if (text.length > 4500) return message.reply("El texto no puede superar 4500 caracteres.");

    const url = `${config.translateApiUrl}?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(`${from}|${to}`)}`;
    const response = await fetch(url, { timeout: 10000, headers: { accept: "application/json" } });
    if (!response.ok) throw new Error(`Translation service returned HTTP ${response.status}`);
    const body = await response.json();
    const translated = body?.responseData?.translatedText;
    if (!translated) throw new Error("Translation service returned no translated text");

    const embed = new Discord.MessageEmbed()
      .setColor(config.colors.yes)
      .setTitle("Traducción")
      .addField(`Desde: \`${from}\``, text.slice(0, 1024))
      .addField(`Hacia: \`${to}\``, String(translated).slice(0, 1024))
      .setFooter("TitanesMC Bot", config.AVATARURL || undefined);
    return message.channel.send(embed);
  },
};

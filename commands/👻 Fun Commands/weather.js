const fetch = require("node-fetch");
const { MessageEmbed } = require("discord.js");
const config = require("../../config");

module.exports = {
  name: "weather",
  category: "👻 Fun Commands",
  usage: "weather <C/F> <Location>",
  description: "Muestra el clima actual de una ubicación.",
  run: async (client, message, args, prefix) => {
    prefix = prefix || client.settings.get(message.guild.id, `prefix`) || config.prefix;
    const degree = String(args[0] || "").toUpperCase();
    if (!["C", "F"].includes(degree)) return message.channel.send("Indica una unidad válida: `C` o `F`.");
    const location = args.slice(1).join(" ");
    if (!location) return message.channel.send(`Uso: \`${prefix}weather <C/F> <Ubicación>\``);

    try {
      const response = await fetch(`https://wttr.in/${encodeURIComponent(location)}?format=j1`, {
        headers: { "User-Agent": "TitanesMC-Bot/1.0" },
      });
      if (!response.ok) throw new Error(`Weather provider returned ${response.status}`);
      const data = await response.json();
      const current = data.current_condition?.[0];
      const area = data.nearest_area?.[0];
      if (!current || !area) throw new Error("Location not found");
      const temp = degree === "C" ? current.temp_C : current.temp_F;
      const feels = degree === "C" ? current.FeelsLikeC : current.FeelsLikeF;
      const unit = `°${degree}`;
      const embed = new MessageEmbed()
        .setColor(config.colors.yes)
        .setFooter(client.user.username, config.AVATARURL)
        .setTitle("Clima")
        .setDescription(`Datos actuales para ${area.areaName?.[0]?.value || location}`)
        .addField("Temperatura", `${temp}${unit}`, true)
        .addField("Estado", current.weatherDesc?.[0]?.value || "Desconocido", true)
        .addField("Sensación", `${feels}${unit}`, true)
        .addField("Humedad", `${current.humidity}%`, true)
        .addField("Viento", `${current.windspeedKmph} km/h`, true);
      return message.channel.send(embed);
    } catch (error) {
      console.error("Weather lookup failed:", error.message);
      return message.channel.send("No encontré esa ubicación o el servicio meteorológico no está disponible.");
    }
  },
};

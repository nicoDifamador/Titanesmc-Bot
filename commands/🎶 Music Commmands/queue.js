const functions = require("../../functions")
const config = require("../../config")
const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
module.exports = {
    name: "queue",
    category: "🎶 Music Commmands",
    aliases: ["qu"],
    useage: "queue",
  description: "Shows current Queue",
  run: async (client, message, args) => {
    if (!client.distube.isPlaying(message)) return functions.embedbuilder(client, 3000, message, config.colors.no, "Nothing playing!")
    if (!message.member.voice.channel) return functions.embedbuilder(client, 5000, message, config.colors.no, "`" + message.author.tag + "`"  + " You must join a Voice Channel")
     if (client.distube.isPlaying(message) && message.member.voice.channel.id !== message.member.guild.me.voice.channel.id) return functions.embedbuilder(client, 5000, message, config.colors.no, "`" + message.author.tag + "`"  + " You must join my Voice Channel: " + ` \`${message.member.guild.me.voice.channel.name ? message.member.guild.me.voice.channel.name : ""}\``)
          

     let currentPage = 0;
     const queue = client.distube.getQueue(message);
     if (!queue) return functions.embedbuilder(client, "null", message, config.colors.no, "There is nothing playing!");
     const embeds = functions.QueueEmbed(client, queue.songs);
     if (!Array.isArray(embeds) || !embeds.length) return message.reply("La cola está vacía.");

     const components = () => [new ActionRowBuilder().addComponents(
         new ButtonBuilder().setCustomId("queue:previous").setLabel("Anterior").setStyle(ButtonStyle.Secondary).setDisabled(currentPage === 0),
         new ButtonBuilder().setCustomId("queue:close").setLabel("Cerrar").setStyle(ButtonStyle.Danger),
         new ButtonBuilder().setCustomId("queue:next").setLabel("Siguiente").setStyle(ButtonStyle.Primary).setDisabled(currentPage === embeds.length - 1),
     )];
     const payload = () => ({
         content: `Página ${currentPage + 1}/${embeds.length} · ${queue.songs.length} canciones`,
         embeds: [embeds[currentPage]],
         components: components(),
     });
     const queueMessage = await message.channel.send(payload());
     const collector = queueMessage.createMessageComponentCollector({ time: 60000 });
     collector.on("collect", async interaction => {
         if (interaction.user.id !== message.author.id) {
             return interaction.reply({ content: "Solo quien solicitó la cola puede usar estos botones.", ephemeral: true });
         }
         if (interaction.customId === "queue:close") {
             collector.stop("closed");
             return interaction.update({ components: [] });
         }
         if (interaction.customId === "queue:next") currentPage = Math.min(currentPage + 1, embeds.length - 1);
         if (interaction.customId === "queue:previous") currentPage = Math.max(currentPage - 1, 0);
         return interaction.update(payload());
     });
     collector.on("end", () => queueMessage.edit({ components: [] }).catch(() => {}));
  }
  };

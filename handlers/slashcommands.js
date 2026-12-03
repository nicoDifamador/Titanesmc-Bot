const { EmbedBuilder } = require("discord.js");
const config = require("../config");

function inviteUrl(client) {
  return config.links.invite || `https://discord.com/oauth2/authorize?client_id=${client.user.id}&scope=bot%20applications.commands&permissions=0`;
}

function baseEmbed(client) {
  return new EmbedBuilder()
    .setColor(config.colors.yes)
    .setFooter({ text: client.user.username, iconURL: client.user.displayAvatarURL() });
}

module.exports = client => {
  client.once("ready", async () => {
    try {
      const commands = [
        { name: "help", description: "Muestra las categorías de comandos disponibles." },
        { name: "info", description: "Muestra información sobre TitanesMC Bot." },
        { name: "invite", description: "Genera un enlace seguro para invitar el bot." },
      ];
      const guildId = config.commandGuildId || undefined;
      if (guildId) {
        // Remove global copies left by previous deployments before using the
        // immediate guild scope for staging. This prevents duplicate entries.
        await client.application.commands.set([], undefined);
      }
      await client.application.commands.set(commands, guildId);
      console.log(guildId
        ? `Slash commands registered only for TitanesMC guild ${guildId}.`
        : "Slash commands registered globally for TitanesMC (global propagation can take time).");
    } catch (error) {
      console.error("Slash command registration failed:", error.message);
    }
  });

  client.on("interactionCreate", async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const embed = baseEmbed(client);
    if (interaction.commandName === "invite") {
      embed.setTitle("Invitar TitanesMC Bot")
        .setDescription(`[Abrir enlace de invitación](${inviteUrl(client)})`);
    } else if (interaction.commandName === "info") {
      const prefix = interaction.guild
        ? (client.settings.get(interaction.guild.id, `prefix`) || config.prefix)
        : config.prefix;
      embed.setTitle("TitanesMC Bot")
        .setDescription("Bot multipropósito oficial de TitanesMC.")
        .addFields(
          { name: "Servidores", value: String(client.guilds.cache.size), inline: true },
          { name: "Comandos", value: String(client.commands.size), inline: true },
          { name: "Prefijo heredado", value: `\`${prefix}\``, inline: true },
        );
      if (config.links.website) embed.addFields({ name: "Sitio web", value: config.links.website });
    } else if (interaction.commandName === "help") {
      const categories = client.categories
        .map(category => {
          const commands = client.commands
            .filter(command => command.category === category)
            .map(command => `\`${command.name}\``)
            .join(", ");
          return `**${category}**\n${commands || "Sin comandos"}`;
        })
        .join("\n\n");
      embed.setTitle("Ayuda de TitanesMC Bot").setDescription(categories.slice(0, 4000));
    } else {
      return;
    }

    await interaction.reply({ embeds: [embed], ephemeral: interaction.commandName !== "invite" });
  });
};

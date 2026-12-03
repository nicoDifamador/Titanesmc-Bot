const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} = require("discord.js");

function queueGuildId(queue) {
  return queue?.id || queue?.guild?.id || queue?.textChannel?.guild?.id;
}

function queuePayload(queue, config, state = {}) {
  const songs = Array.isArray(queue?.songs) ? queue.songs : [];
  const current = songs[0];
  const lines = songs.slice(1, state.showQueue ? 11 : 6).map((song, index) =>
    `**${index + 1}.** [${String(song.name || "Sin título").slice(0, 100)}](${song.url || "https://discord.com"})`);
  const description = current
    ? `[${String(current.name || "Sin título").slice(0, 200)}](${current.url || "https://discord.com"})\nDuración: \`${current.formattedDuration || "?"}\``
    : "No hay ninguna canción reproduciéndose.";
  const embed = new EmbedBuilder()
    .setColor(config.colors.yes)
    .setTitle("🎶 TitanesMC Music")
    .setDescription(description)
    .addFields(
      { name: "Estado", value: queue?.paused ? "⏸️ Pausada" : current ? "▶️ Reproduciendo" : "⏹️ Detenida", inline: true },
      { name: "Volumen", value: `${queue?.volume ?? 30}%`, inline: true },
      { name: "Cola", value: `${Math.max(songs.length - 1, 0)} canción(es)`, inline: true },
    )
    .setFooter({ text: "Usá los botones para controlar la reproducción." });
  if (lines.length) embed.addFields({ name: "Siguiente", value: lines.join("\n").slice(0, 1024) });
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("music:pause").setLabel("Pausar").setEmoji("⏸️").setStyle(ButtonStyle.Secondary).setDisabled(!current || queue?.paused),
    new ButtonBuilder().setCustomId("music:resume").setLabel("Reanudar").setEmoji("▶️").setStyle(ButtonStyle.Success).setDisabled(!queue?.paused),
    new ButtonBuilder().setCustomId("music:skip").setLabel("Saltar").setEmoji("⏭️").setStyle(ButtonStyle.Primary).setDisabled(songs.length < 2),
    new ButtonBuilder().setCustomId("music:stop").setLabel("Detener").setEmoji("⏹️").setStyle(ButtonStyle.Danger).setDisabled(!current),
    new ButtonBuilder().setCustomId("music:queue").setLabel(state.showQueue ? "Ocultar cola" : "Ver cola").setEmoji("📜").setStyle(ButtonStyle.Secondary),
  );
  return { embeds: [embed], components: [row] };
}

function installMusicPanel(client, config) {
  client.musicPanels = new Map();
  client.musicPanelState = new Map();
  const render = async (queue, status) => {
    const channel = queue?.textChannel;
    const guildId = queueGuildId(queue);
    if (!channel || !guildId) return;
    const state = client.musicPanelState.get(guildId) || {};
    const payload = queuePayload(status === "stopped" ? { ...queue, songs: [], paused: false } : queue, config, state);
    const existing = client.musicPanels.get(guildId);
    try {
      if (existing && existing.channelId === channel.id) {
        await existing.edit(payload);
      } else {
        const message = await channel.send(payload);
        client.musicPanels.set(guildId, message);
      }
    } catch (error) {
      if (existing) client.musicPanels.delete(guildId);
      console.error("Music panel update failed:", error.message);
    }
  };

  client.distube.on("playSong", queue => {
    client.infos?.inc("global", "songs", 1);
    void render(queue, "playing");
  });
  for (const [event, status] of [["addSong", "playing"], ["addList", "playing"], ["finish", "finished"], ["empty", "empty"]]) {
    client.distube.on(event, queue => { void render(queue, status); });
  }
  client.distube.on("error", (error, queue) => {
    console.error("DisTube error:", error);
    if (queue) void render(queue, "error");
  });

  client.on("interactionCreate", async interaction => {
    if (!interaction.isButton?.() || !interaction.customId.startsWith("music:")) return;
    const queue = client.distube.getQueue(interaction.guild);
    if (!queue) return interaction.reply({ content: "No hay una reproducción activa.", ephemeral: true });
    const memberChannel = interaction.member?.voice?.channelId;
    const queueChannel = queue.voiceChannel?.id;
    if (queueChannel && memberChannel !== queueChannel) {
      return interaction.reply({ content: "Entrá al canal de voz de la música para usar estos controles.", ephemeral: true });
    }
    try {
      if (interaction.customId === "music:pause") await queue.pause();
      if (interaction.customId === "music:resume") await queue.resume();
      if (interaction.customId === "music:skip") await queue.skip();
      if (interaction.customId === "music:stop") {
        await interaction.update(queuePayload({ ...queue, songs: [], paused: false }, config));
        await queue.stop();
        return;
      }
      if (interaction.customId === "music:queue") {
        const id = queueGuildId(queue);
        client.musicPanelState.set(id, { showQueue: !client.musicPanelState.get(id)?.showQueue });
      }
      await interaction.update(queuePayload(client.distube.getQueue(interaction.guild) || queue, config, client.musicPanelState.get(queueGuildId(queue))));
    } catch (error) {
      const reply = { content: `No pude ejecutar el control: ${String(error.message || error).slice(0, 300)}`, ephemeral: true };
      if (interaction.replied || interaction.deferred) await interaction.followUp(reply); else await interaction.reply(reply);
    }
  });
}

module.exports = { installMusicPanel, queuePayload };

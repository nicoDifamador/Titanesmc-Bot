const { readdirSync } = require("fs");
const { EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const ascii = require("ascii-table");
const config = require("../config");

module.exports = client => {
  const table = new ascii("Commands");
  table.setHeading("Command", "Load status");

  readdirSync("./commands/").forEach(category => {
    if (category === "🔞 NSFW Commands") return;
    const files = readdirSync(`./commands/${category}/`).filter(file => file.endsWith(".js"));
    for (const file of files) {
      const command = require(`../commands/${category}/${file}`);
      if (!command.name) {
        table.addRow(file, "error -> missing command name");
        continue;
      }
      client.commands.set(command.name, command);
      if (Array.isArray(command.aliases)) {
        command.aliases.forEach(alias => client.aliases.set(alias, command.name));
      }
      table.addRow(file, "Ready");
    }
  });

  const voiceCleanup = new Map();
  client.once("ready", () => {
    console.log(`Bot User ${client.user.username} has been logged in and is ready to use!`);
    setInterval(() => {
      for (const guild of client.guilds.cache.values()) {
        const member = guild.members.me;
        const channel = member?.voice?.channel;
        if (!channel || channel.id === config.radioVoiceChannelId || channel.members.size > 1) continue;
        if (!voiceCleanup.has(guild.id)) {
          voiceCleanup.set(guild.id, true);
          member.voice.disconnect().catch(() => {});
        }
      }
    }, 30_000);
  });

  const music = client.distube;
  const messageFor = queue => client.musicMessages.get(queue.id) || queue.textChannel;
  const send = (queue, title, description, color = config.colors.yes) => {
    const channel = queue?.textChannel;
    if (!channel) return;
    const embed = new EmbedBuilder().setColor(color).setTitle(title);
    if (description) embed.setDescription(description);
    return channel.send({ embeds: [embed] }).catch(error => console.error("Music message failed:", error.message));
  };

  music.on("initQueue", queue => {
    queue.autoplay = false;
    queue.volume = 30;
    client.musicMessages.set(queue.id, client.musicMessages.get(queue.id));
  });

  music.on("playSong", (queue, song) => {
    client.infos.set("global", Number(client.infos.get("global", "songs")) + 1, "songs");
    send(queue, "Reproduciendo", `[${song.name}](${song.url})\nDuración: \`${song.formattedDuration}\``);
  });

  music.on("addSong", (queue, song) => {
    send(queue, "Canción agregada", `[${song.name}](${song.url})\nDuración: \`${song.formattedDuration}\``);
  });

  music.on("addList", (queue, playlist) => {
    send(queue, "Playlist agregada", `**${playlist.name}** · ${playlist.songs.length} canciones`);
  });

  music.on("finish", queue => send(queue, "Cola finalizada", "No quedan canciones en la cola."));
  music.on("empty", queue => send(queue, "Canal vacío", "Salí del canal porque quedó vacío."));
  music.on("noRelated", queue => send(queue, "Sin canciones relacionadas", "No encontré otra canción para continuar.", config.colors.no));
  music.on("error", (error, queue) => {
    console.error("DisTube error:", error);
    if (queue) send(queue, "Error de reproducción", String(error.message || error).slice(0, 1000), config.colors.no);
  });

  console.log(table.toString());
  console.log("TitanesMC command handler loaded.");
};

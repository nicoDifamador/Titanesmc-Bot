const { readdirSync } = require("fs");
const { EmbedBuilder } = require("discord.js");
const ascii = require("ascii-table");
const config = require("../config");
const { installMusicPanel } = require("../src/music-panel");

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

  client.distube.on("initQueue", queue => {
    queue.autoplay = false;
    queue.volume = 30;
  });
  client.distube.on("playSong", () => client.infos.inc("global", "songs", 1));
  installMusicPanel(client, config);

  console.log(table.toString());
  console.log("TitanesMC command handler loaded.");
};

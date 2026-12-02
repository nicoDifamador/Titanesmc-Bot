/**
 * Keeps a configured station playing through the same DisTube 5 voice
 * lifecycle as normal music. The module is disabled unless both IDs are set.
 */
module.exports = function radioModule(client, guildId, voiceChannelId, stationUrl, volume = 30) {
  const description = { name: "radio module", filename: "radiomodule.js", version: "4.0" };
  console.log(`Module: ${description.name} | Loaded version ${description.version}`);

  const station = stationUrl || "https://stream-mz.planetradio.co.uk/net2national.mp3";
  let starting = false;

  function textChannel(guild) {
    return guild.channels.cache.find(channel => channel.isTextBased?.() && channel.permissionsFor(guild.members.me)?.has("SendMessages"));
  }

  async function startRadio() {
    if (starting) return;
    const guild = client.guilds.cache.get(guildId);
    const voiceChannel = guild?.channels.cache.get(voiceChannelId);
    if (!voiceChannel?.isVoiceBased?.()) return;
    const queue = client.distube.getQueue(guild);
    if (queue?.voiceChannel?.id === voiceChannelId && queue.playing) return;

    starting = true;
    try {
      if (queue) await queue.stop();
      await client.distube.play(voiceChannel, station, {
        textChannel: textChannel(guild),
        member: guild.members.me,
        metadata: { radio: true, guildId, voiceChannelId },
      });
      const activeQueue = client.distube.getQueue(guild);
      if (activeQueue) activeQueue.setVolume(Number(volume));
    } catch (error) {
      console.error("Radio startup failed:", error.message);
    } finally {
      starting = false;
    }
  }

  client.once("ready", startRadio);
  client.on("voiceStateUpdate", (oldState, newState) => {
    if (newState.guild.id !== guildId) return;
    if (newState.channelId === voiceChannelId || oldState.channelId === voiceChannelId) {
      setTimeout(startRadio, 1000);
    }
  });
  setInterval(startRadio, 30_000);
};

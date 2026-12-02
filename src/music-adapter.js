/**
 * Transitional adapter for commands inherited from the upstream bot.
 * New commands should use DisTube 5 directly; this keeps the old command
 * surface working while each command is migrated.
 */
function isMessage(value) {
  return Boolean(value && value.guild && value.channel && value.author);
}

function guildFrom(value) {
  if (isMessage(value)) return value.guild;
  if (value?.guild) return value.guild;
  return value;
}

function rememberMessage(client, message) {
  if (isMessage(message)) client.musicMessages.set(message.guild.id, message);
}

function queueFor(distube, value) {
  return distube.getQueue(guildFrom(value));
}

function optionsFor(message, extra = {}) {
  return {
    message,
    textChannel: message.channel,
    member: message.member,
    ...extra,
  };
}

function installMusicAdapter(client) {
  const distube = client.distube;
  client.musicMessages = new Map();

  const nativePlay = distube.play.bind(distube);
  distube.play = async (voiceChannelOrMessage, song, options = {}) => {
    const message = isMessage(voiceChannelOrMessage) ? voiceChannelOrMessage : options.message;
    if (message) rememberMessage(client, message);
    const voiceChannel = isMessage(voiceChannelOrMessage)
      ? voiceChannelOrMessage.member.voice.channel
      : voiceChannelOrMessage;
    return nativePlay(voiceChannel, song, message ? optionsFor(message, options) : options);
  };

  const nativeGetQueue = distube.getQueue.bind(distube);
  distube.getQueue = value => nativeGetQueue(guildFrom(value));

  distube.isPlaying = value => Boolean(queueFor(distube, value)?.playing);
  distube.isPaused = value => Boolean(queueFor(distube, value)?.paused);

  for (const [name, queueMethod] of [
    ["pause", "pause"], ["resume", "resume"], ["stop", "stop"],
    ["skip", "skip"], ["shuffle", "shuffle"], ["previous", "previous"],
  ]) {
    distube[name] = value => {
      const queue = queueFor(distube, value);
      if (!queue) return undefined;
      return queue[queueMethod]();
    };
  }

  distube.setVolume = (value, volume) => queueFor(distube, value)?.setVolume(Number(volume));
  distube.seek = (value, seconds) => queueFor(distube, value)?.seek(Number(seconds));
  distube.jump = (value, position) => queueFor(distube, value)?.jump(Number(position));
  distube.setRepeatMode = (value, mode) => queueFor(distube, value)?.setRepeatMode(Number(mode));
  distube.toggleAutoplay = value => queueFor(distube, value)?.toggleAutoplay();
  distube.addRelatedVideo = value => queueFor(distube, value)?.addRelatedSong();

  distube.setFilter = async (value, filter) => {
    const queue = queueFor(distube, value);
    if (!queue) return undefined;
    if (filter === "clear") return queue.filters.clear();
    if (Object.prototype.hasOwnProperty.call(distube.filters, filter)) return queue.filters.set([filter]);
    return queue.filters.set([{ name: "titanes-custom", value: String(filter) }]);
  };

  distube.playSkip = (message, song) => distube.play(message, song, { skip: true });
  distube.playCustomPlaylist = async (message, songs, playlistOptions = {}) => {
    rememberMessage(client, message);
    const playlist = await distube.createCustomPlaylist(songs, {
      ...playlistOptions,
      member: message.member,
      metadata: { messageId: message.id },
    });
    return distube.play(message, playlist);
  };

  distube.search = async (query, options = {}) => {
    const plugin = distube.handler.plugins.find(candidate => typeof candidate.search === "function");
    if (!plugin) throw new Error("No extractor plugin supports search");
    return plugin.search(query, options);
  };
}

module.exports = { installMusicAdapter, isMessage };

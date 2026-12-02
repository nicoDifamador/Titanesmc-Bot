module.exports = {
    name: "searchsc",
    category: "🎶 Music Commmands",
    useage: "searchsc <URL/NAME>",
    cooldown: 5, 
  description: "Searches for 15 results in SOUNDCLOUD",
  run: async (client, message, args) => {
    if (!message.member?.voice?.channel) return message.reply("Debes entrar a un canal de voz primero.");
    if (!args.length) return message.reply("Indica qué quieres buscar en SoundCloud.");

    const results = await client.distube.search(args.join(" "), { type: "song", limit: 15 });
    if (!results.length) return message.reply("No encontré resultados.");

    const lines = results.map((song, index) => `**${index + 1}**. [${song.name}](${song.url}) — \`${song.formattedDuration || "?"}\``);
    const response = await message.channel.send(`Resultados de SoundCloud:\n${lines.join("\n")}\n\nResponde con un número.`);
    const collected = await message.channel.awaitMessages({
      filter: candidate => candidate.author.id === message.author.id,
      max: 1,
      time: 60000,
    });
    const choice = Number(collected.first()?.content);
    if (!Number.isInteger(choice) || choice < 1 || choice > results.length) return message.reply("Selección inválida o expirada.");

    await response.delete().catch(() => {});
    return client.distube.play(message.member.voice.channel, results[choice - 1].url, {
      member: message.member,
      textChannel: message.channel,
      message,
    });
  }
};

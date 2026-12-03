const eco = require("../../src/economy");
module.exports = {
    name: "ecrank",
    aliases: ["economyrank"],
    category: "💸 Economy Commands",
  description: "Muestra tu posición en la economía",
  usage: "ecrank",
  run: async (client, message, args) => {
    const rows = await eco.Leaderboard({ limit: 100000 });
    const position = rows.findIndex(row => row.userid === message.author.id);
    const balance = (await eco.FetchBalance(message.author.id)).balance;
    return message.reply(`Tu saldo es **${balance}** monedas y tu posición económica es **${position < 0 ? "sin clasificar" : position + 1}**.`);
  }
  };

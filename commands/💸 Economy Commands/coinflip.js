const eco = require("../../src/economy");
module.exports = {
    name: "coinflip",
    category: "💸 Economy Commands",
  description: "Flips a coin",
  usage: "coinflip",
  run: async (client, message, args) => {
  //command

  var flip = args[0]?.toLowerCase() //Heads or Tails
  var amount = args[1] //Coins to gamble

  if (!flip || !['heads', 'tails'].includes(flip)) return message.reply('Please specify the flip, either `heads` or `tails`!')
  const wager = eco.parseAmount(amount);
  if (!wager) return message.reply('La cantidad debe ser un número entero positivo.')

  var output = await eco.FetchBalance(message.author.id)
  if (output.balance < wager) return message.reply('No tienes suficientes monedas para apostar esa cantidad.')

  var gamble = await eco.Coinflip(message.author.id, flip, wager)
  message.reply(`You \`${gamble.output}\`! New balance: \`${gamble.newbalance} 💸\``)
  }
  };

const eco = require("../../src/economy");
module.exports = {
    name: "dice",
    category: "💸 Economy Commands",
  description: "Rolls a dice",
  usage: "dice",
  run: async (client, message, args) => {
  //command

  var roll = args[0] //Should be a number between 1 and 6
  var amount = args[1] //Coins to gamble

  if (!roll || ![1, 2, 3, 4, 5, 6].includes(parseInt(roll))) return message.reply('Specify the \`roll\`, it should be a number between \`1\`-\`6\`')
  const wager = eco.parseAmount(amount);
  if (!wager) return message.reply('La cantidad debe ser un número entero positivo.')

  var output = await eco.FetchBalance(message.author.id)
  if (output.balance < wager) return message.reply('No tienes suficientes monedas para apostar esa cantidad.')

  var gamble = await eco.Dice(message.author.id, roll, wager)
  message.reply(`The dice rolled **${gamble.dice}**. So you \`${gamble.output}\`! New balance: \`${gamble.newbalance} 💸\``)
  }
  };

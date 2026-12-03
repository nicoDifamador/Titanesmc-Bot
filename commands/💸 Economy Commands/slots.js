const eco = require("../../src/economy");

module.exports = {  
    name: "slots",
    category: "💸 Economy Commands",
  description: "lets you play the slot machine",
  usage: "slots",
  run: async (client, message, args) => {
  //command
  var amount = args[0] //Coins to gamble
 
  const wager = eco.parseAmount(amount);
  if (!wager) return message.reply('La cantidad debe ser un número entero positivo.')

  var output = await eco.FetchBalance(message.author.id)
  if (output.balance < wager) return message.reply('No tienes suficientes monedas para apostar esa cantidad.')

  var gamble = await eco.Slots(message.author.id, wager, {
    width: 3,
    height: 1
  }).catch(console.error)
  message.channel.send(gamble.grid)//Grid checks for a 100% match vertical or horizontal.
  message.reply(`You ${gamble.output}! New balance: ${gamble.newbalance}`)

  }
  };

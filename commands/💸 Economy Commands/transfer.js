const eco = require("../../src/economy");
module.exports = {
    name: "transfer",
    category: "💸 Economy Commands",
  description: "Lets you transfer money to another user",
  usage: "transfer",
  run: async (client, message, args) => {
    var amount = args[1]
    let user = message.mentions.users.first();
    if (!user) return message.reply('Reply the user you want to send money to!')
    const transferAmount = eco.parseAmount(amount);
    if (!transferAmount) return message.reply('La cantidad debe ser un número entero positivo.')
 
    var output = await eco.FetchBalance(message.author.id)
    if (output.balance < transferAmount) return message.reply('No tienes suficientes monedas para transferir esa cantidad.')
 
    var transfer = await eco.Transfer(message.author.id, user.id, transferAmount)
    message.reply(`Transfering coins successfully done!\nBalance from \`${message.author.tag}\`: \`${transfer.FromUser} 💸\`\nBalance from \`${user.tag}\`: \`${transfer.ToUser} 💸\``);
  }
  };

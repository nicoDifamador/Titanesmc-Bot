module.exports = {
  name: "random",
  aliases: ["randomnum"],
  category: "📋 School Commands",
  description: "Shows a Random Number",
  usage: "random <MIN. NUM> <MAX. NUM>",
  run: async (client, message, args, prefix) => {
  //command
  const usage = `Uso: \`${prefix}random <MÍNIMO> <MÁXIMO>\``;
  let min = args[0];
  if(!min) return message.reply(`Indica un número mínimo. ${usage}`)
  let max = args[1];
  if(!max) return message.reply(`Indica un número máximo. ${usage}`)
  if(!Number.isFinite(Number(min)) || !Number.isFinite(Number(max)) || Number(min) > Number(max)) return message.reply(`Los parámetros deben ser números y el mínimo no puede superar al máximo. ${usage}`)
  message.channel.send(`\`\`\`fix\n${getRandomInt(Number(min), Number(max))}\n\`\`\``)  
  }
};
function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1) + min);
}

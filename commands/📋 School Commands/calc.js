const utils = require('../../utils');

const math = require('math-expression-evaluator');
const stripIndents = require('common-tags').stripIndents;
module.exports = {
  name: "calc",
  aliases: ["calculate"],
  category: "📋 School Commands",
  description: "Calculates a math equation",
  usage: "[command | input]",
  run: async (client, message, args) => {
  //command
  
  if(args.length < 1)
  return message.reply(`You must provide a equation to be solved on the calculator`);

const question = args.join(' ').trim();
if (question.length > 200 || !/^[0-9A-Za-z+\-*/().,!^&\s]+$/.test(question))
  return message.reply("La expresión contiene caracteres no permitidos o es demasiado larga.");

let answer;
if(question.indexOf('9 + 10') > -1) {
  answer = '21';
} else {
  try {
      answer = math.eval(question);
      if (typeof answer === "number" && !Number.isFinite(answer)) throw new Error("resultado no finito");
  } catch (err) {
      return message.reply("No pude interpretar esa expresión matemática.");
  }
}

message.channel.send({
  embeds: [utils.embed('', stripIndents`
  **Equation:**\n\`\`\`\n${question}\n\`\`\`
  **Answer:**\n\`\`\`\n${answer}\n\`\`\`
  `)]
});
  }
  };

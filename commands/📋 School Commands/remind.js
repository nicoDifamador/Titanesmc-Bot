const utils = require('../../utils');

const math = require('math-expression-evaluator');
const stripIndents = require('common-tags').stripIndents;
const ms = require("ms");
const config = require("../../config")
module.exports = {
  name: "remind",
  aliases: ["remind"],
  category: "📋 School Commands",
  description: "Reminds you at a specific day for something",
  usage: "!remind <DAYS> + <HRS> + <MIN> + <SEC> + <CONTENT>",
  run: async (client, message, args, prefix = config.prefix) => {
    const raw = message.content.slice(prefix.length + "remind".length).trim();
    let newargs = raw.split("+").map(value => value.trim());
    if(newargs.length < 5) return message.reply(`USO: ${prefix}remind <DÍAS> + <HORAS> + <MIN> + <SEG> + <CONTENIDO>`)
  //command
  let days = Number(newargs[0]) * 1000 * 60 * 60 * 24;
  let hour = Number(newargs[1]) * 1000 * 60 * 60;
  let mins = Number(newargs[2]) * 1000 * 60;
  let secs = Number(newargs[3]) * 1000;
  if(!Number.isFinite(days) || !Number.isFinite(hour) || !Number.isFinite(mins) || !Number.isFinite(secs) || days < 0 || hour < 0 || mins < 0 || secs < 0)
    return message.reply("Los tiempos deben ser números no negativos.");
  let content = newargs.slice(4).join(" ");
  if(!content) return message.reply("No content added")
  // Based off the delimiter, sets the time
  let returntime = days + hour + mins + secs;
  if(returntime>2073600000) return message.reply("The Limit is 24 days");
  if(returntime == 0) return message.reply("Please add a time");
  const now = new Date();

   const future = now.valueOf() + returntime;

  message.reply("I will remind you in: " + `\`${newargs[0]} Days\`, \`${newargs[1]} Hours\`, \`${newargs[2]} Minutes\`, \`${newargs[3]} Seconds\`   |   \`${new Date(future)}\` `)
  let olddate = Date();
      // Returns the Message
      client.setTimeout(function () {

        message.author.send(
          `
          Your reply from <#${message.channel.id}>  **(${message.guild.name})**
          From :  \`${olddate}\`
             **MESSAGE:**
          `+
          content);
        
      }, returntime)
  }

};


     

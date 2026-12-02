
const { MessageEmbed } = require("discord.js");

const fetch = require('node-fetch');
const functions = require("../../functions")
const config = require("../../config")
module.exports = {
  name: "amazeme",
	aliases: ["amazeme"],
    category: "👻 Fun Commands",
    description: "IMAGE CMD",
    usage: "amazeme",
    run: async (client, message, args) => {
   
    fetch('https://www.reddit.com/r/interestingasfuck/random.json', { headers: { "User-Agent": "TitanesMC-Bot/1.0" } }).then(response => response.json()).then(content => {
      var title = content[0].data.children[0].data.title;
      var amazeme = content[0].data.children[0].data.url;
      let jokeembed = new MessageEmbed()
      .setDescription(`[\`Click here\`](${amazeme})`)
      .setColor(config.colors.yes).setFooter(client.user.username, config.AVATARURL)
      .setTitle(title)
      .setTimestamp()
      .setFooter(client.user.username, config.AVATARURL);
    if(amazeme.toLowerCase().endsWith("png")||amazeme.toLowerCase().endsWith("jpg")||amazeme.toLowerCase().endsWith("jpeg")||amazeme.toLowerCase().endsWith("gif")) jokeembed.setImage(amazeme);
    return message.channel.send(jokeembed);
    }).catch(console.error);
  }

};

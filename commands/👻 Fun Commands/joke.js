
const { MessageEmbed } = require("discord.js");
const config = require("../../config")
const fetch = require('node-fetch');
const path = require("path");
module.exports = {

  name: path.parse(__filename).name,
  category: "👻 Fun Commands",
  useage: `${path.parse(__filename).name} [@User]`,
description: "*Image cmd in the style:* " + path.parse(__filename).name ,
  run: async (client, message, args) => {
   
    fetch('https://www.reddit.com/r/jokes/random/.json', { headers: { "User-Agent": "TitanesMC-Bot/1.0" } }).then(response => response.json()).then(content => {
      var title = content[0].data.children[0].data.title;
      var joke = content[0].data.children[0].data.selftext;
      let jokeembed = new MessageEmbed()
      .setDescription(joke)
      .setColor(config.colors.yes).setFooter(client.user.username, config.AVATARURL)
      .setTitle(title)
      .setAuthor(`${client.user.username} | Joke`)
      .setTimestamp()
      .setFooter(client.user.username, config.AVATARURL)
  
    return message.channel.send(jokeembed);
    }).catch(console.error);
  }

};

const config = require("../config");

function inviteUrl(client) {
  return config.links.invite || `https://discord.com/oauth2/authorize?client_id=${client.user.id}&scope=bot%20applications.commands&permissions=0`;
}

function supportLine() {
  return config.links.support ? `[Servidor de soporte](${config.links.support})` : "Soporte de TitanesMC próximamente";
}

function websiteLine() {
  return config.links.website ? `[Sitio web](${config.links.website})` : "Sitio web de TitanesMC próximamente";
}

module.exports = { inviteUrl, supportLine, websiteLine };

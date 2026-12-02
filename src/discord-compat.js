const Discord = require("discord.js");

class LegacyEmbedBuilder extends Discord.EmbedBuilder {
  setAuthor(name, iconURL, url) {
    if (name && typeof name === "object") return super.setAuthor(name);
    return super.setAuthor({ name: String(name ?? ""), iconURL: iconURL || undefined, url: url || undefined });
  }

  setFooter(text, iconURL) {
    if (text && typeof text === "object") return super.setFooter(text);
    return super.setFooter({ text: String(text ?? ""), iconURL: iconURL || undefined });
  }

  setThumbnail(url) {
    return url ? super.setThumbnail(url) : this;
  }

  setImage(url) {
    return url ? super.setImage(url) : this;
  }
}

class LegacyAttachmentBuilder extends Discord.AttachmentBuilder {
  constructor(attachment, name) {
    super(attachment, typeof name === "string" ? { name } : name);
  }
}

Discord.MessageEmbed = LegacyEmbedBuilder;
Discord.MessageAttachment = LegacyAttachmentBuilder;

const legacyEvents = new Map([
  ["message", "messageCreate"],
  ["guildMemberSpeaking", "guildVoiceStateUpdate"],
]);
const originalClientOn = Discord.Client.prototype.on;
Discord.Client.prototype.on = function on(event, listener) {
  return originalClientOn.call(this, legacyEvents.get(event) || event, listener);
};

if (!Discord.Collection.prototype.array) {
  Discord.Collection.prototype.array = function array() { return [...this.values()]; };
}

if (!Discord.GuildMember.prototype.hasPermission) {
  Discord.GuildMember.prototype.hasPermission = function hasPermission(permission) {
    return this.permissions.has(permission);
  };
}

if (!Object.getOwnPropertyDescriptor(Discord.Guild.prototype, "me")) {
  Object.defineProperty(Discord.Guild.prototype, "me", {
    configurable: true,
    get() { return this.members.me; },
  });
}

module.exports = Discord;

const Discord = require("discord.js");
const { PermissionFlagsBits } = Discord;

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
    const normalized = typeof permission === "string"
      ? PermissionFlagsBits[permission] || PermissionFlagsBits[permission.toUpperCase()] || permission
      : permission;
    return this.permissions.has(normalized);
  };
}

if (!Object.getOwnPropertyDescriptor(Discord.Guild.prototype, "me")) {
  Object.defineProperty(Discord.Guild.prototype, "me", {
    configurable: true,
    get() { return this.members.me; },
  });
}

module.exports = Discord;

function normalizePayload(payload, options) {
  if (payload instanceof Discord.EmbedBuilder) {
    return [{ ...(options || {}), embeds: [payload] }];
  }
  if (payload instanceof Discord.AttachmentBuilder) {
    return [{ ...(options || {}), files: [payload] }];
  }
  return options === undefined ? [payload] : [payload, options];
}

const messageReply = Discord.Message.prototype.reply;
Discord.Message.prototype.reply = function reply(payload, options) {
  return messageReply.apply(this, normalizePayload(payload, options));
};

const messageEdit = Discord.Message.prototype.edit;
Discord.Message.prototype.edit = function edit(payload, options) {
  return messageEdit.apply(this, normalizePayload(payload, options));
};

const messageDelete = Discord.Message.prototype.delete;
Discord.Message.prototype.delete = function del(options) {
  if (!options || typeof options.timeout !== "number") return messageDelete.call(this, options);
  const timeout = options.timeout;
  return new Promise(resolve => setTimeout(() => messageDelete.call(this).then(resolve).catch(resolve), timeout));
};

for (const ChannelType of [Discord.TextChannel, Discord.DMChannel, Discord.ThreadChannel]) {
  if (!ChannelType?.prototype?.send) continue;
  const channelSend = ChannelType.prototype.send;
  ChannelType.prototype.send = function send(payload, options) {
    return channelSend.apply(this, normalizePayload(payload, options));
  };
  if (ChannelType.prototype.awaitMessages) {
    const awaitMessages = ChannelType.prototype.awaitMessages;
    ChannelType.prototype.awaitMessages = function collect(filterOrOptions, options) {
      if (typeof filterOrOptions === "function") {
        return awaitMessages.call(this, { ...(options || {}), filter: filterOrOptions });
      }
      return awaitMessages.call(this, filterOrOptions);
    };
  }
}

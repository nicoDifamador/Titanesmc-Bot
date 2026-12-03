const Discord = require("discord.js");
const { PermissionFlagsBits } = Discord;

function normalizePermissionFlag(value) {
  if (typeof value !== "string") return value;
  const legacyName = value.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const canonical = Object.keys(PermissionFlagsBits).find(key => key.toUpperCase() === legacyName);
  return canonical ? PermissionFlagsBits[canonical] : value;
}

class LegacyEmbedBuilder extends Discord.EmbedBuilder {
  addField(name, value, inline = false) {
    return super.addFields({ name: String(name ?? ""), value: String(value ?? ""), inline: Boolean(inline) });
  }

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

  attachFiles(files) {
    this._legacyFiles = Array.isArray(files) ? files : [files];
    return this;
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

if (!Discord.Collection.prototype.keyArray) {
  Discord.Collection.prototype.keyArray = function keyArray() { return [...this.keys()]; };
}

if (!Discord.GuildMember.prototype.hasPermission) {
  Discord.GuildMember.prototype.hasPermission = function hasPermission(permission) {
    const values = Array.isArray(permission) ? permission : [permission];
    return values.every(value => {
      return this.permissions.has(normalizePermissionFlag(value));
    });
  };
}

if (!Discord.GuildMemberManager.prototype.get) {
  Discord.GuildMemberManager.prototype.get = function get(id) { return this.cache.get(id); };
}

if (!Discord.GuildMemberManager.prototype.find) {
  Discord.GuildMemberManager.prototype.find = function find(predicate) { return this.cache.find(predicate); };
}

if (!Discord.Guild.prototype.member) {
  Discord.Guild.prototype.member = function member(user) {
    return this.members.cache.get(typeof user === "string" ? user : user?.id);
  };
}

if (!Object.getOwnPropertyDescriptor(Discord.Guild.prototype, "me")) {
  Object.defineProperty(Discord.Guild.prototype, "me", {
    configurable: true,
    get() { return this.members.me; },
  });
}

function normalizeChannelCreateArgs(nameOrOptions, legacyOptions) {
  const options = typeof nameOrOptions === "string"
    ? { ...(legacyOptions || {}), name: nameOrOptions }
    : { ...(nameOrOptions || {}) };
  const types = {
    text: Discord.ChannelType.GuildText,
    news: Discord.ChannelType.GuildAnnouncement,
    announcement: Discord.ChannelType.GuildAnnouncement,
    voice: Discord.ChannelType.GuildVoice,
    stage: Discord.ChannelType.GuildStageVoice,
    category: Discord.ChannelType.GuildCategory,
    forum: Discord.ChannelType.GuildForum,
  };
  if (typeof options.type === "string" && Object.prototype.hasOwnProperty.call(types, options.type)) options.type = types[options.type];
  if (Array.isArray(options.permissionOverwrites)) {
    options.permissionOverwrites = options.permissionOverwrites.map(overwrite => ({
      ...overwrite,
      allow: Array.isArray(overwrite.allow) ? overwrite.allow.map(normalizePermissionFlag) : overwrite.allow,
      deny: Array.isArray(overwrite.deny) ? overwrite.deny.map(normalizePermissionFlag) : overwrite.deny,
    }));
  }
  return options;
}

Discord.normalizeChannelCreateArgs = normalizeChannelCreateArgs;
if (Discord.GuildChannelManager?.prototype?.create && !Discord.GuildChannelManager.prototype.__titanesLegacyCreate) {
  const channelCreate = Discord.GuildChannelManager.prototype.create;
  Discord.GuildChannelManager.prototype.create = function create(nameOrOptions, legacyOptions) {
    return channelCreate.call(this, normalizeChannelCreateArgs(nameOrOptions, legacyOptions));
  };
  Discord.GuildChannelManager.prototype.__titanesLegacyCreate = true;
}

module.exports = Discord;

function normalizePayload(payload, options) {
  if (payload instanceof Discord.EmbedBuilder) {
    return [{ ...(options || {}), embeds: [payload], files: payload._legacyFiles || options?.files }];
  }
  if (payload instanceof Discord.AttachmentBuilder) {
    return [{ ...(options || {}), files: [payload] }];
  }
  if (options instanceof Discord.EmbedBuilder) {
    return [{ content: payload, embeds: [options], files: options._legacyFiles }];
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

for (const UserType of [Discord.User, Discord.GuildMember]) {
  if (!UserType?.prototype?.send || UserType.prototype.__titanesLegacySend) continue;
  const userSend = UserType.prototype.send;
  UserType.prototype.send = function send(payload, options) {
    return userSend.apply(this, normalizePayload(payload, options));
  };
  UserType.prototype.__titanesLegacySend = true;
}

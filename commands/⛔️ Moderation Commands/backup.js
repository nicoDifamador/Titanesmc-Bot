const path = require("node:path");
const Discord = require("discord.js");
const config = require("../../config");
const backup = require("discord-backup");

const backupStorage = path.resolve(process.env.BACKUP_STORAGE_DIR || path.join(process.cwd(), "backups"));
backup.setStorageFolder(backupStorage);

const LOAD_PERMISSIONS = [
  "MANAGE_CHANNELS",
  "MANAGE_ROLES",
  "MANAGE_GUILD",
  "MANAGE_EMOJIS_AND_STICKERS",
];

function hasPermissions(member, permissions) {
  return permissions.every(permission => member?.hasPermission(permission));
}

function errorReply(message, text) {
  return message.reply(text).catch(() => {});
}

async function confirmLoad(message) {
  await message.channel.send("⚠️ Esta operación reemplazará canales, roles y otros elementos. Responde `confirmar` en 20 segundos para continuar.");
  try {
    const collected = await message.channel.awaitMessages({
      filter: candidate => candidate.author.id === message.author.id && candidate.content.toLowerCase() === "confirmar",
      max: 1,
      time: 20000,
      errors: ["time"],
    });
    return collected.size > 0;
  } catch {
    await message.channel.send("❌ Tiempo agotado. No se cargó ningún backup.");
    return false;
  }
}

async function loadBackup(message, backupId) {
  if (!backupId) return errorReply(message, "Debes indicar un ID de backup válido.");
  try {
    await backup.fetch(backupId);
    if (!await confirmLoad(message)) return;
    await message.author.send("✅ Iniciando la carga del backup.").catch(() => {});
    await backup.load(backupId, message.guild);
    await backup.remove(backupId);
    return message.channel.send("✅ Backup cargado correctamente.");
  } catch (error) {
    console.error("Backup load failed:", error.message);
    return errorReply(message, "❌ No se pudo cargar el backup. Revisa el ID, los permisos y los logs.");
  }
}

function usageEmbed() {
  return new Discord.MessageEmbed()
    .setColor(config.colors.no)
    .setTitle("Uso del comando backup")
    .setDescription([
      "`backup create` — guardar este servidor",
      "`backup load <ID>` — cargar un backup con confirmación",
      "`backup loadother <SERVIDOR> <ID>` — cargar un backup externo con confirmación",
      "`backup info <ID>` — consultar información",
      "`backup list [SERVIDOR]` — listar backups",
    ].join("\n"));
}

module.exports = {
  name: "backup",
  aliases: [],
  category: "⛔️ Moderation Commands",
  description: "Gestiona backups del servidor con confirmación explícita.",
  usage: "backup <create|load|loadother|info|list>",
  run: async (client, message, args) => {
    const action = args[0]?.toLowerCase();
    if (!action) return message.reply(usageEmbed());

    if (["create", "load", "loadother"].includes(action) && !message.member.hasPermission("MANAGE_GUILD")) {
      return errorReply(message, "No tienes permiso `MANAGE_GUILD` para gestionar backups.");
    }

    if (action === "create") {
      if (!hasPermissions(message.guild.me, ["VIEW_CHANNEL"])) {
        return errorReply(message, "Necesito `VIEW_CHANNEL` para leer el servidor y crear el backup.");
      }
      try {
        await message.reply("⏳ Creando backup...");
        const backupData = await backup.create(message.guild, { jsonBeautify: true });
        await message.reply(new Discord.MessageEmbed()
          .setColor(config.colors.yes)
          .setTitle("Backup creado")
          .setDescription("Te envié el ID por mensaje directo."));
        await message.author.send(`Backup creado. ID: \`${backupData.id}\``).catch(() => {});
      } catch (error) {
        console.error("Backup create failed:", error.message);
        return errorReply(message, "No se pudo crear el backup. Revisa los permisos y los logs.");
      }
      return;
    }

    if (action === "load" || action === "loadother") {
      if (!hasPermissions(message.guild.me, LOAD_PERMISSIONS)) {
        return errorReply(message, `Necesito estos permisos para cargar un backup: ${LOAD_PERMISSIONS.join(", ")}.`);
      }
      const backupId = action === "loadother" ? args[2] : args[1];
      if (action === "loadother" && !args[1]) return errorReply(message, "Indica el ID del servidor de origen y el ID del backup.");
      return loadBackup(message, backupId);
    }

    if (action === "info") {
      const backupId = args[1];
      if (!backupId) return errorReply(message, "Debes indicar un ID de backup.");
      try {
        const backupInfo = await backup.fetch(backupId);
        const createdAt = new Date(backupInfo.data.createdTimestamp || Date.now()).toLocaleString("es-ES");
        return message.channel.send(new Discord.MessageEmbed()
          .setColor(config.colors.yes)
          .setTitle("Información del backup")
          .addField("ID", String(backupInfo.id), false)
          .addField("Servidor", String(backupInfo.data.guildID), false)
          .addField("Tamaño", `${backupInfo.size} KB`, false)
          .addField("Creado", createdAt, false));
      } catch {
        return errorReply(message, `No encontré el backup \`${backupId}\`.`);
      }
    }

    if (action === "list") {
      try {
        const guild = args[1] ? await client.guilds.fetch(args[1]) : message.guild;
        const backups = await backup.list(guild);
        const description = backups.length ? backups.map(id => `\`${id}\``).join("\n") : "Sin backups.";
        return message.channel.send(new Discord.MessageEmbed()
          .setColor(config.colors.yes)
          .setTitle(`Backups de ${guild.name}`)
          .setDescription(description.slice(0, 4000)));
      } catch {
        return errorReply(message, "No se pudo consultar la lista de backups.");
      }
    }

    return message.reply(usageEmbed());
  },
};

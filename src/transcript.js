const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");
const { Document, Packer, Paragraph, TextRun } = require("docx");
const { MessageEmbed } = require("./discord-compat");

async function collectMessages(channel, messageLimit) {
  const requested = Number(messageLimit);
  const total = Number.isFinite(requested) && requested > 0 ? requested : 100;
  const maxPages = Math.max(1, Math.ceil(total / 100));
  const messages = [];
  let page = await channel.messages.fetch({ limit: 100 });

  for (let pageNumber = 0; page && page.size && pageNumber < maxPages; pageNumber += 1) {
    messages.push(...page.values());
    if (page.size < 100 || pageNumber + 1 >= maxPages) break;
    page = await channel.messages.fetch({ limit: 100, before: page.lastKey() });
  }

  return messages.reverse();
}

function messageText(message) {
  if (message.attachments?.size > 0) return "Unable to transcript (Embed/Video/Audio/etc.)";
  return String(message.content || "").replace(/^```|```$/g, "");
}

async function createTranscript({ message, client, messageLimit }) {
  await message.reply(new MessageEmbed().setAuthor("Transcripting...", undefined)).catch(() => {});
  await message.react("📑").catch(() => {});

  const messages = await collectMessages(message.channel, messageLimit);
  const children = [
    new Paragraph({
      children: [
        new TextRun({ text: `Transcript for: #${message.channel.name}`, bold: true, size: 44, color: "3c5c63" }),
        new TextRun({ text: `\nChannel ID: ${message.channel.id}\nOldest message at the bottom`, size: 20, color: "000000" }),
      ],
    }),
  ];

  for (const item of messages) {
    const createdAt = item.createdAt || new Date();
    children.push(new Paragraph({
      children: [
        new TextRun({ text: `${item.author?.tag || "Unknown user"}  ❤️  ${createdAt.toDateString()}  ❤️  ${createdAt.toLocaleTimeString()}`, bold: true, size: 28, color: "3c5c63" }),
        new TextRun({ text: `\n${messageText(item)}`, size: 20, color: "000000" }),
        new TextRun({ text: "\n________________________________________________________________________________", size: 8, color: "a6a6a6" }),
      ],
    }));
  }

  const document = new Document({
    creator: client.user?.username || "TitanesMC Bot",
    title: "Transcript",
    description: `Transcript for #${message.channel.name} (${message.channel.id})`,
    sections: [{ children }],
  });
  const outputPath = path.join(os.tmpdir(), `titanesmc-transcript-${process.pid}-${crypto.randomUUID()}.docx`);
  await fs.writeFile(outputPath, await Packer.toBuffer(document));
  return outputPath;
}

module.exports = { createTranscript };

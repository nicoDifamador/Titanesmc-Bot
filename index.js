var colors = require('colors');
///////////////MODULES///////////////
/////////////////////////////////////
//LOADING CONFIG FOR QUICK
const config = require("./config");
require("./src/discord-compat");
////////////
const { Client, Collection, GatewayIntentBits, Partials } = require("discord.js");
const Discord = require('discord.js'); 
const fs = require("fs");
const { DisTube } = require("distube");
const { YouTubePlugin } = require("@distube/youtube");
const { SpotifyPlugin } = require("@distube/spotify");
const { SoundCloudPlugin } = require("@distube/soundcloud");
const Canvas = require('canvas');
Canvas.registerFont("Genta.ttf", { family: "Genta" }); //loading a font
//creating the client
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildPresences,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.DirectMessages,
        GatewayIntentBits.DirectMessageReactions,
    ],
    partials: [Partials.Message, Partials.Channel, Partials.Reaction],
});

client.commands = new Collection();
client.queue = new Map();
client.aliases = new Collection();
const cooldowns = new Collection();
//audiosetups
client.distube = new DisTube(client, {
    emitNewSongOnly: true,
    customFilters: config.customs || {},
    plugins: [
        new YouTubePlugin(config.cookie ? { cookies: config.cookie } : {}),
        new SpotifyPlugin({
            api: {
                clientId: process.env.SPOTIFY_CLIENT_ID,
                clientSecret: process.env.SPOTIFY_CLIENT_SECRET,
            },
        }),
        new SoundCloudPlugin({
            clientId: process.env.SOUNDCLOUD_CLIENT_ID,
            oauthToken: process.env.SOUNDCLOUD_OAUTH_TOKEN,
        }),
    ],
});
require("./src/music-adapter").installMusicAdapter(client);
client.setMaxListeners(0);
require('events').defaultMaxListeners = 0;
//Externalfiles setups
client.categories = fs.readdirSync("./commands/").filter(category => category !== "🔞 NSFW Commands");
["command"].forEach(handler => {
    require(`./handlers/${handler}`)(client);
});
const slash = require("./handlers/slashcommands");
    slash(client);
const setups = require("./handlers/setups");
    setups(client);


const ranking = require("./modules/ranking"); ranking(client);
const counter = require("./modules/counter"); counter(client);
const chatbot = require("./modules/chatbot"); chatbot(client);
const jointocreate = require("./modules/jointocreate");jointocreate(client);
const ticketsystem = require("./modules/simpleticketmodule"); ticketsystem(client); 
const welcomeleavesytem = require("./modules/welcomeleavesytem"); welcomeleavesytem(client); 
const membercount = require("./modules/membercount"); membercount(client); 
const reactionrole = require("./modules/reactionrole"); reactionrole(client); 
const apply = require("./modules/apply"); apply(client); 
const radiomodule = require("./modules/radiomodule");
if (config.radioGuildId && config.radioVoiceChannelId) {
    radiomodule(client, config.radioGuildId, config.radioVoiceChannelId);
} else {
    console.log("Radio module disabled: RADIO_GUILD_ID and RADIO_VOICE_CHANNEL_ID are not configured.");
}
const logger = require("./modules/logger"); logger.all(client);  

const functions = require("./functions")
//databases setups
const JsonStore = require("./src/storage/JsonStore");
const MariaDbStore = require("./src/storage/MariaDbStore");
const { installRuntimeHandlers, serializeError } = require("./src/runtime");
const economy = require("./src/economy");
const storeDefinitions = [
    ["settings", "./databases/settings", "settings"],
    ["setups", "./databases/setups", "setups"],
    ["infos", "./databases/infos", "infos"],
    ["custom", "./databases/playlist", "custom"],
    ["custom2", "./databases/playlist2", "custom2"],
    ["points", "./databases/ranking", "points"],
    ["reactionrole", "./databases/reactionrole", "reactionrole"],
    ["apply", "./databases/apply", "apply"],
    ["economy", "./databases/economy", "economy"],
];

let databasePool;
if (config.storageBackend.toLowerCase() === "mariadb") {
    const mariadb = require("mariadb");
    databasePool = mariadb.createPool(config.database);
    client.storageReady = Promise.all(storeDefinitions.map(async ([property, , name]) => {
        client[property] = new MariaDbStore({ name, pool: databasePool });
        await client[property].ready;
    }));
    client.storageReady.catch(error => console.error("MariaDB storage initialization failed:", error.message));
} else {
    for (const [property, dataDir, name] of storeDefinitions) {
        client[property] = new JsonStore({ name, dataDir });
    }
    client.storageReady = Promise.resolve();
}
client.storagePool = databasePool;
economy.configureStore(client.economy);
installRuntimeHandlers({
    client,
    getPool: () => databasePool,
    getStores: () => storeDefinitions.map(([property]) => client[property]),
});

async function closeDatabasePool() {
    if (!databasePool) return;
    try {
        await databasePool.end();
    } catch (error) {
        console.error("Database pool shutdown failed:", serializeError(error));
    }
}

async function failStartup(error) {
    if (error) console.error("Startup failed:", serializeError(error));
    try {
        await client.storageReady;
    } catch (storageError) {
        console.error("MariaDB storage initialization failed:", serializeError(storageError));
    }
    await closeDatabasePool();
    process.exitCode = 1;
}
//registering a command setup

client.on("message", async message => {
    if(message.author.bot) return;
    if(!message.guild) return;
    //GET THE PREFIX
    let prefix = client.settings.get(message.guild.id, `prefix`);
    if (!prefix) prefix = config.prefix;           //if not prefix set it to standard prefix in the config file

    if (!message.content.startsWith(prefix) && message.content.includes(client.user.id))
        message.reply(new Discord.MessageEmbed().setColor(config.colors.yes).setAuthor(`${message.author.username}, My prefix is ${prefix}, to get started; type ${prefix}help`, message.author.displayAvatarURL({ dynamic: true }), config.links.invite || undefined));
    if(!message.content.startsWith(prefix)) return;
    
    //CHECK IF IN A BOT CHANNEL OR NOT
    const configuredBotChannels = client.settings.get(message.guild.id, "botchannel") || [];
    if(configuredBotChannels.length > 0){
        if (!configuredBotChannels.includes(message.channel.id) && !message.member.hasPermission("MANAGE_GUILD")) {
            let leftb = "";
            for(let i = 0; i < configuredBotChannels.length; i++){
                leftb  +="<#" + configuredBotChannels[i] + "> / "
            }       
            return functions.embedbuilder(client,5000, message, config.colors.no, `Not in the Bot Chat!`, `There is a Bot chat setup in this GUILD! try using the Bot Commands here: 
            > ${leftb}`)
        }
    }

    const args = message.content.slice(prefix.length).trim().split(/ +/g);
    const cmd = args.shift().toLowerCase();

    if (cmd.length === 0) return;
    let command = client.commands.get(cmd);
    if (!command) command = client.commands.get(client.aliases.get(cmd));
    if (command) 
        {
            if (!cooldowns.has(command.name)) {
                cooldowns.set(command.name, new Collection());
            }
            
            const now = Date.now();
            const timestamps = cooldowns.get(command.name);
            const cooldownAmount = (command.cooldown || 2) * 1000;
          
            if (timestamps.has(message.author.id)) {
              const expirationTime = timestamps.get(message.author.id) + cooldownAmount;
          
              if (now < expirationTime) {
                const timeLeft = (expirationTime - now) / 1000;
                return message.reply(
                  `Please wait ${timeLeft.toFixed(1)} more second(s) before reusing the \`${command.name}\` command.`
                );
              }
            }
          
            timestamps.set(message.author.id, now);
            setTimeout(() => timestamps.delete(message.author.id), cooldownAmount);

            client.infos.inc("global", "cmds", 1);
            Promise.resolve(command.run(client, message, args, prefix)).catch(error => {
                console.error("Command execution failed:", serializeError(error));
                functions.embedbuilder(client, 5000, message, "RED", "ERROR: ", "```" + String(error).substr(0, 100) + "```" + "\n\n**El error fue registrado para revisión.**");
            });
        }
    else
        return message.reply(`Unkown command, try: ${prefix}help`)
});

if (!config.token) {
    console.error("DISCORD_TOKEN is required. Copy .env.example to .env and configure it before starting the bot.");
    void failStartup();
} else {
    client.storageReady.then(() => client.login(config.token)).catch(error => {
        void failStartup(error);
    });
}

//BOT CODED BY: Tomato#6966
//DO NOT SHARE WITHOUT ALLOW!
























//BOT CODED BY: Tomato#6966
//DO NOT SHARE WITHOUT ALLOW!

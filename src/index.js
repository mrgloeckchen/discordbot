require('dotenv').config();
const fs = require('fs');
const path = require('path');
const {
  Client,
  Collection,
  GatewayIntentBits,
  Partials,
  Events,
  EmbedBuilder
} = require('discord.js');
const store = require('./storage');
const { escapeRegex } = require('./utils');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates
  ],
  partials: [Partials.Channel, Partials.Message, Partials.User]
});

client.commands = new Collection();

const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter((file) => file.endsWith('.js'));

for (const file of commandFiles) {
  const filePath = path.join(commandsPath, file);
  const command = require(filePath);
  if ('data' in command && 'execute' in command) {
    client.commands.set(command.data.name, command);
  } else {
    console.warn(`[WARN] Befehl ${file} konnte nicht geladen werden.`);
  }
}

const voiceSessions = new Map();

client.once(Events.ClientReady, (c) => {
  console.log(`✅ Eingeloggt als ${c.user.tag}`);
});

client.on(Events.GuildMemberAdd, (member) => {
  const channelId = store.getSetting('welcomeChannelId');
  if (!channelId) return;

  const channel = member.guild.channels.cache.get(channelId);
  if (!channel || !channel.isTextBased()) return;

  const template = store.getSetting('welcomeMessage') || 'Willkommen {user}!';
  const description = template
    .replace('{user}', member.user.toString())
    .replace('{server}', member.guild.name);

  const embed = new EmbedBuilder()
    .setTitle('👋 Willkommen auf dem Server!')
    .setDescription(description)
    .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
    .setColor(0x2ecc71)
    .setFooter({ text: `Mitglied Nr. ${member.guild.memberCount}` })
    .setTimestamp();

  channel.send({ embeds: [embed] }).catch(() => {});
});

client.on(Events.MessageCreate, async (message) => {
  if (!message.guild || message.author.bot) return;

  const countingChannelId = store.getSetting('countingChannelId');
  if (countingChannelId && message.channelId === countingChannelId) {
    const content = message.content.trim();
    const number = Number(content);
    const state = store.getCountingState();
    const nextExpected = state.lastNumber + 1;

    if (!Number.isInteger(number) || number !== nextExpected || state.lastUserId === message.author.id) {
      store.resetCountingState();
      message.react('❌').catch(() => {});
      message.reply(`Falsch! Das Spiel startet wieder bei **1**. <@${message.author.id}> hat leider falsch gezählt.`)
        .then((reply) => setTimeout(() => reply.delete().catch(() => {}), 15000))
        .catch(() => {});
    } else {
      store.updateCountingState({ lastNumber: number, lastUserId: message.author.id });
      message.react('✅').catch(() => {});
    }
  }

  const trackedWord = store.getSetting('trackedWord');
  if (trackedWord) {
    const regex = new RegExp(`\\b${escapeRegex(trackedWord)}\\b`, 'gi');
    const matches = message.content.match(regex);
    if (matches) {
      store.incrementWordCount(message.author.id, matches.length);
    }
  }

  store.addMessageActivity(message.author.id, 10);
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  const command = client.commands.get(interaction.commandName);

  if (!command) {
    await interaction.reply({ content: '❌ Dieser Befehl ist nicht verfügbar.', ephemeral: true });
    return;
  }

  try {
    await command.execute(interaction);
  } catch (error) {
    console.error(`Fehler bei /${interaction.commandName}:`, error);
    if (interaction.deferred || interaction.replied) {
      await interaction.followUp({ content: '❌ Unerwarteter Fehler beim Ausführen des Befehls.', ephemeral: true });
    } else {
      await interaction.reply({ content: '❌ Unerwarteter Fehler beim Ausführen des Befehls.', ephemeral: true });
    }
  }
});

client.on(Events.VoiceStateUpdate, (oldState, newState) => {
  const member = newState.member || oldState.member;
  if (!member || member.user.bot) return;

  const userId = member.id;
  const now = Date.now();

  if (!oldState.channelId && newState.channelId) {
    voiceSessions.set(userId, now);
  } else if (oldState.channelId && !newState.channelId) {
    const started = voiceSessions.get(userId);
    if (started) {
      const duration = Math.floor((now - started) / 1000);
      if (duration > 0) {
        store.addVoiceTime(userId, duration);
      }
      voiceSessions.delete(userId);
    }
  } else if (oldState.channelId && newState.channelId && oldState.channelId !== newState.channelId) {
    const started = voiceSessions.get(userId);
    if (started) {
      const duration = Math.floor((now - started) / 1000);
      if (duration > 0) {
        store.addVoiceTime(userId, duration);
      }
    }
    voiceSessions.set(userId, now);
  }
});

process.on('SIGINT', () => {
  console.log('Bot wird beendet...');
  client.destroy();
  process.exit(0);
});

const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error('Bitte setze DISCORD_TOKEN in der .env Datei.');
  process.exit(1);
}

client.login(token);

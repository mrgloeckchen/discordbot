const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const ytdl = require('ytdl-core');
const musicManager = require('../music');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('music')
    .setDescription('Steuert die Musikwiedergabe.')
    .addSubcommand((sub) =>
      sub
        .setName('play')
        .setDescription('Spielt einen Song oder fügt ihn zur Warteschlange hinzu.')
        .addStringOption((option) =>
          option
            .setName('url')
            .setDescription('YouTube-Link des Songs')
            .setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('skip')
        .setDescription('Überspringt den aktuellen Song.')
    )
    .addSubcommand((sub) =>
      sub
        .setName('stop')
        .setDescription('Stoppt die Wiedergabe und leert die Warteschlange.')
    )
    .addSubcommand((sub) =>
      sub
        .setName('queue')
        .setDescription('Zeigt die aktuelle Warteschlange an.')
    ),
  async execute(interaction) {
    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'play') {
      const url = interaction.options.getString('url', true);
      if (!ytdl.validateURL(url)) {
        await interaction.reply({ content: '❌ Bitte gib einen gültigen YouTube-Link an.', ephemeral: true });
        return;
      }

      await interaction.deferReply();

      try {
        const { song, position } = await musicManager.enqueue(interaction, url);
        if (position === 1) {
          await interaction.editReply(`🎶 Spiele jetzt: **${song.title}**`);
        } else {
          await interaction.editReply(`📥 **${song.title}** wurde zur Warteschlange (Platz ${position}) hinzugefügt.`);
        }
      } catch (error) {
        console.error('Musikfehler:', error);
        await interaction.editReply('❌ Konnte den Song nicht abspielen. Prüfe, ob ich dem Sprachkanal beitreten darf.');
      }
      return;
    }

    if (subcommand === 'skip') {
      try {
        musicManager.skip(interaction.guildId);
        await interaction.reply('⏭️ Song übersprungen.');
      } catch (error) {
        await interaction.reply({ content: `❌ ${error.message}`, ephemeral: true });
      }
      return;
    }

    if (subcommand === 'stop') {
      try {
        musicManager.stop(interaction.guildId);
        await interaction.reply('⏹️ Wiedergabe gestoppt und Warteschlange geleert.');
      } catch (error) {
        await interaction.reply({ content: `❌ ${error.message}`, ephemeral: true });
      }
      return;
    }

    if (subcommand === 'queue') {
      const queue = musicManager.getQueue(interaction.guildId);
      if (!queue || (!queue.current && queue.upcoming.length === 0)) {
        await interaction.reply({ content: '🎵 Es läuft gerade keine Musik.', ephemeral: true });
        return;
      }

      const embed = new EmbedBuilder()
        .setTitle('🎼 Aktuelle Warteschlange')
        .setColor(0x1abc9c);

      if (queue.current) {
        embed.addFields({ name: 'Aktuell', value: `**${queue.current.title}**` });
      }

      if (queue.upcoming.length) {
        embed.addFields({
          name: 'Als nächstes',
          value: queue.upcoming.map((song, index) => `${index + 1}. ${song.title}`).join('\n')
        });
      }

      await interaction.reply({ embeds: [embed] });
    }
  }
};

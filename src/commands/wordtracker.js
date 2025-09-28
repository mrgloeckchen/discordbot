const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const store = require('../storage');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('wordtracker')
    .setDescription('Zählt ein bestimmtes Wort pro Nutzer.')
    .addSubcommand((sub) =>
      sub
        .setName('set')
        .setDescription('Legt das zu trackende Wort fest.')
        .addStringOption((option) =>
          option
            .setName('wort')
            .setDescription('Das Wort, das gezählt werden soll.')
            .setMinLength(2)
            .setMaxLength(32)
            .setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('leaderboard')
        .setDescription('Zeigt die Rangliste für das verfolgte Wort an.')
    )
    .addSubcommand((sub) =>
      sub
        .setName('stats')
        .setDescription('Zeigt deinen persönlichen Fortschritt.')
        .addUserOption((option) =>
          option
            .setName('mitglied')
            .setDescription('Optional: Zeige die Statistik eines anderen Mitglieds.')
            .setRequired(false)
        )
    ),
  async execute(interaction) {
    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'set') {
      if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageGuild)) {
        await interaction.reply({ content: '❌ Dir fehlen die Rechte (Manage Server).', ephemeral: true });
        return;
      }

      const word = interaction.options.getString('wort', true);
      store.setSetting('trackedWord', word);
      store.resetWordCounts();
      await interaction.reply({ content: `📝 Ich zähle ab jetzt das Wort **${word}**.`, ephemeral: true });
      return;
    }

    const trackedWord = store.getSetting('trackedWord');
    if (!trackedWord) {
      await interaction.reply({ content: '❌ Aktuell ist kein Wort eingetragen. Nutze `/wordtracker set`.', ephemeral: true });
      return;
    }

    if (subcommand === 'leaderboard') {
      const counts = Object.entries(store.getWordCounts());
      if (!counts.length) {
        await interaction.reply({ content: 'Noch keine Einträge vorhanden.', ephemeral: true });
        return;
      }

      const sorted = counts.sort(([, a], [, b]) => b - a).slice(0, 10);
      const description = sorted
        .map(([userId, amount], index) => `${index + 1}. <@${userId}> — **${amount}x**`)
        .join('\n');

      const embed = new EmbedBuilder()
        .setTitle(`📊 Rangliste für "${trackedWord}"`)
        .setDescription(description)
        .setColor(0x9b59b6);

      await interaction.reply({ embeds: [embed] });
      return;
    }

    if (subcommand === 'stats') {
      const target = interaction.options.getUser('mitglied') || interaction.user;
      const counts = store.getWordCounts();
      const amount = counts[target.id] || 0;
      await interaction.reply({ content: `${target} hat das Wort **${trackedWord}** insgesamt **${amount}x** geschrieben.`, ephemeral: true });
    }
  }
};

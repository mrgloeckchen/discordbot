const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const store = require('../storage');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('level')
    .setDescription('Zeigt die Aktivitäts-Rangliste.')
    .addSubcommand((sub) =>
      sub
        .setName('leaderboard')
        .setDescription('Zeigt die Top-Schreiber basierend auf XP.')
    )
    .addSubcommand((sub) =>
      sub
        .setName('stats')
        .setDescription('Zeigt deinen aktuellen Fortschritt.')
    ),
  async execute(interaction) {
    const subcommand = interaction.options.getSubcommand();
    const stats = store.getMessageStats();

    if (subcommand === 'leaderboard') {
      const sorted = Object.entries(stats)
        .sort(([, a], [, b]) => b.xp - a.xp)
        .slice(0, 10);

      if (!sorted.length) {
        await interaction.reply({ content: 'Noch keine Aktivität aufgezeichnet.', ephemeral: true });
        return;
      }

      const description = sorted
        .map(([userId, value], index) => `${index + 1}. <@${userId}> — ${value.xp} XP (${value.messages} Nachrichten)`)
        .join('\n');

      const embed = new EmbedBuilder()
        .setTitle('🏆 Nachrichten-Rangliste')
        .setDescription(description)
        .setColor(0x3498db);

      await interaction.reply({ embeds: [embed] });
      return;
    }

    if (subcommand === 'stats') {
      const userStats = stats[interaction.user.id] || { xp: 0, messages: 0 };
      await interaction.reply({
        content: `${interaction.user}, du hast aktuell **${userStats.xp} XP** aus **${userStats.messages} Nachrichten** gesammelt.`,
        ephemeral: true
      });
    }
  }
};

const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const store = require('../storage');
const { formatDuration } = require('../utils');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('voice')
    .setDescription('Zeigt Sprachchat-Aktivität an.')
    .addSubcommand((sub) =>
      sub
        .setName('leaderboard')
        .setDescription('Zeigt die Top-Mitglieder nach Sprachzeit.')
    ),
  async execute(interaction) {
    const times = store.getVoiceTimes();
    const sorted = Object.entries(times)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10);

    if (!sorted.length) {
      await interaction.reply({ content: 'Noch keine Sprachzeiten aufgezeichnet.', ephemeral: true });
      return;
    }

    const description = sorted
      .map(([userId, seconds], index) => `${index + 1}. <@${userId}> — ${formatDuration(seconds)}`)
      .join('\n');

    const embed = new EmbedBuilder()
      .setTitle('🎙️ Sprachchat-Rangliste')
      .setDescription(description)
      .setColor(0xe67e22);

    await interaction.reply({ embeds: [embed] });
  }
};

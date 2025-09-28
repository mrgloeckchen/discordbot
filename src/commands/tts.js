const { SlashCommandBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('tts')
    .setDescription('Sendet eine Text-zu-Sprache Nachricht in den aktuellen Kanal.')
    .addStringOption((option) =>
      option
        .setName('text')
        .setDescription('Der Text, der vorgelesen werden soll.')
        .setMaxLength(200)
        .setRequired(true)
    ),
  async execute(interaction) {
    if (!interaction.channel || !interaction.channel.isTextBased()) {
      await interaction.reply({ content: '❌ Dieser Befehl kann hier nicht verwendet werden.', ephemeral: true });
      return;
    }

    const text = interaction.options.getString('text', true);

    await interaction.deferReply({ ephemeral: true });
    await interaction.channel.send({ content: text, tts: true });
    await interaction.editReply('✅ TTS Nachricht wurde gesendet.');
  }
};

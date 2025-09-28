const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, ChannelType } = require('discord.js');
const store = require('../storage');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('counting')
    .setDescription('Konfiguriert das Zählspiel.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((sub) =>
      sub
        .setName('setchannel')
        .setDescription('Lege den Kanal für das Zählspiel fest.')
        .addChannelOption((option) =>
          option
            .setName('kanal')
            .setDescription('Textkanal zum Zählen')
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('status')
        .setDescription('Zeigt den aktuellen Zählerstand an.')
    ),
  async execute(interaction) {
    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'setchannel') {
      const channel = interaction.options.getChannel('kanal', true);
      store.setSetting('countingChannelId', channel.id);
      store.resetCountingState();
      await interaction.reply({
        content: `🔢 Zählspiel wurde in ${channel} gestartet. Beginnt bei **1**!`,
        ephemeral: true
      });
      return;
    }

    if (subcommand === 'status') {
      const state = store.getCountingState();
      const channelId = store.getSetting('countingChannelId');
      const embed = new EmbedBuilder()
        .setTitle('Zählspiel Status')
        .addFields(
          { name: 'Aktueller Kanal', value: channelId ? `<#${channelId}>` : 'Nicht gesetzt', inline: true },
          { name: 'Letzte Zahl', value: `${state.lastNumber}`, inline: true },
          { name: 'Letzter Spieler', value: state.lastUserId ? `<@${state.lastUserId}>` : 'Noch niemand', inline: true }
        )
        .setColor(0xf1c40f);

      await interaction.reply({ embeds: [embed], ephemeral: true });
    }
  }
};

const { SlashCommandBuilder, PermissionFlagsBits, ChannelType, EmbedBuilder } = require('discord.js');
const store = require('../storage');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('welcome')
    .setDescription('Verwalte die Willkommensnachricht des Servers.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((sub) =>
      sub
        .setName('setchannel')
        .setDescription('Setzt den Kanal für die Willkommensnachrichten.')
        .addChannelOption((option) =>
          option
            .setName('kanal')
            .setDescription('Textkanal für Willkommensnachrichten')
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('setmessage')
        .setDescription('Setzt die Nachricht, die neue Mitglieder erhalten.')
        .addStringOption((option) =>
          option
            .setName('text')
            .setDescription('Verwende {user} und {server} als Platzhalter.')
            .setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('preview')
        .setDescription('Zeigt eine Vorschau der aktuellen Willkommensnachricht an.')
    ),
  async execute(interaction) {
    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'setchannel') {
      const channel = interaction.options.getChannel('kanal', true);
      store.setSetting('welcomeChannelId', channel.id);
      await interaction.reply({
        content: `✅ Willkommenskanal auf ${channel} gesetzt.`,
        ephemeral: true
      });
      return;
    }

    if (subcommand === 'setmessage') {
      const message = interaction.options.getString('text', true);
      store.setSetting('welcomeMessage', message);
      await interaction.reply({
        content: '✅ Willkommenstext aktualisiert.',
        ephemeral: true
      });
      return;
    }

    if (subcommand === 'preview') {
      const welcomeMessage = store.getSetting('welcomeMessage');
      const channelId = store.getSetting('welcomeChannelId');
      const description = welcomeMessage
        .replace('{user}', interaction.user.toString())
        .replace('{server}', interaction.guild.name);

      const embed = new EmbedBuilder()
        .setTitle('👋 Willkommen!')
        .setDescription(description)
        .setColor(0x2ecc71)
        .setThumbnail(interaction.guild.iconURL({ size: 256 }))
        .setFooter({ text: `Nachricht würde in ${channelId ? `<#${channelId}>` : 'kein Kanal gesetzt' } gesendet werden.` });

      await interaction.reply({ embeds: [embed], ephemeral: true });
    }
  }
};

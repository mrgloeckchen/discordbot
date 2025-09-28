const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('moderation')
    .setDescription('Moderationswerkzeuge (Kick, Ban, Timeout).')
    .setDefaultMemberPermissions(
      PermissionFlagsBits.KickMembers | PermissionFlagsBits.BanMembers | PermissionFlagsBits.ModerateMembers
    )
    .addSubcommand((sub) =>
      sub
        .setName('kick')
        .setDescription('Entfernt ein Mitglied vom Server.')
        .addUserOption((option) =>
          option
            .setName('mitglied')
            .setDescription('Mitglied, das entfernt werden soll.')
            .setRequired(true)
        )
        .addStringOption((option) =>
          option
            .setName('grund')
            .setDescription('Grund für den Kick.')
            .setRequired(false)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('ban')
        .setDescription('Bannt ein Mitglied vom Server.')
        .addUserOption((option) =>
          option
            .setName('mitglied')
            .setDescription('Mitglied, das gebannt werden soll.')
            .setRequired(true)
        )
        .addStringOption((option) =>
          option
            .setName('grund')
            .setDescription('Grund für den Ban.')
            .setRequired(false)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('timeout')
        .setDescription('Verpasst einem Mitglied eine Auszeit.')
        .addUserOption((option) =>
          option
            .setName('mitglied')
            .setDescription('Mitglied, das stummgeschaltet werden soll.')
            .setRequired(true)
        )
        .addIntegerOption((option) =>
          option
            .setName('dauer')
            .setDescription('Dauer in Minuten (1-40320).')
            .setMinValue(1)
            .setMaxValue(40320)
            .setRequired(true)
        )
        .addStringOption((option) =>
          option
            .setName('grund')
            .setDescription('Grund für die Auszeit.')
            .setRequired(false)
        )
    ),
  async execute(interaction) {
    const subcommand = interaction.options.getSubcommand();
    const target = interaction.options.getMember('mitglied');
    const reason = interaction.options.getString('grund') || 'Kein Grund angegeben.';

    if (!target) {
      await interaction.reply({ content: '❌ Mitglied wurde nicht gefunden.', ephemeral: true });
      return;
    }

    try {
      if (subcommand === 'kick') {
        if (!target.kickable) {
          await interaction.reply({ content: '❌ Dieses Mitglied kann nicht gekickt werden.', ephemeral: true });
          return;
        }
        await target.kick(reason);
        await interaction.reply({ content: `✅ ${target.user.tag} wurde gekickt.`, ephemeral: true });
      } else if (subcommand === 'ban') {
        if (!target.bannable) {
          await interaction.reply({ content: '❌ Dieses Mitglied kann nicht gebannt werden.', ephemeral: true });
          return;
        }
        await target.ban({ reason });
        await interaction.reply({ content: `✅ ${target.user.tag} wurde gebannt.`, ephemeral: true });
      } else if (subcommand === 'timeout') {
        const minutes = interaction.options.getInteger('dauer', true);
        const milliseconds = minutes * 60 * 1000;
        if (!target.moderatable) {
          await interaction.reply({ content: '❌ Dieses Mitglied kann nicht in den Timeout geschickt werden.', ephemeral: true });
          return;
        }
        await target.timeout(milliseconds, reason);
        await interaction.reply({ content: `✅ ${target.user.tag} wurde für ${minutes} Minuten in den Timeout geschickt.`, ephemeral: true });
      }

      const embed = new EmbedBuilder()
        .setTitle('Moderationsaktion')
        .setColor(0xe74c3c)
        .addFields(
          { name: 'Moderator', value: interaction.user.tag, inline: true },
          { name: 'Ziel', value: target.user.tag, inline: true },
          { name: 'Aktion', value: subcommand, inline: true },
          { name: 'Grund', value: reason, inline: false }
        )
        .setTimestamp();

      const logChannelId = interaction.client?.logChannelId;
      if (logChannelId) {
        const channel = interaction.guild.channels.cache.get(logChannelId);
        if (channel) {
          channel.send({ embeds: [embed] }).catch(() => {});
        }
      }
    } catch (error) {
      console.error('Moderationsfehler:', error);
      await interaction.reply({ content: '❌ Aktion fehlgeschlagen. Prüfe meine Berechtigungen.', ephemeral: true });
    }
  }
};

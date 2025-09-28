const { SlashCommandBuilder, PermissionFlagsBits, AttachmentBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('backup')
    .setDescription('Erstellt ein JSON-Backup von Rollen und Kanälen.')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const guild = interaction.guild;
    const backupData = {
      generatedAt: new Date().toISOString(),
      guild: {
        id: guild.id,
        name: guild.name,
        description: guild.description,
        memberCount: guild.memberCount,
        icon: guild.iconURL({ size: 512 })
      },
      roles: guild.roles.cache
        .sort((a, b) => b.position - a.position)
        .map((role) => ({
          id: role.id,
          name: role.name,
          color: role.hexColor,
          permissions: role.permissions.bitfield.toString(),
          hoist: role.hoist,
          mentionable: role.mentionable
        })),
      channels: guild.channels.cache
        .sort((a, b) => a.rawPosition - b.rawPosition)
        .map((channel) => ({
          id: channel.id,
          name: channel.name,
          type: channel.type,
          parentId: channel.parentId,
          position: channel.rawPosition
        }))
    };

    const backupsDir = path.join(__dirname, '..', '..', 'backups');
    if (!fs.existsSync(backupsDir)) {
      fs.mkdirSync(backupsDir, { recursive: true });
    }

    const filePath = path.join(backupsDir, `${guild.id}-${Date.now()}.json`);
    fs.writeFileSync(filePath, JSON.stringify(backupData, null, 2), 'utf8');

    const attachment = new AttachmentBuilder(filePath);

    await interaction.editReply({
      content: '📦 Backup erstellt. Die Datei findest du im Anhang.',
      files: [attachment]
    });
  }
};

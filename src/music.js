const {
  joinVoiceChannel,
  createAudioPlayer,
  NoSubscriberBehavior,
  createAudioResource,
  AudioPlayerStatus,
  VoiceConnectionStatus,
  entersState
} = require('@discordjs/voice');
const ytdl = require('ytdl-core');

class MusicManager {
  constructor() {
    this.queues = new Map();
  }

  async enqueue(interaction, url) {
    const guildId = interaction.guildId;
    const member = interaction.member;
    const voiceChannel = member?.voice?.channel;

    if (!voiceChannel) {
      throw new Error('Du musst in einem Sprachkanal sein, um Musik abzuspielen.');
    }

    let queue = this.queues.get(guildId);

    if (!queue) {
      const connection = joinVoiceChannel({
        channelId: voiceChannel.id,
        guildId,
        adapterCreator: interaction.guild.voiceAdapterCreator,
        selfDeaf: false
      });

      const player = createAudioPlayer({
        behaviors: { noSubscriber: NoSubscriberBehavior.Pause }
      });

      connection.subscribe(player);

      queue = {
        voiceChannelId: voiceChannel.id,
        textChannel: interaction.channel,
        connection,
        player,
        songs: [],
        current: null
      };

      this.queues.set(guildId, queue);

      player.on('error', (error) => {
        console.error('Musikplayer-Fehler:', error);
        this.playNext(guildId);
      });

      player.on(AudioPlayerStatus.Idle, () => {
        this.playNext(guildId);
      });

      connection.on(VoiceConnectionStatus.Disconnected, async () => {
        try {
          await Promise.race([
            entersState(connection, VoiceConnectionStatus.Signalling, 5_000),
            entersState(connection, VoiceConnectionStatus.Connecting, 5_000)
          ]);
        } catch {
          this.destroy(guildId);
        }
      });
    } else if (queue.voiceChannelId !== voiceChannel.id) {
      throw new Error('Der Player läuft bereits in einem anderen Sprachkanal.');
    }

    const info = await ytdl.getInfo(url);
    const song = {
      title: info.videoDetails.title,
      url,
      requestedBy: interaction.user.tag
    };

    queue.songs.push(song);

    if (!queue.current) {
      this.playNext(guildId);
      return { song, position: 1 };
    }

    return { song, position: queue.songs.length };
  }

  playNext(guildId) {
    const queue = this.queues.get(guildId);
    if (!queue) return;

    const nextSong = queue.songs.shift();

    if (!nextSong) {
      queue.current = null;
      queue.textChannel.send('✅ Playlist beendet.').catch(() => {});
      return;
    }

    queue.current = nextSong;
    try {
      const stream = ytdl(nextSong.url, {
        filter: 'audioonly',
        highWaterMark: 1 << 25,
        quality: 'highestaudio'
      });
      const resource = createAudioResource(stream);
      queue.player.play(resource);
      queue.textChannel.send(`🎶 Jetzt läuft: **${nextSong.title}** (gewünscht von ${nextSong.requestedBy})`).catch(() => {});
    } catch (error) {
      console.error('Konnte Song nicht abspielen:', error);
      queue.textChannel.send(`❌ Fehler beim Abspielen von **${nextSong.title}**`).catch(() => {});
      this.playNext(guildId);
    }
  }

  skip(guildId) {
    const queue = this.queues.get(guildId);
    if (!queue || !queue.current) {
      throw new Error('Es wird gerade nichts abgespielt.');
    }
    queue.player.stop(true);
  }

  stop(guildId) {
    const queue = this.queues.get(guildId);
    if (!queue) {
      throw new Error('Es gibt keine aktive Wiedergabe.');
    }

    queue.songs = [];
    queue.player.stop(true);
    queue.connection.destroy();
    this.queues.delete(guildId);
  }

  getQueue(guildId) {
    const queue = this.queues.get(guildId);
    if (!queue) {
      return null;
    }

    return {
      current: queue.current,
      upcoming: [...queue.songs]
    };
  }

  destroy(guildId) {
    const queue = this.queues.get(guildId);
    if (!queue) return;

    try {
      queue.player.stop();
      queue.connection.destroy();
    } catch (error) {
      console.error('Fehler beim Beenden der Verbindung:', error);
    }

    this.queues.delete(guildId);
  }
}

module.exports = new MusicManager();

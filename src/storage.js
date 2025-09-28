const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const defaultData = {
  settings: {
    welcomeChannelId: null,
    welcomeMessage: 'Willkommen {user} auf {server}! Viel Spaß auf unserem Server!',
    countingChannelId: null,
    trackedWord: null
  },
  counting: {
    lastNumber: 0,
    lastUserId: null
  },
  wordCounts: {},
  messageStats: {},
  voiceTimes: {}
};

class Storage {
  constructor(filename = 'bot-data.json') {
    this.filePath = path.join(dataDir, filename);
    this.data = this.load();
  }

  load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        if (raw.trim().length > 0) {
          return {
            ...defaultData,
            ...JSON.parse(raw)
          };
        }
      }
    } catch (error) {
      console.error('Konnte Datendatei nicht lesen, verwende Standardwerte:', error);
    }
    this.save(defaultData);
    return { ...defaultData };
  }

  save(data = this.data) {
    this.data = data;
    fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), 'utf8');
  }

  getSetting(key) {
    return this.data.settings[key];
  }

  setSetting(key, value) {
    this.data.settings[key] = value;
    this.save();
  }

  getCountingState() {
    return { ...this.data.counting };
  }

  updateCountingState(partial) {
    this.data.counting = { ...this.data.counting, ...partial };
    this.save();
  }

  resetCountingState() {
    this.data.counting = { ...defaultData.counting };
    this.save();
  }

  incrementWordCount(userId, amount) {
    if (!this.data.wordCounts[userId]) {
      this.data.wordCounts[userId] = 0;
    }
    this.data.wordCounts[userId] += amount;
    this.save();
  }

  resetWordCounts() {
    this.data.wordCounts = {};
    this.save();
  }

  getWordCounts() {
    return { ...this.data.wordCounts };
  }

  addMessageActivity(userId, amount = 1) {
    if (!this.data.messageStats[userId]) {
      this.data.messageStats[userId] = { messages: 0, xp: 0 };
    }
    this.data.messageStats[userId].messages += 1;
    this.data.messageStats[userId].xp += amount;
    this.save();
  }

  getMessageStats() {
    return { ...this.data.messageStats };
  }

  addVoiceTime(userId, seconds) {
    if (!this.data.voiceTimes[userId]) {
      this.data.voiceTimes[userId] = 0;
    }
    this.data.voiceTimes[userId] += seconds;
    this.save();
  }

  getVoiceTimes() {
    return { ...this.data.voiceTimes };
  }
}

module.exports = new Storage();

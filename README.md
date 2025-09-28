# Discord Bot (Slash Commands Only)

Dieser Bot wurde für Linux-Server entwickelt und bietet Moderation, Musik, Begrüßungen, Zählspiele und Aktivitäts-Tracking. Er arbeitet ausschließlich mit Slash-Commands.

## Funktionen

- ✅ **Willkommens-Nachrichten** mit konfigurierbarem Embed.
- 🛡️ **Moderation:** Kick, Ban und Timeout via Slash-Befehl.
- 🔊 **Text-to-Speech:** Sendet TTS-Nachrichten in Textkanälen.
- 💾 **Server-Backup:** Exportiert Rollen- und Kanalstruktur als JSON-Datei.
- 🎵 **Musikplayer:** Spielt YouTube-Links ab, verwaltet Warteschlange (Play/Skip/Stop/Queue).
- 🔢 **Zählspiel:** Überwacht einen Kanal, bestätigt korrekte Zahlen und setzt bei Fehlern zurück.
- 📝 **Word-Tracker:** Zählt, wie oft ein bestimmtes Wort pro Mitglied geschrieben wurde.
- 🧮 **Level-System:** Vergibt XP für Nachrichten und erstellt Ranglisten.
- 🎙️ **Voice-Tracker:** Misst Aufenthaltsdauer in Sprachkanälen und erstellt Rangliste.

## Voraussetzungen

- Node.js 18 oder höher.
- Ein Discord-Bot mit aktivierten Gateway Intents:
  - `SERVER MEMBERS INTENT`
  - `MESSAGE CONTENT INTENT`
  - `PRESENCE INTENT` ist optional, wird aber nicht benötigt.
- Auf dem Host installierte Abhängigkeiten nach `npm install`.
- Für Musikwiedergabe muss `ffmpeg` installiert sein (`apt install ffmpeg`).

## Installation

```bash
# Repository klonen
git clone <dein-repo-url> discordbot
cd discordbot

# Umgebungsvariablen vorbereiten
cp .env.example .env
# Trage DISCORD_TOKEN, CLIENT_ID und optional GUILD_ID ein.

# Abhängigkeiten installieren
npm install

# Slash-Commands bei Discord registrieren
npm run register

# Bot starten
npm start
```

> 💡 Wenn `GUILD_ID` gesetzt ist, werden die Commands nur auf diesem Server aktualisiert (schneller zum Testen). Ohne `GUILD_ID` werden die Befehle global registriert (kann bis zu 1 Stunde dauern).

## Wichtige Slash-Befehle

| Befehl | Beschreibung |
| ------ | ------------ |
| `/welcome setchannel` | Legt den Kanal für Begrüßungen fest. |
| `/welcome setmessage` | Ändert den Begrüßungstext (`{user}` und `{server}` als Platzhalter). |
| `/moderation kick/ban/timeout` | Moderationsbefehle (nur für Moderatoren). |
| `/tts` | Sendet eine TTS-Nachricht in den aktuellen Textkanal. |
| `/backup` | Erstellt ein JSON-Backup und sendet es als Anhang. |
| `/music play/skip/stop/queue` | Steuert den Musikplayer im Sprachkanal. |
| `/counting setchannel` | Aktiviert das Zählspiel in einem Textkanal. |
| `/wordtracker set/leaderboard/stats` | Verwaltet das Wort-Tracking und Ranglisten. |
| `/level leaderboard/stats` | Zeigt XP und Nachrichten-Rangliste. |
| `/voice leaderboard` | Zeigt Sprachchat-Rangliste. |

## Datenhaltung

- Persistente Daten liegen in `data/bot-data.json` (wird automatisch erstellt).
- Backups werden im Ordner `backups/` gespeichert.

## Systemd-Service (optional)

Beispiel für einen automatischen Start des Bots über systemd:

```ini
[Unit]
Description=Discord Bot
After=network.target

[Service]
Type=simple
WorkingDirectory=/opt/discordbot
ExecStart=/usr/bin/node /opt/discordbot/src/index.js
Restart=on-failure
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

Speichere die Datei als `/etc/systemd/system/discordbot.service`, führe `systemctl daemon-reload`, `systemctl enable discordbot` und `systemctl start discordbot` aus.

## Fehlersuche

- Stelle sicher, dass der Bot auf Discord die benötigten Berechtigungen (Administrator empfohlen) besitzt.
- Prüfe, ob `ffmpeg` installiert ist, falls Musik nicht abgespielt wird.
- Für das Wort-Tracking muss zuerst `/wordtracker set` ausgeführt werden.
- Mit `/counting status` kannst du den Fortschritt im Zählspiel prüfen.

Viel Erfolg mit deinem neuen Discord-Bot! 🎉

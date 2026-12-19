# ORION for Android

Lightweight native Android companion (Kotlin + Liquid Glass WebView + native Speech/TTS/Intents) featuring all **7 expressive personas** (`JARVIS`, `ORION`, `NOVA`, `VEX`, `LUMA`, `KAI`, `MIRA`) from desktop ORION.

## Download & Install
1. Open the **Releases** tab on GitHub → **`android-latest`** → download **`ORION-Android.apk`**.
   (Or download the APK artifact from **Actions → Android APK Build**.)
2. Tap the downloaded APK on your Android phone (Android 8.0+).
3. Allow **Install unknown apps** for your browser/Files app when prompted.
4. Open **ORION**, grant **Microphone** access, tap **Settings**, and add your **Gemini API key** (or point to your PC's Ollama / FreeLLMAPI server on Wi-Fi).

## What Works on Android
- **All 7 live Canvas2D personas** (reused directly from `showcase/orion/people.js`), reacting to listening, thinking, and speaking states.
- **Hands-free Live voice loop** (`LIVE` button): Android `SpeechRecognizer` → AI brain → instant offline Android `TextToSpeech` (or optional LAN **VoiceStudio**), auto-listening after each reply until you say *"stop"*.
- **Real phone actions** (instant local shortcuts + Gemini function calling): open installed apps, play songs on YouTube/Spotify, web search, set timers & alarms, open Maps, draft SMS, dial numbers, copy/share.
- **Second Brain Memory**: saved locally on your phone; tap **Memory → Export to Obsidian (.md)** to send straight into your Obsidian vault.
- **Zero hardcoded keys**: credentials stay locally on your device in Android `SharedPreferences`.
- *Note on LAN HTTP*: `usesCleartextTraffic="true"` is enabled so you can connect directly to your own PC's Ollama (`http://<LAN-IP>:11434/v1`) or VoiceStudio (`http://<LAN-IP>:3900`) over Wi-Fi. Cloud APIs (Gemini, Claude) always use HTTPS.

## Build from Source
Built automatically by `.github/workflows/android-apk.yml` using JDK 17 + Android SDK 34 + Gradle 8.7.

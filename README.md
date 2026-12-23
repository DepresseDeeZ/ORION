<div align="center">

<img src="docs/art/orion-icon.png" alt="ORION" width="96" height="96">

<h1>ORION</h1>

<p><strong>Talk to your computer once. Stay in flow.</strong></p>

<p><em>Fork and extended build based on <strong>Jarvis</strong> (initial build by <strong>Eric Tech</strong>), which builds on <strong>Roamies</strong> by <strong>Ken Kai</strong> (<code>@kenkaiiii/gg-agent</code>, AGPL-3.0). See <a href="THIRD_PARTY_NOTICES.md">THIRD_PARTY_NOTICES.md</a> for full upstream credits.</em></p>

<p>A Skydive-inspired desktop &amp; mobile AI assistant with instant voice barge-in, screen vision, gliding AI cursor annotation, a visual Obsidian Second Brain graph, and multi-brain Gemini + Claude + Ollama intelligence.</p>

<p>
<img alt="Platforms" src="https://img.shields.io/badge/Windows%20%C2%B7%20macOS%20%C2%B7%20Linux%20%C2%B7%20Android-app-111110?style=flat-square">
<img alt="Models" src="https://img.shields.io/badge/Gemini%20%2B%20Claude%20%2B%20Ollama-multi--brain-D98A1A?style=flat-square">
<img alt="License" src="https://img.shields.io/badge/license-AGPL--3.0-EDEFF5?style=flat-square">
</p>

</div>

## What ORION Does

- **Hands-free voice with live barge-in**: Say **"Hey Jarvis"** (or your active persona's wake word — **"Hey Orion"**, **"Hey Nova"**, **"Hey Vex"**, **"Hey Luma"**, **"Hey Kai"**, **"Hey Mira"**). Interrupt ORION mid-sentence just by speaking; echo protection ignores its own speakers while stop phrases halt playback immediately.
- **Skydive Paper / Obsidian UI & Floating Window**: Calm, architectural Light & Dark interface inspired by OpenAI Skydive — crisp hairline borders, borderless transparent JARVIS logo, movable floating desktop window, and zero clutter.
- **Gliding AI Cursor & On-Screen Actions**: Smooth Bezier-curved cursor movement with click ripples, element highlight boxes, and multi-step desktop control.
- **Obsidian Second Brain Memory Graph**: Local Markdown vault (`00-MOC/`, `_context/`, `_raw/` read-only, `_research/`, `projects/`) visualized directly as an interactive node graph inside the desktop app and web demo.
- **Interactive Browser Demo (`demo/`)**: Zero-build showcase you can host anywhere with live cursor choreography, persona switcher, "Hey Jarvis" mic/text interaction, Obsidian memory graph, optional visitor Gemini/Ollama BYOK, and built-in per-session rate limits.
- **Multi-brain routing**: Fast cloud front slot (`gemini-3.1-flash-lite`) paired with Claude Code fallback and local Ollama (`qwen2.5:3b`) for low-token, continuous sessions.
- **ORION for Android (`orion-android/`)**: Native Kotlin/WebView companion app with hands-free voice, app/media actions, and Obsidian memory export.

## Quick Links

- **Web Demo**: Open [`demo/index.html`](demo/index.html) in any modern browser (works offline in Guided Demo mode, or attach your own Gemini key / local Ollama URL).
- **Android APK**: Built via [`.github/workflows/android-apk.yml`](.github/workflows/android-apk.yml) into the `android-latest` release.

## Build from Source

Prerequisites:
- Node.js 22+
- Rust toolchain + [Tauri 2 prerequisites](https://v2.tauri.app/start/prerequisites/) (on Windows: MSVC Build Tools + Git Bash)

```bash
git clone https://github.com/DepresseDeeZ/ORION.git
cd ORION/showcase/tauri/sidecar
npm ci
npm test

cd ..
./build.sh dev      # debug build
./build.sh          # release bundle
```

On Windows, run `./build.sh` from **Git Bash** (not WSL).

## Configuration

- **Gemini (front brain & Live)**: Open the ORION panel → **Model → Accounts** and add your Google AI Studio key.
- **Claude (heavy brain)**: Sign in to **Claude** (via Claude Code) on the **Accounts** tab. Hybrid / Dual-Brain routing is enabled by default in **Model → Hybrid**.
- **Data directory**: Settings, sessions, and memory live in `~/Orion/Data`.
- **Example configs**: [Classic voice mode](docs/settings.classic.example.json) · [Live voice mode](docs/settings.live.example.json).

## Upstream Credits, Changes & License

- **Upstream projects:** This repository is a fork/extended build starting from **Jarvis** (initial commit `af7465f` by **Eric Tech**), which builds on **Roamies** by **Ken Kai** (`@kenkaiiii/gg-agent`, `gg-ai`, `gg-core`, AGPL-3.0).
- **Changes in this repo:** Rebranded to ORION, added always-on wake words and voice barge-in with echo guard, multi-brain Gemini + Claude + Ollama routing, Skydive Paper/Obsidian UI and floating window, gliding AI cursor, Obsidian Second Brain memory graph, standalone browser `demo/`, and the `orion-android/` companion app.
- **Maintainer:** **Umang Raval** ([DepresseDeeZ/ORION](https://github.com/DepresseDeeZ/ORION)).
- **License:** [AGPL-3.0](LICENSE).
- See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for open-source notices and upstream acknowledgements.

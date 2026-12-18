<div align="center">

<img src="docs/art/orion-icon.png" alt="ORION" width="96" height="96">

<h1>ORION</h1>

<p><strong>Talk to your computer once. Stay in flow.</strong></p>

<p>A Skydive-inspired desktop AI assistant with hands-free continuous voice sessions, screen vision, on-screen pointing and annotation, a local Second Brain, and dual-brain Gemini + Claude intelligence.</p>

<p>
<img alt="Platforms" src="https://img.shields.io/badge/Windows%20%C2%B7%20macOS%20%C2%B7%20Linux-desktop-07080B?style=flat-square">
<img alt="Models" src="https://img.shields.io/badge/Gemini%20%2B%20Claude-dual--brain-9DB8FF?style=flat-square">
<img alt="License" src="https://img.shields.io/badge/license-AGPL--3.0-EDEFF5?style=flat-square">
</p>

</div>

## What ORION Does

- **Activate once, stay listening**: Say **"Hey Orion"** (or tap `Ctrl + Alt` once) to open a continuous voice session. After each spoken reply, the mic reopens automatically so you can keep talking without holding keys. Say **"that's all"**, **"goodbye Orion"**, **"stop listening"**, or **"go to sleep"** (or tap `Ctrl + Alt` again) to stand by.
- **Dual-brain intelligence (Gemini + Claude)**: Gemini handles low-latency voice, screen vision, and Live mode on the front slot. When Claude Code is signed in, heavy coding, command, agent, and deep-research tasks automatically route to Claude and hand back cleanly.
- **Apple Liquid Glass UI & Expressive Personas**: Frosted obsidian glassmorphism, warm amber-gold accents, and 6 lightweight, low-memory pseudo-3D companions with distinct silhouettes and human-feeling emotions — **ORION** (amber glass star prism), **NOVA** (visor robot), **VEX** (angular crimson stealth mask), **LUMA** (rose-peach cloud pillow), **KAI** (cosmic alien with bobbing antennae), and **MIRA** (frosted emerald pebble pill with orbiting voice dots).
- **Second Brain**: Grounded in your local notes folder (`AGENTS.md`, `_context/`, `_raw/` read-only, `_research/`, `projects/`).
- **Safety by default**: File edits, shell commands, and app actions start off (`allowActions: false`) and pass through `safety.mjs` and protected-app guards.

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

## Credits & License

- **License**: [AGPL-3.0](LICENSE).
- **Based on**: [Jarvis](https://github.com/EricTechPro/jarvis) by Eric Tech, itself based on [Roamies](https://github.com/KenKaiii/Roamies) by Ken Kai.
- See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for bundled third-party licenses.

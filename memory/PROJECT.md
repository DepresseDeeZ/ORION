# ORION — Project Memory

## Overview
ORION is a desktop AI assistant forked from [Jarvis](https://github.com/EricTechPro/jarvis) (itself based on Roamies by Ken Kai) under **AGPL-3.0**. It combines always-on voice activation ("Hey Orion" or single-tap `Ctrl+Alt`), screen vision, Skydive-inspired on-screen pointing/annotation/actions, a local Second Brain (`AGENTS.md` + `_context/` + `_raw/`), and dual-brain intelligence (Gemini for fast voice/vision/Live + Claude via Claude Code for heavy engineering/research tasks).

## Stack
- **Shell**: Tauri 2 (Rust) in `showcase/tauri/src-tauri`
- **Agent Sidecar**: Node.js 24 ESM in `showcase/tauri/sidecar`
- **Overlay & UI**: Vanilla JS/CSS/HTML in `showcase/orion/`, `showcase/panel/`, `showcase/onboarding/`, `showcase/desktop.html`
- **Windows Helpers**:
  - `orion-voice` (`showcase/tauri/src-tauri/voice-win`): Rust + Parakeet ONNX speech recognition, wake word (`src/wake.rs`), global hotkeys (`src/keys.rs`)
  - `orion-hands` (`showcase/tauri/src-tauri/hands-win`): Rust Win32 + UI Automation + Windows OCR

## Design System — "Constellation"
- **Mark**: Orion's belt — three stars in a slight diagonal (Alnitak, Alnilam, Mintaka).
- **Palette**:
  - Void `#07080B` (background)
  - Graphite `#12141A` (surfaces)
  - Hairline `rgba(255,255,255,0.08)` (borders/dividers)
  - Starlight `#EDEFF5` (primary text and strokes)
  - Mist `#8A90A0` (secondary text)
  - Rigel `#9DB8FF` (single accent, used sparingly)
  - Betelgeuse `#FF8A5C` (errors and danger only)
  - Banned: purple/indigo gradients, neon cyan, heavy glassmorphism blur, emoji in UI chrome.
- **Typography**: `Geist Sans` + `Geist Mono` (OFL, bundled as `.woff2`), `Readex Pro` for Arabic.
- **Motion**: `160–320 ms`, `cubic-bezier(0.2, 0.8, 0.2, 1)`, zero bounce/spring overshoot, `prefers-reduced-motion` static fallback.
- **Audio**: Short, soft synthesized WebAudio tones (`showcase/orion/sfx.js`).

## Build & Test Commands
- Sidecar tests: `cd showcase/tauri/sidecar && npm test`
- Rust helper tests: `cargo test --manifest-path showcase/tauri/src-tauri/voice-win/Cargo.toml` and `hands-win/Cargo.toml`
- Dev build (Git Bash required): `CARGO_BUILD_JOBS=4 ./build.sh dev` inside `showcase/tauri`

## Conventions & Safety
- Commit format enforced by `.githooks/commit-msg`: `<emoji> [type] scope: subject`. Never use `--no-verify`.
- All file/command/URL/app tools pass through `showcase/tauri/sidecar/safety.mjs`.
- Keep `LICENSE` and `THIRD_PARTY_NOTICES.md` intact; credit Jarvis and Roamies in `README.md` and `about.mjs`.

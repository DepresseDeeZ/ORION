# Current Task: Build ORION

## Status
- [x] Clone `EricTechPro/jarvis` with full history, set `upstream` and `.githooks`
- [x] Step 1: Fork setup (remove Eric's slides/art, add `memory/` files)
- [x] Step 2: Rebrand Jarvis -> Orion + disable upstream updater + green sidecar tests
- [x] Step 3: Always-on / single-activate voice session ("Hey Orion", exit phrases, tap toggle)
- [x] Step 4: Gemini + Claude dual-brain routing
- [x] Step 5: Constellation UI & WebAudio SFX
- [x] Step 6: Nano Banana Apple Liquid Glass app icon (`docs/art/orion-icon.png` + Tauri PNGs/`icon.ico`)
- [x] Step 7: Dev build, smoke test, README, push to `DepresseDeeZ/ORION` (private)
- [x] Step 8: Fix Parakeet HuggingFace 404 commit & SHA-256 (`f621be6`)
- [x] Step 9: Apple Liquid Glass UI overhaul, zero legacy teal, fixed `crt` entrance fallback in `10-dither.js`
- [x] Step 10: Default voice replies to `voice` + `gemini` TTS, switch local runtime `settings.json` to `classic` + `voice` + `gemini`
- [x] Step 11: Fix CI (`settingsexamples.test.mjs` README links), remove `.github/dependabot.yml`, close stale Dependabot PRs #1–#7
- [x] Step 12: Rename all personas to original identities (`ORION`, `NOVA`, `VEX`, `LUMA`, `KAI`, `MIRA`) with lightweight pseudo-3D non-round Canvas2D silhouettes & human-feeling emotions
- [x] Step 13: All targeted tests + browser visual QA passed (0 console errors, all 6 expressive personas verified)
- [x] Step 14: Final incremental Windows dev rebuild, restart ORION, commit & push to `DepresseDeeZ/ORION`
- [x] Step 15: Diagnose Gemini 429 quota + CI run `50412029538` (`agenthome.test.mjs`), fix lowercase amber hexes in `minis.js` + `agenthome.test.mjs`, add offline Windows `System.Speech` TTS fallback, default `lite: true` for token efficiency, emit onboarding opener locally (0 tokens), redesign `intro.mjs` showcase, elevate floating Liquid Glass panel/onboarding UI, wipe `Orion\Data` + Parakeet voice model, rebuild & launch fresh onboarding

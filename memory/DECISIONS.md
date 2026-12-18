# Architecture Decision Records (ADRs)

## ADR-1: Fork EricTechPro/jarvis under AGPL-3.0
- **Decision**: Clone `EricTechPro/jarvis` with full git history, rename `origin` to `upstream`, and build ORION on top under AGPL-3.0.
- **Why**: Preserves battle-tested Tauri 2 shell, `voice-win` (Parakeet + wake word), `hands-win` (Win32/UIA/OCR), `safety.mjs`, and Second Brain architecture while allowing clean rebrand and feature expansion.
- **Constraints**: Retain `LICENSE` (AGPL-3.0) and `THIRD_PARTY_NOTICES.md`, credit Jarvis and Roamies, and disable upstream auto-updater/feeds so ORION never pulls Jarvis releases.

## ADR-2: Dual-Brain Routing (Gemini Front + Claude Heavy)
- **Decision**: Use Gemini (including Gemini Live) as the fast front brain for voice conversation, screen vision, and quick actions, and route heavy multi-step/coding/research jobs to Claude via the local Claude Code sign-in (`claudecode.mjs`) when connected.
- **Why**: Combines Gemini's low-latency multimodal/Live voice capabilities with Claude's deep reasoning and coding strengths without requiring users to manage complex manual model switching.

## ADR-3: Constellation Visual Direction
- **Decision**: Replace all Jarvis orb/ink visuals and Doto/Martian Mono typography with a minimal, Skydive-inspired "Constellation" design system (Orion's belt three-star mark, Void/Graphite/Starlight/Rigel palette, Geist Sans/Mono, hairline leader lines, WebAudio tones).
- **Why**: Eliminates reused Jarvis art and generic AI-looking gradients/glassmorphism while preserving the existing overlay state/event interface.

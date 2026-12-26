# Sathi — Adaptive PhD-Level AI Mentor

> High-quality mentorship has always been expensive and gated by geography. **Sathi** is a patient, adaptive AI tutor designed for cheap smartphones and low-bandwidth networks—it detects confusion in real time, adapts its learning pace, and speaks the learner's native language.

## Highlights

- **Calibrated Confusion Detection (`gemini-decision-2`)**: Evaluates every student message or homework photo in a single zero-output-token pass across four calibrated signals: `is_confused`, `confusion_type`, `pace_adjustment`, and `concept_mastery` (`0–3`).
- **Adaptive Reasoning Router**: Automatically streams replies via the Interactions API across:
  - `gemini-helium` — fast, token-efficient everyday Socratic tutoring & Data-Saver Mode
  - `gemini-4-neon` — deep applied career retraining labs & high-confusion recovery
  - `gemini-4-carbon` — rigorous PhD derivations, scientific proofs & debugging
- **Real-Time Native Voice (`gemini-live-1`)**: Bidirectional WebRTC voice tutoring using server-minted ephemeral `authTokens` (keeps `GEMINI_API_KEY` off the client), live captions, and `mode: "immediate"` text barge-in. Lazy-loaded so initial page weight stays tiny.
- **2G / 3G Accessibility & Low-Data Design**:
  - One-tap native-language read-aloud (`gemini-3.8-flash-lite-tts` WAV audio)
  - Push-to-talk transcription across 93 languages (`gemini-transcribe-1`)
  - On-demand visual chalkboard diagrams (`gemini-nano-banana-2.1`, auto-paused in Data-Saver Mode)
  - On-device `<canvas>` homework photo compression before upload
  - Lightweight offline PWA shell (`public/sw.js`) & `localStorage` mastery progress
- **10 Native Languages Ready**: English, हिन्दी (Hindi), தமிழ் (Tamil), বাংলা (Bengali), తెలుగు (Telugu), मराठी (Marathi), Kiswahili (Swahili), Español (Spanish), Français (French), and العربية (Arabic, RTL).
- **Honest Offline Sandbox Mode**: Runs out of the box without a `GEMINI_API_KEY` using a clearly labeled local sandbox mirroring the exact `gemini-decision-2` rubric schema.

## Quick Start

```bash
npm install
cp .env.example .env
# Add your GEMINI_API_KEY inside .env
npm run build
npm start
```

Open `http://localhost:8787`.

For local development with hot reload:

```bash
npm run dev:all
```

## Architecture

- `server/index.mjs` — Express 5 API server serving SSE tutoring streams, Live WebRTC token minting, TTS, transcription, diagram generation, and static production assets.
- `server/geminiPipeline.mjs` — Official `@google/genai` (`>= 3.11`) multi-model router and API wrappers.
- `server/prompts.mjs` — Adaptive Socratic pedagogy prompts across learner tracks and native languages.
- `src/` — Lightweight React 19 + Vite 6 + Vanilla CSS frontend (`92.9 KB` gzipped initial JS, `5.35 KB` gzipped CSS).
- `public/sw.js` & `public/manifest.webmanifest` — Offline-friendly PWA shell for budget Android smartphones.

## License

MIT

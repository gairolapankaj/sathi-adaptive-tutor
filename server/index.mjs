/**
 * Sathi Express Backend Server
 * Serves the REST + SSE Gemini endpoints AND static built Vite assets in production.
 */

import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  MODELS,
  assessStudentState,
  createLiveVoiceSession,
  generateConceptDiagram,
  hasApiKey,
  streamTutorReply,
  synthesizeTutorSpeech,
  transcribeStudentAudio,
} from './geminiPipeline.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, '..', 'dist');

const app = express();
app.use(express.json({ limit: '12mb' }));

// Health & honest model readiness status
app.get('/api/status', (_req, res) => {
  res.json({
    ok: true,
    liveConfigured: hasApiKey(),
    mode: hasApiKey() ? 'live' : 'offline_sandbox',
    models: MODELS,
  });
});

// SSE streaming adaptive tutoring turn:
// 1) Runs gemini-decision-2 confusion/pace/mastery evaluation
// 2) Emits `assessment` event immediately so UI adapts live
// 3) Routes to gemini-helium / gemini-4-neon / gemini-4-carbon and streams tokens
app.post('/api/tutor/stream', async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const sendEvent = (event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    if (!hasApiKey()) {
      sendEvent('error', {
        code: 'NO_API_KEY',
        message: 'GEMINI_API_KEY is not configured. Running in Offline Sandbox Mode.',
      });
      return res.end();
    }

    const {
      message = '',
      image = null,
      previousInteractionId = null,
      persona = 'school',
      language = 'en',
      topic = 'General Learning',
      recentContext = '',
      dataSaver = false,
      studentName = '',
      requestedTier = 'auto',
    } = req.body || {};

    // Step 1: Calibrated confusion detection via gemini-decision-2
    let assessment = null;
    try {
      assessment = await assessStudentState({ message, topic, recentContext, image });
      sendEvent('assessment', assessment);
    } catch (assessErr) {
      // Never block tutoring if decision model transiently fails
      sendEvent('assessment_warning', { message: assessErr.message });
    }

    // Step 2: Stream adaptive tutor reply
    const { stream, route } = await streamTutorReply({
      message,
      image,
      previousInteractionId,
      persona,
      language,
      topic,
      confusion: assessment,
      dataSaver,
      studentName,
      requestedTier,
    });

    sendEvent('route', route);

    let interactionId = previousInteractionId;
    let totalTokens = null;

    for await (const event of stream) {
      if (event.event_type === 'interaction.created' && event.interaction?.id) {
        interactionId = event.interaction.id;
      } else if (event.event_type === 'step.delta' && event.delta?.type === 'text') {
        sendEvent('delta', { text: event.delta.text || '' });
      } else if (event.event_type === 'interaction.completed') {
        if (event.interaction?.id) interactionId = event.interaction.id;
        totalTokens = event.interaction?.usage?.total_tokens ?? null;
      }
    }

    sendEvent('done', { interactionId, totalTokens, route });
    res.end();
  } catch (err) {
    sendEvent('error', {
      code: err.statusCode || 500,
      message: err.message || 'Tutoring stream failed.',
    });
    res.end();
  }
});

// Mint ephemeral auth token for gemini-live-1 WebRTC voice tutoring
app.post('/api/live/session', async (req, res) => {
  try {
    const { persona = 'school', language = 'en', topic = 'General Learning' } = req.body || {};
    const session = await createLiveVoiceSession({ persona, language, topic });
    res.json(session);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
});

// Low-bandwidth spoken audio via gemini-3.8-flash-lite-tts
app.post('/api/tts', async (req, res) => {
  try {
    const { text, language = 'en', voice = 'Fola' } = req.body || {};
    const audio = await synthesizeTutorSpeech({ text, language, voice });
    res.json(audio);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
});

// Push-to-talk audio transcription via gemini-transcribe-1
app.post('/api/transcribe', async (req, res) => {
  try {
    const { audioBase64, mimeType, language = 'en', topic = '' } = req.body || {};
    if (!audioBase64) return res.status(400).json({ error: 'audioBase64 is required.' });
    const result = await transcribeStudentAudio({ audioBase64, mimeType, language, topic });
    res.json(result);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
});

// Visual chalkboard concept diagram via Nano Banana 2.1
app.post('/api/diagram', async (req, res) => {
  try {
    const { concept, persona = 'school', language = 'en' } = req.body || {};
    if (!concept) return res.status(400).json({ error: 'concept is required.' });
    const result = await generateConceptDiagram({ concept, persona, language });
    res.json(result);
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: err.message });
  }
});

// Serve built production frontend if available
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (req, res) => {
    if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'API route not found' });
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const PORT = Number(process.env.PORT) || 8787;
app.listen(PORT, () => {
  console.log(`Sathi server running on http://localhost:${PORT} (${hasApiKey() ? 'Live Gemini Mode' : 'Offline Sandbox Mode — set GEMINI_API_KEY for live AI'})`);
});

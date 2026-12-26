export async function fetchServerStatus() {
  try {
    const res = await fetch('/api/status');
    if (!res.ok) throw new Error('status unavailable');
    return await res.json();
  } catch {
    return { ok: false, liveConfigured: false, mode: 'offline_sandbox', models: {} };
  }
}

/**
 * Consumes Server-Sent Events from POST /api/tutor/stream.
 */
export async function streamTutorTurn(payload, handlers = {}) {
  const res = await fetch('/api/tutor/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok || !res.body) {
    throw new Error(`Stream request failed (${res.status})`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const parts = buffer.split('\n\n');
    buffer = parts.pop() || '';

    for (const block of parts) {
      const lines = block.split('\n');
      let eventName = 'message';
      let dataStr = '';
      for (const line of lines) {
        if (line.startsWith('event:')) eventName = line.slice(6).trim();
        if (line.startsWith('data:')) dataStr += line.slice(5).trim();
      }
      if (!dataStr) continue;
      let parsed;
      try {
        parsed = JSON.parse(dataStr);
      } catch {
        continue;
      }
      if (eventName === 'assessment') handlers.onAssessment?.(parsed);
      else if (eventName === 'route') handlers.onRoute?.(parsed);
      else if (eventName === 'delta') handlers.onDelta?.(parsed.text || '');
      else if (eventName === 'done') handlers.onDone?.(parsed);
      else if (eventName === 'error') handlers.onError?.(parsed);
    }
  }
}

export async function requestTtsAudio({ text, language, voice = 'Fola' }) {
  const res = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, language, voice }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'TTS failed');
  return data;
}

export async function requestTranscription({ audioBase64, mimeType, language, topic }) {
  const res = await fetch('/api/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ audioBase64, mimeType, language, topic }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Transcription failed');
  return data;
}

export async function requestDiagram({ concept, persona, language }) {
  const res = await fetch('/api/diagram', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ concept, persona, language }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Diagram generation failed');
  return data;
}

export async function requestLiveSession({ persona, language, topic }) {
  const res = await fetch('/api/live/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ persona, language, topic }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Live session creation failed');
  return data;
}

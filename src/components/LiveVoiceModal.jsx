import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, PhoneOff, Send, Volume2, X } from 'lucide-react';
import { requestLiveSession } from '../utils/api';
import { getLanguage } from '../data/languages';

export default function LiveVoiceModal({ isOpen, onClose, liveConfigured, persona, language, topic }) {
  const [status, setStatus] = useState('idle'); // idle | connecting | live | error | sandbox
  const [muted, setMuted] = useState(false);
  const [captions, setCaptions] = useState([]);
  const [bargeText, setBargeText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const sessionRef = useRef(null);
  const streamRef = useRef(null);
  const audioElRef = useRef(null);
  const langInfo = getLanguage(language);

  useEffect(() => {
    if (!isOpen) return;

    if (!liveConfigured) {
      setStatus('sandbox');
      setCaptions([
        {
          id: 'sys-1',
          source: 'model',
          text: langInfo.greeting,
        },
        {
          id: 'sys-2',
          source: 'system',
          text: 'Connect GEMINI_API_KEY on the server to launch a real-time WebRTC voice call on gemini-live-1 with ephemeral auth tokens.',
        },
      ]);
      return;
    }

    let cancelled = false;
    async function startLive() {
      setStatus('connecting');
      setErrorMsg('');
      setCaptions([]);
      try {
        const [{ GoogleGenAI, InteractionWebRTCTransport }, { interactionId, authToken }] = await Promise.all([
          import('@google/genai'),
          requestLiveSession({ persona, language, topic }),
        ]);
        if (cancelled) return;

        const mediaStream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
        streamRef.current = mediaStream;

        const transport = new InteractionWebRTCTransport({
          mediaStream,
          audioElement: audioElRef.current,
        });

        const clientAi = new GoogleGenAI({ apiKey: authToken, apiVersion: 'v1beta' });
        const session = await clientAi.interactions.connect(
          interactionId,
          { transport, api_version: 'v1beta' },
          { timeout_ms: 30_000 }
        );
        sessionRef.current = session;
        setStatus('live');

        for await (const event of session.receive()) {
          if (cancelled) break;
          if (event.event_type === 'output.transcript.delta' || event.event_type === 'output.transcript.stop') {
            const source = event.source === 'user' ? 'user' : 'model';
            const tid = event.transcript_id || `${source}-${Date.now()}`;
            if (event.text) {
              setCaptions((prev) => {
                const idx = prev.findIndex((c) => c.id === tid);
                if (idx >= 0) {
                  const next = [...prev];
                  next[idx] = { ...next[idx], text: next[idx].text + event.text };
                  return next.slice(-4);
                }
                return [...prev, { id: tid, source, text: event.text }].slice(-4);
              });
            }
          } else if (event.event_type === 'interaction.requires_reconnection') {
            session.detach();
            await clientAi.interactions.connect(interactionId, { transport, api_version: 'v1beta' });
          } else if (event.event_type === 'error') {
            setErrorMsg(event.error?.message || 'Live voice stream error.');
          }
        }
      } catch (err) {
        if (!cancelled) {
          setStatus('error');
          setErrorMsg(err.message || 'Could not start live voice session.');
        }
      }
    }

    startLive();

    return () => {
      cancelled = true;
      try {
        sessionRef.current?.complete?.();
      } catch {
        // ignore
      }
      sessionRef.current = null;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [isOpen, liveConfigured, persona, language, topic, langInfo.greeting]);

  if (!isOpen) return null;

  const toggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (sessionRef.current?.transport?.setAudioEnabled) {
      sessionRef.current.transport.setAudioEnabled(!nextMuted);
    } else if (streamRef.current) {
      streamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = !nextMuted;
      });
    }
  };

  const sendImmediateText = async (e) => {
    e.preventDefault();
    if (!bargeText.trim() || !sessionRef.current) return;
    const text = bargeText.trim();
    setBargeText('');
    setCaptions((prev) => [...prev, { id: `u-${Date.now()}`, source: 'user', text }].slice(-4));
    await sessionRef.current.send({
      event_type: 'input',
      content: [{ type: 'text', text }],
      mode: 'immediate',
    });
  };

  const speakPreview = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(langInfo.greeting);
      u.lang = langInfo.bcp47;
      u.rate = 0.92;
      window.speechSynthesis.speak(u);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Live voice tutoring">
      <div className="modal-card">
        <div className="modal-head">
          <div>
            <h3 style={{ fontSize: 19 }}>Live Voice Mentor</h3>
            <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
              gemini-live-1 · {langInfo.native} · {topic}
            </span>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close voice session">
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          <audio ref={audioElRef} autoPlay playsInline />
          <div className="voice-orb-stage">
            <div className={`voice-orb ${status === 'live' ? 'listening' : status === 'sandbox' ? 'speaking' : ''}`}>
              <Volume2 size={40} />
            </div>
            <div>
              <strong style={{ fontFamily: 'var(--font-serif)', fontSize: 19 }}>
                {status === 'connecting' && 'Connecting securely…'}
                {status === 'live' && (muted ? 'Microphone muted' : 'Listening patiently…')}
                {status === 'sandbox' && 'Voice Preview Mode'}
                {status === 'error' && 'Connection paused'}
              </strong>
              <p style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 4 }}>
                {status === 'live'
                  ? 'Speak naturally in your language. Interrupt anytime.'
                  : status === 'error'
                    ? errorMsg
                    : 'Server mints ephemeral WebRTC tokens so your API key stays protected.'}
              </p>
            </div>
          </div>

          <div className="caption-box" aria-live="polite">
            {captions.length === 0 ? (
              <span style={{ color: 'var(--ink-muted)' }}>Live bilingual captions appear here…</span>
            ) : (
              captions.map((c) => (
                <div key={c.id} className={`caption-line ${c.source}`}>
                  <strong>{c.source === 'user' ? 'You:' : c.source === 'model' ? 'Sathi:' : 'Info:'}</strong>
                  <span dir={c.source === 'model' ? langInfo.dir : 'auto'}>{c.text}</span>
                </div>
              ))
            )}
          </div>

          {status === 'live' && (
            <form onSubmit={sendImmediateText} style={{ display: 'flex', gap: 8 }}>
              <input
                className="text-input"
                placeholder="Type to interrupt (immediate barge-in)…"
                value={bargeText}
                onChange={(e) => setBargeText(e.target.value)}
              />
              <button type="submit" className="btn-secondary" aria-label="Send immediate text">
                <Send size={15} />
              </button>
            </form>
          )}

          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, paddingTop: 4 }}>
            {status === 'live' && (
              <button type="button" className="btn-secondary" onClick={toggleMute}>
                {muted ? <MicOff size={16} /> : <Mic size={16} />}
                {muted ? 'Unmute' : 'Mute'}
              </button>
            )}
            {status === 'sandbox' && (
              <button type="button" className="btn-secondary" onClick={speakPreview}>
                <Volume2 size={16} />
                Play Greeting Sample
              </button>
            )}
            <button
              type="button"
              className="btn-primary"
              style={{ background: 'var(--concern)' }}
              onClick={onClose}
            >
              <PhoneOff size={16} />
              End Call
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

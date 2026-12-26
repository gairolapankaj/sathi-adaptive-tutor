import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Camera,
  Image as ImageIcon,
  Mic,
  PhoneCall,
  Send,
  Sparkles,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { getLanguage } from '../data/languages';
import { QUICK_PROMPTS_BY_PACE } from '../data/tracks';
import { compressImageForMobile } from '../utils/imageCompress';
import { requestDiagram, requestTranscription, requestTtsAudio } from '../utils/api';

const BANNER_COPY = {
  slow_down_analogy: 'Confusion detected — slowing down with an everyday analogy and one tiny check-in.',
  steady_socratic: 'Steady Socratic pace — building intuition one guiding question at a time.',
  level_up_challenge: 'Strong grasp detected — stepping up with a deeper connection and challenge.',
};

export default function TutorWorkspace({
  messages,
  isStreaming,
  assessment,
  activeRoute,
  language,
  persona,
  topic,
  dataSaver,
  liveConfigured,
  onSendMessage,
  onBackHome,
  onOpenVoice,
  onOpenRadar,
  onDataSaved,
}) {
  const [input, setInput] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [speakingId, setSpeakingId] = useState(null);
  const [diagrams, setDiagrams] = useState({});
  const [drawingId, setDrawingId] = useState(null);
  const [toast, setToast] = useState('');

  const bottomRef = useRef(null);
  const fileInputRef = useRef(null);
  const recorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const activeAudioRef = useRef(null);
  const speechRecRef = useRef(null);

  const langInfo = getLanguage(language);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isStreaming]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 3400);
    return () => clearTimeout(t);
  }, [toast]);

  const showToast = (msg) => setToast(msg);

  const handleSend = (overrideText = null) => {
    const text = (overrideText ?? input).trim();
    if ((!text && !attachment) || isStreaming) return;
    onSendMessage({ text, attachment });
    setInput('');
    setAttachment(null);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handlePhotoPick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    try {
      const compressed = await compressImageForMobile(file, {
        maxSide: dataSaver ? 720 : 960,
        quality: dataSaver ? 0.62 : 0.74,
      });
      setAttachment(compressed);
      if (compressed.savedKB > 0) {
        onDataSaved?.(compressed.savedKB);
        showToast(`Compressed photo: ${compressed.originalKB} KB → ${compressed.compressedKB} KB`);
      }
    } catch {
      showToast('Could not read that image. Try another photo.');
    }
  };

  const toggleRecording = async () => {
    if (recording) {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
      if (speechRecRef.current) {
        speechRecRef.current.stop();
      }
      setRecording(false);
      return;
    }

    // Live mode: MediaRecorder -> gemini-transcribe-1 (93 languages!)
    if (liveConfigured && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        audioChunksRef.current = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
        };
        recorder.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
          setTranscribing(true);
          try {
            const base64 = await new Promise((resolve, reject) => {
              const r = new FileReader();
              r.onload = () => resolve(String(r.result).split(',')[1]);
              r.onerror = reject;
              r.readAsDataURL(blob);
            });
            const res = await requestTranscription({
              audioBase64: base64,
              mimeType: blob.type || 'audio/webm',
              language,
              topic,
            });
            if (res.text) {
              setInput((prev) => (prev ? `${prev} ${res.text}` : res.text));
            } else {
              showToast('Did not catch any words — try speaking closer to the mic.');
            }
          } catch (err) {
            showToast(err.message || 'Voice transcription failed.');
          } finally {
            setTranscribing(false);
          }
        };
        recorderRef.current = recorder;
        recorder.start();
        setRecording(true);
        return;
      } catch {
        showToast('Microphone permission denied.');
        return;
      }
    }

    // Offline / Sandbox fallback: browser Web Speech API
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.lang = langInfo.bcp47;
      rec.interimResults = false;
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || '';
        if (transcript) setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      };
      rec.onerror = () => {
        setRecording(false);
        showToast('Voice input unavailable in this browser.');
      };
      rec.onend = () => setRecording(false);
      speechRecRef.current = rec;
      rec.start();
      setRecording(true);
    } else {
      showToast('Tip: Type or connect GEMINI_API_KEY for gemini-transcribe-1 in 93 languages.');
    }
  };

  const handleListen = async (msg) => {
    if (speakingId === msg.id) {
      activeAudioRef.current?.pause();
      window.speechSynthesis?.cancel();
      setSpeakingId(null);
      return;
    }

    setSpeakingId(msg.id);
    if (liveConfigured) {
      try {
        const { audioBase64, mimeType } = await requestTtsAudio({ text: msg.text, language });
        const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
        activeAudioRef.current = audio;
        audio.onended = () => setSpeakingId(null);
        audio.onerror = () => setSpeakingId(null);
        await audio.play();
        return;
      } catch {
        // fall through to browser speech synthesis gracefully
      }
    }

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(msg.text.replace(/[*_`#]+/g, ''));
      utter.lang = langInfo.bcp47;
      utter.rate = 0.94;
      utter.onend = () => setSpeakingId(null);
      utter.onerror = () => setSpeakingId(null);
      window.speechSynthesis.speak(utter);
    } else {
      setSpeakingId(null);
      showToast('Audio playback is unavailable in this browser.');
    }
  };

  const handleDrawDiagram = async (msg) => {
    if (dataSaver) {
      showToast('Data-Saver Mode paused diagram generation. Turn it off in Radar to draw.');
      return;
    }
    if (!liveConfigured) {
      showToast('Connect GEMINI_API_KEY to draw live chalkboard diagrams with Nano Banana 2.1.');
      return;
    }
    setDrawingId(msg.id);
    try {
      const result = await requestDiagram({
        concept: `${topic}: ${msg.text.slice(0, 180)}`,
        persona,
        language,
      });
      setDiagrams((prev) => ({ ...prev, [msg.id]: result }));
    } catch (err) {
      showToast(err.message || 'Could not generate diagram.');
    } finally {
      setDrawingId(null);
    }
  };

  const paceKey = assessment?.pace_adjustment || 'steady_socratic';
  const quickReplies =
    paceKey === 'slow_down_analogy'
      ? QUICK_PROMPTS_BY_PACE.confused
      : paceKey === 'level_up_challenge'
        ? QUICK_PROMPTS_BY_PACE.challenge
        : QUICK_PROMPTS_BY_PACE.steady;

  return (
    <section className="chat-column" aria-label="Mentoring conversation">
      <div className="session-ribbon">
        <div className="session-meta">
          <button type="button" className="icon-btn" onClick={onBackHome} aria-label="Change topic or language">
            <ArrowLeft size={18} />
          </button>
          <span className="session-topic-title">{topic}</span>
          <span className="session-lang-tag" dir={langInfo.dir}>
            {langInfo.native}
          </span>
        </div>
        <div className="session-controls">
          <button
            id="open-voice-btn"
            type="button"
            className="chip-btn active"
            onClick={onOpenVoice}
            aria-label="Start live voice tutoring"
          >
            <PhoneCall size={14} />
            <span className="chip-label-desktop">Live Voice</span>
          </button>
          <button type="button" className="chip-btn mobile-only" onClick={onOpenRadar} aria-label="Open Adaptation Radar">
            <Activity size={14} />
            <span>{assessment ? `${Math.round(assessment.is_confused * 100)}%` : 'Radar'}</span>
          </button>
        </div>
      </div>

      {assessment && (
        <div className={`pedagogy-banner ${paceKey}`} role="status">
          <div className="pedagogy-banner-left">
            <Sparkles size={14} style={{ flexShrink: 0 }} />
            <span>{BANNER_COPY[paceKey]}</span>
          </div>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, whiteSpace: 'nowrap', opacity: 0.85 }}>
            {Math.round(assessment.is_confused * 100)}% friction
          </span>
        </div>
      )}

      <div className="messages-scroll">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const diagram = diagrams[msg.id];
          return (
            <div key={msg.id} className={`message-row ${isUser ? 'user' : 'assistant'}`}>
              <div className="message-author">
                <strong>{isUser ? 'You' : 'Sathi'}</strong>
                {!isUser && msg.model && <span className="model-mini-tag">{msg.model}</span>}
              </div>
              <div className="message-bubble" dir={!isUser ? langInfo.dir : 'auto'}>
                {msg.imageUrl && (
                  <img src={msg.imageUrl} alt="Uploaded homework photo" className="message-image" />
                )}
                {msg.text ? (
                  msg.text
                ) : (
                  <div className="typing-dots" aria-label="Sathi is thinking">
                    <span />
                    <span />
                    <span />
                  </div>
                )}
                {diagram && (
                  <div className="message-diagram">
                    <img
                      src={`data:${diagram.mimeType};base64,${diagram.imageBase64}`}
                      alt={`Concept diagram for ${topic}`}
                    />
                    <div className="message-diagram-caption">Drawn with {diagram.model}</div>
                  </div>
                )}
              </div>
              {!isUser && msg.text && (
                <div className="message-actions">
                  <button
                    type="button"
                    className={`msg-action-btn ${speakingId === msg.id ? 'active' : ''}`}
                    onClick={() => handleListen(msg)}
                  >
                    <Volume2 size={13} />
                    {speakingId === msg.id ? 'Stop audio' : 'Listen'}
                  </button>
                  <button
                    type="button"
                    className="msg-action-btn"
                    disabled={drawingId === msg.id}
                    onClick={() => handleDrawDiagram(msg)}
                  >
                    <ImageIcon size={13} />
                    {drawingId === msg.id ? 'Drawing…' : 'Draw concept'}
                  </button>
                </div>
              )}
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {!isStreaming && (
        <div className="quick-replies" aria-label="Quick replies">
          {quickReplies.map((q) => (
            <button key={q} type="button" className="quick-reply-btn" onClick={() => handleSend(q)}>
              {q}
            </button>
          ))}
        </div>
      )}

      <div className="composer-wrap">
        {toast && (
          <div
            role="status"
            style={{
              fontSize: 12.5,
              color: 'var(--teal)',
              background: 'var(--teal-soft)',
              padding: '6px 12px',
              borderRadius: 10,
              marginBottom: 8,
            }}
          >
            {toast}
          </div>
        )}

        {attachment && (
          <div className="attachment-preview">
            <img src={attachment.dataUrl} alt="Compressed homework preview" />
            <div className="attachment-info">
              <strong>Homework photo ready</strong>
              <span>
                {attachment.compressedKB} KB (saved {attachment.savedKB} KB on mobile data)
              </span>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setAttachment(null)}
              aria-label="Remove photo"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <div className="composer-box">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={handlePhotoPick}
          />
          <button
            type="button"
            className="icon-btn"
            onClick={() => fileInputRef.current?.click()}
            title="Snap or upload homework photo (auto-compressed)"
            aria-label="Upload homework photo"
          >
            <Camera size={19} />
          </button>
          <button
            type="button"
            className={`icon-btn ${recording ? 'recording' : ''}`}
            onClick={toggleRecording}
            title={recording ? 'Stop recording' : 'Speak your question'}
            aria-label={recording ? 'Stop recording' : 'Speak your question'}
          >
            {recording ? <Square size={16} fill="currentColor" /> : <Mic size={19} />}
          </button>
          <textarea
            id="tutor-message-input"
            className="composer-textarea"
            rows={1}
            placeholder={
              transcribing
                ? 'Transcribing your voice…'
                : recording
                  ? 'Listening… tap stop when finished'
                  : `Ask anything in ${langInfo.name} — or say "I'm stuck"…`
            }
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isStreaming}
          />
          <button
            id="send-message-btn"
            type="button"
            className="send-btn"
            onClick={() => handleSend()}
            disabled={isStreaming || (!input.trim() && !attachment)}
            aria-label="Send message"
          >
            <Send size={17} />
          </button>
        </div>

        <div className="composer-foot">
          <span>
            {activeRoute ? `Routing: ${activeRoute.model}` : 'Auto-routing across Gemini Helium / 4 Neon / 4 Carbon'}
          </span>
          <span>{dataSaver ? 'Data-Saver ON' : 'Enter to send'}</span>
        </div>
      </div>
    </section>
  );
}

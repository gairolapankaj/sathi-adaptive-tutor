import { CheckCircle2, Info, X } from 'lucide-react';

export default function ModelSettingsModal({ isOpen, onClose, status }) {
  if (!isOpen) return null;
  const models = status?.models || {};
  const isLive = Boolean(status?.liveConfigured);

  const rows = [
    { label: 'Confusion & Pace Radar', model: models.decision || 'gemini-decision-2' },
    { label: 'Low-Data Fast Tutor', model: models.fast || 'gemini-helium' },
    { label: 'Deep Applied Mentor', model: models.deep || 'gemini-4-neon' },
    { label: 'PhD Proof & Derivation', model: models.phd || 'gemini-4-carbon' },
    { label: 'Real-Time Voice (WebRTC)', model: models.live || 'gemini-live-1' },
    { label: '2G/3G Read-Aloud TTS', model: models.tts || 'gemini-3.8-flash-lite-tts' },
    { label: '93-Language Voice Input', model: models.transcribe || 'gemini-transcribe-1' },
    { label: 'Chalkboard Diagrams', model: models.image || 'gemini-nano-banana-2.1' },
  ];

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Gemini Model Architecture">
      <div className="modal-card">
        <div className="modal-head">
          <div>
            <h3 style={{ fontSize: 19 }}>Gemini Model Pipeline</h3>
            <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
              Transparent status of every model powering Sathi
            </span>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
              padding: '12px 14px',
              borderRadius: '12px',
              background: isLive ? 'var(--clarity-soft)' : 'var(--terracotta-soft)',
              color: isLive ? '#1a543b' : '#803d10',
              fontSize: 13,
              lineHeight: 1.5,
            }}
          >
            {isLive ? <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} /> : <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />}
            <div>
              <strong>{isLive ? 'Live Gemini API Connected' : 'Offline Sandbox Mode Active'}</strong>
              <p style={{ marginTop: 2 }}>
                {isLive
                  ? 'All requests stream directly through your server using the latest @google/genai SDK.'
                  : 'GEMINI_API_KEY is not set on the server yet, so Sathi honestly simulates the exact adaptive rubric locally. Set GEMINI_API_KEY in .env and restart to enable live Gemini intelligence.'}
              </p>
            </div>
          </div>

          <div className="model-table">
            {rows.map((r) => (
              <div key={r.label} className="model-row">
                <span style={{ fontWeight: 500, color: 'var(--ink-primary)' }}>{r.label}</span>
                <code>{r.model}</code>
              </div>
            ))}
          </div>

          {!isLive && (
            <div
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 12,
                padding: '12px 14px',
                fontSize: 12,
                fontFamily: 'var(--font-mono)',
                color: 'var(--ink-secondary)',
                lineHeight: 1.6,
              }}
            >
              cp .env.example .env
              <br />
              # Add GEMINI_API_KEY=...
              <br />
              npm run build && npm start
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

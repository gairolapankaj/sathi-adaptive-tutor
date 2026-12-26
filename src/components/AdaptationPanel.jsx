import { Activity, Cpu, Gauge, Wifi, X } from 'lucide-react';

const MODEL_TIERS = [
  { id: 'auto', name: 'Auto Route', desc: 'Smart best fit' },
  { id: 'fast', name: 'Helium', desc: 'Fast · low-data' },
  { id: 'deep', name: '4 Neon', desc: 'Deep mastery' },
  { id: 'phd', name: '4 Carbon', desc: 'PhD proofs' },
];

const PACE_LABELS = {
  slow_down_analogy: 'Slow & Analogy',
  steady_socratic: 'Steady Socratic',
  level_up_challenge: 'Level-Up Challenge',
};

const FRICTION_LABELS = {
  none: 'Clear sailing',
  vocabulary_gap: 'Vocabulary gap',
  conceptual_misconception: 'Mental-model gap',
  math_step_error: 'Step / math slip',
  overwhelmed: 'Feels overwhelmed',
};

export default function AdaptationPanel({
  assessment,
  activeRoute,
  requestedTier,
  onTierChange,
  dataSaver,
  onToggleDataSaver,
  progress,
  isOpen,
  onClose,
}) {
  const confusionPct = assessment ? Math.round((assessment.is_confused ?? 0) * 100) : 14;
  const meterColor =
    confusionPct >= 60 ? 'var(--concern)' : confusionPct >= 38 ? 'var(--terracotta)' : 'var(--clarity)';
  const meterState =
    confusionPct >= 60 ? 'Confusion detected' : confusionPct >= 38 ? 'Mild hesitation' : 'Tracking smoothly';

  const paceKey = assessment?.pace_adjustment || 'steady_socratic';
  const masteryHistory = progress.masteryHistory?.slice(-8) || [];

  return (
    <aside
      id="adaptation-panel"
      className={`adaptation-panel ${isOpen ? 'open' : ''}`}
      aria-label="Live Learning Adaptation"
    >
      <div className="panel-header-mobile">
        <h3 style={{ fontSize: 18 }}>Adaptation Radar</h3>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close panel">
          <X size={20} />
        </button>
      </div>

      {/* Real-time Confusion Radar */}
      <div className="panel-card">
        <div className="panel-card-head">
          <span className="panel-card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Activity size={13} /> Confusion Radar
          </span>
          <span className="panel-model-badge">decision-2</span>
        </div>
        <div className="confusion-meter">
          <div className="meter-row">
            <span className="meter-value" style={{ color: meterColor }}>
              {confusionPct}%
            </span>
            <span className="meter-label" style={{ color: meterColor }}>
              {meterState}
            </span>
          </div>
          <div className="meter-track" role="progressbar" aria-valuenow={confusionPct} aria-valuemin={0} aria-valuemax={100}>
            <div className="meter-fill" style={{ width: `${Math.max(4, confusionPct)}%`, background: meterColor }} />
          </div>
          <div className="meter-detail">
            {assessment ? (
              <>
                Signal: <strong>{FRICTION_LABELS[assessment.confusion_type] || assessment.confusion_type}</strong>
                <br />
                Pace: <strong>{PACE_LABELS[paceKey] || paceKey}</strong>
              </>
            ) : (
              'After your first reply, Sathi scores confusion probability, friction type, and exact pacing.'
            )}
          </div>
        </div>
      </div>

      {/* Concept Mastery Sparkline */}
      <div className="panel-card">
        <div className="panel-card-head">
          <span className="panel-card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Gauge size={13} /> Concept Mastery
          </span>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--teal)' }}>
            {assessment ? `${assessment.concept_mastery_score.toFixed(1)} / 3` : '—'}
          </span>
        </div>
        <div className="meter-detail">
          {assessment?.concept_mastery_label || 'Mastery builds across each active recall check-in.'}
        </div>
        <div className="mastery-bars" aria-label="Mastery trend over recent turns">
          {masteryHistory.length === 0 ? (
            <span style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>No turns scored yet.</span>
          ) : (
            masteryHistory.map((score, i) => (
              <div key={i} className="mastery-bar-col" title={`Turn ${i + 1}: ${score.toFixed(1)} / 3`}>
                <div
                  className="mastery-bar"
                  style={{
                    height: `${Math.max(18, Math.round((score / 3) * 100))}%`,
                    background: score >= 2.1 ? 'var(--clarity)' : score >= 1.2 ? 'var(--teal)' : 'var(--terracotta)',
                  }}
                />
              </div>
            ))
          )}
        </div>
      </div>

      {/* Gemini Reasoning Model Router */}
      <div className="panel-card">
        <div className="panel-card-head">
          <span className="panel-card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Cpu size={13} /> Reasoning Router
          </span>
        </div>
        <div className="tier-segmented" role="radiogroup" aria-label="Model tier">
          {MODEL_TIERS.map((tier) => (
            <button
              key={tier.id}
              type="button"
              id={`tier-btn-${tier.id}`}
              role="radio"
              aria-checked={requestedTier === tier.id}
              className={`tier-btn ${requestedTier === tier.id ? 'selected' : ''}`}
              onClick={() => onTierChange(tier.id)}
            >
              <strong>{tier.name}</strong>
              <span>{tier.desc}</span>
            </button>
          ))}
        </div>
        {activeRoute && (
          <div className="meter-detail" style={{ paddingTop: 2 }}>
            Active: <code style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--teal)' }}>{activeRoute.model}</code>
            <br />
            {activeRoute.reason}
          </div>
        )}
      </div>

      {/* Cheap Smartphone & Low-Bandwidth Data Saver */}
      <div className="panel-card">
        <div className="panel-card-head">
          <span className="panel-card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Wifi size={13} /> Low-Bandwidth
          </span>
        </div>
        <div className="toggle-row">
          <div className="toggle-text">
            <strong>Data-Saver Mode</strong>
            <span>Shorter replies & pauses auto-diagrams</span>
          </div>
          <button
            id="data-saver-toggle"
            type="button"
            role="switch"
            aria-checked={dataSaver}
            className={`switch ${dataSaver ? 'on' : ''}`}
            onClick={onToggleDataSaver}
          />
        </div>
        <div className="saved-kb">
          <span>Est. data saved</span>
          <span>{progress.savedKB > 1024 ? `${(progress.savedKB / 1024).toFixed(1)} MB` : `${progress.savedKB} KB`}</span>
        </div>
      </div>
    </aside>
  );
}

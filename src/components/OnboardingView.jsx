import { ArrowRight, BookOpen, Compass, Mic, ShieldCheck, WifiOff } from 'lucide-react';
import { LANGUAGES } from '../data/languages';
import { TRACKS } from '../data/tracks';

const PIPELINE = [
  {
    model: 'gemini-decision-2',
    role: 'Confusion & Pace Radar',
    desc: 'Zero-output-token calibrated scoring detects confusion, friction type, and mastery after every turn.',
  },
  {
    model: 'gemini-helium · 4-neon · 4-carbon',
    role: 'Adaptive Reasoning Router',
    desc: 'Fast low-data replies on Helium; deep applied mentoring on 4 Neon; PhD proofs on 4 Carbon.',
  },
  {
    model: 'gemini-live-1',
    role: 'Native Voice Tutoring',
    desc: 'Real-time WebRTC speech across 70+ languages with patient pacing and instant barge-in.',
  },
  {
    model: 'transcribe-1 · tts · nano-banana-2.1',
    role: 'Accessibility & Visuals',
    desc: '93-language push-to-talk input, crisp WAV read-aloud for 2G/3G, and chalkboard diagrams.',
  },
];

export default function OnboardingView({
  selectedLang,
  onSelectLang,
  selectedTrack,
  onSelectTrack,
  topic,
  onTopicChange,
  studentName,
  onNameChange,
  onStart,
  progress,
}) {
  const activeTrack = TRACKS.find((t) => t.id === selectedTrack) || TRACKS[0];

  const handleSubmit = (e) => {
    e.preventDefault();
    onStart(topic.trim() || activeTrack.defaultTopic);
  };

  return (
    <main className="onboarding">
      <section className="hero-card" aria-label="Introduction to Sathi">
        <div className="hero-copy">
          <div className="hero-kicker">Education without borders</div>
          <h1 className="hero-title">A patient, PhD-level mentor in every pocket.</h1>
          <p className="hero-lead">
            High-quality mentorship shouldn’t be gated by wealth or geography. Sathi listens in your
            native language, detects the exact moment you feel stuck, slows down with everyday
            analogies, and runs light enough for a budget smartphone.
          </p>
          <div className="hero-stats">
            <div className="hero-stat">
              <strong>10+</strong>
              <span>Native scripts ready</span>
            </div>
            <div className="hero-stat">
              <strong>Live Radar</strong>
              <span>Detects confusion</span>
            </div>
            <div className="hero-stat">
              <strong>Low-Data</strong>
              <span>Built for 2G / 3G</span>
            </div>
            {progress.totalTurns > 0 && (
              <div className="hero-stat">
                <strong>{progress.totalTurns}</strong>
                <span>Saved turns offline</span>
              </div>
            )}
          </div>
        </div>
        <div className="hero-media">
          <img
            src="/assets/hero.jpg"
            alt="A smiling student studying peacefully from a simple smartphone and notebook by a warm lantern"
          />
        </div>
      </section>

      <section className="setup-section" aria-labelledby="lang-heading">
        <div className="section-header">
          <div>
            <div className="section-step">Step 1</div>
            <h2 id="lang-heading" className="section-title">Choose your native language</h2>
          </div>
          <span className="section-hint">Sathi explains, speaks, and transcribes in this language.</span>
        </div>
        <div className="language-grid" role="radiogroup" aria-label="Native language">
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              id={`lang-btn-${lang.code}`}
              role="radio"
              aria-checked={selectedLang === lang.code}
              className={`lang-option ${selectedLang === lang.code ? 'selected' : ''}`}
              onClick={() => onSelectLang(lang.code)}
            >
              <span className="lang-native" dir={lang.dir}>{lang.native}</span>
              <span className="lang-en">{lang.name}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="setup-section" aria-labelledby="track-heading">
        <div className="section-header">
          <div>
            <div className="section-step">Step 2</div>
            <h2 id="track-heading" className="section-title">Who is learning today?</h2>
          </div>
          <span className="section-hint">Changes analogies, pacing, and which Gemini model routes automatically.</span>
        </div>
        <div className="track-grid">
          {TRACKS.map((track) => {
            const isSelected = selectedTrack === track.id;
            return (
              <article
                key={track.id}
                id={`track-card-${track.id}`}
                className={`track-card ${isSelected ? 'selected' : ''}`}
                onClick={() => {
                  onSelectTrack(track.id);
                  if (!track.topics.includes(topic)) {
                    onTopicChange(track.defaultTopic);
                  }
                }}
                style={{ cursor: 'pointer' }}
              >
                <div className="track-thumb">
                  <img src={track.image} alt={track.title} loading="lazy" />
                </div>
                <div className="track-body">
                  <span className="track-label">{track.label}</span>
                  <h3 className="track-title">{track.title}</h3>
                  <p className="track-desc">{track.description}</p>
                  <div className="track-topics">
                    {track.topics.map((t) => (
                      <button
                        key={t}
                        type="button"
                        className={`topic-pill ${isSelected && topic === t ? 'selected' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectTrack(track.id);
                          onTopicChange(t);
                        }}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="setup-section" aria-labelledby="launch-heading">
        <h2 id="launch-heading" className="sr-only">Start your tutoring session</h2>
        <form className="launch-bar" onSubmit={handleSubmit}>
          <div className="launch-inputs">
            <input
              id="student-name-input"
              className="text-input"
              type="text"
              placeholder="Your first name (optional)"
              value={studentName}
              onChange={(e) => onNameChange(e.target.value)}
              style={{ maxWidth: '210px' }}
            />
            <input
              id="topic-input"
              className="text-input"
              type="text"
              placeholder="Or type any topic, exam, or question..."
              value={topic}
              onChange={(e) => onTopicChange(e.target.value)}
            />
          </div>
          <button id="start-tutor-btn" type="submit" className="btn-primary">
            <BookOpen size={18} />
            Start Mentoring
            <ArrowRight size={17} />
          </button>
        </form>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '16px',
            fontSize: '12.5px',
            color: 'var(--ink-muted)',
            padding: '0 6px',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Mic size={14} /> Voice & push-to-talk ready
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Compass size={14} /> Socratic pace adapts live
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <WifiOff size={14} /> Offline shell & local progress
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={14} /> Ephemeral voice tokens (key stays on server)
          </span>
        </div>
      </section>

      <section className="setup-section" aria-labelledby="pipeline-heading">
        <div className="section-header">
          <div>
            <div className="section-step">Under the hood</div>
            <h2 id="pipeline-heading" className="section-title">Orchestrating the best Gemini models</h2>
          </div>
        </div>
        <div className="pipeline-strip">
          {PIPELINE.map((item) => (
            <div key={item.model} className="pipeline-item">
              <div className="pipeline-model">{item.model}</div>
              <div className="pipeline-role">{item.role}</div>
              <p className="pipeline-desc">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

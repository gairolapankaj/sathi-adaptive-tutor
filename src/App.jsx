import { useEffect, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import OnboardingView from './components/OnboardingView';
import TutorWorkspace from './components/TutorWorkspace';
import AdaptationPanel from './components/AdaptationPanel';
import LiveVoiceModal from './components/LiveVoiceModal';
import ModelSettingsModal from './components/ModelSettingsModal';
import { getLanguage } from './data/languages';
import { getTrack } from './data/tracks';
import {
  generateOfflineReply,
  getOfflineRoute,
  simulateDecisionAssessment,
} from './data/offlineTutor';
import { fetchServerStatus, streamTutorTurn } from './utils/api';
import { loadPrefs, loadProgress, savePrefs, saveProgress } from './utils/storage';

export default function App() {
  const initialPrefs = loadPrefs();
  const [view, setView] = useState('onboarding'); // onboarding | workspace
  const [language, setLanguage] = useState(initialPrefs.language || 'en');
  const [persona, setPersona] = useState(initialPrefs.persona || 'school');
  const [topic, setTopic] = useState(initialPrefs.topic || getTrack(initialPrefs.persona || 'school').defaultTopic);
  const [studentName, setStudentName] = useState(initialPrefs.studentName || '');
  const [dataSaver, setDataSaver] = useState(Boolean(initialPrefs.dataSaver));
  const [requestedTier, setRequestedTier] = useState('auto');

  const [serverStatus, setServerStatus] = useState({ liveConfigured: false, mode: 'offline_sandbox', models: {} });
  const [progress, setProgress] = useState(() => loadProgress());

  const [messages, setMessages] = useState([]);
  const [interactionId, setInteractionId] = useState(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [assessment, setAssessment] = useState(null);
  const [activeRoute, setActiveRoute] = useState(null);

  const [radarOpen, setRadarOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    fetchServerStatus().then(setServerStatus);
  }, []);

  useEffect(() => {
    savePrefs({ language, persona, topic, studentName, dataSaver });
  }, [language, persona, topic, studentName, dataSaver]);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const handleDataSaved = (kb) => {
    setProgress((prev) => ({ ...prev, savedKB: prev.savedKB + kb }));
  };

  const startSession = (chosenTopic) => {
    const cleanTopic = chosenTopic.trim() || getTrack(persona).defaultTopic;
    const langInfo = getLanguage(language);
    setTopic(cleanTopic);
    setInteractionId(null);
    setAssessment(null);
    setActiveRoute(null);
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        model: serverStatus.liveConfigured ? 'gemini-helium' : 'offline-sandbox',
        text: `${langInfo.greeting}\n\nToday’s focus: ${cleanTopic}. What feels clear already — or which part would you like to unpack first?`,
      },
    ]);
    setProgress((prev) => ({
      ...prev,
      sessionsCount: prev.sessionsCount + 1,
      lastTopic: cleanTopic,
    }));
    setView('workspace');
  };

  const handleSendMessage = async ({ text, attachment }) => {
    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: text || 'Please check this photo of my work.',
      imageUrl: attachment?.dataUrl || null,
    };
    const assistantId = `a-${Date.now() + 1}`;
    const placeholderMsg = {
      id: assistantId,
      role: 'assistant',
      model: '',
      text: '',
    };

    const recentContext = messages
      .slice(-4)
      .map((m) => `${m.role === 'user' ? 'Student' : 'Sathi'}: ${m.text}`)
      .join('\n');

    setMessages((prev) => [...prev, userMsg, placeholderMsg]);
    setIsStreaming(true);

    if (dataSaver) {
      handleDataSaved(14);
    }

    const updateProgressWithScore = (score) => {
      setProgress((prev) => ({
        ...prev,
        totalTurns: prev.totalTurns + 1,
        masteryHistory: [...(prev.masteryHistory || []), score].slice(-20),
      }));
    };

    // Live Gemini API streaming path
    if (serverStatus.liveConfigured) {
      let streamedText = '';
      try {
        await streamTutorTurn(
          {
            message: text,
            image: attachment ? { data: attachment.base64, mimeType: attachment.mimeType } : null,
            previousInteractionId: interactionId,
            persona,
            language,
            topic,
            recentContext,
            dataSaver,
            studentName,
            requestedTier,
          },
          {
            onAssessment: (a) => {
              setAssessment(a);
              updateProgressWithScore(a.concept_mastery_score ?? 1);
            },
            onRoute: (route) => {
              setActiveRoute(route);
              setMessages((prev) =>
                prev.map((m) => (m.id === assistantId ? { ...m, model: route.model } : m))
              );
            },
            onDelta: (chunk) => {
              streamedText += chunk;
              setMessages((prev) =>
                prev.map((m) => (m.id === assistantId ? { ...m, text: streamedText } : m))
              );
            },
            onDone: (info) => {
              if (info.interactionId) setInteractionId(info.interactionId);
            },
            onError: (err) => {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, text: streamedText || `Could not reach Gemini right now: ${err.message}` }
                    : m
                )
              );
            },
          }
        );
      } catch (err) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, text: streamedText || `Network error: ${err.message}` }
              : m
          )
        );
      } finally {
        setIsStreaming(false);
      }
      return;
    }

    // Honest Offline Sandbox simulation path (zero fake API calls!)
    const simAssessment = simulateDecisionAssessment({
      message: text,
      hasImage: Boolean(attachment),
    });
    const simRoute = getOfflineRoute(persona, simAssessment, dataSaver);
    const fullReply = generateOfflineReply({
      language,
      persona,
      topic,
      assessment: simAssessment,
      hasImage: Boolean(attachment),
    });

    await new Promise((r) => setTimeout(r, 340));
    setAssessment(simAssessment);
    setActiveRoute(simRoute);
    updateProgressWithScore(simAssessment.concept_mastery_score);

    // Smooth word-by-word streaming cadence so it feels responsive and natural
    const tokens = fullReply.split(/(\s+)/);
    let built = '';
    setMessages((prev) =>
      prev.map((m) => (m.id === assistantId ? { ...m, model: `${simRoute.model} (sandbox)` } : m))
    );
    for (let i = 0; i < tokens.length; i += 2) {
      built += (tokens[i] || '') + (tokens[i + 1] || '');
      const snapshot = built;
      setMessages((prev) =>
        prev.map((m) => (m.id === assistantId ? { ...m, text: snapshot } : m))
      );
      await new Promise((r) => setTimeout(r, 22));
    }
    setIsStreaming(false);
  };

  return (
    <>
      <header className="topbar">
        <button
          type="button"
          className="topbar-brand"
          onClick={() => setView('onboarding')}
          aria-label="Sathi home"
        >
          <div className="brand-mark">S</div>
          <div>
            <span className="brand-name">Sathi</span>
            <span className="brand-sub">Adaptive PhD-level mentor</span>
          </div>
        </button>

        <div className="topbar-actions">
          <button
            id="model-status-btn"
            type="button"
            className={`chip-btn ${serverStatus.liveConfigured ? 'active' : 'warn'}`}
            onClick={() => setSettingsOpen(true)}
          >
            <span className={`status-dot ${serverStatus.liveConfigured ? '' : 'sandbox'}`} />
            <span>{serverStatus.liveConfigured ? 'Live Gemini' : 'Offline Sandbox'}</span>
          </button>
          <button
            type="button"
            className="chip-btn"
            onClick={() => setSettingsOpen(true)}
            aria-label="Inspect Gemini model pipeline"
          >
            <SlidersHorizontal size={14} />
            <span className="chip-label-desktop">Models</span>
          </button>
        </div>
      </header>

      {view === 'onboarding' ? (
        <OnboardingView
          selectedLang={language}
          onSelectLang={setLanguage}
          selectedTrack={persona}
          onSelectTrack={setPersona}
          topic={topic}
          onTopicChange={setTopic}
          studentName={studentName}
          onNameChange={setStudentName}
          onStart={startSession}
          progress={progress}
        />
      ) : (
        <main className="workspace">
          <TutorWorkspace
            messages={messages}
            isStreaming={isStreaming}
            assessment={assessment}
            activeRoute={activeRoute}
            language={language}
            persona={persona}
            topic={topic}
            dataSaver={dataSaver}
            liveConfigured={serverStatus.liveConfigured}
            onSendMessage={handleSendMessage}
            onBackHome={() => setView('onboarding')}
            onOpenVoice={() => setVoiceOpen(true)}
            onOpenRadar={() => setRadarOpen(true)}
            onDataSaved={handleDataSaved}
          />
          <AdaptationPanel
            assessment={assessment}
            activeRoute={activeRoute}
            requestedTier={requestedTier}
            onTierChange={setRequestedTier}
            dataSaver={dataSaver}
            onToggleDataSaver={() => setDataSaver((d) => !d)}
            progress={progress}
            isOpen={radarOpen}
            onClose={() => setRadarOpen(false)}
          />
        </main>
      )}

      <LiveVoiceModal
        isOpen={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        liveConfigured={serverStatus.liveConfigured}
        persona={persona}
        language={language}
        topic={topic}
      />

      <ModelSettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        status={serverStatus}
      />
    </>
  );
}

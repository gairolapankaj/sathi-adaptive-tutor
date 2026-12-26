/**
 * Sathi Multi-Model Gemini Pipeline
 * Uses the latest official @google/genai SDK (v3.12+):
 *  - gemini-decision-2 (v1beta)   : Calibrated zero-output-token confusion, type, pace & mastery scoring
 *  - gemini-helium (default)      : Fast, token-efficient everyday Socratic tutoring
 *  - gemini-4-neon (deep)         : Multi-step applied mastery & career retraining labs
 *  - gemini-4-carbon (phd)        : Rigorous PhD derivations, scientific proofs & debugging
 *  - gemini-live-1 (v1beta)       : Real-time bidirectional voice tutoring with ephemeral auth_tokens
 *  - gemini-3.8-flash-lite-tts    : Low-bandwidth native-language spoken audio (WAV)
 *  - gemini-transcribe-1 (v1beta) : Voice question transcription across 93 languages
 *  - gemini-nano-banana-2.1       : On-demand visual chalkboard concept diagrams
 */

import { GoogleGenAI } from '@google/genai';
import {
  LANGUAGE_LABELS,
  buildDiagramPrompt,
  buildLiveVoiceSystemPrompt,
  buildTutorSystemPrompt,
} from './prompts.mjs';

export const MODELS = {
  fast: process.env.SATHI_MODEL_FAST || 'gemini-helium',
  deep: process.env.SATHI_MODEL_DEEP || 'gemini-4-neon',
  phd: process.env.SATHI_MODEL_PHD || 'gemini-4-carbon',
  decision: process.env.SATHI_MODEL_DECISION || 'gemini-decision-2',
  live: process.env.SATHI_MODEL_LIVE || 'gemini-live-1',
  tts: process.env.SATHI_MODEL_TTS || 'gemini-3.8-flash-lite-tts',
  transcribe: process.env.SATHI_MODEL_TRANSCRIBE || 'gemini-transcribe-1',
  image: process.env.SATHI_MODEL_IMAGE || 'gemini-nano-banana-2.1',
};

const MASTERY_LEVELS = [
  'Needs gentle foundation',
  'Building intuition',
  'Applying independently',
  'Strong mastery',
];

export function hasApiKey() {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim() && key.trim() !== 'your_gemini_api_key_here');
}

function getClient(apiVersion = 'v1') {
  if (!hasApiKey()) {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    err.statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: { apiVersion, timeout: 120_000 },
  });
}

/**
 * Smart Model Router: chooses the best Gemini model for this exact turn.
 */
export function selectTutorModel({
  requestedTier = 'auto',
  persona = 'school',
  message = '',
  confusion = null,
  dataSaver = false,
  hasImage = false,
}) {
  if (requestedTier === 'phd') {
    return { model: MODELS.phd, thinkingLevel: 'high', tierLabel: 'PhD Proof Engine', reason: 'Manual PhD depth selected' };
  }
  if (requestedTier === 'deep') {
    return { model: MODELS.deep, thinkingLevel: 'medium', tierLabel: 'Deep Mentor', reason: 'Deep synthesis mode selected' };
  }
  if (requestedTier === 'fast') {
    return { model: MODELS.fast, thinkingLevel: 'low', tierLabel: 'Lite Fast Mentor', reason: 'Low-bandwidth fast mode selected' };
  }

  // Auto routing based on task complexity, persona, bandwidth, and confusion telemetry
  const lower = message.toLowerCase();
  const isHardProof =
    /\b(prove|proof|derive|derivation|theorem|eigenvalue|hamiltonian|lagrangian|big-o|complexity|dp|dynamic programming|asymptotic|bayesian|differential equation|integral|stochastic|compiler|race condition)\b/.test(lower);

  if (persona === 'phd' || (isHardProof && !dataSaver)) {
    return {
      model: MODELS.phd,
      thinkingLevel: dataSaver ? 'medium' : 'high',
      tierLabel: 'PhD Proof Engine',
      reason: isHardProof ? 'Detected proof/derivation request' : 'PhD researcher profile',
    };
  }

  if (hasImage || persona === 'career' || (confusion && confusion.is_confused >= 0.65 && !dataSaver)) {
    return {
      model: MODELS.deep,
      thinkingLevel: dataSaver ? 'low' : 'medium',
      tierLabel: 'Deep Mentor',
      reason: hasImage
        ? 'Visual homework analysis'
        : confusion?.is_confused >= 0.65
          ? 'High confusion — upgrading to deeper diagnostic reasoning'
          : 'Applied career retraining depth',
    };
  }

  return {
    model: MODELS.fast,
    thinkingLevel: 'low',
    tierLabel: 'Lite Fast Mentor',
    reason: dataSaver ? 'Data-Saver ultra-efficient mode' : 'Fast everyday Socratic pacing',
  };
}

/**
 * Calibrated confusion, misconception, pace, and mastery scoring via gemini-decision-2.
 * Evaluates all 4 educational signals in a single 0-output-token pass!
 */
export async function assessStudentState({ message, topic, recentContext = '', image = null }) {
  const ai = getClient('v1beta');

  const inputBlocks = [];
  if (image?.data && image?.mimeType) {
    inputBlocks.push({
      type: 'image',
      mime_type: image.mimeType,
      data: image.data,
      resolution: 'medium',
    });
  }

  const promptText = `Topic: ${topic}
Recent tutor/student context:
${recentContext || '(start of session)'}

Latest student message:
"${message || '(Student uploaded a photo of their work with no text.)'}"`;

  inputBlocks.push({ type: 'text', text: promptText });

  const result = await ai.decisions.create({
    model: MODELS.decision,
    input: inputBlocks,
    questions: {
      is_confused: {
        type: 'noul',
        instructions:
          'Is the student currently confused, stuck, uncertain, or showing a misconception or error in their reasoning/work?',
      },
      confusion_type: {
        type: 'choice',
        instructions: 'Classify the single most likely learning friction point in the student message.',
        criteria: {
          none: 'Student is clear, curious, asking an open exploration question, or answering accurately.',
          vocabulary_gap: 'Student does not understand a specific technical term, symbol, or language phrasing.',
          conceptual_misconception: 'Student holds an incorrect mental model or mixes up cause and effect.',
          math_step_error: 'Student made an arithmetic, algebra, unit, or procedural step mistake.',
          overwhelmed: 'Student expresses frustration, feeling lost, too much info, or going too fast.',
        },
      },
      pace_adjustment: {
        type: 'choice',
        instructions: 'What pacing strategy should a patient PhD mentor choose next?',
        criteria: {
          slow_down_analogy: 'Slow down, validate gently, use a simpler everyday analogy, ask one tiny check question.',
          steady_socratic: 'Continue step-by-step Socratic guidance at a comfortable pace.',
          level_up_challenge: 'Student shows strong grasp — introduce a deeper connection or transfer challenge.',
        },
      },
      concept_mastery: {
        type: 'score',
        instructions: 'Rate the student current conceptual mastery of the topic based on this message and context.',
        criteria: MASTERY_LEVELS,
      },
    },
  });

  const answers = result.answers || {};
  const isConfused = answers.is_confused?.type === 'noul' ? answers.is_confused.noul : 0.2;
  const confusedConfidence = answers.is_confused?.confidence ?? 0.5;
  const confusionType = answers.confusion_type?.type === 'choice' ? answers.confusion_type.choice : 'none';
  const paceAdjustment = answers.pace_adjustment?.type === 'choice' ? answers.pace_adjustment.choice : 'steady_socratic';
  const masteryScore = answers.concept_mastery?.type === 'score' ? answers.concept_mastery.score : 1;
  const masteryConfidence = answers.concept_mastery?.confidence ?? 0.5;
  const roundedIdx = Math.max(0, Math.min(MASTERY_LEVELS.length - 1, Math.round(masteryScore)));

  return {
    source: MODELS.decision,
    is_confused: Number(isConfused.toFixed(3)),
    is_confused_confidence: Number(confusedConfidence.toFixed(3)),
    confusion_type: confusionType,
    pace_adjustment: paceAdjustment,
    concept_mastery_score: Number(masteryScore.toFixed(2)),
    concept_mastery_max: 3,
    concept_mastery_confidence: Number(masteryConfidence.toFixed(3)),
    concept_mastery_label: MASTERY_LEVELS[roundedIdx],
    mastery_probabilities: answers.concept_mastery?.probabilities || null,
  };
}

/**
 * Stream an adaptive Socratic tutor turn via the Interactions API.
 */
export async function streamTutorReply({
  message,
  image = null,
  previousInteractionId = null,
  persona = 'school',
  language = 'en',
  topic = 'General Learning',
  confusion = null,
  dataSaver = false,
  studentName = '',
  requestedTier = 'auto',
}) {
  const ai = getClient('v1');
  const route = selectTutorModel({
    requestedTier,
    persona,
    message,
    confusion,
    dataSaver,
    hasImage: Boolean(image?.data),
  });

  const systemInstruction = buildTutorSystemPrompt({
    persona,
    language,
    topic,
    confusion,
    dataSaver,
    studentName,
  });

  const userContent = [];
  if (image?.data && image?.mimeType) {
    userContent.push({
      type: 'image',
      mime_type: image.mimeType,
      data: image.data,
    });
  }
  userContent.push({
    type: 'text',
    text: message || 'Please carefully examine this photo of my work. Praise what is right, gently spot any misconception, and guide me with one next step.',
  });

  const stream = await ai.interactions.create({
    model: route.model,
    input: userContent.length === 1 && !image ? message : userContent,
    system_instruction: systemInstruction,
    previous_interaction_id: previousInteractionId || undefined,
    generation_config: {
      thinking_level: route.thinkingLevel,
    },
    stream: true,
    store: true,
  });

  return { stream, route };
}

/**
 * Mint an interaction-scoped ephemeral token for browser WebRTC live voice tutoring.
 * API key never leaves the server!
 */
export async function createLiveVoiceSession({ persona = 'school', language = 'en', topic = 'General Learning' }) {
  const ai = getClient('v1beta');
  const lang = LANGUAGE_LABELS[language] || LANGUAGE_LABELS.en;
  const systemInstruction = buildLiveVoiceSystemPrompt({ persona, language, topic });

  const interaction = await ai.interactions.create({
    model: MODELS.live,
    store: false,
    system_instruction: systemInstruction,
    generation_config: {
      thinking_level: 'low',
      speech_config: [{ voice: 'Fola', language: lang.bcp47 }],
    },
  });

  const token = await ai.interactions.authTokens.create(interaction.id);

  return {
    interactionId: interaction.id,
    authToken: token.auth_token,
    model: MODELS.live,
    language: lang.bcp47,
    voice: 'Fola',
  };
}

/**
 * Generate crisp low-bandwidth native-language speech audio (WAV) via gemini-3.8-flash-lite-tts.
 */
export async function synthesizeTutorSpeech({ text, language = 'en', voice = 'Fola' }) {
  const ai = getClient('v1beta');
  const lang = LANGUAGE_LABELS[language] || LANGUAGE_LABELS.en;
  const cleanText = String(text || '')
    .replace(/[*_`#]+/g, '')
    .trim()
    .slice(0, 1200);

  if (!cleanText) {
    const err = new Error('Text is required for speech synthesis.');
    err.statusCode = 400;
    throw err;
  }

  const interaction = await ai.interactions.create({
    model: MODELS.tts,
    input: [
      {
        type: 'text',
        text: cleanText,
        annotations: [
          {
            type: 'speech_metadata',
            style: `Warm, patient, clear mentor speaking ${lang.name} at a gentle pace for a learner on a smartphone.`,
          },
        ],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [{ voice, language: lang.bcp47 }],
    },
  });

  if (!interaction.output_audio?.data) {
    throw new Error('No audio returned by Gemini TTS.');
  }

  return {
    audioBase64: interaction.output_audio.data,
    mimeType: interaction.output_audio.mime_type || 'audio/wav',
    model: MODELS.tts,
  };
}

/**
 * Transcribe push-to-talk audio in 93 languages via gemini-transcribe-1.
 */
export async function transcribeStudentAudio({ audioBase64, mimeType = 'audio/webm', language = 'en', topic = '' }) {
  const ai = getClient('v1beta');
  const lang = LANGUAGE_LABELS[language] || LANGUAGE_LABELS.en;
  const customVocab = [
    'Sathi',
    'photosynthesis',
    'Ohm',
    'voltage',
    'ampere',
    'fraction',
    'denominator',
    'Python',
    'recursion',
    'derivative',
    'integral',
    'solar',
    'inverter',
    topic,
  ].filter(Boolean);

  const interaction = await ai.interactions.create({
    model: MODELS.transcribe,
    input: [
      {
        type: 'audio',
        data: audioBase64,
        mime_type: mimeType,
      },
    ],
    generation_config: {
      transcription_config: {
        mode: 'smart',
        language_codes: [lang.bcp47],
        custom_vocabulary: customVocab.slice(0, 50),
      },
    },
  });

  return {
    text: (interaction.output_text || '').trim(),
    model: MODELS.transcribe,
    language: lang.bcp47,
  };
}

/**
 * Generate an on-demand clean textbook chalkboard diagram via Nano Banana 2.1.
 */
export async function generateConceptDiagram({ concept, persona = 'school', language = 'en' }) {
  const ai = getClient('v1beta');
  const prompt = buildDiagramPrompt({ concept, persona, language });

  const interaction = await ai.interactions.create({
    model: MODELS.image,
    input: prompt,
    response_modalities: ['text', 'image'],
    response_format: {
      type: 'image',
      aspect_ratio: '4:3',
      image_size: '1K',
    },
  });

  if (!interaction.output_image?.data) {
    throw new Error('No diagram image returned.');
  }

  return {
    imageBase64: interaction.output_image.data,
    mimeType: interaction.output_image.mime_type || 'image/png',
    caption: interaction.output_text || concept,
    model: MODELS.image,
  };
}

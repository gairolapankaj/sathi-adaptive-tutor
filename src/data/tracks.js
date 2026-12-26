export const TRACKS = [
  {
    id: 'school',
    label: 'Foundations & Rural School',
    title: 'Curious School Learner',
    description:
      'Patient, story-driven explanations grounded in everyday life — designed for shared or budget smartphones and low-data networks.',
    image: '/assets/track-school.jpg',
    topics: [
      'Fractions & Ratios',
      'Photosynthesis & Plants',
      'Newton’s Laws of Motion',
      'Simple Equations (Algebra)',
    ],
    defaultTopic: 'Fractions & Ratios',
  },
  {
    id: 'career',
    label: 'Workforce Retraining',
    title: 'Mid-Career Switcher',
    description:
      'Dignified, hands-on coaching connecting every concept directly to real jobs — solar tech, nursing math, Python, and data literacy.',
    image: '/assets/track-career.jpg',
    topics: [
      'Solar & Ohm’s Law Basics',
      'Python Loops & Functions',
      'Nursing Dosage Math',
      'SQL & Spreadsheets',
    ],
    defaultTopic: 'Solar & Ohm’s Law Basics',
  },
  {
    id: 'phd',
    label: 'Frontier Mastery',
    title: 'University & PhD Depth',
    description:
      'Rigorous derivations, scientific proofs, algorithmic complexity, and edge-case interrogation powered by Gemini 4 Carbon.',
    image: '/assets/track-phd.jpg',
    topics: [
      'Dynamic Programming & Proofs',
      'Bayesian Inference',
      'Gradient Descent Geometry',
      'Thermodynamics & Entropy',
    ],
    defaultTopic: 'Bayesian Inference',
  },
];

export const getTrack = (id) => TRACKS.find((t) => t.id === id) || TRACKS[0];

export const QUICK_PROMPTS_BY_PACE = {
  steady: [
    'I think I get it — test me!',
    'I am confused about this step',
    'Give me a real-life example',
    'Explain it more simply',
  ],
  confused: [
    'That analogy helps! Let me try again',
    'Still stuck on one word',
    'Show me a tiny step-by-step example',
    'Switch to slower pace',
  ],
  challenge: [
    'Give me a harder edge case',
    'Show the formal proof / formula',
    'How does this break in real life?',
    'Quiz me with a practical problem',
  ],
};

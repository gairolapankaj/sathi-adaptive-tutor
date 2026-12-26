/**
 * Honest Offline Sandbox Tutor Engine.
 * Runs locally when GEMINI_API_KEY is not configured on the server, mirroring
 * the exact gemini-decision-2 assessment schema and adaptive pedagogy shifts
 * so every UI workflow is immediately testable.
 */

const MASTERY_LEVELS = [
  'Needs gentle foundation',
  'Building intuition',
  'Applying independently',
  'Strong mastery',
];

const CONFUSION_PATTERNS =
  /\b(confused|stuck|lost|don't get|dont get|do not understand|hard|difficult|why|how does|wait|wrong|error|mistake|huh|what\?|slow down|simpler|help|samajh nahi|कठिन|समझ नहीं|புரியவில்லை|বুঝতে পারছি না|అర్థం కాలేదు|कळत नाही|sielewi|no entiendo|confuso|comprends pas|لا أفهم|صعب)\b/i;

const VOCAB_PATTERNS =
  /\b(word|term|meaning|what is a|denominator|numerator|voltage|ohm|ampere|entropy|posterior|prior|recursion|chlorophyll|define)\b/i;

const MATH_PATTERNS =
  /\b(\d+\s*[+\-*/=]\s*\d+|calculate|solve|step|formula|equation|divide|multiply|add|fraction|dose|mg|ml|watt|volt)\b/i;

const MASTERY_PATTERNS =
  /\b(got it|makes sense|because|therefore|i think the answer|so if|understood|easy|next|harder|challenge|prove|edge case|test me|quiz me|समझ गया|புரிந்தது|বুঝেছি|entendí|nimeelewa)\b/i;

export function simulateDecisionAssessment({ message = '', hasImage = false }) {
  const text = (message || '').trim();
  const confused = CONFUSION_PATTERNS.test(text);
  const vocab = VOCAB_PATTERNS.test(text);
  const math = MATH_PATTERNS.test(text);
  const mastery = MASTERY_PATTERNS.test(text);

  let is_confused = 0.22;
  let confusion_type = 'none';
  let pace_adjustment = 'steady_socratic';
  let concept_mastery_score = 1.6;

  if (confused) {
    is_confused = text.includes('still') || text.includes('lost') || text.includes('overwhelmed') ? 0.84 : 0.69;
    confusion_type = vocab ? 'vocabulary_gap' : math ? 'math_step_error' : 'conceptual_misconception';
    pace_adjustment = 'slow_down_analogy';
    concept_mastery_score = 0.85;
  } else if (mastery && !hasImage) {
    is_confused = 0.11;
    confusion_type = 'none';
    pace_adjustment = 'level_up_challenge';
    concept_mastery_score = 2.65;
  } else if (hasImage) {
    is_confused = 0.42;
    confusion_type = 'math_step_error';
    pace_adjustment = 'steady_socratic';
    concept_mastery_score = 1.45;
  } else if (vocab) {
    is_confused = 0.56;
    confusion_type = 'vocabulary_gap';
    pace_adjustment = 'slow_down_analogy';
    concept_mastery_score = 1.1;
  }

  const idx = Math.max(0, Math.min(3, Math.round(concept_mastery_score)));
  return {
    source: 'offline-heuristic (mirrors gemini-decision-2)',
    is_confused,
    is_confused_confidence: 0.78,
    confusion_type,
    pace_adjustment,
    concept_mastery_score,
    concept_mastery_max: 3,
    concept_mastery_confidence: 0.76,
    concept_mastery_label: MASTERY_LEVELS[idx],
    mastery_probabilities: null,
  };
}

const NATIVE_TEMPLATES = {
  hi: {
    slow: (topic) =>
      `बिल्कुल चिंता मत कीजिए — ${topic} में यहाँ अटकना बहुत स्वाभाविक है। चलिए इसे बिल्कुल छोटे हिस्से में तोड़ते हैं।\n\nसोचिए घर में पानी की टंकी और पाइप की तरह: अगर पाइप चौड़ा है, तो पानी आसानी से बहता है। बस यही मूल नियम है!\n\nछोटा सवाल: अभी कौन-सा एक शब्द या कदम सबसे ज़्यादा उलझन भरा लग रहा है?`,
    steady: (topic) =>
      `बहुत अच्छा सवाल है! आप ${topic} को सही दिशा में सोच रहे हैं।\n\nमुख्य बात यह है कि हम पहले परिणाम (effect) से पहले कारण (cause) को देखें। जब आप रूल रटने के बजाय "क्यों" समझते हैं, तो कठिन सवाल भी आसान लगने लगते हैं।\n\nअपने शब्दों में बताइए: इस नियम का एक उदाहरण आप अपने आस-पास कहाँ देखते हैं?`,
    challenge: (topic) =>
      `शानदार! ${topic} पर आपकी पकड़ मज़बूत हो रही है। चलिए एक थोड़ा गहरा सवाल आज़माते हैं।\n\nसोचिए अगर इसकी एक मुख्य शर्त (assumption) आधी कर दी जाए या हटा दी जाए, तो पूरा नतीजा कैसे बदलेगा?\n\nअपना अंदाज़ा बताइए — हम मिलकर जांचेंगे!`,
  },
  ta: {
    slow: (topic) =>
      `கவலைப்படாதீர்கள் — ${topic}-இல் இந்த இடத்தில் குழப்பம் வருவது மிகவும் இயல்புதான். இதை ஒரு சிறிய, எளிய உதாரணமாகப் பிரித்துப் பார்ப்போம்.\n\nவீட்டுத் தண்ணீர்க் குழாயை நினைத்துப் பாருங்கள்: குழாய் அகலமாக இருந்தால் தண்ணீர் எளிதாகப் பாயும். அதே அடிப்படைதான் இங்கும்!\n\nசின்ன கேள்வி: இந்தப் படியில் எந்த ஒரு சொல் உங்களுக்கு இன்னும் புரியவில்லை?`,
    steady: (topic) =>
      `மிகவும் நல்ல சிந்தனை! ${topic}-இல் நீங்கள் சரியான பாதையில் செல்கிறீர்கள்.\n\nசூத்திரத்தை மனப்பாடம் செய்வதைவிட, அது ஏன் அப்படி வேலை செய்கிறது என்பதைப் புரிந்துகொண்டால் எந்தக் கேள்வியையும் எதிர்கொள்ளலாம்.\n\nஉங்கள் சொந்த வார்த்தைகளில்: இதற்கு உங்கள் அன்றாட வாழ்க்கையிலிருந்து ஒரு உதாரணம் சொல்ல முடியுமா?`,
    challenge: (topic) =>
      `சிறப்பு! ${topic}-இல் உங்கள் புரிதல் நன்றாக வளர்ந்திருக்கிறது. இப்போது ஒரு சவாலான கேள்வி:\n\nஇதன் முக்கிய நிபந்தனையை மாற்றினால், முடிவு எப்படி மாறும் என்று நினைக்கிறீர்கள்?`,
  },
  es: {
    slow: (topic) =>
      `No te preocupes en absoluto: es totalmente normal trabarse aquí en ${topic}. Vamos a dividirlo en una sola pieza pequeña.\n\nImagina agua pasando por una manguera: si la manguera es más ancha, el agua fluye con menos esfuerzo. Esa misma idea sencilla gobierna el paso que estamos viendo.\n\nPregunta rápida: ¿cuál es la única palabra o parte que te suena más confusa ahora mismo?`,
    steady: (topic) =>
      `¡Excelente intuición! Vas por muy buen camino con ${topic}.\n\nEn lugar de memorizar la fórmula, fijémonos en la relación de causa y efecto. Cuando ves el "por qué", resolver problemas nuevos se vuelve natural.\n\nEn tus propias palabras, ¿dónde ves un ejemplo parecido en la vida diaria?`,
    challenge: (topic) =>
      `¡Brillante! Se nota que dominas la base de ${topic}. Subamos un nivel:\n\n¿Qué pasaría con el resultado si una de las condiciones principales cambiara a la mitad o fallara en la práctica?`,
  },
  sw: {
    slow: (topic) =>
      `Usijali kabisa — ni kawaida kukwama hapa kwenye ${topic}. Hebu tugawanye kipande kimoja kidogo.\n\nFikiria maji yanayotiririka kwenye bomba: bomba pana linaruhusu maji kupita kwa urahisi. Hiyo ndiyo kanuni rahisi nyuma ya hatua hii.\n\nSwali dogo: ni neno lipi au hatua ipi moja inayokutatiza zaidi sasa?`,
    steady: (topic) =>
      `Wazo zuri sana! Unaelekea njia sahihi kabisa katika ${topic}.\n\nBadala ya kukariri kanuni tu, tuangalie sababu na matokeo. Ukielewa "kwa nini", maswali magumu yanakuwa rahisi.\n\nKwa maneno yako mwenyewe, unaweza kutoa mfano mmoja wa karibu na maisha yako ya kila siku?`,
    challenge: (topic) =>
      `Hongera! Unaonyesha uelewa mzuri sana wa ${topic}. Jaribu changamoto hii ndogo:\n\nMatokeo yangebadilikaje ikiwa sharti moja muhimu lingepunguzwa au kuondolewa?`,
  },
  en: {
    slow: (topic, persona) => {
      if (persona === 'career') {
        return `Totally fair to pause here — ${topic} trips up even experienced technicians at first. Let's shrink it to one simple picture.\n\nThink of water flowing through a pipe from a rooftop tank:\n• Height of the tank = push (voltage)\n• Flow rate = current\n• Narrow valve = resistance\n\nOnce you see that picture, the math stops feeling like memorization.\n\nTiny check-in: if you squeeze the valve tighter (more resistance), does the water flow faster or slower?`;
      }
      if (persona === 'phd') {
        return `Good catch pausing here — the notation in ${topic} often hides a very clean intuition. Let's drop the symbols for 15 seconds.\n\nAsk just one thing: before we see any new evidence, what is our starting belief? After we see one real clue, we simply re-weight the possibilities that best explain that clue.\n\nWhich single step felt abrupt — the intuition, or the algebraic rearrangement?`;
      }
      return `It is completely okay to feel stuck here — ${topic} clicks much faster when we shrink it to one small piece.\n\nImagine cutting a single warm flatbread (or pizza) to share equally with friends:\n• The bottom number tells you how many equal slices you cut it into.\n• The top number tells you how many slices are on your plate.\n\nTiny check-in: if you cut the bread into 8 slices instead of 4, is each slice bigger or smaller?`;
    },
    steady: (topic, persona) => {
      if (persona === 'career') {
        return `Solid instinct — you are connecting ${topic} directly to how things behave in the field.\n\nHere is the next practical layer: whenever two values are linked by a rule, check units first before plugging in numbers. That single habit prevents 80% of costly mistakes on a job site or in production code.\n\nQuick check: in your own words, what happens if one input doubles while the others stay fixed?`;
      }
      if (persona === 'phd') {
        return `Sharp reasoning. You already see the core structure of ${topic}.\n\nThe subtle leap is checking the boundary conditions: where does the simplifying assumption hold cleanly, and where do higher-order terms or unmodeled dependencies start to dominate?\n\nBefore I write out the derivation, which assumption would you test first?`;
      }
      return `Great thinking — you are moving right at a healthy pace with ${topic}.\n\nHere is the secret strong learners use: instead of memorizing a rule, picture what changes and what stays the same. That way, even a surprise exam question feels familiar.\n\nIn one short sentence, how would you explain this idea to a younger friend?`;
    },
    challenge: (topic, persona) => {
      if (persona === 'phd') {
        return `Excellent — you have strong mastery of the core mechanism in ${topic}. Let's push into research-grade territory.\n\nConsider the non-ideal case: suppose our observations are correlated or our prior assigns near-zero mass to the true parameter (Lindley's paradox / Cromwell's rule territory). What breaks asymptotically, and how would you regularize or diagnose it?\n\nSketch your intuition in 2–3 lines!`;
      }
      return `Brilliant — you are clearly ready to level up in ${topic}!\n\nHere is a real-world transfer challenge: suppose one of the core assumptions changes suddenly — say the numbers double, or a component loses 20% efficiency in extreme heat.\n\nPredict what happens *before* calculating: would the final answer go up, go down, or stay unchanged?`;
    },
  },
};

export function generateOfflineReply({ language = 'en', persona = 'school', topic = 'this topic', assessment, hasImage = false }) {
  const mode =
    assessment.pace_adjustment === 'slow_down_analogy'
      ? 'slow'
      : assessment.pace_adjustment === 'level_up_challenge'
        ? 'challenge'
        : 'steady';

  const langPack = NATIVE_TEMPLATES[language] || NATIVE_TEMPLATES.en;
  const builder = langPack[mode] || NATIVE_TEMPLATES.en[mode];
  let reply = builder(topic, persona);

  if (hasImage) {
    reply =
      `I received your compressed photo preview! (In Live Gemini Mode, ${persona === 'phd' ? 'Gemini 4 Carbon' : 'Gemini 4 Neon'} inspects your handwritten steps directly and pins exact errors.)\n\n` +
      reply;
  }

  return reply;
}

export function getOfflineRoute(persona = 'school', assessment = null, dataSaver = false) {
  if (persona === 'phd') {
    return { model: 'gemini-4-carbon', thinkingLevel: 'high', tierLabel: 'PhD Proof Engine (sandbox)', reason: 'Preview of PhD routing' };
  }
  if (persona === 'career' || (assessment?.is_confused >= 0.65 && !dataSaver)) {
    return { model: 'gemini-4-neon', thinkingLevel: 'medium', tierLabel: 'Deep Mentor (sandbox)', reason: 'Preview of deep confusion upgrade' };
  }
  return { model: 'gemini-helium', thinkingLevel: 'low', tierLabel: 'Lite Fast Mentor (sandbox)', reason: 'Preview of low-bandwidth routing' };
}

export const LANGUAGES = [
  { code: 'en', name: 'English', native: 'English', bcp47: 'en-US', dir: 'ltr', greeting: 'Welcome. Tell me what feels tricky today — we will take it one clear step at a time.' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', bcp47: 'hi-IN', dir: 'ltr', greeting: 'नमस्ते! आज कौन-सा विषय थोड़ा कठिन लग रहा है? हम बिल्कुल आराम से, एक-एक कदम करके समझेंगे।' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்', bcp47: 'ta-IN', dir: 'ltr', greeting: 'வணக்கம்! இன்று எந்தப் பாடம் கடினமாக இருக்கிறது? மெதுவாக, தெளிவாக, ஒவ்வொரு படியாகப் பார்ப்போம்.' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা', bcp47: 'bn-IN', dir: 'ltr', greeting: 'নমস্কার! আজ কোন বিষয়টি একটু কঠিন মনে হচ্ছে? আমরা খুব ধৈর্য ধরে ধাপে ধাপে বুঝব।' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు', bcp47: 'te-IN', dir: 'ltr', greeting: 'నమస్కారం! ఈరోజు ఏ అంశం కొంచెం కష్టంగా అనిపిస్తోంది? నిదానంగా, ఒక్కొక్క అడుగుగా నేర్చుకుందాం.' },
  { code: 'mr', name: 'Marathi', native: 'मराठी', bcp47: 'mr-IN', dir: 'ltr', greeting: 'नमस्कार! आज कोणता विषय अवघड वाटतो आहे? आपण शांतपणे, एकेक पायरीने समजून घेऊया.' },
  { code: 'sw', name: 'Swahili', native: 'Kiswahili', bcp47: 'sw-KE', dir: 'ltr', greeting: 'Karibu! Leo ni somo gani linalokupa changamoto? Tutajifunza taratibu, hatua kwa hatua.' },
  { code: 'es', name: 'Spanish', native: 'Español', bcp47: 'es-ES', dir: 'ltr', greeting: '¡Hola! ¿Qué tema se siente difícil hoy? Vamos paso a paso, sin prisa y con ejemplos claros.' },
  { code: 'fr', name: 'French', native: 'Français', bcp47: 'fr-FR', dir: 'ltr', greeting: 'Bonjour ! Quel sujet vous semble difficile aujourd’hui ? Nous allons avancer doucement, étape par étape.' },
  { code: 'ar', name: 'Arabic', native: 'العربية', bcp47: 'ar-SA', dir: 'rtl', greeting: 'أهلاً بك! ما الموضوع الذي يبدو صعباً اليوم؟ سنتعلمه بهدوء وخطوة بخطوة بأمثلة واضحة.' },
];

export const getLanguage = (code) => LANGUAGES.find((l) => l.code === code) || LANGUAGES[0];

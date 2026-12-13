import { useState, useRef } from 'react';
import { Mic, MicOff, Volume2 } from 'lucide-react';

const KNOWN_CATEGORIES = [
  { slug: 'vegetables', terms: ['vegetable', 'vegetables', 'veggies', 'kaikari', 'kaikarigal', 'காய்கறி', 'காய்கறிகள்'] },
  { slug: 'fruits', terms: ['fruit', 'fruits', 'pazham', 'pazhangal', 'பழம்', 'பழங்கள்'] },
  { slug: 'grains', terms: ['grain', 'grains', 'rice', 'wheat', 'millet', 'dhaniyam', 'அரிசி', 'தானியம்'] },
  { slug: 'pulses', terms: ['pulse', 'pulses', 'dal', 'lentil', 'paruppu', 'பருப்பு'] },
  { slug: 'dairy', terms: ['dairy', 'milk', 'ghee', 'curd', 'paneer', 'paal', 'பால்', 'நெய்'] },
  { slug: 'rescue', terms: ['rescue', 'surplus', 'discount', 'offer'] },
];

const STOP_WORDS = new Set([
  'show', 'me', 'find', 'search', 'buy', 'want', 'need', 'fresh', 'organic', 'farm',
  'near', 'around', 'in', 'from', 'for', 'enakku', 'venum', 'vendam', 'kidaikuma',
  'kaattu', 'kaattunga', 'please', 'some', 'the', 'a', 'an', 'give', 'get',
  'எனக்கு', 'வேண்டும்', 'காட்டு', 'அருகில்',
]);

const PRODUCT_SYNONYMS = {
  thakkali: 'tomatoes',
  தக்காளி: 'tomatoes',
  tomato: 'tomatoes',
  vengayam: 'onion',
  வெங்காயம்: 'onion',
  urulaikizhangu: 'potato',
  உருளைக்கிழங்கு: 'potato',
  keerai: 'spinach',
  கீரை: 'spinach',
  carrot: 'carrots',
  கேரட்: 'carrots',
  apple: 'apples',
  ஆப்பிள்: 'apples',
  strawberry: 'strawberries',
  maambazham: 'mango',
  மாம்பழம்: 'mango',
  paal: 'milk',
  பால்: 'milk',
  arisi: 'rice',
  அரிசி: 'rice',
};

export function parseVoiceCommand(rawTranscript = '') {
  const transcript = rawTranscript.trim();
  const normalized = transcript.toLowerCase().replace(/[.,!?]+/g, ' ');
  const tokens = normalized.split(/\s+/).filter(Boolean);

  let category = '';
  for (const cat of KNOWN_CATEGORIES) {
    if (tokens.some((t) => cat.terms.includes(t)) || cat.terms.some((term) => normalized.includes(term))) {
      category = cat.slug;
      break;
    }
  }

  // Extract location after "near <location>" or "in <location>"
  let location = '';
  const locMatch = normalized.match(/\b(?:near|around|in|from)\s+([a-z\s]{2,30})$/i);
  if (locMatch && locMatch[1]) {
    location = locMatch[1].trim();
  }

  const categoryWordSet = new Set(KNOWN_CATEGORIES.flatMap((c) => c.terms));
  const locTokens = new Set(location.toLowerCase().split(/\s+/).filter(Boolean));

  const queryTerms = [];
  for (const token of tokens) {
    if (STOP_WORDS.has(token) || locTokens.has(token)) continue;
    if (PRODUCT_SYNONYMS[token]) {
      queryTerms.push(PRODUCT_SYNONYMS[token]);
    } else if (!categoryWordSet.has(token)) {
      queryTerms.push(token);
    }
  }

  return {
    transcript,
    searchQuery: queryTerms.join(' ').trim(),
    category,
    location,
  };
}

export default function VoiceSearchButton({ onVoiceResult }) {
  const [language, setLanguage] = useState('en-IN');
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [statusError, setStatusError] = useState('');
  const recognitionRef = useRef(null);

  const startVoiceSearch = () => {
    setStatusError('');
    const SpeechRecognition =
      typeof window !== 'undefined' &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);

    if (!SpeechRecognition) {
      setStatusError('Voice recognition requires Chrome/Edge Web Speech API. Use manual search instead.');
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = language;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;

    recognition.onstart = () => setListening(true);
    recognition.onerror = (event) => {
      setListening(false);
      setStatusError(
        event.error === 'not-allowed'
          ? 'Microphone permission denied. Please use manual text search.'
          : 'Could not capture speech clearly. Try again or type manually.'
      );
    };
    recognition.onend = () => setListening(false);
    recognition.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript || '';
      setTranscript(spoken);
      const parsed = parseVoiceCommand(spoken);
      onVoiceResult?.(parsed);
    };

    recognition.start();
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="inline-flex items-center gap-1.5">
        <select
          aria-label="Voice search language"
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className="px-2 py-2 rounded-xl border border-[#DCE8E0] bg-white text-[11px] font-semibold text-[#143627] focus:outline-none"
        >
          <option value="en-IN">EN</option>
          <option value="ta-IN">தமிழ் (TA)</option>
        </select>

        <button
          type="button"
          onClick={startVoiceSearch}
          title={listening ? 'Stop voice search' : 'Activate voice search (click microphone)'}
          aria-label={listening ? 'Stop voice search' : 'Start voice search'}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            listening
              ? 'bg-[#9B1C1C] text-white'
              : 'bg-[#EDF5F0] hover:bg-[#1B4332] hover:text-white text-[#1B4332] border border-[#C7DFD0]'
          }`}
        >
          {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          <span className="hidden sm:inline">{listening ? 'Listening...' : 'Voice'}</span>
        </button>
      </div>

      {transcript && (
        <span className="inline-flex items-center gap-1 text-[11px] text-[#1B4332] font-medium">
          <Volume2 className="w-3 h-3" />
          &ldquo;{transcript}&rdquo;
        </span>
      )}
      {statusError && <span className="text-[11px] text-amber-700">{statusError}</span>}
    </div>
  );
}

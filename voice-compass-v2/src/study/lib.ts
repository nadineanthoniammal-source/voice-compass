export type Lang = 'en' | 'hi' | 'bn' | 'ta' | 'te';
export const LOCALE: Record<Lang, string> = { en: 'en-IN', hi: 'hi-IN', bn: 'bn-IN', ta: 'ta-IN', te: 'te-IN' };

export const T = {
  en: { ready: 'Good morning, ready for your revision? Say yes to start.', right: 'Correct.', wrong: 'Not correct. The answer is', option: 'Option', score: 'Your score is', weak: 'Weak topics', none: 'none', skipped: 'Saved for later.', saved: 'Note saved.', nothing: 'Nothing to revise today.', done: 'Finished.', half: 'Half the time is over.', minute: 'One minute left.' },
  hi: { ready: 'सुप्रभात, दोहराने के लिए तैयार हैं? शुरू करने के लिए हाँ कहिए।', right: 'सही।', wrong: 'गलत। सही उत्तर है', option: 'विकल्प', score: 'आपका स्कोर है', weak: 'कमज़ोर विषय', none: 'कोई नहीं', skipped: 'बाद के लिए रखा।', saved: 'नोट सेव हो गया।', nothing: 'आज दोहराने को कुछ नहीं है।', done: 'समाप्त।', half: 'आधा समय बीत गया।', minute: 'एक मिनट बाकी है।' },
  bn: { ready: 'সুপ্রভাত, রিভিশনের জন্য তৈরি? শুরু করতে হ্যাঁ বলুন।', right: 'সঠিক।', wrong: 'ভুল। সঠিক উত্তর', option: 'বিকল্প', score: 'আপনার স্কোর', weak: 'দুর্বল বিষয়', none: 'কিছু নেই', skipped: 'পরের জন্য রাখা হল।', saved: 'নোট সেভ হয়েছে।', nothing: 'আজ রিভিশনের কিছু নেই।', done: 'শেষ।', half: 'অর্ধেক সময় শেষ।', minute: 'আর এক মিনিট বাকি।' },
  ta: { ready: 'காலை வணக்கம், மீள்பார்வைக்கு தயாரா? தொடங்க ஆம் என்று சொல்லுங்கள்.', right: 'சரி.', wrong: 'தவறு. சரியான பதில்', option: 'விருப்பம்', score: 'உங்கள் மதிப்பெண்', weak: 'பலவீனமான பாடங்கள்', none: 'எதுவும் இல்லை', skipped: 'பிறகு பார்க்கலாம்.', saved: 'குறிப்பு சேமிக்கப்பட்டது.', nothing: 'இன்று மீள்பார்வைக்கு எதுவும் இல்லை.', done: 'முடிந்தது.', half: 'பாதி நேரம் முடிந்தது.', minute: 'இன்னும் ஒரு நிமிடம் உள்ளது.' },
  te: { ready: 'శుభోదయం, పునశ్చరణకు సిద్ధమా? ప్రారంభించడానికి అవును అనండి.', right: 'సరైనది.', wrong: 'తప్పు. సరైన సమాధానం', option: 'ఆప్షన్', score: 'మీ స్కోరు', weak: 'బలహీన అంశాలు', none: 'ఏవీ లేవు', skipped: 'తర్వాత చూద్దాం.', saved: 'నోట్ సేవ్ అయింది.', nothing: 'ఈరోజు పునశ్చరణకు ఏమీ లేదు.', done: 'పూర్తయింది.', half: 'సగం సమయం అయిపోయింది.', minute: 'ఒక నిమిషం మిగిలి ఉంది.' },
};

const MATH: Record<Lang, string[]> = {
  en: ['squared', 'cubed', 'square root of', 'plus', 'minus', 'times', 'divided by', 'equals', 'over', 'to the power'],
  hi: ['का वर्ग', 'का घन', 'वर्गमूल', 'धन', 'ऋण', 'गुणा', 'भाग', 'बराबर', 'बटा', 'की घात'],
  bn: ['এর বর্গ', 'এর ঘন', 'বর্গমূল', 'যোগ', 'বিয়োগ', 'গুণ', 'ভাগ', 'সমান', 'বাই', 'এর ঘাত'],
  ta: ['இன் வர்க்கம்', 'இன் கனம்', 'வர்க்கமூலம்', 'கூட்டல்', 'கழித்தல்', 'பெருக்கல்', 'வகுத்தல்', 'சமம்', 'கீழ்', 'இன் அடுக்கு'],
  te: ['యొక్క వర్గం', 'యొక్క ఘనం', 'వర్గమూలం', 'ప్లస్', 'మైనస్', 'గుణించు', 'భాగించు', 'సమానం', 'బై', 'యొక్క ఘాతం'],
};

/** Turns symbols into words so formulas are read properly. */
export function speakable(text: string, lang: Lang) {
  const [sq, cu, root, plus, minus, times, div, eq, over, pow] = MATH[lang];
  return text
    .replace(/²|\^2(?!\d)/g, ` ${sq} `).replace(/³|\^3(?!\d)/g, ` ${cu} `)
    .replace(/\^\(?(\w+)\)?/g, ` ${pow} $1 `).replace(/√|sqrt/g, ` ${root} `)
    .replace(/\+/g, ` ${plus} `).replace(/−| - |(?<=\d)-(?=\d)/g, ` ${minus} `)
    .replace(/×|\*/g, ` ${times} `).replace(/÷/g, ` ${div} `).replace(/=/g, ` ${eq} `)
    .replace(/(\d+)\s*\/\s*(\d+)/g, `$1 ${over} $2`);
}

export const spell = (word: string) => (word.match(/\P{M}\p{M}*/gu) ?? []).join(', ');

const LETTERS = [
  ['a', 'ay', '1', 'one', 'ए', 'एक', 'এ', 'এক', 'ஏ', 'ஒன்று', 'ఏ', 'ఒకటి'],
  ['b', 'be', 'bee', 'bi', '2', 'two', 'बी', 'दो', 'বি', 'দুই', 'பி', 'இரண்டு', 'బి', 'రెండు'],
  ['c', 'see', 'sea', '3', 'three', 'सी', 'तीन', 'সি', 'তিন', 'சி', 'மூன்று', 'సి', 'మూడు'],
  ['d', 'dee', '4', 'four', 'डी', 'चार', 'ডি', 'চার', 'டி', 'நான்கு', 'డి', 'నాలుగు'],
];
export function parseAnswer(said: string) {
  const word = said.toLowerCase().replace(/[.!?।,:]/g, ' ')
    .replace(/(^|\s)(option|answer|the|is|my|i think|it's|letter|number|ऑप्शन|विकल्प|অপশন|বিকল্প|ஆப்ஷன்|விருப்பம்|ఆప్షన్)(?=\s|$)/g, ' ').trim();
  return LETTERS.findIndex(l => l.includes(word));
}

export function load<V>(key: string, fallback: V): V {
  try { return JSON.parse(localStorage.getItem(`eduvoice:${key}`) ?? '') as V; } catch { return fallback; }
}
export function store(key: string, value: unknown) {
  try { localStorage.setItem(`eduvoice:${key}`, JSON.stringify(value)); } catch { /* this visit only */ }
}

/** Spaced repetition: a miss returns today, each correct answer pushes it further away. */
const GAPS = [0, 1, 3, 7, 14, 30];
type Card = { box: number; due: number };
const day = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
export function record(id: string, correct: boolean) {
  const cards = load<Record<string, Card>>('cards', {});
  if (!cards[id] && correct) return;
  const box = correct ? Math.min(cards[id].box + 1, GAPS.length - 1) : 0;
  cards[id] = { box, due: day() + GAPS[box] };
  store('cards', cards);
}
export const dueIds = () => Object.entries(load<Record<string, Card>>('cards', {})).filter(([, c]) => c.due <= day()).map(([id]) => id);

function melody(notes: number[]) {
  try {
    const ctx = new AudioContext();
    notes.forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime + i * 0.16;
      o.frequency.value = f; o.type = 'triangle'; g.gain.value = 0.2;
      o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + 0.15);
    });
    setTimeout(() => ctx.close(), notes.length * 160 + 300);
  } catch { /* no audio */ }
}

/** Call after a finished session. Returns the sentence announcing any new streak or badge. */
export function award(score: number, total: number) {
  const a = load('awards', { last: 0, streak: 0, sessions: 0, badges: [] as string[] });
  if (a.last !== day()) a.streak = a.last === day() - 1 ? a.streak + 1 : 1;
  a.last = day(); a.sessions++;
  const earned: [string, boolean, number[]][] = [
    ['First session', true, [523, 659]],
    ['Three day streak', a.streak >= 3, [523, 659, 784]],
    ['Seven day streak', a.streak >= 7, [523, 659, 784, 1047]],
    ['Full marks', total >= 3 && score === total, [784, 784, 1047]],
  ];
  const fresh = earned.filter(([n, ok]) => ok && !a.badges.includes(n));
  a.badges.push(...fresh.map(([n]) => n));
  store('awards', a);
  if (fresh.length) melody(fresh[fresh.length - 1][2]);
  return `Streak: ${a.streak} days.` + (fresh.length ? ` New badge: ${fresh.map(f => f[0]).join(', ')}.` : '');
}
export const achievements = () => {
  const a = load('awards', { streak: 0, badges: [] as string[] });
  return `Streak ${a.streak} days. Badges: ${a.badges.join(', ') || 'none yet'}. ` +
    'To earn: finish one session for First session. Practise 3 days in a row, or 7 days, for streak badges. Answer at least 3 questions with no mistakes for Full marks.';
};

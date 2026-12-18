import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useVoice } from '@/hooks/useVoice';
import { useHandsFree } from '@/hooks/useHandsFree';
import { VoiceStartGate } from '@/components/VoiceStartGate';
import { playTone } from '@/components/AudioFeedback';
import { askOllama } from '@/lib/ollama';
import { QUESTIONS, Question } from './questions';
import { readBook, relevant } from './textbook';
import { Lang, LOCALE, T, speakable, spell, parseAnswer, load, store, record, dueIds, award, achievements } from './lib';

const EXTRA_MINUTES_PER_HOUR = 20; // check the rule for your exam
const SECONDS_PER_QUESTION = 60;
type Mode = 'mock' | 'practice' | 'revision';
type Session = { mode: Mode; queue: Question[]; skipped: Question[]; score: number; total: number; weak: string[]; answered?: boolean };
const HELP = 'Say mock exam, practice, revision, option A to D, repeat, slower, spell that word, skip, explain, next, stop, remember this, read my notes on a topic, achievements, read the book, Hindi, Bengali, Tamil, Telugu, English, or home.';

export default function StudyHub() {
  const navigate = useNavigate();
  const location = useLocation();
  const [lang, setLang] = useState<Lang>(() => load<Lang>('lang', 'en'));
  const [shown, setShown] = useState(HELP);
  const [busy, setBusy] = useState(false);
  const voice = useVoice({ language: LOCALE[lang] });
  const hands = useHandsFree({ ...voice, busy });
  const session = useRef<Session | null>(null);
  const rate = useRef(0.9);
  const last = useRef('');
  const pending = useRef<'revision' | 'note' | null>(null);
  const book = useRef<string[]>([]);
  const page = useRef(0);
  const timers = useRef<number[]>([]);
  const picker = useRef<HTMLInputElement>(null);
  const t = T[lang];
  const [noVoice, setNoVoice] = useState(false);
  useEffect(() => {
    const synth = window.speechSynthesis;
    const check = () => {
      const voices = synth?.getVoices?.() ?? [];
      setNoVoice(voices.length > 0 && !voices.some(v => v.lang.toLowerCase().startsWith(lang)));
    };
    check();
    synth?.addEventListener?.('voiceschanged', check);
    return () => synth?.removeEventListener?.('voiceschanged', check);
  }, [lang]);
  const [, render] = useState(0);
  const deadline = useRef(0);

  // Refresh the clock, and stop desktop Chrome from freezing long speech (which keeps the mic closed)
  useEffect(() => {
    let n = 0;
    const id = window.setInterval(() => {
      if (session.current?.mode === 'mock') render(x => x + 1);
      if (++n % 10 === 0 && window.speechSynthesis?.speaking) { window.speechSynthesis.pause(); window.speechSynthesis.resume(); }
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const say = (text: string) => {
    last.current = text;
    setShown(text);
    voice.speak(speakable(text, lang), { rate: rate.current });
  };

  const content = (q: Question) => q.text[lang] ?? q.text.en;
  const readOut = (q: Question) =>
    `${content(q).q} ${content(q).options.map((o, i) => `${t.option} ${'ABCD'[i]}: ${o}.`).join(' ')}`;

  const stopTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };

  const finish = (before = '') => {
    const s = session.current;
    if (!s) return;
    session.current = null;
    stopTimers();
    const badge = s.total ? award(s.score, s.total) : '';
    say(`${before} ${t.done} ${t.score} ${s.score}/${s.total}. ${t.weak}: ${[...new Set(s.weak)].join(', ') || t.none}. ${badge}`);
  };

  const next = (before = '') => {
    const s = session.current!;
    if (!s.queue.length) s.queue = s.skipped.splice(0); // come back to skipped questions
    s.answered = false;
    if (!s.queue.length) return finish(before);
    say(`${before} ${readOut(s.queue[0])}`);
    setShown(before.trim()); // the question itself is drawn in the card below
    render(x => x + 1);
  };

  const start = (mode: Mode) => {
    stopTimers();
    const due = dueIds();
    const queue = mode === 'revision' ? QUESTIONS.filter(q => due.includes(q.id)) : [...QUESTIONS];
    if (!queue.length) return say(t.nothing);
    session.current = { mode, queue, skipped: [], score: 0, total: 0, weak: [] };
    let intro = '';
    const after = (seconds: number, run: () => void) => timers.current.push(window.setTimeout(run, seconds * 1000));
    if (mode === 'mock') {
      const limit = Math.round(queue.length * SECONDS_PER_QUESTION * (1 + EXTRA_MINUTES_PER_HOUR / 60));
      intro = `Mock exam. ${queue.length} questions, ${Math.round(limit / 60)} minutes including extra time.`;
      deadline.current = Date.now() + limit * 1000;
      after(limit / 2, () => say(t.half));
      if (limit > 120) after(limit - 60, () => say(t.minute));
      after(limit, () => finish());
    }
    if (mode === 'revision') after(300, () => finish());
    next(intro);
  };

  const askModel = async (prompt: string) => {
    setBusy(true);
    say('Please wait.');
    try {
      const language = { en: 'English', hi: 'Hindi', bn: 'Bengali', ta: 'Tamil', te: 'Telugu' }[lang];
      say(await askOllama('Study tools', `${prompt}\nReply in ${language}.`));
    } catch {
      say('I cannot reach Ollama. Please check that it is running.');
    } finally {
      setBusy(false);
    }
  };

  const handle = (raw: string) => {
    const text = raw.trim();
    const c = text.toLowerCase().replace(/[.!?।]+$/, '');
    const s = session.current;
    const q = s?.queue[0];

    if (pending.current === 'note') {
      pending.current = null;
      store('notes', [...load<string[]>('notes', []), text]);
      return say(t.saved);
    }
    if (pending.current === 'revision') {
      pending.current = null;
      if (/^(yes|start|ok|हाँ|हां|হ্যাঁ|ஆம்|అవును)/.test(c)) return start('revision');
    }

    const language: [RegExp, Lang][] = [[/hindi|हिंदी|হিন্দি/, 'hi'], [/bengali|bangla|बंगाली|বাংলা/, 'bn'], [/english|अंग्रेज़ी|ইংরেজি|ஆங்கிலம்|ఇంగ్లీష్/, 'en'], [/tamil|தமிழ்/, 'ta'], [/telugu|తెలుగు/, 'te']];
    const chosen = c.length < 25 && language.find(([r]) => r.test(c));
    if (chosen) {
      setLang(chosen[1]);
      store('lang', chosen[1]);
      return setShown(`Language: ${LOCALE[chosen[1]]}. Say repeat or a command.`);
    }

    const note = text.match(/^(remember this|याद रखो|মনে রাখো)[:,]?\s*(.*)$/i);
    if (note) {
      if (!note[2]) { pending.current = 'note'; return say('What should I remember?'); }
      store('notes', [...load<string[]>('notes', []), note[2]]);
      return say(t.saved);
    }
    if (/my notes|मेरे नोट|আমার নোট/.test(c)) {
      const topic = c.split(/ on | about /)[1] ?? '';
      const found = load<string[]>('notes', []).filter(n => n.toLowerCase().includes(topic.replace(/s$/, '')));
      return say(found.join('. ') || 'No notes found.');
    }

    if (/^(home|go home|dashboard|main menu)$/.test(c)) return navigate('/dashboard');
    if (/^(help|study tools)$/.test(c)) return say(HELP);
    if (/achievement|badge|streak/.test(c)) return say(achievements());
    if (/mock|मॉक|মক/.test(c)) return start('mock');
    if (/practice|previous year|अभ्यास|অভ্যাস/.test(c)) return start('practice');
    if (/revision|रिवीजन|রিভিশন/.test(c)) { pending.current = 'revision'; return say(t.ready); }
    if (/^(repeat|say again|दोहराओ|আবার|மீண்டும்|మళ్ళీ)/.test(c)) return say(last.current);
    if (/^(slower|धीरे|ধীরে)/.test(c)) { rate.current = Math.max(0.5, rate.current - 0.15); return say(last.current); }
    if (/^spell/.test(c)) {
      const asked = c.replace(/^spell( the word)?\s*/, '');
      const word = asked && asked !== 'that word' ? asked
        : (q ? content(q).q : last.current).split(/[\s?.,!।]+/).sort((a, b) => b.length - a.length)[0];
      voice.speak(`${word}. ${spell(word)}`, { rate: 0.6 });
      return;
    }
    if (/^(stop|end|बंद|বন্ধ)/.test(c)) return s ? finish() : voice.stopSpeaking();
    if (/^(read the book|read book|continue reading)/.test(c))
      return say(book.current[page.current++] ?? 'No more text. Press U to upload a chapter.');

    if (s && q) {
      if (/^(next|अगला|পরের|அடுத்து|తర్వాత)/.test(c) && s.answered) { s.queue.shift(); return next(); }
      if (/^(skip|छोड़|বাদ)/.test(c) && !s.answered) { s.skipped.push(s.queue.shift()!); return next(t.skipped); }
      if (/^(explain|समझाओ|বোঝাও)/.test(c)) {
        if (s.mode === 'mock') return say('Explanations are off during a mock exam.');
        if (!s.answered) return say('Answer first, then say explain.');
        const { q: question, options } = content(q);
        return askModel(`The verified correct answer to "${question}" is "${options[q.answer]}". Explain why. Do not change the answer.`);
      }
      const spoken = content(q).options.findIndex(o => o.toLowerCase() === c);
      const choice = spoken >= 0 ? spoken : parseAnswer(c);
      if (choice >= 0 && !s.answered) {
        const correct = choice === q.answer;
        s.total++;
        if (correct) s.score++; else s.weak.push(q.topic);
        record(q.id, correct);
        playTone(correct ? 'success' : 'error');
        const feedback = correct ? t.right : `${t.wrong} ${'ABCD'[q.answer]}, ${content(q).options[q.answer]}.`;
        if (s.mode === 'mock') { s.queue.shift(); return next(feedback); }
        s.answered = true;
        return say(`${feedback} Say explain or next.`);
      }
      return say(`I heard "${text}". Say option A, B, C or D, or repeat, or skip.`);
    }

    if (book.current.length) return askModel(`Using only this textbook text:\n${relevant(book.current, text)}\nAnswer: ${text}`);
    say(HELP);
  };

  const handleRef = useRef(handle);
  handleRef.current = handle;

  useEffect(() => {
    if (!voice.lastResult) return;
    handle(voice.lastResult);
    voice.clearTranscript();
  }, [voice.lastResult]); // eslint-disable-line react-hooks/exhaustive-deps

  // Run the command that was spoken on the dashboard
  useEffect(() => {
    const command = (location.state as { command?: string } | null)?.command;
    const id = window.setTimeout(() => handle(command ?? 'help'), 300);
    return () => { clearTimeout(id); stopTimers(); window.speechSynthesis?.cancel(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 'u') picker.current?.click();
      else if ('abcd'.includes(k) && session.current) handleRef.current(`option ${k}`);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  const upload = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    say('Reading your file. Scanned pages take longer.');
    try {
      book.current = await readBook(file, setShown);
      page.current = 0;
      say(book.current.length ? 'Book ready. Ask a question, or say read the book.' : 'I found no text in that file.');
    } catch (error) {
      console.error(error);
      say('I could not read that file.');
    } finally {
      setBusy(false);
    }
  };

  const s = session.current;
  const q = s?.queue[0];
  const left = Math.max(0, Math.round((deadline.current - Date.now()) / 1000));
  const status = voice.micBlocked ? 'Microphone blocked. Allow it in the browser.'
    : voice.isListening ? 'Listening. Speak now.' : voice.isSpeaking ? 'Speaking. Wait, then answer.'
    : hands.handsFree ? 'Getting the microphone ready' : 'Voice paused. Press M.';

  const buttons = [['Mock exam', 'mock exam'], ['Daily revision', 'revision'], ['Practice', 'practice'], ['Achievements', 'achievements'], ['My notes', 'read my notes'], ['Home', 'home']];

  return (
    <main className="min-h-screen bg-gradient-hero p-4 sm:p-8">
      {voice.isSupported && !hands.activated && <VoiceStartGate />}
      <div className="glass mx-auto max-w-3xl space-y-5 p-5 sm:p-8">
        <h1 className="text-accessible-2xl font-extrabold text-foreground">Study tools</h1>
        <p className="min-h-24 text-accessible-lg text-foreground" lang={LOCALE[lang]}>{shown}</p>
        {noVoice && <p role="alert" className="text-accessible-sm font-bold text-foreground">This browser has no voice for {LOCALE[lang]}, so you may hear nothing. Install the voice on your device or try another browser.</p>}
        {s && q && (
          <section className="space-y-3" lang={LOCALE[lang]} aria-label="Question">
            <p className="text-accessible-sm font-bold text-primary">
              Question {s.total + (s.answered ? 0 : 1)}. Score {s.score} of {s.total}.
              {s.mode === 'mock' && ` Time left ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`}
            </p>
            <h2 className="text-accessible-xl font-extrabold text-foreground">{content(q).q}</h2>
            {content(q).options.map((o, i) => (
              <button key={o} className="voice-card block w-full text-left" disabled={s.answered}
                onClick={() => handle(`option ${'abcd'[i]}`)}>{'ABCD'[i]}. {o}</button>
            ))}
            {s.answered && <button className="voice-card" onClick={() => handle('next')}>Next question</button>}
          </section>
        )}
        <p role="status" className="text-accessible-sm font-semibold text-foreground">
          {status}{voice.transcript && voice.isListening ? ` Heard: ${voice.transcript}` : ''}
        </p>
        <div className="flex flex-wrap gap-3">
          {buttons.map(([label, command]) => (
            <button key={label} className="voice-card" onClick={() => handle(command)}>{label}</button>
          ))}
          <button className="voice-card" onClick={() => picker.current?.click()}>Upload chapter (U)</button>
          <select className="voice-card" aria-label="Voice language" value={lang}
            onChange={e => { const l = e.target.value as Lang; setLang(l); store('lang', l); }}>
            <option value="en">English</option><option value="hi">हिन्दी</option><option value="bn">বাংলা</option><option value="ta">தமிழ்</option><option value="te">తెలుగు</option>
          </select>
        </div>
        <input ref={picker} type="file" accept=".pdf,.txt,image/*" className="sr-only" tabIndex={-1} aria-hidden="true"
          onChange={e => { upload(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
    </main>
  );
}

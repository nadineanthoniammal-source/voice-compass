import { useState, useEffect, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useVoice } from '@/hooks/useVoice';
import { useHandsFree } from '@/hooks/useHandsFree';
import { VoiceStartGate } from '@/components/VoiceStartGate';
import { VoiceButton } from '@/components/VoiceButton';
import { AccessibleCard } from '@/components/AccessibleCard';
import { SkipLink } from '@/components/SkipLink';
import { playTone } from '@/components/AudioFeedback';
import { EduBot, Waveform, BookArt, ProgressRing } from '@/components/EduBot';
import { Switch } from '@/components/ui/switch';
import { askOllama } from '@/lib/ollama';
import { cn } from '@/lib/utils';
import {
  GraduationCap,
  FileText,
  Brain,
  Building2,
  Briefcase,
  History,
  Mic,
  LogOut,
  Volume2,
  VolumeX,
  Home,
  HelpCircle,
  Send,
  Headphones,
  ArrowRight,
  Contrast,
} from 'lucide-react';

const ADVANCED = ['Physics', 'Chemistry', 'Biology', 'Advanced Mathematics', 'Economics', 'Political Science', 'Programming', 'Artificial Intelligence'];

type DashboardMode = 'home' | 'teach' | 'exam' | 'level' | 'schemes' | 'jobs' | 'history';

interface ModeConfig {
  id: DashboardMode;
  icon: typeof GraduationCap;
  title: string;
  description: string;
  voiceCommand: string;
  color: string;
}

const modes: ModeConfig[] = [
  {
    id: 'teach',
    icon: GraduationCap,
    title: 'Teach Me',
    description: 'Learn any subject with voice-guided lessons. Step-by-step explanations at your pace.',
    voiceCommand: 'Teach me',
    color: 'text-primary',
  },
  {
    id: 'exam',
    icon: FileText,
    title: 'Exam Preparation',
    description: 'Prepare for UPSC, SSC, and other accessible exams with practice questions.',
    voiceCommand: 'Prepare me for exam',
    color: 'text-accent',
  },
  {
    id: 'level',
    icon: Brain,
    title: 'Check My Level',
    description: 'Assess your knowledge level. I will adapt my teaching style to match.',
    voiceCommand: 'Check my level',
    color: 'text-warning',
  },
  {
    id: 'schemes',
    icon: Building2,
    title: 'Government Schemes',
    description: 'Discover scholarships, pensions, and welfare programs for visually impaired.',
    voiceCommand: 'Find government schemes',
    color: 'text-success',
  },
  {
    id: 'jobs',
    icon: Briefcase,
    title: 'Find Jobs',
    description: 'Explore accessible job opportunities in government and private sectors.',
    voiceCommand: 'Find jobs',
    color: 'text-primary',
  },
  {
    id: 'history',
    icon: History,
    title: 'Continue Learning',
    description: 'Resume where you left off. I remember your progress and preferences.',
    voiceCommand: 'Continue where we stopped',
    color: 'text-muted-foreground',
  },
];

const sessions = [
  { subject: 'Mathematics - Fractions', date: 'Yesterday', progress: 60 },
  { subject: 'UPSC - Geography', date: '2 days ago', progress: 40 },
  { subject: 'Science - Solar System', date: 'Last week', progress: 80 },
];

const overallProgress = Math.round(sessions.reduce((sum, s) => sum + s.progress, 0) / sessions.length);

const HELP_TEXT =
  'You can say: Teach me to learn subjects, Prepare for exam, Check my level, Find government schemes, Find jobs, or Continue learning. Say Home to return to main menu.';

const suggestions = [
  { label: 'Explain this topic', prompt: 'Explain this topic in simple words.' },
  { label: 'Give me practice questions', prompt: 'Give me one practice question on this topic.' },
  { label: 'Summarize this lesson', prompt: 'Summarize this lesson in a few sentences.' },
  { label: 'What is AI?', prompt: 'What is AI?' },
];

export const Dashboard = () => {
  const navigate = useNavigate();
  const [currentMode, setCurrentMode] = useState<DashboardMode>('home');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [hasSpokenWelcome, setHasSpokenWelcome] = useState(false);
  const [draft, setDraft] = useState('');
  const [highContrast, setHighContrast] = useState(
    () => document.documentElement.classList.contains('hc')
  );
  const [name] = useState(() => {
    try {
      const saved = sessionStorage.getItem('eduvoice:name');
      return saved ? saved.charAt(0).toUpperCase() + saved.slice(1) : 'Learner';
    } catch {
      return 'Learner';
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('hc', highContrast);
    try {
      localStorage.setItem('eduvoice:contrast', highContrast ? '1' : '0');
    } catch {
      /* storage unavailable: keep the choice for this visit only */
    }
  }, [highContrast]);

  const { 
    isListening, 
    isSpeaking, 
    transcript,
    lastResult,
    startListening, 
    stopListening, 
    speak, 
    isSupported,
    clearTranscript,
    stopSpeaking,
    micBlocked,
  } = useVoice({ continuous: false });

  // True while we wait for Ollama, so the microphone stays closed and doesn't hear the answer being spoken
  const [thinking, setThinking] = useState(false);

  const { activated, handsFree, setHandsFree, toggleHandsFree } = useHandsFree({
    isSupported,
    isListening,
    isSpeaking,
    lastResult,
    micBlocked,
    busy: thinking,
    startListening,
    stopListening,
    stopSpeaking,
    speak,
  });

  const logout = () => {
    speak('Logging out. Goodbye!');
    setTimeout(() => navigate('/'), 1500);
  };

  const speakModeInstructions = (mode: DashboardMode) => {
    const instructions: Record<DashboardMode, string> = {
      home: 'You are on your dashboard. You can say: Teach me, Prepare me for an exam, Find government schemes, Find jobs, Check my level, or Continue where we stopped.',
      teach: 'Teaching mode. Say any subject like mathematics, science, or history. I will explain it step by step.',
      exam: 'Exam preparation mode. Tell me which exam you are preparing for. I know about UPSC, SSC, bank exams, and more.',
      level: 'Level check mode. I will ask you questions to understand your knowledge. Say start when ready.',
      schemes: 'Government schemes for blind people. I can help with scholarships, pensions, skill development, and assistive devices.',
      jobs: 'Job search mode. I can find government jobs, private sector jobs, and work from home opportunities for visually impaired.',
      history: 'Your learning history. I remember your preferences and progress. Would you like to continue your last session?',
    };
    speak(instructions[mode]);
  };

  const [answer, setAnswer] = useState('');

  // Send a question to Ollama, show the answer and speak it
  const ask = async (question: string, mode: DashboardMode = currentMode) => {
    setAnswer(`You asked: ${question}\n\nThinking...`);
    speak('Please wait.');
    setThinking(true);
    try {
      const reply = await askOllama(modes.find(m => m.id === mode)?.title ?? 'Home', question);
      setAnswer(`You asked: ${question}\n\n${reply}`);
      speak(reply);
    } catch (error) {
      console.error(error);
      setAnswer(`Could not get an answer. ${(error as Error).message}`);
      speak('I cannot reach Ollama. Please check that it is running and a model is installed.');
    } finally {
      setThinking(false);
    }
  };

  // Process voice commands when we get a final result
  useEffect(() => {
    if (!lastResult) return;

    const command = lastResult.toLowerCase().trim();
    console.log('Dashboard command:', command);
    
    if (!isMuted) playTone('notification');

    if (/^(stop|pause) listening[.!]?$/.test(command)) {
      setHandsFree(false);
      speak('Voice listening paused. Press M to turn it back on.');
      clearTranscript();
      return;
    }

    // In teaching mode a subject name starts a lesson (so "history" is the subject, not past sessions)
    const subject = ['Mathematics', 'Science', 'History', 'English', 'Geography', 'Computer', ...ADVANCED]
      .find(name => name.toLowerCase() === command.replace(/[.!?]+$/, ''));
    if (currentMode === 'teach' && subject) {
      ask(`Teach me ${subject}. Start with the basics.`);
      clearTranscript();
      return;
    }

    // Study tools (mock exam, revision, notes, textbook)
    if (/mock (exam|test)|revision|previous year|practice paper|my notes|remember this|textbook|achievements|study tools/.test(command)) {
      navigate('/study', { state: { command: lastResult } });
      clearTranscript();
      return;
    }

    // Questions, and anything said inside a topic that is not an exact command, go to Ollama
    const isCommand = /^(teach( me)?|prepare( me)?( for)?( an)?( exam)?|exam preparation|check( my level)?|find government schemes|government schemes|find jobs|continue( where we stopped| learning)?|resume|history|go home|home|dashboard|main menu|repeat( options)?|say again|log ?out|exit|help)$/.test(command.replace(/[.!?]+$/, ''));
    const isQuestion = /^(what|how|why|who|when|where|which|explain|define|describe|tell me|can you)\b/.test(command);
    if (!isCommand && (currentMode !== 'home' || isQuestion)) {
      ask(lastResult);
      clearTranscript();
      return;
    }

    // Navigation commands
    if (command.includes('teach me') || command.includes('teach')) {
      setCurrentMode('teach');
      speak('Teaching mode activated. What subject would you like to learn? You can say mathematics, science, history, or any subject.');
    } else if (command.includes('exam') || command.includes('prepare')) {
      setCurrentMode('exam');
      speak('Exam preparation mode. Which exam are you preparing for? Say UPSC, SSC, or tell me the exam name.');
    } else if (command.includes('level') || command.includes('check')) {
      setCurrentMode('level');
      speak('Level assessment mode. I will ask you some questions to understand your knowledge level. Say start when ready.');
    } else if (command.includes('scheme') || command.includes('government')) {
      setCurrentMode('schemes');
      speak('Government schemes mode. I can help you find scholarships, pensions, and disability support programs. What would you like to explore?');
    } else if (command.includes('job') || command.includes('work') || command.includes('employment')) {
      setCurrentMode('jobs');
      speak('Job search mode. I can find accessible jobs in government, private sector, or work from home opportunities. What type of job interests you?');
    } else if (command.includes('continue') || command.includes('resume') || command.includes('history')) {
      setCurrentMode('history');
      speak('Welcome back! Last time we were learning about mathematics. Would you like to continue, or start something new?');
    } else if (command.includes('home') || command.includes('dashboard') || command.includes('main menu')) {
      setCurrentMode('home');
      speak('You are on the main dashboard. Choose from: Teach me, Exam preparation, Check my level, Government schemes, Find jobs, or Continue learning.');
    } else if (command.includes('repeat') || command.includes('say again')) {
      speakModeInstructions(currentMode);
    } else if (command.includes('logout') || command.includes('log out') || command.includes('exit')) {
      logout();
    } else if (command.includes('help')) {
      speak(HELP_TEXT);
    } else {
      ask(lastResult);
    }
    
    clearTranscript();
  }, [lastResult, currentMode, isMuted, navigate, speak, clearTranscript]);

  // Welcome message
  useEffect(() => {
    if (!hasSpokenWelcome && isSupported && activated) {
      const timer = setTimeout(() => {
        speak('Welcome to your dashboard. You can say: Teach me, Prepare me for an exam, Find government schemes, Find jobs, Check my level, or Repeat options.');
        playTone('start');
        setHasSpokenWelcome(true);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [hasSpokenWelcome, isSupported, activated, speak]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (currentMode !== 'home') return;

      const target = e.target as HTMLElement;
      if (target.closest('input, textarea, select, [contenteditable="true"]')) return;
      const inTiles = !!target.closest('[role="listbox"]');
      if ((e.key === 'Enter' || e.key === ' ') && !inTiles && target.closest('button, a, [role="switch"]')) return;
      
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex(prev => Math.min(prev + 1, modes.length - 1));
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex(prev => Math.max(prev - 1, 0));
          break;
        case 'Enter':
        case ' ':
          e.preventDefault();
          handleModeSelect(modes[selectedIndex].id);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentMode, selectedIndex]);

  // Announce selected item on change
  useEffect(() => {
    if (currentMode === 'home' && !isSpeaking) {
      const mode = modes[selectedIndex];
      speak(`${mode.title}. ${mode.description}`);
    }
  }, [selectedIndex]);

  const handleModeSelect = (mode: DashboardMode) => {
    playTone('click');
    setCurrentMode(mode);
    speakModeInstructions(mode);
  };

  const goHome = () => {
    playTone('click');
    setCurrentMode('home');
    speak('Returning to main dashboard.');
  };

  const resumeLast = () => {
    playTone('click');
    setCurrentMode('history');
    ask(`Continue my lesson on ${sessions[0].subject}.`, 'history');
  };

  const sendDraft = (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft('');
    ask(text);
  };

  const voiceStatus = isListening ? 'listening' : isSpeaking ? 'speaking' : 'idle';
  const currentConfig = modes.find(m => m.id === currentMode);

  // Split "You asked: …\n\nreply" into the learner's bubble and EduBot's bubble
  const asked = answer.startsWith('You asked: ');
  const splitAt = answer.indexOf('\n\n');
  const questionText = asked ? answer.slice(11, splitAt < 0 ? undefined : splitAt) : '';
  const replyText = asked ? (splitAt < 0 ? '' : answer.slice(splitAt + 2)) : answer;

  const navItems: { id: DashboardMode; icon: typeof Home; label: string }[] = [
    { id: 'home', icon: Home, label: 'Home' },
    ...modes.map(m => ({ id: m.id, icon: m.icon, label: m.title })),
  ];

  const micLabel = handsFree ? 'Pause voice listening' : 'Resume voice listening';
  const toggleMic = toggleHandsFree;

  return (
    <div className="min-h-screen bg-gradient-hero p-3 sm:p-5">
      {isSupported && !activated && <VoiceStartGate />}
      <SkipLink targetId="main-content" />

      <div className="mx-auto grid max-w-[1680px] gap-4 sm:gap-5 lg:grid-cols-[250px_minmax(0,1fr)] xl:grid-cols-[250px_minmax(0,1fr)_400px]">
        {/* ───────────── Sidebar ───────────── */}
        <aside
          className="glass flex flex-col gap-5 p-4 sm:p-5 lg:row-span-2 lg:sticky lg:top-5 lg:max-h-[calc(100vh-2.5rem)] lg:self-start lg:overflow-y-auto xl:row-span-1 xl:h-[calc(100vh-2.5rem)]"
          aria-label="Sidebar"
        >
          <div className="flex items-center gap-3 lg:flex-col lg:gap-1 lg:pt-2 lg:text-center">
            <GraduationCap size={44} className="text-primary lg:h-14 lg:w-14" aria-hidden="true" />
            <div>
              <p className="text-accessible-xl font-extrabold leading-tight text-foreground">EduVoice</p>
              <p className="text-sm leading-snug text-muted-foreground">Learn. Anywhere. Without Barriers.</p>
            </div>
          </div>

          <nav aria-label="Dashboard sections" className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1 lg:flex-col lg:overflow-visible">
            {navItems.map(({ id, icon: Icon, label }) => {
              const active = currentMode === id;
              return (
                <button
                  key={id}
                  onClick={() => (id === 'home' ? goHome() : handleModeSelect(id))}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex shrink-0 items-center gap-3 rounded-full px-4 py-3 text-left text-accessible-sm font-semibold transition-colors',
                    active
                      ? 'bg-gradient-primary text-primary-foreground shadow-button'
                      : 'text-foreground hover:bg-white/70'
                  )}
                >
                  <Icon size={22} className="shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap">{label}</span>
                </button>
              );
            })}
          </nav>

          <button onClick={() => navigate('/study')} className="glass-soft px-4 py-3 text-accessible-sm font-semibold text-foreground">
            Study tools
          </button>

          <div className="grid gap-3 sm:grid-cols-2 lg:mt-auto lg:grid-cols-1">
            <div className="glass-soft flex flex-col gap-2 p-4">
              <div className="flex items-center gap-2 font-bold text-foreground">
                <Contrast size={20} className="text-primary" aria-hidden="true" />
                <label htmlFor="hc-switch" className="cursor-pointer text-accessible-sm">Accessibility mode</label>
              </div>
              <p className="text-sm text-muted-foreground">High contrast, no blur</p>
              <Switch
                id="hc-switch"
                checked={highContrast}
                onCheckedChange={setHighContrast}
                className="data-[state=unchecked]:bg-[hsl(245_30%_52%)]"
              />
            </div>

            <div className="glass-soft flex flex-col gap-2 p-4">
              <div className="flex items-center gap-2 font-bold text-foreground">
                <Mic size={20} className="shrink-0 text-primary" aria-hidden="true" />
                <label htmlFor="hf-switch" className="cursor-pointer text-accessible-sm">Always listening</label>
                <Waveform active={isListening || isSpeaking} bars={5} className="ml-auto h-5" />
              </div>
              <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
                {isListening ? 'Listening' : isSpeaking ? 'Speaking' : handsFree ? 'Voice ready' : 'Paused'}. M pauses, Esc stops speech.
              </p>
              <Switch
                id="hf-switch"
                checked={handsFree}
                onCheckedChange={(v) => setHandsFree(v)}
                className="data-[state=unchecked]:bg-[hsl(245_30%_52%)]"
              />
            </div>
          </div>
        </aside>

        {/* ───────────── Centre column ───────────── */}
        <div className="min-w-0 space-y-4 sm:space-y-5">
          <header className="flex flex-wrap items-start justify-between gap-4 px-1 pt-1" role="banner">
            <div>
              <h1 className="text-accessible-3xl font-extrabold leading-tight tracking-tight text-foreground md:text-accessible-4xl">
                {currentMode === 'home' ? `Hello, ${name}!` : currentConfig?.title}
              </h1>
              <p className="mt-1 text-accessible-lg font-medium text-foreground/80">
                {currentMode === 'home' ? 'Let’s continue your learning journey today.' : 'AI Learning Assistant'}
              </p>
            </div>

            <div className="glass-soft flex items-center gap-3 py-2 pl-2 pr-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-primary text-lg font-extrabold text-primary-foreground" aria-hidden="true">
                {name.charAt(0)}
              </span>
              <span className="text-accessible-sm font-bold text-foreground">{name}</span>
              <button onClick={logout} className="icon-btn !p-2" aria-label="Logout">
                <LogOut size={20} />
              </button>
            </div>
          </header>

          <main id="main-content" tabIndex={-1} className="space-y-4 outline-none sm:space-y-5" role="main">
            {/* Home */}
            {currentMode === 'home' && (
              <div className="slide-up space-y-4 sm:space-y-5">
                <h2 className="sr-only">Available features</h2>

                {/* Resume card */}
                <section className="glass grid items-center gap-4 p-5 sm:grid-cols-[210px_1fr] sm:p-7" aria-label="Resume your last lesson">
                  <BookArt className="mx-auto h-40 w-auto sm:h-44" />
                  <div className="min-w-0">
                    <p className="text-accessible-lg font-bold text-primary">Continue Learning</p>
                    <h3 className="mt-1 text-accessible-3xl font-extrabold leading-tight text-foreground">
                      {sessions[0].subject}
                    </h3>
                    <div className="mt-5 flex items-center gap-4">
                      <div
                        className="h-3.5 flex-1 overflow-hidden rounded-full bg-white/70"
                        role="progressbar"
                        aria-label="Lesson progress"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={sessions[0].progress}
                      >
                        <div className="h-full rounded-full bg-gradient-primary" style={{ width: `${sessions[0].progress}%` }} />
                      </div>
                      <span className="text-accessible-sm font-bold text-foreground">{sessions[0].progress}%</span>
                      <button
                        onClick={resumeLast}
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-primary text-primary-foreground shadow-button transition hover:brightness-110"
                        aria-label={`Resume ${sessions[0].subject}, ${sessions[0].progress} percent complete`}
                      >
                        <ArrowRight size={24} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </section>

                {/* Feature tiles */}
                <div
                  className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3"
                  role="listbox"
                  aria-label="Features"
                >
                  {modes.map((mode, index) => (
                    <div key={mode.id} role="option" aria-selected={selectedIndex === index}>
                      <AccessibleCard
                        icon={mode.icon}
                        title={mode.title}
                        description={mode.description}
                        voiceCommand={mode.voiceCommand}
                        isSelected={selectedIndex === index}
                        as="button"
                        onClick={() => handleModeSelect(mode.id)}
                        onFocus={() => setSelectedIndex(index)}
                      />
                    </div>
                  ))}
                </div>

                {/* Progress + quick commands */}
                <div className="grid gap-4 sm:gap-5 md:grid-cols-[1.35fr_1fr]">
                  <section className="glass p-5 sm:p-6" aria-labelledby="progress-title">
                    <h3 id="progress-title" className="text-accessible-lg font-extrabold text-foreground">Your Progress</h3>
                    <div className="mt-4 flex flex-wrap items-center gap-6">
                      <div className="flex flex-col items-center gap-1">
                        <ProgressRing value={overallProgress} label="Overall progress" />
                        <p className="text-accessible-sm font-semibold text-foreground">Overall Progress</p>
                      </div>
                      <ul className="min-w-[12rem] flex-1 space-y-4">
                        {sessions.map(s => (
                          <li key={s.subject}>
                            <div className="mb-1 flex justify-between gap-3 text-accessible-sm font-semibold text-foreground">
                              <span>{s.subject}</span>
                              <span>{s.progress}%</span>
                            </div>
                            <div className="h-2.5 overflow-hidden rounded-full bg-white/70" aria-hidden="true">
                              <div className="h-full rounded-full bg-primary" style={{ width: `${s.progress}%` }} />
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </section>

                  <section className="glass flex flex-col p-5 sm:p-6" aria-labelledby="quick-title">
                    <h3 id="quick-title" className="text-accessible-lg font-extrabold text-foreground">Quick Voice Commands</h3>
                    <div className="mt-4 flex flex-wrap gap-3">
                      {[
                        { cmd: 'Repeat options', run: () => speakModeInstructions(currentMode) },
                        { cmd: 'Help', run: () => speak(HELP_TEXT) },
                        { cmd: 'Logout', run: logout },
                      ].map(({ cmd, run }) => (
                        <button
                          key={cmd}
                          onClick={run}
                          className="glass-soft px-4 py-2 text-accessible-sm font-semibold text-foreground transition hover:bg-white"
                        >
                          “{cmd}”
                        </button>
                      ))}
                    </div>
                    <p className="mt-auto pt-5 text-sm text-muted-foreground">
                      Tap the microphone and say any of these, or press a button to hear it now.
                    </p>
                  </section>
                </div>
              </div>
            )}

            {/* Feature modes */}
            {currentMode !== 'home' && (
              <div className="slide-up">
                <div className="glass p-5 md:p-8">
                  <div className="mb-6 flex items-start gap-4">
                    {(() => {
                      const Icon = currentConfig?.icon || GraduationCap;
                      return (
                        <>
                          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary/15">
                            <Icon size={32} className="text-primary" />
                          </div>
                          <div>
                            <h2 className="text-accessible-2xl font-extrabold text-foreground">{currentConfig?.title}</h2>
                            <p className="mt-1 text-accessible-base text-muted-foreground">{currentConfig?.description}</p>
                          </div>
                        </>
                      );
                    })()}
                  </div>

                  <div className="border-t border-border py-6">
                    {currentMode === 'teach' && (
                      <div className="space-y-4">
                        <p className="text-accessible-lg text-foreground">
                          I can teach you any subject. Just say the topic name.
                        </p>
                        <div className="grid gap-3 md:grid-cols-2">
                          {['Mathematics', 'Science', 'History', 'English', 'Geography', 'Computer', ...ADVANCED].map(subject => (
                            <button
                              key={subject}
                              className="voice-card text-left"
                              onClick={() => ask(`Teach me ${subject}. Start with the basics.`)}
                            >
                              <p className="text-accessible-base font-bold text-foreground">{subject}</p>
                              <p className="text-accessible-sm font-medium text-accent">Say: "{subject}"</p>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {currentMode === 'exam' && (
                      <div className="space-y-4">
                        <p className="text-accessible-lg text-foreground">
                          Choose an exam to prepare for, or tell me which exam interests you.
                        </p>
                        <div className="grid gap-3 md:grid-cols-2">
                          {[
                            { name: 'UPSC', desc: 'Civil Services Examination' },
                            { name: 'SSC', desc: 'Staff Selection Commission' },
                            { name: 'Bank PO', desc: 'Banking Probationary Officer' },
                            { name: 'Railway', desc: 'Railway Recruitment Board' },
                          ].map(exam => (
                            <button
                              key={exam.name}
                              className="voice-card text-left"
                              onClick={() => ask(`Help me prepare for the ${exam.name} exam.`)}
                            >
                              <p className="text-accessible-base font-bold text-foreground">{exam.name}</p>
                              <p className="text-accessible-sm text-muted-foreground">{exam.desc}</p>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {currentMode === 'schemes' && (
                      <div className="space-y-4">
                        <p className="text-accessible-lg text-foreground">
                          I can help you find government support programs. Select a category.
                        </p>
                        <div className="grid gap-3 md:grid-cols-2">
                          {[
                            { name: 'Education Scholarships', desc: 'Financial aid for students' },
                            { name: 'Disability Pension', desc: 'Monthly financial support' },
                            { name: 'Skill Development', desc: 'Training and employment programs' },
                            { name: 'Assistive Devices', desc: 'Subsidized equipment and aids' },
                          ].map(scheme => (
                            <button
                              key={scheme.name}
                              className="voice-card text-left"
                              onClick={() => ask(`Tell me about ${scheme.name} schemes for visually impaired people in India.`)}
                            >
                              <p className="text-accessible-base font-bold text-foreground">{scheme.name}</p>
                              <p className="text-accessible-sm text-muted-foreground">{scheme.desc}</p>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {currentMode === 'jobs' && (
                      <div className="space-y-4">
                        <p className="text-accessible-lg text-foreground">
                          Find accessible job opportunities. Choose a category.
                        </p>
                        <div className="grid gap-3 md:grid-cols-2">
                          {[
                            { name: 'Government Jobs', desc: 'Reserved positions in public sector' },
                            { name: 'Private Sector', desc: 'Companies with accessibility programs' },
                            { name: 'Work From Home', desc: 'Remote job opportunities' },
                            { name: 'Self Employment', desc: 'Business support and grants' },
                          ].map(job => (
                            <button
                              key={job.name}
                              className="voice-card text-left"
                              onClick={() => ask(`Tell me about ${job.name} for visually impaired people in India.`)}
                            >
                              <p className="text-accessible-base font-bold text-foreground">{job.name}</p>
                              <p className="text-accessible-sm text-muted-foreground">{job.desc}</p>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {currentMode === 'level' && (
                      <div className="space-y-6 text-center">
                        <p className="text-accessible-lg text-foreground">
                          I will ask you some questions to understand your current knowledge level.
                          This helps me teach you better.
                        </p>
                        <VoiceButton
                          variant="primary"
                          size="lg"
                          onClick={() => ask('Check my level. Ask me one question.')}
                        >
                          Start Assessment
                        </VoiceButton>
                      </div>
                    )}

                    {currentMode === 'history' && (
                      <div className="space-y-4">
                        <p className="text-accessible-lg text-foreground">
                          Here is your learning history. You can continue any session.
                        </p>
                        <div className="space-y-3">
                          {sessions.map((session, i) => (
                            <button
                              key={i}
                              className="voice-card flex w-full items-center justify-between text-left"
                              onClick={() => ask(`Continue my lesson on ${session.subject}.`)}
                            >
                              <div>
                                <p className="text-accessible-base font-bold text-foreground">{session.subject}</p>
                                <p className="text-accessible-sm text-muted-foreground">{session.date}</p>
                              </div>
                              <span className="font-extrabold text-primary">{session.progress}%</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="border-t border-border pt-6">
                    <VoiceButton variant="outline" size="md" voiceCommand="Go home" onClick={goHome}>
                      Back to Dashboard
                    </VoiceButton>
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>

        {/* ───────────── EduBot panel ───────────── */}
        <section
          className="glass flex min-h-[34rem] flex-col gap-4 p-4 sm:p-5 lg:col-start-2 xl:col-start-3 xl:sticky xl:top-5 xl:h-[calc(100vh-2.5rem)] xl:min-h-0"
          aria-label="EduBot assistant"
        >
          <div className="flex items-center gap-3">
            <div>
              <h2 className="text-accessible-xl font-extrabold leading-tight text-foreground">EduBot</h2>
              <p className="text-sm text-muted-foreground">Your AI Learning Assistant</p>
            </div>
            <button
              onClick={() => setIsMuted(!isMuted)}
              className="icon-btn ml-auto"
              aria-label={isMuted ? 'Unmute audio feedback' : 'Mute audio feedback'}
              aria-pressed={isMuted}
            >
              {isMuted ? <VolumeX size={22} /> : <Volume2 size={22} />}
            </button>
          </div>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
            {questionText && (
              <div className="ml-auto max-w-[85%] rounded-3xl rounded-br-md bg-gradient-primary px-4 py-3 text-accessible-sm font-semibold text-primary-foreground">
                {questionText}
              </div>
            )}

            <div className="flex items-start gap-2">
              <div className="relative w-32 shrink-0 sm:w-36">
                <EduBot status={voiceStatus} className="w-full" />
              </div>
              <div className="glass-soft relative mt-2 min-w-0 flex-1 rounded-3xl rounded-bl-md px-4 py-3" aria-live="off">
                <p className="whitespace-pre-line text-accessible-sm font-semibold text-foreground">
                  {answer ? replyText : <>Hello {name}! How can I help you today? <span aria-hidden="true">😊</span></>}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3 py-1">
              <Waveform active={isListening || isSpeaking} bars={15} className="h-10" />
            </div>
            <p className="text-center text-accessible-sm font-semibold text-foreground" role="status" aria-live="polite">
              {isListening && 'Listening... Speak now'}
              {isSpeaking && 'Speaking...'}
              {!isListening && !isSpeaking && (micBlocked ? 'Microphone blocked. Allow it in the browser.' : !isSupported ? 'Type your question below' : handsFree ? 'Voice assistant is on. Just talk.' : 'Voice paused. Press M to resume.')}
            </p>
            {transcript && isListening && (
              <p className="text-center text-accessible-sm font-bold text-accent">Heard: "{transcript}"</p>
            )}

            <div className="flex flex-wrap gap-2.5 pt-1">
              {suggestions.map(({ label, prompt }) => (
                <button
                  key={label}
                  onClick={() => ask(prompt)}
                  className="glass-soft flex items-center gap-2 rounded-full px-4 py-2.5 text-accessible-sm font-semibold text-foreground transition hover:bg-white"
                >
                  <Headphones size={18} className="text-primary" aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={sendDraft} className="flex items-center gap-2 rounded-full border-2 border-[hsl(250_38%_48%)] bg-white py-1.5 pl-1.5 pr-1.5 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/30">
            {isSupported && (
              <button
                type="button"
                onClick={toggleMic}
                className={cn(
                  'flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition',
                  isListening ? 'bg-voice-listening text-white animate-voice-pulse shadow-glow' : 'bg-primary/15 text-primary hover:bg-primary hover:text-primary-foreground'
                )}
                aria-label={micLabel}
                aria-pressed={isListening}
              >
                <Mic size={24} />
              </button>
            )}
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={isListening ? 'Listening...' : 'Just speak, or type here…'}
              aria-label="Type a question for EduBot"
              className="min-w-0 flex-1 bg-transparent px-2 py-2 text-accessible-sm font-medium text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:ring-offset-0"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-primary text-primary-foreground shadow-button transition hover:brightness-110 disabled:opacity-50 disabled:shadow-none"
              aria-label="Send question"
            >
              <Send size={22} aria-hidden="true" />
            </button>
          </form>
        </section>
      </div>

      {/* Microphone stays one tap away on small screens, like the old footer */}
      {isSupported && (
        <button
          onClick={toggleMic}
          className={cn(
            'fixed bottom-5 right-5 z-40 flex h-16 w-16 items-center justify-center rounded-full text-primary-foreground transition-all duration-300 xl:hidden',
            isListening ? 'bg-voice-listening animate-voice-pulse shadow-glow' : 'bg-gradient-primary shadow-button'
          )}
          aria-label={micLabel}
          aria-pressed={isListening}
        >
          <Mic size={28} />
        </button>
      )}
    </div>
  );
};

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useVoice } from '@/hooks/useVoice';
import { useHandsFree } from '@/hooks/useHandsFree';
import { VoiceStartGate } from '@/components/VoiceStartGate';
import { EduBot, Waveform } from '@/components/EduBot';
import { VoiceButton } from '@/components/VoiceButton';
import { SkipLink } from '@/components/SkipLink';
import { register, login } from '@/lib/auth';
import { playTone } from '@/components/AudioFeedback';
import { Mic, LogIn, UserPlus, HelpCircle, Eye, EyeOff, GraduationCap } from 'lucide-react';

type AuthMode = 'welcome' | 'login' | 'register' | 'help';

export const Login = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState<AuthMode>('welcome');
  const [pin, setPin] = useState('');
  const [username, setUsername] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [hasSpokenWelcome, setHasSpokenWelcome] = useState(false);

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

  const { activated, handsFree, setHandsFree, toggleHandsFree } = useHandsFree({
    isSupported,
    isListening,
    isSpeaking,
    lastResult,
    micBlocked,
    busy: isProcessing,
    startListening,
    stopListening,
    stopSpeaking,
    speak,
  });

  // Reaching this page signs you out
  useEffect(() => { sessionStorage.removeItem('eduvoice:name'); }, []);

  // Welcome message on mount
  useEffect(() => {
    if (!hasSpokenWelcome && isSupported && activated) {
      const timer = setTimeout(() => {
        speak('Welcome to your AI Teacher and Opportunity Guide. Say Login, Register, or Help.');
        playTone('start');
        setHasSpokenWelcome(true);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [hasSpokenWelcome, isSupported, activated, speak]);

  // Process voice commands when we get a final result
  useEffect(() => {
    if (!lastResult) return;

    const command = lastResult.toLowerCase().trim();
    console.log('Processing command:', command, 'Mode:', mode);
    
    playTone('notification');

    if (/^(stop|pause) listening[.!]?$/.test(command)) {
      setHandsFree(false);
      speak('Voice listening paused. Press M to turn it back on.');
      clearTranscript();
      return;
    }

    // Navigation commands work in any mode
    if (command.includes('login') || command.includes('log in')) {
      handleModeChange('login');
      clearTranscript();
      return;
    }
    
    if (command.includes('register') || command.includes('sign up') || command.includes('signup')) {
      handleModeChange('register');
      clearTranscript();
      return;
    }
    
    if (command.includes('help')) {
      handleModeChange('help');
      clearTranscript();
      return;
    }
    
    if (command.includes('go back') || command.includes('back') || command.includes('cancel')) {
      handleModeChange('welcome');
      clearTranscript();
      return;
    }

    if (command.includes('submit') || command.includes('confirm') || command.includes('done')) {
      handleSubmit();
      clearTranscript();
      return;
    }

    // Handle username and pin input in login/register mode
    if (mode === 'login' || mode === 'register') {
      // Convert spoken numbers to digits
      const numberWords: Record<string, string> = {
        'zero': '0', 'one': '1', 'two': '2', 'three': '3', 'four': '4',
        'five': '5', 'six': '6', 'seven': '7', 'eight': '8', 'nine': '9',
        'oh': '0', 'to': '2', 'too': '2', 'for': '4', 'ate': '8'
      };

      let processedCommand = command;
      Object.entries(numberWords).forEach(([word, digit]) => {
        processedCommand = processedCommand.replace(new RegExp(`\\b${word}\\b`, 'gi'), digit);
      });

      // Extract only digits
      const numbers = processedCommand.replace(/\D/g, '');
      
      if (numbers.length > 0) {
        // This is PIN input
        const newPin = pin + numbers;
        setPin(newPin.slice(0, 6)); // Max 6 digits
        speak(`Your pin now has ${Math.min(newPin.length, 6)} digits.`);
      } else if (command.length >= 2 && !username) {
        // This is username input (only if no username set yet)
        const cleanUsername = command.replace(/[^a-zA-Z0-9]/g, '');
        if (cleanUsername.length >= 2) {
          setUsername(cleanUsername);
          speak(`Username set to ${cleanUsername}. Now say your pin numbers, like one two three four.`);
        }
      } else if (command.length >= 2 && username) {
        // Already have username, might be trying to change it
        speak(`Your username is ${username}. Say numbers for your pin, or say clear to start over.`);
      }
    }
    
    clearTranscript();
  }, [lastResult, mode, pin, username]);

  const handleSubmit = async () => {
    if (isProcessing || (mode !== 'login' && mode !== 'register')) return;
    setError('');
    setIsProcessing(true);
    let problem: string;
    try {
      problem = await (mode === 'register' ? register : login)(username, pin);
    } catch {
      problem = 'Secure sign in is unavailable. Open the app with https or on localhost.';
    }
    if (problem) {
      setIsProcessing(false);
      setError(problem);
      setPin('');
      if (mode === 'register') setUsername('');
      playTone('error');
      speak(problem);
      return;
    }

    playTone('success');
    speak(mode === 'register' ? 'Account created. Welcome to your dashboard.' : 'Login successful. Welcome to your dashboard.');
    sessionStorage.setItem('eduvoice:name', username);
    setTimeout(() => navigate('/dashboard'), 1500);
  };

  const handleModeChange = (newMode: AuthMode) => {
    playTone('click');
    setMode(newMode);
    setError('');
    
    if (newMode === 'welcome') {
      setPin('');
      setUsername('');
    }

    const messages: Record<AuthMode, string> = {
      welcome: 'Welcome screen. Say Login, Register, or Help.',
      login: 'Login mode. Please say your username first, then say your pin numbers.',
      register: 'Register mode. Please say your desired username, then say your pin numbers.',
      help: 'Help mode. Available commands are: Login, Register, Go back. In the form, say your username, then say numbers for your pin.',
    };
    speak(messages[newMode]);
  };

  const handleClearForm = () => {
    setPin('');
    setUsername('');
    setError('');
    speak('Form cleared. Say your username.');
    playTone('notification');
  };

  const voiceStatus = isListening ? 'listening' : isSpeaking ? 'speaking' : 'idle';

  return (
    <div className="min-h-screen bg-gradient-hero flex flex-col p-3 sm:p-5">
      {isSupported && !activated && <VoiceStartGate />}
      <SkipLink targetId="main-content" />

      <div className="glass mx-auto flex w-full max-w-5xl flex-1 flex-col overflow-hidden">
        {/* Header */}
        <header className="flex flex-col items-center px-6 pt-8 text-center" role="banner">
          <div className="mb-3 flex items-center gap-2 text-primary">
            <GraduationCap size={34} aria-hidden="true" />
            <span className="text-accessible-xl font-extrabold text-foreground">EduVoice</span>
          </div>
          <h1 className="text-accessible-2xl font-extrabold tracking-tight text-foreground md:text-accessible-3xl">
            AI Teacher & Opportunity Guide
          </h1>
          <p className="mt-2 text-accessible-base text-muted-foreground">
            Voice-first learning for everyone
          </p>
        </header>

        {/* Main Content */}
        <main
          id="main-content"
          className="flex flex-1 flex-col items-center justify-center px-6 py-6 outline-none"
          tabIndex={-1}
          role="main"
          aria-label="Login and registration"
        >
          {/* Mascot (decorative) */}
          <div className="mb-2 flex flex-col items-center">
            <EduBot status={voiceStatus} className="w-40 sm:w-48" />
            <Waveform active={isListening || isSpeaking} bars={15} className="mt-1 h-8" />
          </div>

          {/* Status Text */}
          <div className="mb-6 text-center" role="status" aria-live="polite">
            <p className="text-accessible-lg font-bold text-foreground">
              {isListening && 'Listening... Speak now'}
              {isSpeaking && 'Speaking...'}
              {!isListening && !isSpeaking && (micBlocked ? 'Microphone blocked. Allow it in the browser.' : handsFree ? 'Voice assistant is on. Just talk.' : 'Voice paused. Press M to resume.')}
            </p>
            {transcript && isListening && (
              <p className="mt-2 text-accessible-base font-bold text-accent">
                Heard: "{transcript}"
              </p>
            )}
          </div>

          {/* Welcome Mode */}
          {mode === 'welcome' && (
            <div className="fade-in w-full max-w-md space-y-4">
              <p className="mb-6 text-center text-accessible-base text-muted-foreground">
                Tap the microphone, then say a command
              </p>

              <VoiceButton
                icon={LogIn}
                variant="primary"
                size="lg"
                className="w-full"
                voiceCommand="Login"
                onClick={() => handleModeChange('login')}
              >
                Login
              </VoiceButton>

              <VoiceButton
                icon={UserPlus}
                variant="secondary"
                size="lg"
                className="w-full"
                voiceCommand="Register"
                onClick={() => handleModeChange('register')}
              >
                Register
              </VoiceButton>

              <VoiceButton
                icon={HelpCircle}
                variant="outline"
                size="lg"
                className="w-full"
                voiceCommand="Help"
                onClick={() => handleModeChange('help')}
              >
                Help
              </VoiceButton>
            </div>
          )}

          {/* Login/Register Form */}
          {(mode === 'login' || mode === 'register') && (
            <div className="fade-in w-full max-w-md space-y-6">
              <div className="mb-4 text-center">
                <h2 className="text-accessible-2xl font-extrabold text-foreground">
                  {mode === 'login' ? 'Welcome Back' : 'Create Account'}
                </h2>
                <p className="mt-2 text-accessible-base text-muted-foreground">
                  Tap mic → Say username → Tap mic → Say PIN numbers
                </p>
              </div>

              {error && (
                <div
                  className="rounded-2xl border-2 border-destructive bg-white/80 p-4 text-accessible-base font-semibold text-foreground"
                  role="alert"
                >
                  {error}
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="username"
                    className="mb-2 block text-accessible-base font-bold text-foreground"
                  >
                    Username {username && <span className="text-accent">✓</span>}
                  </label>
                  <input
                    id="username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="field px-5 py-4 text-accessible-lg"
                    placeholder="Say your name (e.g., 'Rahul')"
                    aria-describedby="username-help"
                  />
                  <p id="username-help" className="mt-1 text-accessible-sm text-muted-foreground">
                    Tap mic, say your name clearly
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="pin"
                    className="mb-2 block text-accessible-base font-bold text-foreground"
                  >
                    Voice PIN ({pin.length}/6 digits)
                  </label>
                  <div className="relative">
                    <input
                      id="pin"
                      type={showPin ? 'text' : 'password'}
                      value={pin}
                      onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                      maxLength={6}
                      className="field px-5 py-4 pr-14 text-accessible-lg"
                      placeholder="Say six digits"
                      aria-describedby="pin-help"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin(!showPin)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full p-2 text-muted-foreground transition-colors hover:text-foreground"
                      aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                    >
                      {showPin ? <EyeOff size={24} /> : <Eye size={24} />}
                    </button>
                  </div>
                  <p id="pin-help" className="mt-1 text-accessible-sm text-muted-foreground">
                    Tap mic, say numbers: "one two three four"
                  </p>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <VoiceButton
                  variant="outline"
                  size="md"
                  className="flex-1"
                  voiceCommand="Go back"
                  onClick={() => handleModeChange('welcome')}
                >
                  Back
                </VoiceButton>
                <button
                  onClick={handleClearForm}
                  className="rounded-full border-2 border-white bg-white/70 px-5 py-3 text-accessible-base font-semibold text-foreground transition-colors hover:bg-white"
                >
                  Clear
                </button>
                <VoiceButton
                  variant="primary"
                  size="md"
                  className="flex-1"
                  voiceCommand="Submit"
                  onClick={handleSubmit}
                  disabled={isProcessing}
                >
                  {isProcessing ? 'Processing...' : 'Submit'}
                </VoiceButton>
              </div>
            </div>
          )}

          {/* Help Mode */}
          {mode === 'help' && (
            <div className="fade-in w-full max-w-md space-y-6">
              <h2 className="text-center text-accessible-2xl font-extrabold text-foreground">
                Voice Commands
              </h2>

              <div className="glass-soft space-y-4 p-6">
                {[
                  ['Say "Login"', 'Access your account'],
                  ['Say "Register"', 'Create a new account'],
                  ['Say your name', 'Sets your username (e.g., "Rahul")'],
                  ['Say numbers', '"one two three four" → PIN 1234'],
                  ['Say "Submit"', 'Complete login or registration'],
                  ['Say "Go back"', 'Return to previous screen'],
                ].map(([cmd, desc], i, all) => (
                  <div key={cmd} className={i < all.length - 1 ? 'border-b border-border pb-4' : ''}>
                    <p className="text-accessible-base font-bold text-primary">{cmd}</p>
                    <p className="text-accessible-sm text-muted-foreground">{desc}</p>
                  </div>
                ))}
              </div>

              <VoiceButton
                variant="secondary"
                size="lg"
                className="w-full"
                voiceCommand="Go back"
                onClick={() => handleModeChange('welcome')}
              >
                Go Back
              </VoiceButton>
            </div>
          )}

          {/* Microphone Button */}
          {isSupported && (
            <div className="mt-8">
              <button
                onClick={toggleHandsFree}
                className={`
                  mx-auto flex h-20 w-20 items-center justify-center rounded-full
                  transition-all duration-300
                  ${!handsFree
                    ? 'bg-muted opacity-70'
                    : isListening
                      ? 'bg-voice-listening animate-voice-pulse shadow-glow'
                      : 'bg-gradient-primary shadow-button hover:scale-105'
                  }
                `}
                aria-label={handsFree ? 'Pause voice listening' : 'Resume voice listening'}
                aria-pressed={handsFree}
              >
                <Mic size={32} className="text-white" />
              </button>
              <p className="mt-3 text-center text-accessible-sm font-semibold text-foreground">
                {isSpeaking ? 'Wait...' : isListening ? 'Speak now!' : handsFree ? 'Always listening' : 'Paused (press M)'}
              </p>
            </div>
          )}

          {!isSupported && (
            <div className="glass-soft mt-8 p-4">
              <p className="text-center text-accessible-base font-semibold text-foreground">
                Voice not supported in this browser. Please use Chrome or Edge.
              </p>
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className="p-6 text-center" role="contentinfo">
          <p className="text-accessible-sm text-muted-foreground">
            Fully accessible • Voice-controlled • No vision required
          </p>
        </footer>
      </div>
    </div>
  );
};

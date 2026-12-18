import { useState, useCallback, useEffect, useRef } from 'react';
import { LocalRecognition } from '@/lib/localSpeech';

interface UseVoiceOptions {
  continuous?: boolean;
  language?: string;
}

interface UseVoiceReturn {
  isListening: boolean;
  isSpeaking: boolean;
  transcript: string;
  lastResult: string;
  startListening: () => void;
  stopListening: () => void;
  speak: (text: string, options?: SpeechOptions) => void;
  stopSpeaking: () => void;
  isSupported: boolean;
  clearTranscript: () => void;
  micBlocked: boolean;
}

interface SpeechOptions {
  rate?: number;
  pitch?: number;
  volume?: number;
}

// Type declarations for Web Speech API
interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onstart: (() => void) | null;
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionInstance;
}

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

export const useVoice = (options: UseVoiceOptions = {}): UseVoiceReturn => {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [lastResult, setLastResult] = useState('');
  const [micBlocked, setMicBlocked] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  // Keep the active utterance referenced: Chrome may garbage-collect it mid-speech (e.g. on scroll/touch), which silently cuts the voice
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Chrome's own recognition needs the internet. Without it we use the speech model that runs on this computer.
  const [offline, setOffline] = useState(typeof navigator !== 'undefined' && !navigator.onLine);
  const [networkFailed, setNetworkFailed] = useState(false);
  const useLocal = offline || networkFailed;
  const useLocalRef = useRef(false);
  useLocalRef.current = useLocal;
  useEffect(() => {
    const down = () => setOffline(true);
    const up = () => { setOffline(false); setNetworkFailed(false); };
    window.addEventListener('offline', down);
    window.addEventListener('online', up);
    return () => { window.removeEventListener('offline', down); window.removeEventListener('online', up); };
  }, []);

  const isSupported = typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window || !!navigator.mediaDevices?.getUserMedia) &&
    'speechSynthesis' in window;

  // Initialize speech synthesis
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      synthRef.current = window.speechSynthesis;
    }
  }, []);

  // Initialize speech recognition
  useEffect(() => {
    if (!isSupported) return;

    const SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;
    const native = !!SpeechRecognitionClass && !useLocal;
    if (!native && !navigator.mediaDevices?.getUserMedia) return;

    const recognition: SpeechRecognitionInstance = native
      ? new SpeechRecognitionClass!()
      : (new LocalRecognition() as unknown as SpeechRecognitionInstance);
    recognition.continuous = options.continuous ?? false;
    recognition.interimResults = true;
    recognition.lang = options.language ?? 'en-US';

    recognition.onstart = () => {
      console.log('Speech recognition started');
      setMicBlocked(false);
      setIsListening(true);
    };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalTranscript += result[0].transcript;
        } else {
          interimTranscript += result[0].transcript;
        }
      }

      if (finalTranscript) {
        console.log('Final transcript:', finalTranscript);
        setLastResult(finalTranscript.trim());
        setTranscript(finalTranscript.trim());
        // Phrase captured: close the mic now so the screen stops saying "Listening" (Chrome can be slow to fire onend)
        if (!recognition.continuous) {
          setIsListening(false);
          try { recognition.stop(); } catch { /* already stopped */ }
        }
      } else if (interimTranscript) {
        setTranscript(interimTranscript);
      }
    };

    recognition.onend = () => {
      console.log('Speech recognition ended');
      setIsListening(false);
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.log('Speech recognition error:', event.error);
      // Don't treat no-speech as a critical error
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        console.error('Speech recognition error:', event.error);
      }
      if (event.error === 'network' && native) setNetworkFailed(true);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setMicBlocked(true);
      }
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.abort();
    };
  }, [isSupported, options.continuous, options.language, useLocal]);

  const startListening = useCallback(() => {
    if (!recognitionRef.current) {
      console.log('Recognition not available');
      return;
    }
    
    // Stop any ongoing speech first
    if (synthRef.current) {
      synthRef.current.cancel();
      setIsSpeaking(false);
    }
    
    setTranscript('');
    
    try {
      recognitionRef.current.start();
    } catch (error) {
      console.log('Recognition already started or error:', error);
    }
  }, []);

  const stopListening = useCallback(() => {
    if (!recognitionRef.current) return;
    
    try {
      recognitionRef.current.stop();
    } catch (error) {
      console.log('Error stopping recognition:', error);
    }
    setIsListening(false);
  }, []);

  const speak = useCallback((text: string, speechOptions: SpeechOptions = {}) => {
    if (!synthRef.current) {
      console.log('Speech synthesis not available');
      return;
    }

    // Cancel any ongoing speech
    synthRef.current.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utteranceRef.current = utterance;
    utterance.rate = speechOptions.rate ?? 0.9;
    utterance.pitch = speechOptions.pitch ?? 1;
    utterance.volume = speechOptions.volume ?? 1;
    utterance.lang = options.language ?? 'en-US';
    // Online "Google" voices stop working without internet, so use a voice installed on this computer
    if (useLocalRef.current) {
      const wanted = utterance.lang.slice(0, 2).toLowerCase();
      const voices = synthRef.current.getVoices();
      const local = voices.find(v => v.localService && v.lang.toLowerCase().startsWith(wanted)) ?? voices.find(v => v.localService);
      if (local) utterance.voice = local;
    }

    utterance.onstart = () => {
      console.log('Speaking:', text);
      setIsSpeaking(true);
    };
    
    utterance.onend = () => {
      if (utteranceRef.current === utterance) {
        utteranceRef.current = null;
        setIsSpeaking(false);
      }
    };

    utterance.onerror = (event) => {
      console.log('Speech error:', event);
      if (utteranceRef.current === utterance) {
        utteranceRef.current = null;
        setIsSpeaking(false);
      }
    };

    synthRef.current.speak(utterance);
  }, [options.language]);

  const stopSpeaking = useCallback(() => {
    if (!synthRef.current) return;
    synthRef.current.cancel();
    setIsSpeaking(false);
  }, []);

  const clearTranscript = useCallback(() => {
    setTranscript('');
    setLastResult('');
  }, []);

  return {
    isListening,
    isSpeaking,
    transcript,
    lastResult,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    isSupported,
    clearTranscript,
    micBlocked,
  };
};

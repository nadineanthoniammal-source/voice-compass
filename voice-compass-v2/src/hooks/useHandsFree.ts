import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Hands-free voice: keeps the microphone open for the whole app so a blind learner never has to find a button.
 *
 *  - Listening restarts by itself after every phrase, every silence and every spoken answer.
 *  - It never listens while the app is speaking or thinking, so the assistant can't hear itself.
 *  - Browsers only allow audio after one key press or tap, so the first activation is requested once (see VoiceStartGate).
 *  - Keys: M pauses / resumes listening, Escape stops the assistant talking.
 */

let userActivated = false;
let justActivatedByKey = false;
const listeners = new Set<() => void>();

export const activateVoice = () => {
  if (userActivated) return;
  userActivated = true;
  listeners.forEach(l => l());
};

interface Options {
  isSupported: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  lastResult: string;
  micBlocked: boolean;
  /** true while the app is waiting for an answer */
  busy?: boolean;
  startListening: () => void;
  stopListening: () => void;
  stopSpeaking: () => void;
  speak: (text: string) => void;
}

const STORAGE_KEY = 'eduvoice:handsfree';

export const useHandsFree = (options: Options) => {
  const [activated, setActivated] = useState(userActivated);
  const [handsFree, setHandsFreeState] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) !== '0';
    } catch {
      return true;
    }
  });
  const [tick, setTick] = useState(0);

  const latest = useRef(options);
  latest.current = options;
  const failures = useRef(0);
  const startedAt = useRef(0);
  const gotResult = useRef(false);
  const warnedBlocked = useRef(false);

  // First key press / tap anywhere unlocks audio for the page
  useEffect(() => {
    if (userActivated) {
      setActivated(true);
      return;
    }
    const sync = () => setActivated(true);
    listeners.add(sync);
    const onKey = () => {
      justActivatedByKey = !userActivated;
      activateVoice();
    };
    const onPointer = () => activateVoice();
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('pointerdown', onPointer, true);
    window.addEventListener('touchstart', onPointer, true);
    return () => {
      listeners.delete(sync);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('pointerdown', onPointer, true);
      window.removeEventListener('touchstart', onPointer, true);
    };
  }, []);

  const setHandsFree = useCallback((value: boolean) => {
    setHandsFreeState(value);
    try {
      localStorage.setItem(STORAGE_KEY, value ? '1' : '0');
    } catch {
      /* keep for this visit only */
    }
    if (!value) latest.current.stopListening();
  }, []);

  const toggleHandsFree = useCallback(() => {
    const next = !handsFree;
    setHandsFree(next);
    latest.current.speak(next ? 'Voice listening is on.' : 'Voice listening paused. Press M to turn it back on.');
  }, [handsFree, setHandsFree]);

  // Keyboard shortcuts that work without seeing the screen
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (justActivatedByKey) {
        justActivatedByKey = false;
        return;
      }
      const target = e.target as HTMLElement;
      if (target.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape') {
        latest.current.stopSpeaking();
      } else if (e.key === 'm' || e.key === 'M') {
        toggleHandsFree();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleHandsFree]);

  // Remember whether a listening session was useful, so a failing mic backs off instead of looping
  useEffect(() => {
    if (options.lastResult) gotResult.current = true;
  }, [options.lastResult]);

  useEffect(() => {
    if (options.isListening) {
      startedAt.current = Date.now();
    } else if (startedAt.current) {
      const lived = Date.now() - startedAt.current;
      startedAt.current = 0;
      if (gotResult.current || lived >= 1500) failures.current = 0;
      else failures.current = Math.min(failures.current + 1, 4);
      gotResult.current = false;
    }
  }, [options.isListening]);

  // Safety net: re-check now and then in case a speech event never arrived
  useEffect(() => {
    if (!activated || !handsFree) return;
    const id = setInterval(() => setTick(t => t + 1), 3000);
    return () => clearInterval(id);
  }, [activated, handsFree]);

  // Open the microphone whenever the app is idle
  useEffect(() => {
    const o = options;
    if (!o.isSupported || !activated || !handsFree || o.micBlocked || o.isListening || o.isSpeaking || o.busy) return;
    const delay = Math.min(600 * 2 ** failures.current, 6000);
    const timer = setTimeout(() => {
      const synth = window.speechSynthesis;
      if (synth && (synth.speaking || synth.pending)) return; // still talking; we retry when it ends
      latest.current.startListening();
    }, delay);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activated, handsFree, options.isSupported, options.isListening, options.isSpeaking, options.busy, options.micBlocked, tick]);

  // Tell the user once if the browser blocks the microphone
  useEffect(() => {
    if (options.micBlocked && activated && !warnedBlocked.current) {
      warnedBlocked.current = true;
      latest.current.speak('The microphone is blocked. Please allow microphone access in your browser, then reload the page.');
    }
    if (!options.micBlocked) warnedBlocked.current = false;
  }, [options.micBlocked, activated]);

  return { activated, handsFree, setHandsFree, toggleHandsFree };
};

import { EduBot } from '@/components/EduBot';
import { activateVoice } from '@/hooks/useHandsFree';

/** Browsers only allow speech after one key press or tap. This asks for it once, and is focused for screen readers. */
export const VoiceStartGate = () => (
  <div
    role="dialog"
    aria-modal="true"
    aria-labelledby="gate-title"
    aria-describedby="gate-desc"
    className="fixed inset-0 z-50 flex items-center justify-center bg-[hsl(247_62%_17%/0.45)] p-4 backdrop-blur-sm"
  >
    <div className="glass w-full max-w-md p-8 text-center !bg-white/90">
      <EduBot status="idle" className="mx-auto w-36" />
      <h2 id="gate-title" className="mt-2 text-accessible-2xl font-extrabold text-foreground">
        Start your voice assistant
      </h2>
      <p id="gate-desc" className="mt-3 text-accessible-base text-muted-foreground">
        Press any key or tap anywhere. After that I listen automatically. No buttons needed.
      </p>
      <button
        autoFocus
        onClick={activateVoice}
        className="mt-6 w-full rounded-full bg-gradient-primary px-8 py-5 text-accessible-lg font-bold text-primary-foreground shadow-button transition hover:brightness-110"
      >
        Start voice assistant
      </button>
    </div>
  </div>
);

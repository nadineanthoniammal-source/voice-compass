import { cn } from '@/lib/utils';

export type BotStatus = 'idle' | 'listening' | 'speaking';

/** Friendly mascot. Purely decorative: spoken/visible status lives in text next to it. */
export const EduBot = ({ status = 'idle', className }: { status?: BotStatus; className?: string }) => (
  <svg viewBox="0 0 240 270" className={cn('animate-float drop-shadow-[0_18px_22px_rgba(70,52,190,0.28)]', className)} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="eb-shell" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor="#d9d5ff" />
      </linearGradient>
      <linearGradient id="eb-visor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2c2776" />
        <stop offset="1" stopColor="#14113f" />
      </linearGradient>
      <linearGradient id="eb-book" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#4a3cd0" />
        <stop offset="1" stopColor="#2b2193" />
      </linearGradient>
    </defs>

    {/* sparkles */}
    <path d="M18 78l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#fff" opacity=".9" />
    <path d="M222 58l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#fff" opacity=".8" />

    {/* antenna */}
    <line x1="120" y1="20" x2="120" y2="42" stroke="#9b8ff6" strokeWidth="6" strokeLinecap="round" />
    <circle cx="120" cy="16" r="8" fill="#8b7cf6" />

    {/* headphones */}
    <path d="M52 100 C52 30 188 30 188 100" fill="none" stroke="#a79bf8" strokeWidth="9" strokeLinecap="round" />
    <rect x="30" y="86" width="26" height="52" rx="13" fill="#7a6af0" />
    <rect x="184" y="86" width="26" height="52" rx="13" fill="#7a6af0" />

    {/* head */}
    <rect x="50" y="40" width="140" height="112" rx="50" fill="url(#eb-shell)" />
    <rect x="63" y="58" width="114" height="76" rx="36" fill="url(#eb-visor)" />

    {/* face */}
    {status === 'listening' ? (
      <>
        <circle cx="100" cy="92" r="8" fill="#fff" />
        <circle cx="140" cy="92" r="8" fill="#fff" />
        <path d="M110 112 q10 8 20 0" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      </>
    ) : (
      <>
        <path d="M88 96 q12 -16 24 0" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
        <path d="M128 96 q12 -16 24 0" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
        {status === 'speaking' ? (
          <ellipse cx="120" cy="115" rx="10" ry="8" fill="#fff" className="animate-wave" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
        ) : (
          <path d="M108 110 q12 12 24 0" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
        )}
      </>
    )}

    {/* body */}
    <rect x="82" y="152" width="76" height="66" rx="30" fill="url(#eb-shell)" />
    <ellipse cx="72" cy="196" rx="15" ry="22" fill="url(#eb-shell)" transform="rotate(18 72 196)" />

    {/* book */}
    <g transform="rotate(-14 150 205)">
      <rect x="116" y="176" width="78" height="60" rx="8" fill="url(#eb-book)" />
      <rect x="120" y="180" width="70" height="52" rx="6" fill="none" stroke="#7c70ee" strokeWidth="2" />
      <path d="M155 192 l-16 7 16 7 16 -7z" fill="#fff" />
      <path d="M144 204 v7 q11 6 22 0 v-7" fill="none" stroke="#fff" strokeWidth="3" />
    </g>
    <circle cx="124" cy="226" r="13" fill="url(#eb-shell)" />
    <circle cx="190" cy="206" r="12" fill="url(#eb-shell)" />
  </svg>
);

/** Little equaliser. Bars move only while the assistant is listening or speaking. */
export const Waveform = ({ active, bars = 11, className }: { active: boolean; bars?: number; className?: string }) => {
  const heights = [30, 55, 40, 75, 100, 60, 90, 45, 70, 35, 50, 28];
  return (
    <div className={cn('flex items-center gap-1.5', className)} aria-hidden="true">
      {Array.from({ length: bars }).map((_, i) => (
        <span
          key={i}
          className={cn('w-1.5 rounded-full bg-primary/50 origin-center', active && 'animate-wave bg-primary')}
          style={{ height: `${heights[i % heights.length]}%`, animationDelay: `${(i % 6) * 0.12}s` }}
        />
      ))}
    </div>
  );
};

/** Open book with a glow – used on the resume card. */
export const BookArt = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 220 190" className={className} aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="bk-glow" cx="50%" cy="45%" r="55%">
        <stop offset="0" stopColor="#fff" stopOpacity=".95" />
        <stop offset="1" stopColor="#b9a8ff" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="bk-page" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor="#cfc6ff" />
      </linearGradient>
    </defs>
    <circle cx="110" cy="80" r="84" fill="url(#bk-glow)" />
    <g stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".9">
      <line x1="110" y1="12" x2="110" y2="36" />
      <line x1="76" y1="22" x2="86" y2="42" />
      <line x1="144" y1="22" x2="134" y2="42" />
    </g>
    <path d="M14 112 L110 150 L206 112 L206 132 L110 172 L14 132 Z" fill="#3a2db0" />
    <path d="M20 66 Q64 44 108 74 L108 152 L20 118 Z" fill="url(#bk-page)" />
    <path d="M200 66 Q156 44 112 74 L112 152 L200 118 Z" fill="url(#bk-page)" />
    <g stroke="#a99cf4" strokeWidth="3" strokeLinecap="round" fill="none">
      <path d="M34 82 Q60 72 90 90" />
      <path d="M34 96 Q60 86 90 104" />
      <path d="M186 82 Q160 72 130 90" />
      <path d="M186 96 Q160 86 130 104" />
    </g>
  </svg>
);

/** Circular progress. `value` is 0-100. */
export const ProgressRing = ({ value, label }: { value: number; label: string }) => {
  const r = 46;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-36 w-36 shrink-0" role="img" aria-label={`${label}: ${value} percent`}>
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" stroke="hsl(245 55% 82%)" strokeWidth="11" />
        <circle
          cx="60" cy="60" r={r} fill="none" stroke="hsl(251 83% 48%)" strokeWidth="11" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-accessible-2xl font-extrabold text-foreground" aria-hidden="true">
        {value}%
      </span>
    </div>
  );
};

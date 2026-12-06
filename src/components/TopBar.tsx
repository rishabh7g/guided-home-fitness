import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';

interface TopBarProps {
  label: string;
  isMuted: boolean;
  onBack: () => void;
  onToggleMute: () => void;
  variant?: 'default' | 'amber';
}

export function TopBar({
  label,
  isMuted,
  onBack,
  onToggleMute,
  variant = 'default',
}: TopBarProps) {
  const pillClass =
    variant === 'amber'
      ? 'bg-amber-200/80 text-amber-950'
      : 'bg-teal-100/80 text-teal-900';

  const buttonClass =
    variant === 'amber'
      ? 'text-amber-950 hover:bg-amber-200/60 active:bg-amber-200'
      : 'text-slate-700 hover:bg-slate-200/70 active:bg-slate-200';

  return (
    <header className="flex items-center justify-between gap-1.5 shrink-0 pb-2">
      <button
        type="button"
        onClick={onBack}
        aria-label="Back"
        className={`flex items-center gap-1 min-h-[44px] px-2 rounded-xl font-semibold text-base shrink-0 transition-colors ${buttonClass}`}
      >
        <ArrowLeft className="w-5 h-5" />
        <span>Back</span>
      </button>

      <div
        className={`px-3 py-1.5 rounded-full text-[13px] sm:text-sm font-bold tracking-wide whitespace-nowrap ${pillClass}`}
      >
        {label}
      </div>

      <button
        type="button"
        onClick={onToggleMute}
        aria-label={isMuted ? 'Unmute voice cues' : 'Mute voice cues'}
        className={`flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl shrink-0 transition-colors ${buttonClass}`}
      >
        {isMuted ? (
          <VolumeX className="w-6 h-6 text-rose-600" />
        ) : (
          <Volume2 className="w-6 h-6 text-teal-700" />
        )}
      </button>
    </header>
  );
}

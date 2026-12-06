interface CircularTimerProps {
  remainingSec: number;
  totalSec: number;
  variant?: 'teal' | 'amber';
  size?: 'md' | 'lg';
}

export function CircularTimer({
  remainingSec,
  totalSec,
  variant = 'teal',
  size = 'md',
}: CircularTimerProps) {
  const safeTotal = Math.max(1, totalSec);
  const progress = Math.min(1, Math.max(0, remainingSec / safeTotal));
  const isFinalThree = remainingSec > 0 && remainingSec <= 3;
  const isMultiMinute = remainingSec >= 100;

  const displayValue = isMultiMinute
    ? `${Math.floor(remainingSec / 60)}:${String(remainingSec % 60).padStart(2, '0')}`
    : String(remainingSec);
  const unitLabel = isMultiMinute ? 'min' : 'sec';

  const radius = size === 'lg' ? 76 : 62;
  const strokeWidth = size === 'lg' ? 12 : 10;
  const boxSize = (radius + strokeWidth) * 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  const trackColor = variant === 'amber' ? '#FDE68A' : '#CCFBF1';
  const progressColor = isFinalThree
    ? '#D97706'
    : variant === 'amber'
      ? '#B45309'
      : '#0F766E';
  const textColor = variant === 'amber' ? 'text-amber-950' : 'text-slate-900';
  const unitColor = variant === 'amber' ? 'text-amber-900' : 'text-slate-600';
  const svgSizeClass =
    size === 'lg' ? 'w-36 h-36 sm:w-44 sm:h-44' : 'w-32 h-32 sm:w-36 sm:h-36';

  const digitSizeClass = isMultiMinute
    ? 'text-[42px] sm:text-[48px]'
    : size === 'lg'
      ? 'text-[56px] sm:text-[64px]'
      : 'text-[56px]';

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${
        isFinalThree ? 'animate-final-pulse' : ''
      }`}
    >
      <svg
        viewBox={`0 0 ${boxSize} ${boxSize}`}
        className={`-rotate-90 ${svgSizeClass}`}
        aria-hidden="true"
      >
        <circle
          cx={boxSize / 2}
          cy={boxSize / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={boxSize / 2}
          cy={boxSize / 2}
          r={radius}
          fill="none"
          stroke={progressColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{ transition: 'stroke-dashoffset 0.15s linear, stroke 0.2s ease' }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          aria-live="polite"
          className={`font-extrabold tabular-nums leading-none ${textColor} ${digitSizeClass}`}
        >
          {displayValue}
        </span>
        <span className={`text-xs font-bold uppercase tracking-widest mt-1 ${unitColor}`}>
          {unitLabel}
        </span>
      </div>
    </div>
  );
}

import { Wind } from 'lucide-react';

export function BreathingVisual() {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-4 select-none">
      <div className="relative flex items-center justify-center w-36 h-36 sm:w-44 sm:h-44">
        <div className="absolute inset-0 rounded-full bg-teal-100 animate-breathe" />
        <div className="relative flex items-center justify-center w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-teal-600 text-white shadow-md">
          <Wind className="w-10 h-10 sm:w-12 sm:h-12" />
        </div>
      </div>
      <p className="text-base font-semibold text-teal-800 tracking-wide">
        Inhale Slowly • Exhale Gently
      </p>
    </div>
  );
}

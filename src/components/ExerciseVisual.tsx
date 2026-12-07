import { resolveAssetUrl } from '../utils/assets';
import { BreathingVisual } from './BreathingVisual';

interface ExerciseVisualProps {
  name: string;
  images: string[];
  youtubeUrl?: string;
  onWatchVideo?: () => void;
  compact?: boolean;
}

export function ExerciseVisual({
  name,
  images,
  youtubeUrl,
  onWatchVideo,
  compact = false,
}: ExerciseVisualProps) {
  const imageSrc = images.length > 0 ? resolveAssetUrl(images[0]) : null;
  const hasWatchVideo = Boolean(youtubeUrl && onWatchVideo);

  return (
    <div className="w-full flex-1 min-h-0 bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
      {hasWatchVideo && (
        <div className="shrink-0 flex items-center justify-end gap-2 px-3 pt-2.5 pb-1">
          <button
            type="button"
            onClick={onWatchVideo}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 min-h-[44px] px-3.5 py-2 rounded-full bg-white border border-slate-200 hover:border-red-300 hover:bg-red-50/40 active:bg-slate-100 text-slate-900 font-bold text-sm shadow-xs transition-colors"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="w-6 h-6 shrink-0"
              fill="none"
            >
              <rect x="2" y="4.5" width="20" height="15" rx="4" fill="#FF0000" />
              <polygon points="10,8.5 16.5,12 10,15.5" fill="#FFFFFF" />
            </svg>
            <span>Watch Video</span>
          </button>
        </div>
      )}

      <div
        className={`flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden ${
          compact ? 'p-2.5' : hasWatchVideo ? 'px-3 pb-3 pt-1' : 'p-3'
        }`}
      >
        {imageSrc ? (
          <img
            src={imageSrc}
            alt={name}
            className="w-full h-full object-contain select-none"
            draggable={false}
          />
        ) : (
          <BreathingVisual />
        )}
      </div>
    </div>
  );
}

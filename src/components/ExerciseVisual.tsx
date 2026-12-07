import { PlayCircle } from 'lucide-react';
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
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[44px] px-3.5 py-2 rounded-full bg-teal-700 hover:bg-teal-800 active:bg-teal-900 text-white font-bold text-sm shadow-sm transition-colors"
          >
            <PlayCircle className="w-5 h-5 shrink-0" />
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

import { useEffect, useState } from 'react';
import { WifiOff, X } from 'lucide-react';
import { buildYouTubeEmbedUrl } from '../utils/assets';

interface WatchVideoModalProps {
  exerciseName: string;
  youtubeUrl: string;
  onClose: () => void;
}

export function WatchVideoModal({ exerciseName, youtubeUrl, onClose }: WatchVideoModalProps) {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const embedUrl = buildYouTubeEmbedUrl(youtubeUrl);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Video guide for ${exerciseName}`}
      className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-xs flex flex-col justify-between p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]"
    >
      <div className="max-w-md w-full mx-auto flex items-center justify-between gap-3 text-white">
        <h2 className="text-lg font-bold leading-snug truncate">{exerciseName}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss video"
          className="flex items-center justify-center min-w-[48px] min-h-[48px] rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors"
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      <div className="max-w-md w-full mx-auto my-auto">
        {isOnline && embedUrl ? (
          <div className="w-full aspect-video rounded-2xl overflow-hidden bg-black shadow-2xl border border-white/15">
            <iframe
              src={embedUrl}
              title={exerciseName}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="w-full rounded-3xl bg-white text-slate-900 p-8 text-center shadow-2xl flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center">
              <WifiOff className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold">Connect to internet to watch video</h3>
            <p className="text-base text-slate-600">
              Your guided timer and exercise images still work completely offline.
            </p>
          </div>
        )}
      </div>

      <div className="max-w-md w-full mx-auto">
        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[60px] rounded-2xl bg-white text-slate-900 font-bold text-xl shadow-lg hover:bg-slate-100 active:bg-slate-200 transition-colors"
        >
          Close Video
        </button>
      </div>
    </div>
  );
}

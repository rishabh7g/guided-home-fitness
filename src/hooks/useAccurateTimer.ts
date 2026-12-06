import { useCallback, useEffect, useRef, useState } from 'react';

interface UseAccurateTimerOptions {
  onSecondTick?: (wholeSecondsLeft: number) => void;
  onComplete?: () => void;
}

export interface AccurateTimerState {
  remainingSec: number;
  totalSec: number;
  isRunning: boolean;
  start: (durationSec: number) => void;
  pause: () => void;
  resume: () => void;
  addSeconds: (extraSec: number) => void;
  stop: () => void;
}

export function useAccurateTimer({
  onSecondTick,
  onComplete,
}: UseAccurateTimerOptions): AccurateTimerState {
  const [remainingSec, setRemainingSec] = useState(0);
  const [totalSec, setTotalSec] = useState(0);
  const [isRunning, setIsRunning] = useState(false);

  const targetEndRef = useRef<number | null>(null);
  const pausedRemainingMsRef = useRef<number>(0);
  const lastAnnouncedSecRef = useRef<number | null>(null);

  const onSecondTickRef = useRef(onSecondTick);
  const onCompleteRef = useRef(onComplete);
  onSecondTickRef.current = onSecondTick;
  onCompleteRef.current = onComplete;

  const stop = useCallback(() => {
    targetEndRef.current = null;
    pausedRemainingMsRef.current = 0;
    lastAnnouncedSecRef.current = null;
    setIsRunning(false);
    setRemainingSec(0);
    setTotalSec(0);
  }, []);

  const start = useCallback((durationSec: number) => {
    const safeDuration = Math.max(0, Math.round(durationSec));
    const durationMs = safeDuration * 1000;
    targetEndRef.current = Date.now() + durationMs;
    pausedRemainingMsRef.current = durationMs;
    lastAnnouncedSecRef.current = safeDuration;
    setTotalSec(safeDuration);
    setRemainingSec(safeDuration);
    setIsRunning(safeDuration > 0);
  }, []);

  const pause = useCallback(() => {
    if (!isRunning || targetEndRef.current === null) return;
    const leftMs = Math.max(0, targetEndRef.current - Date.now());
    pausedRemainingMsRef.current = leftMs;
    targetEndRef.current = null;
    setRemainingSec(Math.ceil(leftMs / 1000));
    setIsRunning(false);
  }, [isRunning]);

  const resume = useCallback(() => {
    if (isRunning || pausedRemainingMsRef.current <= 0) return;
    targetEndRef.current = Date.now() + pausedRemainingMsRef.current;
    setIsRunning(true);
  }, [isRunning]);

  const addSeconds = useCallback(
    (extraSec: number) => {
      const extraMs = extraSec * 1000;
      setTotalSec((prev) => prev + extraSec);
      if (isRunning && targetEndRef.current !== null) {
        targetEndRef.current += extraMs;
        const left = Math.ceil(Math.max(0, targetEndRef.current - Date.now()) / 1000);
        setRemainingSec(left);
      } else {
        pausedRemainingMsRef.current = Math.max(0, pausedRemainingMsRef.current + extraMs);
        setRemainingSec(Math.ceil(pausedRemainingMsRef.current / 1000));
      }
    },
    [isRunning]
  );

  useEffect(() => {
    if (!isRunning || targetEndRef.current === null) return;

    const tick = () => {
      if (targetEndRef.current === null) return;
      const msLeft = targetEndRef.current - Date.now();
      if (msLeft <= 0) {
        targetEndRef.current = null;
        pausedRemainingMsRef.current = 0;
        setRemainingSec(0);
        setIsRunning(false);
        onCompleteRef.current?.();
        return;
      }

      const wholeSeconds = Math.ceil(msLeft / 1000);
      setRemainingSec(wholeSeconds);

      if (lastAnnouncedSecRef.current !== wholeSeconds) {
        lastAnnouncedSecRef.current = wholeSeconds;
        onSecondTickRef.current?.(wholeSeconds);
      }
    };

    const intervalId = window.setInterval(tick, 100);
    return () => window.clearInterval(intervalId);
  }, [isRunning]);

  return {
    remainingSec,
    totalSec,
    isRunning,
    start,
    pause,
    resume,
    addSeconds,
    stop,
  };
}

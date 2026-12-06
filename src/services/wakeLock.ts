let sentinel: WakeLockSentinel | null = null;
let shouldStayAwake = false;
let listenerAttached = false;

async function requestLock(): Promise<void> {
  if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
  if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
  if (sentinel && !sentinel.released) return;

  try {
    sentinel = await navigator.wakeLock.request('screen');
    sentinel.addEventListener?.('release', () => {
      sentinel = null;
    });
  } catch {
    // Unsupported or blocked by low power mode / permissions
  }
}

function handleVisibilityChange(): void {
  if (shouldStayAwake && document.visibilityState === 'visible') {
    void requestLock();
  }
}

export function acquireWakeLock(): void {
  shouldStayAwake = true;
  if (!listenerAttached && typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
    listenerAttached = true;
  }
  void requestLock();
}

export function releaseWakeLock(): void {
  shouldStayAwake = false;
  if (listenerAttached && typeof document !== 'undefined') {
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    listenerAttached = false;
  }
  if (sentinel) {
    try {
      void sentinel.release();
    } catch {
      // Ignore release errors
    }
    sentinel = null;
  }
}

interface QueuedImageEntry {
  src: string;
  priority: number;
  img: HTMLImageElement;
  ready: boolean;
  started: boolean;
  failed: boolean;
  listeners: Array<(ready: boolean) => void>;
}

const MAX_CONCURRENT_IMAGES = 3;
const registry = new Map<string, QueuedImageEntry>();
const pendingQueue: QueuedImageEntry[] = [];
let inFlight = 0;
let flushTimer: number | null = null;

function scheduleFlush(delayMs = 16) {
  if (typeof window === 'undefined') return;
  if (flushTimer !== null) return;
  flushTimer = window.setTimeout(() => {
    flushTimer = null;
    flushQueue();
  }, delayMs);
}

function flushQueue() {
  if (inFlight >= MAX_CONCURRENT_IMAGES || pendingQueue.length === 0) return;

  pendingQueue.sort((a, b) => a.priority - b.priority);

  while (inFlight < MAX_CONCURRENT_IMAGES && pendingQueue.length > 0) {
    const next = pendingQueue.shift();
    if (!next || next.started) continue;
    next.started = true;
    inFlight += 1;

    next.img.onload = () => {
      next.ready = true;
      next.failed = false;
      inFlight = Math.max(0, inFlight - 1);
      const cbs = next.listeners.splice(0, next.listeners.length);
      for (const cb of cbs) cb(true);
      flushQueue();
    };

    next.img.onerror = () => {
      next.failed = true;
      inFlight = Math.max(0, inFlight - 1);
      const cbs = next.listeners.splice(0, next.listeners.length);
      for (const cb of cbs) cb(false);
      flushQueue();
    };

    next.img.src = next.src;
  }
}

export function requestQueuedImage(
  src: string,
  priority: number,
  onComplete?: (ready: boolean) => void
): HTMLImageElement {
  if (typeof Image === 'undefined') {
    return {} as HTMLImageElement;
  }

  const existing = registry.get(src);
  if (existing) {
    if (priority < existing.priority) {
      existing.priority = priority;
    }
    if (existing.ready) {
      onComplete?.(true);
    } else if (!existing.failed && onComplete) {
      existing.listeners.push(onComplete);
    }
    return existing.img;
  }

  const entry: QueuedImageEntry = {
    src,
    priority,
    img: new Image(),
    ready: false,
    started: false,
    failed: false,
    listeners: onComplete ? [onComplete] : [],
  };
  registry.set(src, entry);
  pendingQueue.push(entry);
  scheduleFlush(24);
  return entry.img;
}

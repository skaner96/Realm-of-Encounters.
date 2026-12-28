import { isNativeAndroid } from '../config/runtimeConfig.ts';

interface CapListenerHandle {
  remove?: () => Promise<void> | void;
}

interface CapAppPlugin {
  addListener?: (
    eventName: 'backButton' | 'appStateChange',
    listenerFunc: (data: { canGoBack?: boolean; isActive?: boolean }) => void
  ) => Promise<CapListenerHandle> | CapListenerHandle;
  minimizeApp?: () => Promise<void> | void;
  exitApp?: () => Promise<void> | void;
}

function getCapAppPlugin(): CapAppPlugin | null {
  if (!isNativeAndroid() || typeof window === 'undefined') return null;
  const cap = (
    window as unknown as {
      Capacitor?: { Plugins?: { App?: CapAppPlugin } };
    }
  ).Capacitor;
  return cap?.Plugins?.App ?? null;
}

export function attachAndroidBackButton(onBack: () => boolean): () => void {
  const appPlugin = getCapAppPlugin();
  if (!appPlugin?.addListener) {
    return () => {};
  }

  let disposed = false;
  let handleRef: CapListenerHandle | null = null;

  const maybePromise = appPlugin.addListener('backButton', () => {
    const handled = onBack();
    if (!handled) {
      if (typeof appPlugin.minimizeApp === 'function') {
        void appPlugin.minimizeApp();
      } else if (typeof appPlugin.exitApp === 'function') {
        void appPlugin.exitApp();
      }
    }
  });

  Promise.resolve(maybePromise)
    .then((handle) => {
      if (disposed) {
        void handle?.remove?.();
      } else {
        handleRef = handle ?? null;
      }
    })
    .catch(() => {});

  return () => {
    disposed = true;
    void handleRef?.remove?.();
  };
}

export function attachAndroidAppStateListener(
  onStateChange: (isActive: boolean) => void
): () => void {
  const appPlugin = getCapAppPlugin();
  if (!appPlugin?.addListener) {
    return () => {};
  }

  let disposed = false;
  let handleRef: CapListenerHandle | null = null;

  const maybePromise = appPlugin.addListener('appStateChange', (data) => {
    if (typeof data?.isActive === 'boolean') {
      onStateChange(data.isActive);
    }
  });

  Promise.resolve(maybePromise)
    .then((handle) => {
      if (disposed) {
        void handle?.remove?.();
      } else {
        handleRef = handle ?? null;
      }
    })
    .catch(() => {});

  return () => {
    disposed = true;
    void handleRef?.remove?.();
  };
}

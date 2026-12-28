export type AppRuntimeMode = 'offline' | 'online';

export const APP_NAME = 'Realm of Encounters';
export const APP_SHORT_NAME = 'Encounters';
export const APP_ID = 'com.huyetanh.game';

const rawMode = (import.meta.env.VITE_APP_MODE ?? 'offline').toString().toLowerCase();
export const APP_MODE: AppRuntimeMode = rawMode === 'online' ? 'online' : 'offline';

export const ONLINE_API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '')
  .toString()
  .trim()
  .replace(/\/+$/, '');

export function isNativeAndroid(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const cap = (
      window as unknown as {
        Capacitor?: {
          isNativePlatform?: () => boolean;
          getPlatform?: () => string;
        };
      }
    ).Capacitor;
    if (!cap) return false;
    if (typeof cap.isNativePlatform === 'function') {
      return cap.isNativePlatform();
    }
    if (typeof cap.getPlatform === 'function') {
      return cap.getPlatform() === 'android';
    }
    return false;
  } catch {
    return false;
  }
}

export function isOnlineModeEnabled(): boolean {
  return APP_MODE === 'online' && ONLINE_API_BASE_URL.length > 0;
}

export function resolveApiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (ONLINE_API_BASE_URL) {
    return `${ONLINE_API_BASE_URL}${normalized}`;
  }
  return normalized;
}

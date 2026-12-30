import React from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { FirebaseProvider } from './contexts/FirebaseContext.tsx';
import { isNativeAndroid, isOnlineModeEnabled, resolveApiUrl } from './config/runtimeConfig.ts';
import {
  clearCachesAndUnregisterSw,
  clearLocalGameCacheOnly,
  reloadGameClean,
  runBootStorageAudit,
} from './utils/localStorageGuard.ts';
import './index.css';

// Fallback polyfill for older Safari/WebView versions lacking CanvasRenderingContext2D.roundRect
if (
  typeof CanvasRenderingContext2D !== 'undefined' &&
  !CanvasRenderingContext2D.prototype.roundRect
) {
  CanvasRenderingContext2D.prototype.roundRect = function (
    x: number,
    y: number,
    w: number,
    h: number,
    radii?: number | DOMPointInit | (number | DOMPointInit)[]
  ) {
    const r =
      typeof radii === 'number'
        ? Math.min(radii, Math.abs(w) / 2, Math.abs(h) / 2)
        : 6;
    this.moveTo(x + r, y);
    this.lineTo(x + w - r, y);
    this.quadraticCurveTo(x + w, y, x + w, y + r);
    this.lineTo(x + w, y + h - r);
    this.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    this.lineTo(x + r, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - r);
    this.lineTo(x, y + r);
    this.quadraticCurveTo(x, y, x + r, y);
    this.closePath();
    return this;
  };
}

// On native Capacitor Android, disable Service Worker so bundled offline assets load cleanly.
// On web browsers, enable auto-updating PWA Service Worker safely.
if (typeof window !== 'undefined') {
  try {
    if (isNativeAndroid()) {
      void clearCachesAndUnregisterSw();
    } else if ('serviceWorker' in navigator && import.meta.env.PROD) {
      registerSW({
        immediate: true,
        onRegisterError() {
          // Ignore SW registration failure inside restricted WebViews/iframes
        },
      });
    }
  } catch {
    // Ignore SW security restrictions inside restricted WebViews
  }
}

interface BoundaryState {
  hasError: boolean;
  message: string;
  checking: boolean;
  cooldown: number;
  statusText: string;
}

class GameErrorBoundary extends React.Component<{ children: React.ReactNode }, BoundaryState> {
  state: BoundaryState = {
    hasError: false,
    message: '',
    checking: false,
    cooldown: 0,
    statusText: '',
  };

  private cooldownTimer: number | null = null;

  static getDerivedStateFromError(error: Error): Partial<BoundaryState> {
    if (typeof window !== 'undefined') {
      const win = window as unknown as {
        __GAME_BOOTED__?: boolean;
        __bootWatchdogTimer?: number;
      };
      win.__GAME_BOOTED__ = true;
      if (typeof win.__bootWatchdogTimer === 'number') {
        window.clearTimeout(win.__bootWatchdogTimer);
        win.__bootWatchdogTimer = undefined;
      }
    }
    return {
      hasError: true,
      message: error?.message || 'Lỗi không xác định khi khởi động game.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Game runtime error:', error);
    const msg = (error?.message || '').toLowerCase();
    const isChunkMismatch =
      msg.includes('dynamically imported module') ||
      msg.includes('chunkloaderror') ||
      msg.includes('loading chunk');
    if (isChunkMismatch && typeof window !== 'undefined') {
      try {
        const key = '__roe_chunk_retry';
        if (!window.sessionStorage.getItem(key)) {
          window.sessionStorage.setItem(key, '1');
          void clearCachesAndUnregisterSw().then(() => reloadGameClean());
        }
      } catch {
        // Ignore storage errors
      }
    }
  }

  componentWillUnmount() {
    if (this.cooldownTimer !== null) {
      window.clearInterval(this.cooldownTimer);
      this.cooldownTimer = null;
    }
  }

  private startCooldown(seconds: number, reason: string) {
    if (this.cooldownTimer !== null) {
      window.clearInterval(this.cooldownTimer);
    }
    this.setState({
      checking: false,
      cooldown: seconds,
      statusText: `${reason} Tự động thử lại sau ${seconds}s...`,
    });
    this.cooldownTimer = window.setInterval(() => {
      this.setState((prev) => {
        const next = prev.cooldown - 1;
        if (next <= 0) {
          if (this.cooldownTimer !== null) {
            window.clearInterval(this.cooldownTimer);
            this.cooldownTimer = null;
          }
          window.setTimeout(() => {
            void this.handleReload();
          }, 0);
          return { cooldown: 0, statusText: 'Đang làm mới trò chơi...' };
        }
        return {
          cooldown: next,
          statusText: `${reason} Tự động thử lại sau ${next}s...`,
        };
      });
    }, 1000);
  }

  handleReload = async () => {
    if (this.state.checking || this.state.cooldown > 0) return;
    this.setState({
      checking: true,
      statusText: 'Đang làm mới bộ nhớ đệm và tải lại...',
    });

    await clearCachesAndUnregisterSw();
    await new Promise((resolve) => window.setTimeout(resolve, 250));

    if (!isOnlineModeEnabled() || isNativeAndroid()) {
      await reloadGameClean();
      return;
    }

    try {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = window.setTimeout(() => controller?.abort(), 3000);
      const res = await fetch(resolveApiUrl('/api/health'), {
        method: 'GET',
        cache: 'no-store',
        signal: controller?.signal,
      });
      window.clearTimeout(timer);
      if (res.status === 429) {
        this.startCooldown(10, 'Máy chủ tạm giới hạn lượt truy cập.');
        return;
      }
      const text = await res.text();
      if (text.toLowerCase().includes('rate exceeded')) {
        this.startCooldown(10, 'Máy chủ tạm giới hạn lượt truy cập.');
        return;
      }
      this.setState({ statusText: 'Đang mở lại trò chơi...' });
      await reloadGameClean();
    } catch {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        this.startCooldown(6, 'Thiết bị đang ngoại tuyến.');
        return;
      }
      await reloadGameClean();
    }
  };

  handleResetLocalSave = () => {
    if (this.state.checking || this.state.cooldown > 0) return;
    clearLocalGameCacheOnly();
    this.setState({ statusText: 'Đã làm mới bộ nhớ tạm trên máy (giữ nguyên Cloud).' }, () => {
      void this.handleReload();
    });
  };

  render() {
    if (this.state.hasError) {
      const locked = this.state.checking || this.state.cooldown > 0;
      const btnLabel = this.state.cooldown > 0
        ? `Đang chờ (${this.state.cooldown}s)`
        : this.state.checking
          ? 'Đang kiểm tra...'
          : 'Thử tải lại';

      return (
        <div className="flex min-h-screen h-full h-dvh w-screen items-center justify-center bg-[#1b222a] p-6 text-[#f4f1ea]">
          <div className="w-full max-w-sm rounded-2xl border border-white/14 bg-[#141a22] p-6 text-center space-y-4 shadow-2xl">
            <h1 className="font-display text-xl font-bold">Không thể tải màn chơi</h1>
            <p className="text-xs text-slate-300 leading-relaxed break-words">
              {this.state.message}
            </p>
            {this.state.statusText && (
              <p className="text-xs font-medium text-amber-400 tabular-nums leading-relaxed">
                {this.state.statusText}
              </p>
            )}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={locked}
                onClick={this.handleReload}
                className="w-full min-h-[44px] rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer tabular-nums"
              >
                {btnLabel}
              </button>
              <button
                type="button"
                disabled={locked}
                onClick={this.handleResetLocalSave}
                className="w-full min-h-[40px] rounded-xl border border-white/14 bg-white/5 px-4 text-xs font-medium text-slate-300 hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                Đặt lại dữ liệu lưu cục bộ
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootEl = document.getElementById('root');

function showFatalBootError(msg: string) {
  const report = (window as unknown as { __reportBootError?: (m: string) => void }).__reportBootError;
  if (typeof report === 'function') {
    report(msg);
    return;
  }
  if (!rootEl) return;
  rootEl.innerHTML = '';
  const wrap = document.createElement('div');
  wrap.className = 'boot-shell';
  const card = document.createElement('div');
  card.className = 'boot-card';
  const title = document.createElement('h1');
  title.className = 'boot-title';
  title.textContent = 'Không thể tải màn chơi';
  const body = document.createElement('p');
  body.className = 'boot-msg';
  body.textContent = msg || 'Vui lòng thử tải lại để cập nhật bản mới.';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'boot-btn';
  btn.textContent = 'Thử tải lại';
  btn.addEventListener('click', () => {
    const safeReload = (window as unknown as { __safeReloadGame?: () => void }).__safeReloadGame;
    if (typeof safeReload === 'function') {
      safeReload();
    } else {
      void clearCachesAndUnregisterSw().then(() => reloadGameClean());
    }
  });
  card.appendChild(title);
  card.appendChild(body);
  card.appendChild(btn);
  wrap.appendChild(card);
  rootEl.appendChild(wrap);
}

if (rootEl) {
  try {
    const win = window as unknown as {
      __GAME_BOOTED__?: boolean;
      __bootWatchdogTimer?: number;
    };
    win.__GAME_BOOTED__ = true;
    if (typeof win.__bootWatchdogTimer === 'number') {
      window.clearTimeout(win.__bootWatchdogTimer);
      win.__bootWatchdogTimer = undefined;
    }
    try {
      window.sessionStorage.removeItem('__roe_chunk_retry');
    } catch {
      // ignore
    }
    try {
      runBootStorageAudit();
    } catch {
      // ignore audit errors so boot is never blocked
    }
    createRoot(rootEl).render(
      <GameErrorBoundary>
        <FirebaseProvider>
          <App />
        </FirebaseProvider>
      </GameErrorBoundary>
    );
  } catch (err) {
    showFatalBootError(err instanceof Error ? err.message : String(err));
  }
}

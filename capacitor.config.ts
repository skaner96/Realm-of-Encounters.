/**
 * Cấu hình đóng gói Capacitor Android cho "Realm of Encounters".
 *
 * - Chế độ ONLINE (khuyên dùng khi đăng CH Play):
 *   Đặt biến môi trường CAP_SERVER_URL="https://ten-mien-cua-ban.com" trước khi chạy `npx cap sync android`.
 * - Chế độ OFFLINE:
 *   Để trống biến CAP_SERVER_URL — toàn bộ bản web `dist/` sẽ được đóng gói trực tiếp vào APK/AAB.
 */

const onlineServerUrl = (process.env.CAP_SERVER_URL ?? '').trim().replace(/\/+$/, '');

let onlineHost = '';
if (onlineServerUrl) {
  try {
    onlineHost = new URL(onlineServerUrl).hostname;
  } catch {
    onlineHost = '';
  }
}

const authAllowedHosts = [
  '*.firebaseapp.com',
  '*.googleapis.com',
  'accounts.google.com',
  '*.googleusercontent.com',
  '*.google.com',
];

const config = {
  appId: 'com.huyetanh.game',
  appName: 'Realm of Encounters',
  webDir: 'dist',
  backgroundColor: '#1b222a',
  ...(onlineServerUrl
    ? {
        server: {
          url: onlineServerUrl,
          cleartext: false,
          androidScheme: 'https',
          allowNavigation: [
            ...(onlineHost ? [onlineHost, `*.${onlineHost}`] : []),
            ...authAllowedHosts,
          ],
        },
      }
    : {
        server: {
          androidScheme: 'https',
          cleartext: false,
          allowNavigation: authAllowedHosts,
        },
      }),
  android: {
    backgroundColor: '#1b222a',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 900,
      launchAutoHide: true,
      backgroundColor: '#1b222a',
      showSpinner: false,
    },
  },
};

export default config;

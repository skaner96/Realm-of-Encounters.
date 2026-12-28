import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const ROOT = process.cwd();
const ANDROID_DIR = path.join(ROOT, 'android');
const MANIFEST_PATH = path.join(ANDROID_DIR, 'app/src/main/AndroidManifest.xml');
const GRADLE_PATH = path.join(ANDROID_DIR, 'app/build.gradle');
const STRINGS_PATH = path.join(ANDROID_DIR, 'app/src/main/res/values/strings.xml');
const STYLES_PATH = path.join(ANDROID_DIR, 'app/src/main/res/values/styles.xml');
const RES_DIR = path.join(ANDROID_DIR, 'app/src/main/res');

if (!fs.existsSync(ANDROID_DIR)) {
  console.error('❌ Chưa có thư mục android/. Hãy chạy: npx cap add android');
  process.exit(1);
}

const rawVersionCode = Number.parseInt(process.env.ANDROID_VERSION_CODE || '1', 10);
const versionCode = Number.isFinite(rawVersionCode) && rawVersionCode > 0 ? rawVersionCode : 1;
const versionName = (process.env.ANDROID_VERSION_NAME || '1.0.0').trim().replace(/[^0-9A-Za-z._-]/g, '') || '1.0.0';

// 1. Khóa màn hình ngang (sensorLandscape), tăng tốc phần cứng và bảo đảm quyền mạng
if (fs.existsSync(MANIFEST_PATH)) {
  let xml = fs.readFileSync(MANIFEST_PATH, 'utf8');

  if (!xml.includes('android.permission.INTERNET')) {
    xml = xml.replace(
      /<application\b/,
      '<uses-permission android:name="android.permission.INTERNET" />\n    <application'
    );
  }
  if (!xml.includes('android.permission.ACCESS_NETWORK_STATE')) {
    xml = xml.replace(
      /<application\b/,
      '<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />\n    <application'
    );
  }

  if (!xml.includes('android:screenOrientation=')) {
    xml = xml.replace(
      /(<activity\b[^>]*android:name="\.MainActivity"[^>]*)/,
      '$1\n            android:screenOrientation="sensorLandscape"\n            android:hardwareAccelerated="true"'
    );
  } else {
    xml = xml.replace(
      /android:screenOrientation="[^"]*"/,
      'android:screenOrientation="sensorLandscape"'
    );
  }

  if (!xml.includes('android:usesCleartextTraffic=')) {
    xml = xml.replace(
      /<application\b/,
      '<application\n        android:usesCleartextTraffic="false"'
    );
  }

  fs.writeFileSync(MANIFEST_PATH, xml, 'utf8');
  console.log('✅ Đã cấu hình hướng ngang, quyền mạng và HTTPS strict trong AndroidManifest.xml');
}

// 1b. Cập nhật động versionCode & versionName cho các lần cập nhật CH Play
if (fs.existsSync(GRADLE_PATH)) {
  let gradle = fs.readFileSync(GRADLE_PATH, 'utf8');
  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
  gradle = gradle.replace(/versionName\s+"[^"]*"/, `versionName "${versionName}"`);
  fs.writeFileSync(GRADLE_PATH, gradle, 'utf8');
  console.log(`✅ Đã đặt versionCode=${versionCode}, versionName="${versionName}" trong app/build.gradle`);
}

// 2. Cập nhật tên ứng dụng hiển thị: Realm of Encounters
if (fs.existsSync(STRINGS_PATH)) {
  let strings = fs.readFileSync(STRINGS_PATH, 'utf8');
  strings = strings.replace(
    /<string name="app_name">[^<]*<\/string>/,
    '<string name="app_name">Realm of Encounters</string>'
  );
  strings = strings.replace(
    /<string name="title_activity_main">[^<]*<\/string>/,
    '<string name="title_activity_main">Realm of Encounters</string>'
  );
  fs.writeFileSync(STRINGS_PATH, strings, 'utf8');
  console.log('✅ Đã đặt tên app: Realm of Encounters trong strings.xml');
}

// 3. Đặt màu nền tối #1b222a và hỗ trợ toàn màn hình (immersive sticky)
const colorsPath = path.join(RES_DIR, 'values/colors.xml');
fs.writeFileSync(
  colorsPath,
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#000000</color>
    <color name="roe_window_bg">#1b222a</color>
</resources>
`,
  'utf8'
);

if (fs.existsSync(STYLES_PATH)) {
  let styles = fs.readFileSync(STYLES_PATH, 'utf8');
  if (!styles.includes('android:windowBackground')) {
    styles = styles.replace(
      /(<style name="AppTheme\.NoActionBar"[^>]*>)/,
      `$1\n        <item name="android:windowBackground">@color/roe_window_bg</item>\n        <item name="android:windowFullscreen">true</item>\n        <item name="android:statusBarColor">@color/roe_window_bg</item>\n        <item name="android:navigationBarColor">@color/roe_window_bg</item>`
    );
    fs.writeFileSync(STYLES_PATH, styles, 'utf8');
    console.log('✅ Đã áp dụng nền tối #1b222a & fullscreen trong styles.xml');
  }
}

// 4. Patch MainActivity.java để ẩn thanh trạng thái, giữ sáng màn hình và hỗ trợ tốt Firebase Auth/OAuth cookie
const javaDir = path.join(ANDROID_DIR, 'app/src/main/java');
function findMainActivity(dir) {
  if (!fs.existsSync(dir)) return null;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const found = findMainActivity(full);
      if (found) return found;
    } else if (entry.name === 'MainActivity.java') {
      return full;
    }
  }
  return null;
}

const mainActivityPath = findMainActivity(javaDir);
if (mainActivityPath) {
  const src = fs.readFileSync(mainActivityPath, 'utf8');
  const pkgMatch = src.match(/package\s+([^;]+);/);
  const pkg = pkgMatch ? pkgMatch[1] : 'com.huyetanh.game';
  const patched = `package ${pkg};

import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.WebSettings;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        configureWebView();
        hideSystemUI();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            hideSystemUI();
        }
    }

    private void configureWebView() {
        try {
            if (this.bridge != null && this.bridge.getWebView() != null) {
                WebView webView = this.bridge.getWebView();
                WebSettings settings = webView.getSettings();
                settings.setJavaScriptEnabled(true);
                settings.setDomStorageEnabled(true);
                settings.setDatabaseEnabled(true);
                settings.setSupportMultipleWindows(false);
                settings.setJavaScriptCanOpenWindowsAutomatically(true);
                CookieManager cookieManager = CookieManager.getInstance();
                cookieManager.setAcceptCookie(true);
                cookieManager.setAcceptThirdPartyCookies(webView, true);
            }
        } catch (Exception ignored) {
            // Keep default bridge configuration if WebView isn't ready yet
        }
    }

    private void hideSystemUI() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            final WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                controller.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                controller.setSystemBarsBehavior(
                    WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                );
            }
        } else {
            View decorView = getWindow().getDecorView();
            decorView.setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            );
        }
    }
}
`;
  fs.writeFileSync(mainActivityPath, patched, 'utf8');
  console.log('✅ Đã bật Immersive Fullscreen, giữ sáng màn hình & cấu hình WebView cho Đăng nhập Online');
}

// 5. Gắn bộ icon logo Realm of Encounters vào đầy đủ mật độ mipmap Android (cần ImageMagick convert)
const iconFull = path.join(ROOT, 'public/pwa-512x512.png');
const iconFg = path.join(ROOT, 'public/android-icon-foreground.png');
if (fs.existsSync(iconFull) && fs.existsSync(iconFg)) {
  const densities = [
    { dir: 'mipmap-mdpi', icon: 48, fg: 108 },
    { dir: 'mipmap-hdpi', icon: 72, fg: 162 },
    { dir: 'mipmap-xhdpi', icon: 96, fg: 216 },
    { dir: 'mipmap-xxhdpi', icon: 144, fg: 324 },
    { dir: 'mipmap-xxxhdpi', icon: 192, fg: 432 },
  ];

  let hasConvert = true;
  try {
    execSync('which convert', { stdio: 'ignore' });
  } catch {
    hasConvert = false;
  }

  if (hasConvert) {
    for (const d of densities) {
      const targetDir = path.join(RES_DIR, d.dir);
      fs.mkdirSync(targetDir, { recursive: true });
      execSync(`convert "${iconFull}" -resize ${d.icon}x${d.icon} "${path.join(targetDir, 'ic_launcher.png')}"`);
      execSync(`convert "${iconFull}" -resize ${d.icon}x${d.icon} "${path.join(targetDir, 'ic_launcher_round.png')}"`);
      execSync(`convert "${iconFg}" -resize ${d.fg}x${d.fg} "${path.join(targetDir, 'ic_launcher_foreground.png')}"`);
    }
    const anydpi = path.join(RES_DIR, 'mipmap-anydpi-v26');
    fs.mkdirSync(anydpi, { recursive: true });
    const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
`;
    fs.writeFileSync(path.join(anydpi, 'ic_launcher.xml'), adaptiveXml, 'utf8');
    fs.writeFileSync(path.join(anydpi, 'ic_launcher_round.xml'), adaptiveXml, 'utf8');
    console.log('✅ Đã xuất đầy đủ icon Adaptive Realm of Encounters cho Android');
  } else {
    console.warn('⚠️ Không tìm thấy ImageMagick (convert) để tự cắt icon mipmap — hãy dùng Android Studio Image Asset hoặc cài imagemagick.');
  }
}

console.log(`🎉 Hoàn tất cấu hình Android cho Realm of Encounters (com.huyetanh.game v${versionName} #${versionCode})!`);

# Hướng dẫn Xuất bản **Realm of Encounters** Online lên CH Play (APK / AAB)

Dự án đã được cấu hình sẵn để phát hành **Android Online** chuẩn Google Play bằng **Capacitor + GitHub Actions**:

- **Tên ứng dụng**: `Realm of Encounters` (tên rút gọn: `Encounters`)
- **Package Name (Application ID)**: `com.huyetanh.game`
- **Hướng màn hình**: Khóa ngang (`sensorLandscape`), toàn màn hình ẩn thanh hệ thống, giữ sáng màn hình khi chơi
- **Chế độ mặc định trên CH Play**: **ONLINE** (bọc URL HTTPS chính thức, bật quyền mạng + cookie đăng nhập Google/Firebase)
- **Tài nguyên đồ họa cửa hàng đã tạo sẵn**:
  - Icon CH Play (`512×512 PNG`): `public/play-store-icon-512x512.png`
  - Icon Adaptive/PWA (`192px`, `512px`, maskable): `public/pwa-192x192.png`, `public/pwa-512x512.png`, `public/pwa-maskable-512x512.png`, `public/android-icon-foreground.png`
  - **Feature Graphic (`1024×500 PNG`)**: `public/play-store-feature-graphic-1024x500.png`
- **Đường dẫn pháp lý & xác minh đã tích hợp sẵn trên máy chủ**:
  - Chính sách bảo mật: `<URL_HTTPS>/privacy` (và `/privacy-policy`)
  - Xóa dữ liệu & tài khoản: `<URL_HTTPS>/delete-account`
  - Digital Asset Links: `<URL_HTTPS>/.well-known/assetlinks.json` (mặc định đúng `com.huyetanh.game`)

---

## Bước 1 — Xuất bản Web Online (lấy URL HTTPS chính thức)

1. Nhấn nút **Publish** trong AI Studio để xuất bản ứng dụng lên địa chỉ **HTTPS** công khai (hoặc trỏ tên miền riêng).
2. Sao chép **URL HTTPS** chính thức (ví dụ: `https://ten-ung-dung-cua-ban.run.app`).
3. Mở **Firebase Console → Authentication → Settings → Authorized domains** → nhấn **Add domain** và thêm tên miền HTTPS vừa xuất bản (không kèm `https://`).
4. Mở thử `<URL_HTTPS>/privacy` và `<URL_HTTPS>/delete-account` trên trình duyệt để chắc chắn cả 2 trang tải bình thường.

---

## Bước 2 — Tạo Khóa Ký Số (Keystore) & Thêm Secrets trên GitHub

Chạy lệnh sau **một lần duy nhất** trên máy tính (lưu kỹ file `upload-keystore.jks`, tuyệt đối không làm mất):

```bash
keytool -genkey -v -keystore upload-keystore.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload
```

Chuyển file keystore thành chuỗi Base64:

```bash
base64 -w 0 upload-keystore.jks   # Linux / Git Bash
```

*(Trên PowerShell Windows: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("upload-keystore.jks")) | Set-Clipboard`)*

Vào **GitHub Repo → Settings → Secrets and variables → Actions → New repository secret**, thêm:

| Tên Secret | Giá trị |
| :--- | :--- |
| `ANDROID_KEYSTORE_BASE64` | Chuỗi Base64 của `upload-keystore.jks` |
| `ANDROID_KEYSTORE_PASSWORD` | Mật khẩu keystore |
| `ANDROID_KEY_ALIAS` | `upload` |
| `ANDROID_KEY_PASSWORD` | Mật khẩu key |
| `ONLINE_APP_URL` *(khuyên dùng)* | URL HTTPS chính thức của web game (tự dùng khi không gõ tay) |

---

## Bước 3 — Đẩy mã nguồn lên GitHub & Chạy Workflow xuất APK / AAB

1. Nhấn nút **GitHub** trong AI Studio để đẩy mã nguồn dự án lên kho GitHub của bạn.
2. Mở kho GitHub → tab **Actions** → chọn **Build Android APK & AAB (Realm of Encounters)**.
3. Nhấn **Run workflow** và điền:
   - **`online_url`**: URL HTTPS chính thức (bắt buộc bắt đầu bằng `https://`, hoặc để trống nếu đã lưu Secret `ONLINE_APP_URL`).
   - **`version_name`**: ví dụ `1.0.0`.
   - **`version_code`**: để trống (tự tăng theo lần chạy) hoặc nhập số nguyên dương lớn hơn bản cũ (ví dụ `1`, `2`, `3`...).
4. Chờ ~3–5 phút → tải file tại mục **Artifacts**:
   - **`realm-of-encounters-debug-apk-online-v1.0.0`**: cài thử trực tiếp lên điện thoại Android.
   - **`realm-of-encounters-release-aab-online-v1.0.0`**: file **`app-release.aab` đã ký số** để tải lên Google Play Console.

> **Mẹo xác minh `assetlinks.json` sau khi đăng ký Google Play App Signing:**
> Copy **SHA-256 certificate fingerprint** trong **Play Console → Setup → App integrity**, sau đó gắn biến môi trường `ANDROID_SHA256_FINGERPRINT` (và tùy chọn `ANDROID_PACKAGE_NAME=com.huyetanh.game`) trên máy chủ web.

---

## Bước 4 — Điền Hồ Sơ trên Google Play Console (CH Play)

### 4.1 Nội dung cửa hàng (mẫu gợi ý tiếng Việt)
- **Tên ứng dụng**: `Realm of Encounters`
- **Mô tả ngắn** (≤ 80 ký tự):
  `Hành động nhập vai tối: triệu hồi ma xương, rèn trang bị và lưu đám mây.`
- **Đồ họa bắt buộc**:
  - Biểu tượng ứng dụng (`512×512 PNG`): tải lên `public/play-store-icon-512x512.png`
  - Feature Graphic (`1024×500 PNG`): tải lên `public/play-store-feature-graphic-1024x500.png`
  - Ảnh chụp màn hình điện thoại ngang `16:9`: tối thiểu 2–4 ảnh chụp trực tiếp cảnh chiến đấu, Bảng Kỹ Năng (`K`), Lò Rèn và Tòa Thành.

### 4.2 Khai báo Chính sách & An toàn Dữ liệu (Data Safety)
- **Privacy Policy URL**: `<URL_HTTPS>/privacy`
- **Account / Data deletion URL**: `<URL_HTTPS>/delete-account` (trong game cũng đã có sẵn nút **Xóa bản lưu đám mây** 2 lớp xác nhận trong bảng Tài khoản Đám mây).
- **Có thu thập dữ liệu không?** → **Có** (chỉ khi người chơi chủ động Đăng nhập Google):
  - *Personal info → Name, Email address*: phục vụ **App functionality & Account management** (mã hóa khi truyền, không chia sẻ bên thứ ba, có thể yêu cầu xóa).
  - *App activity / Game progress* (lưu trong Firestore): phục vụ **App functionality** (đồng bộ tiến trình xuyên thiết bị).
- **Quảng cáo**: chọn **No** (hiện chưa gắn SDK quảng cáo).
- **Quyền truy cập nội dung / Đăng nhập thử nghiệm**: ghi chú reviewer có thể nhấn **"Vào Tòa Thành"** chơi trực tiếp mà không bắt buộc đăng nhập Google.

### 4.3 Lưu ý xét duyệt tài khoản mới
- Tài khoản **Google Play Developer** cá nhân tạo mới cần phí 25 USD (1 lần) và hoàn thành **Closed testing** (tối thiểu 12 người thử nghiệm tham gia liên tục 14 ngày) trước khi mở Production.
- Lưu ý: Trên một số máy Android, nếu `signInWithPopup` trong WebView bị chặn bởi chính sách bảo mật của Google OAuth, bạn nên kiểm thử kỹ nút **Đăng nhập Google** trên file `app-debug.apk` trước khi gửi duyệt; khi phát triển lâu dài có thể bổ sung plugin đăng nhập Google Native (Credential Manager / `@capacitor-firebase/authentication`) dùng chung `com.huyetanh.game` và mã SHA-1/SHA-256 trên Firebase Console.

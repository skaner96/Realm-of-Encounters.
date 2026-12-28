import React, { useState } from 'react';
import { Check, CheckCircle2, Copy, Download, ExternalLink, Smartphone } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton.tsx';

const APP_ICON_ART = '/src/assets/images/srpg_gacha_machine_1798290294573.jpg';

export const PlayStoreGuide: React.FC = () => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [method, setMethod] = useState<'twa' | 'capacitor'>('twa');
  const [pkgName, setPkgName] = useState('com.chienkylinhky.app');

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://ten-mien-cua-ban.com';
  const manifestUrl = `${origin}/manifest.webmanifest`;

  const twaCommand = `npm install -g @bubblewrap/cli
bubblewrap init --manifest=${manifestUrl}
bubblewrap build`;

  const capacitorCommand = `npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "Chiến Ký Linh Kỹ" "${pkgName}" --web-dir=dist
npm run build
npx cap add android
npx cap sync android
npx cap open android`;

  const copyText = (id: string, text: string) => {
    navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setCopiedId(id);
        setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
      })
      .catch(() => {});
  };

  const readinessItems = [
    {
      label: 'Web App Manifest đầy đủ',
      detail: 'Có tên, tên ngắn, màn hình standalone, màu nền và 2 nhóm icon any / maskable.',
    },
    {
      label: 'Biểu tượng Android chuẩn 192px & 512px',
      detail: 'Có sẵn file PNG maskable với vùng an toàn tránh bị cắt góc trên CH Play.',
    },
    {
      label: 'Service Worker hỗ trợ chơi ngoại tuyến',
      detail: 'Tự động lưu cache giao diện và cho phép đánh quái cày kỹ năng ngay cả khi mất mạng.',
    },
    {
      label: 'Đường dẫn xác minh /.well-known/assetlinks.json',
      detail: 'Đã tích hợp sẵn trên máy chủ Node để xác thực quyền sở hữu tên miền khi đóng gói TWA.',
    },
  ];

  const storeChecklist = [
    {
      title: '1. Tài khoản Google Play Console',
      desc: 'Đăng ký một lần với phí 25 USD tại play.google.com/console và xác minh danh tính.',
    },
    {
      title: '2. Đóng gói file .aab (Android App Bundle)',
      desc: 'Dùng Bubblewrap (nhẹ, cập nhật tức thì theo web) hoặc Capacitor (dễ gắn AdMob, thanh toán Google Play Billing).',
    },
    {
      title: '3. Khai báo Digital Asset Links',
      desc: 'Điền mã SHA-256 của khóa ký ứng dụng vào biến môi trường ANDROID_SHA256_FINGERPRINT để ẩn thanh địa chỉ Chrome.',
    },
    {
      title: '4. Minh bạch tỉ lệ quay thưởng (Gacha Policy)',
      desc: 'CH Play yêu cầu công khai tỉ lệ rơi vật phẩm ngẫu nhiên — mục Máy Quay Linh Kỹ đã hiển thị sẵn tỉ lệ rõ ràng.',
    },
    {
      title: '5. Kiểm thử kín (Closed Testing)',
      desc: 'Tài khoản cá nhân mới cần tối thiểu 12 người thử nghiệm tham gia liên tục 14 ngày trước khi mở phát hành chính thức.',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between border-b border-[#2c3b59] pb-7">
        <div className="flex items-start gap-4 sm:gap-5">
          <img
            src={APP_ICON_ART}
            alt="Biểu tượng Chiến Ký Linh Kỹ"
            referrerPolicy="no-referrer"
            className="h-20 w-20 sm:h-24 sm:w-24 shrink-0 rounded-2xl object-cover border border-amber-400/40 shadow-lg"
          />
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-bold text-[#f7f2e7] tracking-tight">
              Đưa game lên CH Play
            </h1>
            <p className="max-w-2xl text-sm sm:text-base text-[#c1cfe4] leading-relaxed">
              <strong className="text-[#f5efe2]">Chiến Ký Linh Kỹ</strong> đã được cấu hình sẵn theo chuẩn ứng dụng cài đặt được (PWA) để bạn đóng gói thành file <strong className="text-[#f5efe2]">.aab</strong> nộp trực tiếp lên Google Play Console.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <PWAInstallButton compact />
              <a
                href="/pwa-512x512.png"
                download="chien-ky-linh-ky-512.png"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#3d4f73] bg-[#162138] px-3.5 py-1.5 text-xs font-medium text-[#f5efe2] hover:bg-[#1f2e4d] whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Tải icon 512×512</span>
              </a>
              <a
                href="/.well-known/assetlinks.json"
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#3d4f73] bg-transparent px-3.5 py-1.5 text-xs font-medium text-[#d6e0f0] hover:bg-white/5 whitespace-nowrap shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                <span>Xem assetlinks.json</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2">
        {readinessItems.map((item) => (
          <div
            key={item.label}
            className="flex items-start gap-3.5 rounded-2xl border border-[#2f3e5e] bg-[#121a2d]/90 p-5"
          >
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-[#f5efe2]">{item.label}</h2>
              <p className="text-xs leading-relaxed text-[#b4c2d8]">{item.detail}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-[#2f3e5e] bg-[#121a2d]/90 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-[#f5efe2] flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-amber-400" />
              <span>Chọn cách đóng gói Android (.aab)</span>
            </h2>
            <p className="text-xs text-[#b4c2d8]">
              Bạn có thể sửa toàn bộ kỹ năng, tướng, màn chơi bất cứ lúc nào trước hoặc sau khi đóng gói.
            </p>
          </div>
          <div className="inline-flex rounded-lg bg-[#0a111f] p-1 self-start">
            <button
              type="button"
              onClick={() => setMethod('twa')}
              className={`min-h-[38px] px-3.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                method === 'twa' ? 'bg-amber-500 text-[#141821]' : 'text-[#c1cfe4] hover:text-white'
              }`}
            >
              Bubblewrap (TWA)
            </button>
            <button
              type="button"
              onClick={() => setMethod('capacitor')}
              className={`min-h-[38px] px-3.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                method === 'capacitor' ? 'bg-amber-500 text-[#141821]' : 'text-[#c1cfe4] hover:text-white'
              }`}
            >
              Capacitor
            </button>
          </div>
        </div>

        {method === 'capacitor' && (
          <div className="max-w-sm space-y-1.5">
            <label htmlFor="android-pkg" className="block text-xs font-medium text-[#d6e0f0]">
              Application ID (Package Name)
            </label>
            <input
              id="android-pkg"
              type="text"
              value={pkgName}
              onChange={(e) => setPkgName(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-[#3d4f73] bg-[#0a111f] px-3 text-sm font-mono text-[#f5efe2] focus:border-amber-400 focus:outline-none"
              placeholder="com.tenban.linhky"
            />
          </div>
        )}

        <div className="rounded-xl border border-[#24324c] bg-[#080d18] p-4">
          <div className="flex items-center justify-between gap-3 mb-2">
            <span className="text-xs text-[#9cb0ce]">
              {method === 'twa'
                ? 'Chạy sau khi triển khai ứng dụng lên tên miền HTTPS công khai'
                : 'Phù hợp nếu bạn muốn thêm quảng cáo AdMob hoặc nạp gói trên Google Play'}
            </span>
            <button
              type="button"
              onClick={() => copyText(method, method === 'twa' ? twaCommand : capacitorCommand)}
              className="inline-flex items-center gap-1.5 min-h-[34px] px-2.5 rounded-md border border-[#3a4b6e] bg-[#131d31] text-xs font-medium text-[#f5efe2] hover:bg-[#1b2944] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedId === method ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Đã sao chép</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Sao chép</span>
                </>
              )}
            </button>
          </div>
          <pre className="overflow-x-auto text-xs sm:text-sm font-mono text-amber-200/95 leading-relaxed">
            {method === 'twa' ? twaCommand : capacitorCommand}
          </pre>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-[#f5efe2]">Các bước gửi duyệt lên Google Play Console</h2>
        <div className="divide-y divide-[#23314c] rounded-2xl border border-[#2f3e5e] bg-[#121a2d]/90">
          {storeChecklist.map((step) => (
            <div key={step.title} className="p-5 space-y-1">
              <h3 className="text-sm font-semibold text-[#f5efe2]">{step.title}</h3>
              <p className="text-sm text-[#c1cfe4] leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

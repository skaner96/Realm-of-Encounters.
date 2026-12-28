import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { isNativeAndroid, isOnlineModeEnabled } from '../config/runtimeConfig.ts';

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Only show offline toast on web browsers when online features are active (offline APK plays silently)
  if (isOnline || (isNativeAndroid() && !isOnlineModeEnabled())) return null;

  return (
    <div className="fixed bottom-3 left-3 z-50 flex items-center gap-2 rounded-lg border border-amber-400/35 bg-[#1b222a]/92 px-3 py-1.5 text-xs font-medium text-amber-200 shadow-lg backdrop-blur-sm">
      <WifiOff className="w-3.5 h-3.5 text-amber-300 shrink-0" />
      <span>Ngoại tuyến — đang dùng dữ liệu lưu cục bộ</span>
    </div>
  );
};

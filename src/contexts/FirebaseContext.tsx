import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider, isQuotaExceededError } from '../firebase.ts';
import {
  clearSaveExistsCache,
  deleteCloudSave,
  ensureUserProfile,
  loadCloudSave,
  saveCloudData,
  type PlayerSaveData,
} from '../services/cloudSave.ts';

export type CloudSyncStatus = 'idle' | 'loading' | 'saving' | 'saved' | 'error' | 'offline';

interface FirebaseContextValue {
  authReady: boolean;
  profileReady: boolean;
  user: User | null;
  syncStatus: CloudSyncStatus;
  lastSavedAt: Date | null;
  cloudError: string | null;
  signInWithGoogle: () => Promise<boolean>;
  signOutAccount: () => Promise<void>;
  fetchSave: () => Promise<PlayerSaveData | null>;
  pushSave: (data: PlayerSaveData) => Promise<boolean>;
  removeSave: () => Promise<boolean>;
  clearError: () => void;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [cloudError, setCloudError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!active) return;
      setCloudError(null);
      if (nextUser) {
        if (!nextUser.emailVerified) {
          setUser(nextUser);
          setProfileReady(false);
          setSyncStatus('error');
          setCloudError('Tài khoản email chưa được xác minh để lưu đám mây.');
        } else {
          setProfileReady(false);
          try {
            await ensureUserProfile(nextUser);
            if (!active || auth.currentUser?.uid !== nextUser.uid) return;
            setUser(nextUser);
            setProfileReady(true);
            setSyncStatus('idle');
          } catch (err) {
            if (!active || auth.currentUser?.uid !== nextUser.uid) return;
            setUser(nextUser);
            setProfileReady(false);
            setSyncStatus('error');
            setCloudError(
              isQuotaExceededError(err)
                ? 'Đã vượt hạn mức lưu trữ hôm nay. Thử lại vào ngày mai.'
                : 'Không thể đồng bộ hồ sơ tài khoản.'
            );
          }
        }
      } else {
        setUser(null);
        setProfileReady(false);
        clearSaveExistsCache();
        setSyncStatus('idle');
        setLastSavedAt(null);
      }
      if (active) setAuthReady(true);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncStatus('offline');
      setCloudError('Thiết bị đang ngoại tuyến. Vui lòng kết nối mạng để đăng nhập.');
      return false;
    }
    setCloudError(null);
    setSyncStatus('loading');
    try {
      await signInWithPopup(auth, googleProvider);
      return true;
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setSyncStatus('idle');
        return false;
      }
      setSyncStatus('error');
      setCloudError(
        code === 'auth/popup-blocked'
          ? 'Trình duyệt đã chặn cửa sổ đăng nhập Google.'
          : 'Đăng nhập Google thất bại. Vui lòng thử lại.'
      );
      return false;
    }
  }, []);

  const signOutAccount = useCallback(async () => {
    try {
      await signOut(auth);
      clearSaveExistsCache();
      setProfileReady(false);
      setSyncStatus('idle');
      setLastSavedAt(null);
      setCloudError(null);
    } catch {
      setCloudError('Không thể đăng xuất lúc này.');
    }
  }, []);

  const fetchSave = useCallback(async (): Promise<PlayerSaveData | null> => {
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.emailVerified) return null;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncStatus('offline');
      return null;
    }
    setSyncStatus('loading');
    setCloudError(null);
    try {
      if (!profileReady) {
        await ensureUserProfile(currentUser);
        setProfileReady(true);
      }
      const data = await loadCloudSave(currentUser.uid);
      setSyncStatus(data ? 'saved' : 'idle');
      return data;
    } catch (err) {
      setSyncStatus('error');
      setCloudError(
        isQuotaExceededError(err)
          ? 'Đã vượt hạn mức đọc dữ liệu hôm nay.'
          : 'Không thể tải dữ liệu lưu từ đám mây.'
      );
      return null;
    }
  }, [profileReady]);

  const pushSave = useCallback(async (data: PlayerSaveData): Promise<boolean> => {
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.emailVerified) return false;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncStatus('offline');
      return false;
    }
    setSyncStatus('saving');
    setCloudError(null);
    try {
      if (!profileReady) {
        await ensureUserProfile(currentUser);
        setProfileReady(true);
      }
      await saveCloudData(currentUser.uid, data);
      setLastSavedAt(new Date());
      setSyncStatus('saved');
      return true;
    } catch (err) {
      setSyncStatus('error');
      setCloudError(
        isQuotaExceededError(err)
          ? 'Đã vượt hạn mức ghi dữ liệu hôm nay.'
          : 'Lưu lên đám mây thất bại.'
      );
      return false;
    }
  }, [profileReady]);

  const removeSave = useCallback(async (): Promise<boolean> => {
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.emailVerified) return false;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncStatus('offline');
      return false;
    }
    setSyncStatus('saving');
    setCloudError(null);
    try {
      await deleteCloudSave(currentUser.uid);
      setLastSavedAt(null);
      setSyncStatus('idle');
      return true;
    } catch (err) {
      setSyncStatus('error');
      setCloudError(
        isQuotaExceededError(err)
          ? 'Đã vượt hạn mức thao tác hôm nay.'
          : 'Không thể xóa bản lưu đám mây lúc này.'
      );
      return false;
    }
  }, []);

  const clearError = useCallback(() => setCloudError(null), []);

  return (
    <FirebaseContext.Provider
      value={{
        authReady,
        profileReady,
        user,
        syncStatus,
        lastSavedAt,
        cloudError,
        signInWithGoogle,
        signOutAccount,
        fetchSave,
        pushSave,
        removeSave,
        clearError,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}

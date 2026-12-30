import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider, isQuotaExceededError } from '../firebase.ts';
import {
  cacheLocalCharacterProfile,
  clearLocalPendingSave,
  clearSaveExistsCache,
  deleteCloudSave,
  DEV_DISABLE_CLOUD_SAVE,
  ensureUserProfile,
  loadCloudSaveWithMeta,
  markLocalSaveSynced,
  readLocalCharacterProfile,
  readLocalPendingSave,
  saveCharacterProfile,
  saveCloudData,
  scoreSaveProgress,
  writeLocalPendingSave,
  type PlayerSaveData,
} from '../services/cloudSave.ts';
import type { CharacterAppearance, CharacterGender, CharacterProfession, CharacterProfile } from '../chibi/types.ts';

export type CloudSyncStatus = 'idle' | 'loading' | 'saving' | 'saved' | 'error' | 'offline';

interface FirebaseContextValue {
  authReady: boolean;
  profileReady: boolean;
  user: User | null;
  characterProfile: CharacterProfile | null;
  syncStatus: CloudSyncStatus;
  lastSavedAt: Date | null;
  cloudError: string | null;
  quotaLimited: boolean;
  reportQuotaExceeded: () => void;
  signInWithGoogle: () => Promise<boolean>;
  signOutAccount: () => Promise<void>;
  updateCharacterProfile: (
    name: string,
    gender: CharacterGender,
    appearance?: CharacterAppearance,
    profession?: CharacterProfession
  ) => Promise<boolean>;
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
  const [characterProfile, setCharacterProfile] = useState<CharacterProfile | null>(null);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [quotaLimited, setQuotaLimited] = useState(false);
  const serverProfileSyncedUidRef = useRef<string | null>(null);

  const reportQuotaExceeded = useCallback(() => {
    setQuotaLimited(true);
    setSyncStatus('offline');
    setCloudError(null);
  }, []);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!active) return;
      setCloudError(null);
      if (nextUser) {
        if (!nextUser.emailVerified) {
          serverProfileSyncedUidRef.current = null;
          setUser(nextUser);
          setCharacterProfile(null);
          setProfileReady(false);
          setSyncStatus('error');
          setCloudError('Tài khoản email chưa được xác minh để lưu đám mây.');
        } else {
          setProfileReady(false);
          try {
            const loadedProfile = await ensureUserProfile(nextUser);
            if (!active || auth.currentUser?.uid !== nextUser.uid) return;
            serverProfileSyncedUidRef.current = nextUser.uid;
            setUser(nextUser);
            setCharacterProfile(loadedProfile);
            setProfileReady(true);
            setQuotaLimited(false);
            setSyncStatus('idle');
          } catch (err) {
            if (!active || auth.currentUser?.uid !== nextUser.uid) return;
            serverProfileSyncedUidRef.current = null;
            setUser(nextUser);
            if (isQuotaExceededError(err)) {
              setCharacterProfile(null);
              setProfileReady(false);
              setQuotaLimited(true);
              setSyncStatus('offline');
              setCloudError(null);
            } else {
              setCharacterProfile(null);
              setProfileReady(false);
              setSyncStatus('error');
              setCloudError('Không thể đồng bộ hồ sơ tài khoản.');
            }
          }
        }
      } else {
        serverProfileSyncedUidRef.current = null;
        setUser(null);
        setCharacterProfile(null);
        setProfileReady(false);
        setQuotaLimited(false);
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
      serverProfileSyncedUidRef.current = null;
      clearSaveExistsCache();
      setCharacterProfile(null);
      setProfileReady(false);
      setQuotaLimited(false);
      setSyncStatus('idle');
      setLastSavedAt(null);
      setCloudError(null);
    } catch {
      setCloudError('Không thể đăng xuất lúc này.');
    }
  }, []);

  const updateCharacterProfile = useCallback(
    async (
      name: string,
      gender: CharacterGender,
      appearance?: CharacterAppearance,
      profession: CharacterProfession = 'adventurer'
    ): Promise<boolean> => {
      const currentUser = auth.currentUser;
      if (DEV_DISABLE_CLOUD_SAVE) {
        const uid = currentUser?.uid || 'guest_dev';
        const saved = await saveCharacterProfile(uid, name, gender, appearance, profession);
        setCharacterProfile(saved);
        setProfileReady(true);
        setSyncStatus('idle');
        return true;
      }
      if (!currentUser || !currentUser.emailVerified) return false;
      setSyncStatus('saving');
      setCloudError(null);
      try {
        if (!profileReady || serverProfileSyncedUidRef.current !== currentUser.uid) {
          await ensureUserProfile(currentUser);
          serverProfileSyncedUidRef.current = currentUser.uid;
          setProfileReady(true);
        }
        const saved = await saveCharacterProfile(currentUser.uid, name, gender, appearance, profession);
        setCharacterProfile(saved);
        setQuotaLimited(false);
        setSyncStatus('saved');
        return true;
      } catch (err) {
        if (isQuotaExceededError(err)) {
          setQuotaLimited(true);
          setSyncStatus('offline');
          setCloudError(null);
        } else {
          setSyncStatus('error');
          setCloudError(
            err instanceof Error ? err.message : 'Không thể lưu thông tin nhân vật.'
          );
        }
        return false;
      }
    },
    [profileReady]
  );

  const fetchSave = useCallback(async (): Promise<PlayerSaveData | null> => {
    if (DEV_DISABLE_CLOUD_SAVE) {
      setSyncStatus('idle');
      return null;
    }
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.emailVerified) return null;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncStatus('offline');
      return null;
    }

    setSyncStatus('loading');
    setCloudError(null);
    try {
      if (!profileReady || serverProfileSyncedUidRef.current !== currentUser.uid) {
        const loaded = await ensureUserProfile(currentUser);
        serverProfileSyncedUidRef.current = currentUser.uid;
        if (loaded) {
          setCharacterProfile(loaded);
        }
        setProfileReady(true);
      }

      const remoteMeta = await loadCloudSaveWithMeta(currentUser.uid);
      setQuotaLimited(false);

      if (remoteMeta) {
        setSyncStatus('saved');
        return remoteMeta.save;
      }

      setSyncStatus('idle');
      return null;
    } catch (err) {
      if (isQuotaExceededError(err)) {
        setQuotaLimited(true);
        setSyncStatus('offline');
        setCloudError(null);
        return null;
      }
      setSyncStatus('error');
      setCloudError('Không thể tải dữ liệu lưu từ đám mây.');
      return null;
    }
  }, [profileReady]);

  const pushSave = useCallback(
    async (data: PlayerSaveData): Promise<boolean> => {
      if (DEV_DISABLE_CLOUD_SAVE) {
        const uid = auth.currentUser?.uid || 'guest_dev';
        writeLocalPendingSave(uid, data, false);
        setLastSavedAt(new Date());
        setSyncStatus('idle');
        return true;
      }

      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.emailVerified) return false;

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setSyncStatus('offline');
        setCloudError('Đang ngoại tuyến - Không thể lưu lên đám mây');
        return false;
      }
      if (quotaLimited) {
        setSyncStatus('offline');
        setCloudError('Đang ngoại tuyến - Không thể lưu lên đám mây');
        return false;
      }

      setSyncStatus('saving');
      setCloudError(null);
      try {
        if (!profileReady || serverProfileSyncedUidRef.current !== currentUser.uid) {
          const loaded = await ensureUserProfile(currentUser);
          serverProfileSyncedUidRef.current = currentUser.uid;
          if (loaded) {
            setCharacterProfile(loaded);
          }
          setProfileReady(true);
        }
        await saveCloudData(currentUser.uid, data);
        setQuotaLimited(false);
        setLastSavedAt(new Date());
        setSyncStatus('saved');
        return true;
      } catch (err) {
        if (isQuotaExceededError(err)) {
          setQuotaLimited(true);
          setSyncStatus('offline');
          setCloudError('Đang ngoại tuyến - Không thể lưu lên đám mây');
        } else {
          setSyncStatus('error');
          setCloudError('Lưu lên đám mây thất bại.');
        }
        return false;
      }
    },
    [profileReady, quotaLimited]
  );

  const removeSave = useCallback(async (): Promise<boolean> => {
    if (DEV_DISABLE_CLOUD_SAVE) {
      const uid = auth.currentUser?.uid || 'guest_dev';
      clearLocalPendingSave(uid);
      setLastSavedAt(null);
      setSyncStatus('idle');
      return true;
    }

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
      if (isQuotaExceededError(err)) {
        setQuotaLimited(true);
        setSyncStatus('offline');
        setCloudError(null);
      } else {
        setSyncStatus('error');
        setCloudError('Không thể xóa bản lưu đám mây lúc này.');
      }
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
        characterProfile,
        syncStatus,
        lastSavedAt,
        cloudError,
        quotaLimited,
        reportQuotaExceeded,
        signInWithGoogle,
        signOutAccount,
        updateCharacterProfile,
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

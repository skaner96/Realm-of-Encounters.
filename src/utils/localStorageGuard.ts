export const CURRENT_SAVE_SCHEMA_VERSION = 1;
export const CURRENT_PROFILE_SCHEMA_VERSION = 1;
export const CURRENT_SRPG_SCHEMA_VERSION = 1;

export const LOCAL_PENDING_SAVE_PREFIX = 'roe_pending_cloud_save_v1_';
export const LOCAL_PROFILE_CACHE_PREFIX = 'roe_char_profile_v1_';
export const SRPG_SAVE_KEY = 'chien_ky_linh_ky_save_v1';

export const GAME_STORAGE_KEYS = [SRPG_SAVE_KEY] as const;
export const GAME_STORAGE_PREFIXES = [
  LOCAL_PENDING_SAVE_PREFIX,
  LOCAL_PROFILE_CACHE_PREFIX,
  'roe_',
  'chien_ky_',
] as const;
export const GAME_SESSION_KEYS = ['__roe_chunk_retry'] as const;

export const MAX_LOCAL_ENTRY_BYTES = 250_000;
const HEAVY_DATA_URI_RE = /^(?:data:(?:image|application|audio|video)\/|data:[^,]*;base64,|blob:)/i;
const DANGEROUS_URL_RE = /^(?:javascript|vbscript):/i;
const BASE64_BODY_RE = /^[A-Za-z0-9+/=_-]+$/;
const SAFE_RAW_HEX_FIELDS = new Set(['fogBits']);

export interface BootStorageAuditReport {
  checkedKeys: number;
  repairedKeys: number;
  removedKeys: number;
  strippedHeavyEntries: number;
  reasons: string[];
  hasChanges: boolean;
}

let bootAuditReport: BootStorageAuditReport | null = null;
let bootAuditConsumed = false;

function byteLengthOf(str: string): number {
  try {
    return new Blob([str]).size;
  } catch {
    return str.length * 2;
  }
}

export function isGameStorageKey(key: string): boolean {
  if (!key) return false;
  if ((GAME_STORAGE_KEYS as readonly string[]).includes(key)) return true;
  return GAME_STORAGE_PREFIXES.some((prefix) => key.startsWith(prefix));
}

export function isHeavyImageOrBinaryString(val: unknown): boolean {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  if (HEAVY_DATA_URI_RE.test(trimmed)) return true;
  if (trimmed.length > 512 && BASE64_BODY_RE.test(trimmed)) return true;
  return false;
}

export function sanitizeLightweightUrl(val: unknown, maxLen = 256): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  if (!trimmed) return undefined;
  if (isHeavyImageOrBinaryString(trimmed)) return undefined;
  if (DANGEROUS_URL_RE.test(trimmed)) return undefined;
  if (trimmed.length > maxLen) return undefined;
  return trimmed;
}

export function stripHeavyStringsDeep<T>(input: T): { cleaned: T; strippedCount: number } {
  let strippedCount = 0;

  const visit = (node: unknown, fieldName?: string): unknown => {
    if (node === null || node === undefined) return node;
    if (typeof node === 'string') {
      if (fieldName && SAFE_RAW_HEX_FIELDS.has(fieldName) && node.length <= 320 && /^[0-9a-fA-F]*$/.test(node)) {
        return node;
      }
      if (isHeavyImageOrBinaryString(node)) {
        strippedCount += 1;
        return undefined;
      }
      return node;
    }
    if (typeof node === 'number') {
      return Number.isFinite(node) ? node : 0;
    }
    if (typeof node !== 'object') return node;

    if (Array.isArray(node)) {
      const nextArr: unknown[] = [];
      for (const item of node) {
        if (typeof item === 'string' && isHeavyImageOrBinaryString(item)) {
          strippedCount += 1;
          continue;
        }
        nextArr.push(visit(item));
      }
      return nextArr;
    }

    const src = node as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(src)) {
      if (typeof v === 'string') {
        if (k === 'image' || k === 'portraitUrl' || k === 'photoURL' || k === 'iconUrl') {
          const safeUrl = sanitizeLightweightUrl(v, k === 'photoURL' ? 512 : 256);
          if (safeUrl === undefined) {
            if (isHeavyImageOrBinaryString(v) || v.trim().length > (k === 'photoURL' ? 512 : 256)) {
              strippedCount += 1;
            }
            if (k === 'portraitUrl') out[k] = null;
            continue;
          }
          out[k] = safeUrl;
          continue;
        }
        if (SAFE_RAW_HEX_FIELDS.has(k) && v.length <= 320 && /^[0-9a-fA-F]*$/.test(v)) {
          out[k] = v;
          continue;
        }
        if (isHeavyImageOrBinaryString(v)) {
          strippedCount += 1;
          continue;
        }
        out[k] = v;
      } else {
        out[k] = visit(v, k);
      }
    }
    return out;
  };

  return { cleaned: visit(input) as T, strippedCount };
}

function getAllGameLocalStorageKeys(): string[] {
  if (typeof window === 'undefined') return [];
  const keys: string[] = [];
  try {
    const storage = window.localStorage;
    for (let i = 0; i < storage.length; i += 1) {
      const k = storage.key(i);
      if (k && isGameStorageKey(k)) {
        keys.push(k);
      }
    }
  } catch {
    // Ignore restricted WebView / private mode errors
  }
  return keys;
}

function removeKeySafely(key: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { name?: string; code?: number };
  return (
    e.name === 'QuotaExceededError' ||
    e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    e.code === 22 ||
    e.code === 1014
  );
}

export function safeLocalStorageSet(key: string, value: unknown): boolean {
  if (typeof window === 'undefined' || !key) return false;
  try {
    const { cleaned } = stripHeavyStringsDeep(value);
    const json = JSON.stringify(cleaned);
    if (!json || byteLengthOf(json) > MAX_LOCAL_ENTRY_BYTES) {
      removeKeySafely(key);
      return false;
    }
    try {
      window.localStorage.setItem(key, json);
      return true;
    } catch (err) {
      if (!isQuotaError(err)) return false;
      // Purge stale game keys other than the target key and retry once
      for (const existingKey of getAllGameLocalStorageKeys()) {
        if (existingKey !== key) {
          removeKeySafely(existingKey);
        }
      }
      try {
        window.localStorage.setItem(key, json);
        return true;
      } catch {
        return false;
      }
    }
  } catch {
    return false;
  }
}

function validatePendingSaveRecord(key: string, parsed: Record<string, unknown>): {
  valid: boolean;
  needsRewrite: boolean;
  reason?: string;
} {
  const expectedUid = key.slice(LOCAL_PENDING_SAVE_PREFIX.length);
  if (!expectedUid || parsed.uid !== expectedUid) {
    return { valid: false, needsRewrite: false, reason: 'sai định danh tài khoản tạm' };
  }
  const saveObj = parsed.save;
  if (!saveObj || typeof saveObj !== 'object' || Array.isArray(saveObj)) {
    return { valid: false, needsRewrite: false, reason: 'hỏng cấu trúc bản lưu tạm' };
  }
  const saveRec = saveObj as Record<string, unknown>;
  if (saveRec.schemaVersion !== CURRENT_SAVE_SCHEMA_VERSION) {
    return { valid: false, needsRewrite: false, reason: 'lệch phiên bản dữ liệu lưu cũ' };
  }
  if (!saveRec.character || typeof saveRec.character !== 'object') {
    return { valid: false, needsRewrite: false, reason: 'thiếu thông tin nhân vật' };
  }
  if (!saveRec.progress || typeof saveRec.progress !== 'object') {
    return { valid: false, needsRewrite: false, reason: 'thiếu tiến trình chơi' };
  }
  if (
    parsed.schemaVersion !== undefined &&
    parsed.schemaVersion !== CURRENT_SAVE_SCHEMA_VERSION
  ) {
    return { valid: false, needsRewrite: false, reason: 'lệch phiên bản bản ghi tạm' };
  }
  if (parsed.schemaVersion === undefined) {
    parsed.schemaVersion = CURRENT_SAVE_SCHEMA_VERSION;
    return { valid: true, needsRewrite: true, reason: 'nâng cấp phiên bản bản ghi tạm' };
  }
  return { valid: true, needsRewrite: false };
}

function validateProfileRecord(parsed: Record<string, unknown>): {
  valid: boolean;
  needsRewrite: boolean;
  reason?: string;
} {
  if (
    parsed.schemaVersion !== undefined &&
    parsed.schemaVersion !== CURRENT_PROFILE_SCHEMA_VERSION
  ) {
    return { valid: false, needsRewrite: false, reason: 'lệch phiên bản hồ sơ cục bộ' };
  }
  if (typeof parsed.characterName !== 'string' || parsed.characterName.trim().length < 2) {
    return { valid: false, needsRewrite: false, reason: 'hỏng tên nhân vật lưu tạm' };
  }
  if (parsed.gender !== 'male' && parsed.gender !== 'female') {
    return { valid: false, needsRewrite: false, reason: 'sai cấu trúc hồ sơ nhân vật' };
  }
  if (parsed.schemaVersion === undefined) {
    parsed.schemaVersion = CURRENT_PROFILE_SCHEMA_VERSION;
    return { valid: true, needsRewrite: true, reason: 'cập nhật phiên bản hồ sơ cục bộ' };
  }
  return { valid: true, needsRewrite: false };
}

function validateSrpgRecord(parsed: Record<string, unknown>): {
  valid: boolean;
  needsRewrite: boolean;
  reason?: string;
} {
  if (
    parsed.schemaVersion !== undefined &&
    parsed.schemaVersion !== CURRENT_SRPG_SCHEMA_VERSION
  ) {
    return { valid: false, needsRewrite: false, reason: 'lệch phiên bản lưu chiến thuật cũ' };
  }
  if (!Array.isArray(parsed.heroes) || parsed.heroes.length !== 4 || !Array.isArray(parsed.vault)) {
    return { valid: false, needsRewrite: false, reason: 'hỏng cấu trúc đội hình lưu cũ' };
  }
  if (parsed.schemaVersion === undefined) {
    parsed.schemaVersion = CURRENT_SRPG_SCHEMA_VERSION;
    return { valid: true, needsRewrite: true, reason: 'cập nhật phiên bản lưu chiến thuật' };
  }
  return { valid: true, needsRewrite: false };
}

export function runBootStorageAudit(): BootStorageAuditReport {
  const report: BootStorageAuditReport = {
    checkedKeys: 0,
    repairedKeys: 0,
    removedKeys: 0,
    strippedHeavyEntries: 0,
    reasons: [],
    hasChanges: false,
  };

  if (typeof window === 'undefined') {
    bootAuditReport = report;
    return report;
  }

  const addReason = (reason?: string) => {
    if (!reason) return;
    if (!report.reasons.includes(reason)) {
      report.reasons.push(reason);
    }
  };

  const keys = getAllGameLocalStorageKeys();
  for (const key of keys) {
    report.checkedKeys += 1;
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(key);
    } catch {
      continue;
    }

    if (!raw || !raw.trim()) {
      removeKeySafely(key);
      report.removedKeys += 1;
      addReason('bản lưu rỗng');
      continue;
    }

    if (byteLengthOf(raw) > MAX_LOCAL_ENTRY_BYTES) {
      removeKeySafely(key);
      report.removedKeys += 1;
      addReason('bộ nhớ tạm quá dung lượng cho phép');
      continue;
    }

    let parsedUnknown: unknown;
    try {
      parsedUnknown = JSON.parse(raw);
    } catch {
      removeKeySafely(key);
      report.removedKeys += 1;
      addReason('dữ liệu JSON bị hỏng');
      continue;
    }

    if (!parsedUnknown || typeof parsedUnknown !== 'object' || Array.isArray(parsedUnknown)) {
      removeKeySafely(key);
      report.removedKeys += 1;
      addReason('sai định dạng dữ liệu lưu');
      continue;
    }

    const { cleaned, strippedCount } = stripHeavyStringsDeep(
      parsedUnknown as Record<string, unknown>
    );
    let needsRewrite = strippedCount > 0;
    if (strippedCount > 0) {
      report.strippedHeavyEntries += strippedCount;
      addReason('loại bỏ dữ liệu ảnh nặng (Base64)');
    }

    let validation: { valid: boolean; needsRewrite: boolean; reason?: string } = {
      valid: true,
      needsRewrite: false,
    };

    if (key.startsWith(LOCAL_PENDING_SAVE_PREFIX)) {
      validation = validatePendingSaveRecord(key, cleaned);
    } else if (key.startsWith(LOCAL_PROFILE_CACHE_PREFIX)) {
      validation = validateProfileRecord(cleaned);
    } else if (key === SRPG_SAVE_KEY) {
      validation = validateSrpgRecord(cleaned);
    }

    if (!validation.valid) {
      removeKeySafely(key);
      report.removedKeys += 1;
      addReason(validation.reason);
      continue;
    }

    if (validation.needsRewrite) {
      needsRewrite = true;
      addReason(validation.reason);
    }

    if (needsRewrite) {
      const ok = safeLocalStorageSet(key, cleaned);
      if (ok) {
        report.repairedKeys += 1;
      } else {
        removeKeySafely(key);
        report.removedKeys += 1;
      }
    }
  }

  report.hasChanges =
    report.removedKeys > 0 || report.repairedKeys > 0 || report.strippedHeavyEntries > 0;
  bootAuditReport = report;
  bootAuditConsumed = false;
  return report;
}

export function getBootStorageAuditReport(): BootStorageAuditReport | null {
  return bootAuditReport;
}

export function consumeBootStorageAuditNotice(): string | null {
  if (bootAuditConsumed || !bootAuditReport || !bootAuditReport.hasChanges) {
    return null;
  }
  bootAuditConsumed = true;
  if (bootAuditReport.removedKeys > 0) {
    return `Đã tự động làm mới ${bootAuditReport.removedKeys} mục dữ liệu lưu cũ bị lỗi để khởi động an toàn.`;
  }
  if (bootAuditReport.strippedHeavyEntries > 0) {
    return 'Đã tự động dọn dữ liệu ảnh nặng khỏi bộ nhớ tạm để game chạy mượt hơn.';
  }
  return 'Đã tự động cập nhật dữ liệu lưu tạm lên phiên bản mới.';
}

export function clearLocalGameCacheOnly(): { removedKeys: string[] } {
  const removedKeys: string[] = [];
  if (typeof window === 'undefined') return { removedKeys };

  for (const key of getAllGameLocalStorageKeys()) {
    if (removeKeySafely(key)) {
      removedKeys.push(key);
    }
  }

  try {
    for (const sKey of GAME_SESSION_KEYS) {
      window.sessionStorage.removeItem(sKey);
    }
  } catch {
    // Ignore restricted WebView errors
  }

  return { removedKeys };
}

export async function clearCachesAndUnregisterSw(): Promise<void> {
  try {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((reg) => reg.unregister().catch(() => false)));
    }
  } catch {
    // Ignore SW errors
  }
  try {
    if (typeof caches !== 'undefined' && typeof caches.keys === 'function') {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k).catch(() => false)));
    }
  } catch {
    // Ignore CacheStorage errors
  }
}

export async function reloadGameClean(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('_r')) {
      url.searchParams.delete('_r');
      window.location.replace(url.toString());
      return;
    }
    const isNative = Boolean(
      (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor
        ?.isNativePlatform?.()
    );
    if (!isNative && typeof fetch === 'function') {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = window.setTimeout(() => controller?.abort(), 2500);
      await fetch((window.location.pathname || '/') + (window.location.search || ''), {
        method: 'GET',
        cache: 'reload',
        credentials: 'same-origin',
        signal: controller?.signal,
      }).catch(() => undefined);
      window.clearTimeout(timer);
    }
    window.location.reload();
  } catch {
    window.location.reload();
  }
}

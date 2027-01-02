import {
  clearMapsIndexCache,
  loadPublicMapsIndex,
  parseMapsIndexPayload,
  setSyncedMapsIndexCache,
} from './itemsCatalog.ts';
import type { PublicMapSummary } from './types.ts';

export const GITHUB_REPO_URL = 'https://github.com/skaner96/Realm-of-Encounters.';

export const GITHUB_MAPS_INDEX_URL =
  'https://raw.githubusercontent.com/skaner96/Realm-of-Encounters./main/public/maps/index.json';

export class GitHubSyncError extends Error {
  public readonly status: number | null;

  constructor(message: string, status: number | null = null) {
    super(message);
    this.name = 'GitHubSyncError';
    this.status = status;
  }
}

export interface PortalMismatchItem {
  id: string;
  name: string;
  file: string;
  localX: number | null;
  localY: number | null;
  githubX: number | null;
  githubY: number | null;
}

export interface FileMismatchItem {
  id: string;
  name: string;
  localFile: string;
  githubFile: string;
}

export interface GitHubMapDiffReport {
  synced: boolean;
  totalLocal: number;
  totalGitHub: number;
  matchedCount: number;
  portalMismatches: PortalMismatchItem[];
  fileMismatches: FileMismatchItem[];
  onlyLocal: PublicMapSummary[];
  onlyGitHub: PublicMapSummary[];
  githubMaps: PublicMapSummary[];
  checkedAt: string;
}

export function normalizePortalCoord(map: PublicMapSummary): {
  x: number | null;
  y: number | null;
} {
  const x = map.portalX ?? map.portal_pos?.x;
  const y = map.portalY ?? map.portal_pos?.y;
  return {
    x: typeof x === 'number' && Number.isFinite(x) ? Math.round(x) : null,
    y: typeof y === 'number' && Number.isFinite(y) ? Math.round(y) : null,
  };
}

export async function fetchGitHubMapsIndex(): Promise<PublicMapSummary[]> {
  const url = `${GITHUB_MAPS_INDEX_URL}?t=${Date.now()}`;
  let res: Response;
  try {
    res = await fetch(url, { cache: 'no-store' });
  } catch {
    throw new GitHubSyncError(
      'Không thể kết nối tới GitHub. Vui lòng kiểm tra kết nối mạng rồi thử lại.',
      null
    );
  }
  if (!res.ok) {
    if (res.status === 404) {
      throw new GitHubSyncError(
        'Không tìm thấy public/maps/index.json trên GitHub (404). Repo có thể đang ở chế độ Riêng tư (Private) hoặc chưa đẩy tệp lên nhánh main.',
        404
      );
    }
    if (res.status === 403) {
      throw new GitHubSyncError(
        'GitHub đang tạm giới hạn truy cập (403). Vui lòng đợi vài giây rồi bấm Thử lại.',
        403
      );
    }
    throw new GitHubSyncError(`GitHub trả về mã lỗi ${res.status}.`, res.status);
  }
  try {
    const raw = (await res.json()) as unknown;
    return parseMapsIndexPayload(raw);
  } catch {
    throw new GitHubSyncError(
      'Tệp public/maps/index.json trên GitHub không đúng định dạng JSON.',
      null
    );
  }
}

export function compareMapsIndexes(
  localMaps: PublicMapSummary[],
  githubMaps: PublicMapSummary[]
): GitHubMapDiffReport {
  const localById = new Map<string, PublicMapSummary>();
  for (const m of localMaps) localById.set(m.id, m);

  const githubById = new Map<string, PublicMapSummary>();
  for (const m of githubMaps) githubById.set(m.id, m);

  const portalMismatches: PortalMismatchItem[] = [];
  const fileMismatches: FileMismatchItem[] = [];
  const onlyLocal: PublicMapSummary[] = [];
  const onlyGitHub: PublicMapSummary[] = [];
  let matchedCount = 0;

  for (const [id, loc] of localById.entries()) {
    const gh = githubById.get(id);
    if (!gh) {
      onlyLocal.push(loc);
      continue;
    }
    let hasIssue = false;
    if (loc.file !== gh.file) {
      fileMismatches.push({
        id,
        name: loc.name || gh.name,
        localFile: loc.file,
        githubFile: gh.file,
      });
      hasIssue = true;
    }
    const lc = normalizePortalCoord(loc);
    const gc = normalizePortalCoord(gh);
    if (lc.x !== gc.x || lc.y !== gc.y) {
      portalMismatches.push({
        id,
        name: loc.name || gh.name,
        file: gh.file,
        localX: lc.x,
        localY: lc.y,
        githubX: gc.x,
        githubY: gc.y,
      });
      hasIssue = true;
    }
    if (!hasIssue) matchedCount++;
  }

  for (const [id, gh] of githubById.entries()) {
    if (!localById.has(id)) {
      onlyGitHub.push(gh);
    }
  }

  const synced =
    portalMismatches.length === 0 &&
    fileMismatches.length === 0 &&
    onlyLocal.length === 0 &&
    onlyGitHub.length === 0;

  return {
    synced,
    totalLocal: localMaps.length,
    totalGitHub: githubMaps.length,
    matchedCount,
    portalMismatches,
    fileMismatches,
    onlyLocal,
    onlyGitHub,
    githubMaps,
    checkedAt: new Date().toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
  };
}

export async function runGitHubMapSyncCheck(): Promise<GitHubMapDiffReport> {
  const [localMaps, githubMaps] = await Promise.all([
    loadPublicMapsIndex(false),
    fetchGitHubMapsIndex(),
  ]);
  return compareMapsIndexes(localMaps, githubMaps);
}

export async function applyGitHubMapsSync(
  githubMaps?: PublicMapSummary[]
): Promise<GitHubMapDiffReport> {
  const freshGitHubMaps = githubMaps ?? (await fetchGitHubMapsIndex());
  clearMapsIndexCache();
  setSyncedMapsIndexCache(freshGitHubMaps);
  const currentLocal = await loadPublicMapsIndex(false);
  return compareMapsIndexes(currentLocal, freshGitHubMaps);
}

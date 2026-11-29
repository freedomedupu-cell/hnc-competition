/**
 * Student Study Materials Offline Caching Service
 *
 * Utilizes the browser's CacheStorage API ('student-study-materials-cache') configured
 * in the Vite PWA service worker to ensure students can access downloaded study notes,
 * examination past papers, revision timetables, and competency guides without internet.
 */

export interface OfflineStudyMaterial {
  id: string;
  title: string;
  subject: string;
  grade: string;
  fileType: 'pdf' | 'xlsx' | 'json' | 'notes';
  downloadUrl: string;
  sizeBytes?: number;
  downloadedAt: string;
  description?: string;
  topics?: string[];
}

export interface VerifiedCachedStudyResource extends OfflineStudyMaterial {
  sizeBytes: number;
  cacheBucket: string;
  verifiedInCacheStorage: boolean;
}

export interface CachedStudyResourcesAudit {
  cacheSupported: boolean;
  serviceWorkerActive: boolean;
  verifiedResources: VerifiedCachedStudyResource[];
  metadataOnlyResources: OfflineStudyMaterial[];
  totalCachedCount: number;
  totalSizeBytes: number;
  checkedAt: string;
}

export interface CachedResourcePayload {
  text: string;
  parsed: any | null;
  contentType: string;
  sizeBytes: number;
  cachedAtHeader: string | null;
}

const CACHE_NAME = 'student-study-materials-cache';
const ADDITIONAL_STUDY_CACHES = [
  'firebase-study-downloads-cache',
  'student-offline-competitions-cache',
];
const STORAGE_META_KEY = 'hnc_student_offline_materials_v1';
const GO_OFFLINE_STORAGE_KEY = 'hnc_student_go_offline_mode';

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0 || Number.isNaN(bytes)) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getGoOfflineMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(GO_OFFLINE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setGoOfflineMode(enabled: boolean): boolean {
  if (typeof window === 'undefined') return enabled;
  try {
    localStorage.setItem(GO_OFFLINE_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch (err) {
    console.warn('Failed to persist Go Offline mode:', err);
  }
  window.dispatchEvent(
    new CustomEvent('hnc_go_offline_mode_changed', {
      detail: { enabled },
    })
  );
  return enabled;
}

/**
 * Get list of offline downloaded study materials metadata
 */
export function getOfflineMaterialsList(): OfflineStudyMaterial[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_META_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.warn('Failed to parse offline materials metadata:', err);
    return [];
  }
}

/**
 * Save an offline material into CacheStorage and register its metadata
 */
export async function cacheStudyMaterialOffline(
  material: OfflineStudyMaterial,
  dataContent: Blob | string
): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  try {
    const byteLength =
      typeof dataContent === 'string'
        ? new TextEncoder().encode(dataContent).length
        : dataContent.size;

    // 1. Put into CacheStorage
    if ('caches' in window) {
      const cache = await caches.open(CACHE_NAME);
      const mime =
        material.fileType === 'pdf'
          ? 'application/pdf'
          : material.fileType === 'xlsx'
          ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          : 'application/json';

      const response = new Response(dataContent, {
        headers: {
          'Content-Type': mime,
          'Content-Length': String(byteLength),
          'X-Offline-Cached-At': new Date().toISOString(),
          'Cache-Control': 'public, max-age=5184000', // 60 days
        },
      });

      await cache.put(material.downloadUrl, response);
    }

    // 2. Register metadata with accurate byte size
    const enrichedMaterial: OfflineStudyMaterial = {
      ...material,
      sizeBytes: material.sizeBytes ?? byteLength,
    };
    const existing = getOfflineMaterialsList().filter((m) => m.id !== enrichedMaterial.id);
    const updated = [enrichedMaterial, ...existing];
    localStorage.setItem(STORAGE_META_KEY, JSON.stringify(updated));

    // Dispatch event for UI reactivity
    window.dispatchEvent(
      new CustomEvent('hnc_offline_materials_updated', {
        detail: { materialId: enrichedMaterial.id, count: updated.length },
      })
    );

    return true;
  } catch (err) {
    console.error('Failed to cache study material offline:', err);
    return false;
  }
}

/**
 * Check if a specific study material is cached offline
 */
export async function isStudyMaterialCached(downloadUrl: string): Promise<boolean> {
  if (typeof window === 'undefined' || !('caches' in window)) return false;
  try {
    const cache = await caches.open(CACHE_NAME);
    const match = await cache.match(downloadUrl);
    return !!match;
  } catch {
    return false;
  }
}

/**
 * Retrieve cached study material Response from CacheStorage
 */
export async function getCachedStudyMaterial(downloadUrl: string): Promise<Response | null> {
  if (typeof window === 'undefined' || !('caches' in window)) return null;
  try {
    const cache = await caches.open(CACHE_NAME);
    const match = await cache.match(downloadUrl);
    if (match) return match;

    for (const bucketName of ADDITIONAL_STUDY_CACHES) {
      const extraCache = await caches.open(bucketName);
      const extraMatch = await extraCache.match(downloadUrl);
      if (extraMatch) return extraMatch;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Read the actual cached study payload directly from CacheStorage (no network)
 */
export async function readCachedStudyResourceContent(
  downloadUrl: string
): Promise<CachedResourcePayload | null> {
  const response = await getCachedStudyMaterial(downloadUrl);
  if (!response) return null;

  try {
    const contentType = response.headers.get('Content-Type') || 'application/json';
    const cachedAtHeader = response.headers.get('X-Offline-Cached-At');
    const text = await response.clone().text();
    const sizeBytes =
      Number(response.headers.get('Content-Length')) ||
      new TextEncoder().encode(text).length;

    let parsed: any | null = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }

    return {
      text,
      parsed,
      contentType,
      sizeBytes,
      cachedAtHeader,
    };
  } catch (err) {
    console.warn('Failed to read cached study resource payload:', err);
    return null;
  }
}

/**
 * Delete a downloaded study material from CacheStorage
 */
export async function removeCachedStudyMaterial(id: string, downloadUrl: string): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  try {
    if ('caches' in window) {
      const cache = await caches.open(CACHE_NAME);
      await cache.delete(downloadUrl);
    }

    const existing = getOfflineMaterialsList().filter((m) => m.id !== id);
    localStorage.setItem(STORAGE_META_KEY, JSON.stringify(existing));

    window.dispatchEvent(
      new CustomEvent('hnc_offline_materials_updated', {
        detail: { materialId: id, count: existing.length },
      })
    );
    return true;
  } catch (err) {
    console.error('Failed to remove cached material:', err);
    return false;
  }
}

/**
 * Auto-cache generated study timetable for instant offline study access
 */
export async function cacheTimetableForOfflineUse(
  studentGrade: string,
  timetableData: any
): Promise<void> {
  if (!timetableData || typeof window === 'undefined') return;

  const url = `/offline-materials/timetable_${studentGrade.replace(/\s+/g, '_')}.json`;
  const existingTimetable = getOfflineMaterialsList().find((m) => m.downloadUrl === url);
  const materialMeta: OfflineStudyMaterial = {
    id: existingTimetable?.id || `timetable_${studentGrade.replace(/\s+/g, '_').toLowerCase()}`,
    title: timetableData.timetableTitle || `${studentGrade} Weekly Study Timetable`,
    subject: 'Study Planning & Timetable',
    grade: studentGrade,
    fileType: 'json',
    downloadUrl: url,
    downloadedAt: new Date().toISOString(),
    description: 'Personalized 7-day revision schedule with focus areas and daily time slots.',
    topics: timetableData.weakAreasIdentified?.map((w: any) => w.subject) || [],
  };

  await cacheStudyMaterialOffline(materialMeta, JSON.stringify(timetableData, null, 2));
}

function inferMetadataFromCacheUrl(url: string): {
  title: string;
  subject: string;
  fileType: 'pdf' | 'xlsx' | 'json' | 'notes';
} {
  try {
    const parsedUrl = new URL(url, window.location.origin);
    const pathname = parsedUrl.pathname;
    const filename = pathname.split('/').filter(Boolean).pop() || 'Cached Study Resource';

    if (filename.startsWith('timetable_')) {
      return {
        title: `Personalized Study Timetable (${filename.replace('timetable_', '').replace('.json', '').replace(/_/g, ' ')})`,
        subject: 'Study Planning & Timetable',
        fileType: 'json',
      };
    }
    if (pathname.includes('/api/generate-study-timetable')) {
      return {
        title: 'AI Study Timetable Snapshot',
        subject: 'Study Planning & Timetable',
        fileType: 'json',
      };
    }

    const ext = filename.split('.').pop()?.toLowerCase();
    const fileType: 'pdf' | 'xlsx' | 'json' | 'notes' =
      ext === 'pdf' ? 'pdf' : ext === 'xlsx' ? 'xlsx' : ext === 'json' ? 'json' : 'notes';

    const cleanTitle = decodeURIComponent(filename)
      .replace(/\.(pdf|xlsx|csv|json)$/i, '')
      .replace(/[_-]+/g, ' ')
      .trim();

    return {
      title: cleanTitle || 'Cached Study Resource',
      subject: 'Offline Resource',
      fileType,
    };
  } catch {
    return {
      title: 'Cached Study Resource',
      subject: 'Offline Resource',
      fileType: 'notes',
    };
  }
}

async function resolveResponseByteSize(response: Response, fallbackBytes?: number): Promise<number> {
  const headerLen = Number(response.headers.get('Content-Length'));
  if (headerLen > 0 && !Number.isNaN(headerLen)) return headerLen;
  if (fallbackBytes && fallbackBytes > 0) return fallbackBytes;
  try {
    const blob = await response.clone().blob();
    return blob.size;
  } catch {
    return 0;
  }
}

/**
 * Perform a real CacheStorage audit to list every study resource actually available offline.
 */
export async function inspectCachedStudyResources(): Promise<CachedStudyResourcesAudit> {
  const checkedAt = new Date().toISOString();
  const cacheSupported = typeof window !== 'undefined' && 'caches' in window;
  const serviceWorkerActive =
    typeof navigator !== 'undefined' && !!navigator.serviceWorker?.controller;
  const metadataList = getOfflineMaterialsList();

  if (!cacheSupported) {
    return {
      cacheSupported: false,
      serviceWorkerActive,
      verifiedResources: [],
      metadataOnlyResources: metadataList,
      totalCachedCount: 0,
      totalSizeBytes: 0,
      checkedAt,
    };
  }

  const verifiedResources: VerifiedCachedStudyResource[] = [];
  const metadataOnlyResources: OfflineStudyMaterial[] = [];
  const seenUrls = new Set<string>();

  try {
    const primaryCache = await caches.open(CACHE_NAME);

    // 1. Verify each registered metadata entry against real CacheStorage
    for (const item of metadataList) {
      const normalizedUrl = new URL(item.downloadUrl, window.location.origin).href;
      const match = await primaryCache.match(item.downloadUrl);
      if (match) {
        seenUrls.add(normalizedUrl);
        const sizeBytes = await resolveResponseByteSize(match, item.sizeBytes);
        verifiedResources.push({
          ...item,
          sizeBytes,
          downloadedAt: match.headers.get('X-Offline-Cached-At') || item.downloadedAt,
          cacheBucket: CACHE_NAME,
          verifiedInCacheStorage: true,
        });
      } else {
        metadataOnlyResources.push(item);
      }
    }

    // 2. Discover any extra keys in primary + study download caches not listed in metadata
    const bucketsToInspect = [CACHE_NAME, ...ADDITIONAL_STUDY_CACHES];
    for (const bucket of bucketsToInspect) {
      try {
        const cache = bucket === CACHE_NAME ? primaryCache : await caches.open(bucket);
        const keys = await cache.keys();
        for (const req of keys) {
          const normalizedUrl = new URL(req.url, window.location.origin).href;
          if (seenUrls.has(normalizedUrl)) continue;
          const match = await cache.match(req);
          if (!match) continue;

          seenUrls.add(normalizedUrl);
          const inferred = inferMetadataFromCacheUrl(req.url);
          const sizeBytes = await resolveResponseByteSize(match);
          verifiedResources.push({
            id: `cache_${btoa(unescape(encodeURIComponent(req.url))).slice(0, 14)}`,
            title: inferred.title,
            subject: inferred.subject,
            grade: 'All Grades',
            fileType: inferred.fileType,
            downloadUrl: req.url,
            sizeBytes,
            downloadedAt: match.headers.get('X-Offline-Cached-At') || checkedAt,
            cacheBucket: bucket,
            verifiedInCacheStorage: true,
          });
        }
      } catch {
        // Ignore unavailable optional bucket
      }
    }
  } catch (err) {
    console.warn('CacheStorage audit failed:', err);
  }

  const totalSizeBytes = verifiedResources.reduce((sum, item) => sum + (item.sizeBytes || 0), 0);

  return {
    cacheSupported,
    serviceWorkerActive,
    verifiedResources,
    metadataOnlyResources,
    totalCachedCount: verifiedResources.length,
    totalSizeBytes,
    checkedAt,
  };
}

/**
 * Check Service Worker Cache status for student offline study materials
 */
export async function getServiceWorkerCacheInfo(): Promise<{
  isSupported: boolean;
  isActive: boolean;
  cacheCount: number;
  items: OfflineStudyMaterial[];
}> {
  const audit = await inspectCachedStudyResources();
  return {
    isSupported: audit.cacheSupported,
    isActive: audit.serviceWorkerActive,
    cacheCount: audit.totalCachedCount,
    items: audit.verifiedResources,
  };
}

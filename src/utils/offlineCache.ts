import { getAllExternalMediaEntries } from '../data/routine';

export interface OfflineCacheStatus {
  supported: boolean;
  cachedCount: number;
  totalCount: number;
  isSyncing: boolean;
  isReady: boolean;
}

export async function inspectOfflineMediaCache(): Promise<{
  supported: boolean;
  cachedCount: number;
  totalCount: number;
}> {
  const entries = getAllExternalMediaEntries();
  if (typeof window === 'undefined' || !('caches' in window)) {
    return { supported: false, cachedCount: 0, totalCount: entries.length };
  }

  try {
    const photosCache = await caches.open('exercise-photos-v1');
    const gifsCache = await caches.open('exercise-gifs-v1');

    let cachedCount = 0;
    for (const entry of entries) {
      const targetCache =
        entry.cacheName === 'exercise-photos-v1' ? photosCache : gifsCache;
      const hit = await targetCache.match(entry.url);
      if (hit) {
        cachedCount += 1;
      }
    }

    return {
      supported: true,
      cachedCount,
      totalCount: entries.length,
    };
  } catch {
    return { supported: false, cachedCount: 0, totalCount: entries.length };
  }
}

export async function warmAllOfflineMedia(
  onProgress?: (cachedCount: number, totalCount: number) => void
): Promise<{ cachedCount: number; totalCount: number }> {
  const entries = getAllExternalMediaEntries();
  const totalCount = entries.length;

  if (typeof window === 'undefined' || !('caches' in window)) {
    return { cachedCount: 0, totalCount };
  }

  const photosCache = await caches.open('exercise-photos-v1');
  const gifsCache = await caches.open('exercise-gifs-v1');

  let cachedCount = 0;
  const pending: typeof entries = [];

  for (const entry of entries) {
    const cache =
      entry.cacheName === 'exercise-photos-v1' ? photosCache : gifsCache;
    const hit = await cache.match(entry.url);
    if (hit) {
      cachedCount += 1;
    } else {
      pending.push(entry);
    }
  }

  onProgress?.(cachedCount, totalCount);

  if (pending.length === 0 || !navigator.onLine) {
    return { cachedCount, totalCount };
  }

  const concurrency = 4;
  let cursor = 0;

  async function worker() {
    while (cursor < pending.length) {
      const index = cursor;
      cursor += 1;
      const entry = pending[index];
      const cache =
        entry.cacheName === 'exercise-photos-v1' ? photosCache : gifsCache;

      try {
        let res = await fetch(entry.url, { mode: 'cors' });
        if (!res.ok) {
          res = await fetch(entry.url, { mode: 'cors', cache: 'reload' });
        }
        if (res.ok) {
          await cache.put(entry.url, res.clone());
          cachedCount += 1;
          onProgress?.(cachedCount, totalCount);
        }
      } catch {
        try {
          const retryRes = await fetch(entry.url, {
            mode: 'cors',
            cache: 'reload',
          });
          if (retryRes.ok) {
            await cache.put(entry.url, retryRes.clone());
            cachedCount += 1;
            onProgress?.(cachedCount, totalCount);
          }
        } catch {
          // Skip failed fetch gracefully when network drops mid-sync
        }
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, pending.length) }, () => worker())
  );

  return { cachedCount, totalCount };
}

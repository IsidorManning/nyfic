export const CACHE_DURATION_MS = 1000 * 60 * 60; // 1 hour

const cache = new Map();

export function setCache(key, value, ttl = CACHE_DURATION_MS) {
  const expires = Date.now() + ttl;
  cache.set(key, { value, expires });
}

export function getCache(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (entry.expires < Date.now()) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

export function clearCache(key) {
  if (key) {
    cache.delete(key);
  }
}
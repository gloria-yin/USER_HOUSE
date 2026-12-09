import LZString from '../vendor/lz-string.js';

const FORMAT = 'wanban-lz-v1';
const decodedTextCache = new Map();
const memoryConstrained = (() => {
  try {
    const memory = Number(globalThis.navigator?.deviceMemory || 0);
    return (memory > 0 && memory <= 4) || !!globalThis.matchMedia?.('(max-width: 768px)')?.matches;
  } catch (_) { return false; }
})();
const MAX_CACHED_ENTRIES = memoryConstrained ? 3 : 8;
const MAX_CACHED_CHARACTERS = (memoryConstrained ? 1 : 4) * 1024 * 1024;
let cachedCharacters = 0;

function rememberDecodedText(raw, json) {
  const size = raw.length + json.length;
  if (size > MAX_CACHED_CHARACTERS || decodedTextCache.has(raw)) return;
  while (decodedTextCache.size >= MAX_CACHED_ENTRIES || cachedCharacters + size > MAX_CACHED_CHARACTERS) {
    const oldest = decodedTextCache.keys().next().value;
    cachedCharacters -= oldest.length + decodedTextCache.get(oldest).length;
    decodedTextCache.delete(oldest);
  }
  decodedTextCache.set(raw, json);
  cachedCharacters += size;
}

export function clearStoredJSONCache() {
  decodedTextCache.clear();
  cachedCharacters = 0;
}

function cachedDecodedText(raw) {
  const json = decodedTextCache.get(raw);
  if (json !== undefined) {
    decodedTextCache.delete(raw);
    decodedTextCache.set(raw, json);
  }
  return json;
}

function encodeJSONText(json, options = {}) {
  if (json === undefined) throw new Error('Cannot store an undefined value');
  if (options.compress === false) return json;
  if (json.length < 4096) return json;
  const packed = JSON.stringify({ format:FORMAT, data:LZString.compressToUTF16(json) });
  // Any smaller compressed representation is preferable for quota-sensitive
  // saves. The previous 10% threshold left large role-line/theater bundles
  // uncompressed even when compression could have kept them within quota.
  return packed.length < json.length ? packed : json;
}

export function encodeStoredJSON(value) {
  return encodeJSONText(JSON.stringify(value));
}

export function decodeStoredJSON(raw) {
  const cached = cachedDecodedText(raw);
  // Cache text rather than mutable objects, so every caller still gets an independent value.
  if (cached !== undefined) return JSON.parse(cached);
  const value = JSON.parse(raw);
  if (value?.format !== FORMAT) return value;
  const json = LZString.decompressFromUTF16(value.data);
  if (!json) throw new Error('Invalid compressed save');
  rememberDecodedText(raw, json);
  return JSON.parse(json);
}

export function writeStoredJSON(storage, key, value, options = {}) {
  const json = JSON.stringify(value);
  if (json === undefined) throw new Error('Cannot store an undefined value');
  const previous = storage.getItem(key);
  if (previous === json || (previous !== null && cachedDecodedText(previous) === json)) return;
  const raw = encodeJSONText(json, options);
  if (previous === raw) return;
  try {
    storage.setItem(key, raw);
  } catch (error) {
    // Some browsers count the replacement as a second allocation. If the
    // new value is no larger than the old one, briefly remove the old value,
    // write the replacement, and restore it if the write still fails.
    const quota = error?.name === 'QuotaExceededError' || error?.code === 22 || error?.code === 1014;
    if (options.atomic || !quota || previous === null || raw.length > previous.length) throw error;
    try {
      storage.removeItem(key);
      storage.setItem(key, raw);
    } catch (retryError) {
      try { storage.setItem(key, previous); } catch (_) { /* preserve original error */ }
      throw retryError;
    }
  }
  if (storage.getItem(key) !== raw) throw new Error('Storage verification failed: ' + key);
  if (raw !== json) rememberDecodedText(raw, json);
}

export function compactLegacyStorage(storage, prefix, excluded = []) {
  const keys = Array.from({ length:storage.length }, (_, i) => storage.key(i));
  for (const key of keys) {
    if (!key?.startsWith(prefix) || excluded.includes(key)) continue;
    try {
      const original = storage.getItem(key);
      if (!original || original.length < 4096) continue;
      const value = JSON.parse(original);
      if (value?.format === FORMAT) continue;
      const packed = encodeStoredJSON(value);
      // Replacing a key atomically leaves the previous save intact on quota failure.
      if (packed.length < original.length) storage.setItem(key, packed);
    } catch (error) {
      console.warn('[Wanban] Could not compact saved data:', key, error);
    }
  }
}

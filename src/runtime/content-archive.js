import { decodeStoredJSON, writeStoredJSON } from './storage.js?v=4.3.5-content-6';

const DATABASE = 'wanbanXiaowu-content';
const STORE = 'archives';

export function createContentArchive({ openDatabase, getStorage, warn, prepareForDatabase = (_, value) => value }) {
  const archived = new Map();
  const drafts = new Map();
  let database;
  let ready;
  let queue = Promise.resolve();

  function connect() {
    if (!database) {
      database = new Promise((resolve, reject) => {
        const request = openDatabase(DATABASE, 1);
        let abandoned = false;
        const timer = setTimeout(() => {
          abandoned = true;
          reject(new Error('浏览器存档库打开超时'));
        }, 10000);
        request.onupgradeneeded = () => {
          if (abandoned) request.transaction.abort();
          else request.result.createObjectStore(STORE);
        };
        request.onerror = () => { clearTimeout(timer); reject(request.error); };
        request.onblocked = () => {
          clearTimeout(timer);
          abandoned = true;
          reject(new Error('浏览器内容数据库暂时被其他页面占用'));
        };
        request.onsuccess = () => {
          clearTimeout(timer);
          const db = request.result;
          if (abandoned) { db.close(); return; }
          db.onversionchange = () => { db.close(); database = null; ready = null; };
          db.onclose = () => { database = null; ready = null; };
          resolve(db);
        };
      }).catch(error => { database = null; throw error; });
    }
    return database;
  }

  function hydrate() {
    if (!ready) ready = connect().then(db => new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const loaded = new Map();
      const request = tx.objectStore(STORE).openCursor();
      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor) { loaded.set(cursor.key, cursor.value); cursor.continue(); }
      };
      tx.oncomplete = () => {
        archived.clear();
        for (const [key, value] of loaded) archived.set(key, value);
        resolve();
      };
      tx.onabort = () => reject(tx.error);
    })).catch(error => {
      ready = null;
      warn?.(error);
    });
    return ready;
  }

  function localCopy(key) {
    try { return getStorage().getItem(key); } catch (_) { return null; }
  }

  function persistLocally([key, value]) {
    const storage = getStorage();
    if (value === null) storage.removeItem(key);
    else writeStoredJSON(storage, key, value, { atomic:true });
  }

  async function persist(entries, { databaseOnly, preferDatabase, migration, immutablePrefix, guard }) {
    const previous = new Map(entries.map(([key]) => [key, localCopy(key)]));
    const canUseLocal = !databaseOnly && entries.length === 1 && !archived.has(entries[0][0]);
    if (canUseLocal && !preferDatabase) {
      try { persistLocally(entries[0]); return; }
      catch (_) { /* Try the database when local storage is full or unavailable. */ }
    }

    try {
      const db = await connect();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.oncomplete = resolve;
        tx.onabort = () => reject(tx.error || new Error('浏览器取消了内容保存'));
        const store = tx.objectStore(STORE);
        try {
          for (const entry of entries) {
            const [key, value] = entry;
            const immutable = immutablePrefix && key.startsWith(immutablePrefix);
            const guarded = guard?.(key);
            const expected = guarded ? archived.get(key) : undefined;
            if (!migration && !immutable && !guarded) { store.put(prepareForDatabase(key, value), key); continue; }
            // Another tab may have committed a value after this tab opened.
            const existing = store.get(key);
            existing.onsuccess = () => {
              try {
                if (guarded && JSON.stringify(existing.result) !== JSON.stringify(expected)) {
                  if (JSON.stringify(existing.result) === JSON.stringify(value)) return;
                  throw new Error('另一个页面已修改这份存档。请先导出当前页的进度，再刷新。');
                }
                if (existing.result === undefined || (guarded && !immutable)) store.put(prepareForDatabase(key, value), key);
                else if (immutable && JSON.stringify(existing.result) !== JSON.stringify(value)) {
                  archived.set(key, existing.result);
                  throw new Error('角色快照标识冲突，稍后自动重试');
                } else entry[1] = existing.result;
              } catch (error) {
                tx.abort();
                reject(error);
              }
            };
          }
        } catch (error) {
          tx.abort();
          reject(error);
        }
      });
    } catch (error) {
      if (!canUseLocal || !preferDatabase) throw error;
      try { persistLocally(entries[0]); return; }
      catch (localError) {
        const failure = new Error('IndexedDB：' + (error?.message || error) + '；localStorage：' + (localError?.message || localError), { cause:localError });
        failure.name = localError?.name || 'Error';
        throw failure;
      }
    }

    for (const [key, value] of entries) {
      archived.set(key, value);
      // A null value masks any old copy that could not be cleaned up.
      try {
        const storage = getStorage();
        if (previous.get(key) != null && storage.getItem(key) === previous.get(key)) storage.removeItem(key);
      } catch (_) {}
    }
  }

  function write(build, { keepDraft = true, databaseOnly = false, preferDatabase = false, migration = false, immutablePrefix, guard, requireReadable = false } = {}) {
    const result = queue.then(async () => {
      await hydrate();
      if (requireReadable && !ready) throw new Error('旧存档暂时无法读取，已保留待保存内容');
      const built = build();
      const entries = built instanceof Map ? [...built] : Object.entries(built);
      if (!entries.length) return;
      try { await persist(entries, { databaseOnly, preferDatabase, migration, immutablePrefix, guard }); }
      catch (error) {
        if (keepDraft) for (const [key, value] of entries) drafts.set(key, value);
        throw error;
      }
      for (const [key] of entries) drafts.delete(key);
    });
    queue = result.catch(() => {});
    return result;
  }

  function migrate(keys, { strict = false } = {}) {
    return write(() => {
      const entries = {};
      for (const key of keys) {
        if (archived.has(key)) continue;
        try {
          const raw = localCopy(key);
          if (raw !== null) entries[key] = decodeStoredJSON(raw);
        } catch (error) { if (strict) throw error; warn?.(error); }
      }
      return entries;
    }, { databaseOnly:true, keepDraft:false, migration:true });
  }

  function repairOnce(marker, matches, build, { verify = false } = {}) {
    const result = queue.then(async () => {
      if (archived.get(marker) === true) return false;
      const db = await connect();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        const store = tx.objectStore(STORE);
        const previous = new Map();
        const changes = new Map();
        let alreadyRepaired = false;
        tx.oncomplete = () => {
          if (alreadyRepaired) for (const [key, value] of previous) archived.set(key, value);
          for (const [key, value] of changes) archived.set(key, value);
          resolve(!alreadyRepaired && changes.size > 1);
        };
        tx.onabort = () => reject(tx.error || new Error('浏览器取消了旧存档整理'));
        const check = store.get(marker);
        check.onsuccess = () => {
          alreadyRepaired = check.result === true;
          const request = store.openCursor();
          request.onsuccess = () => {
            const cursor = request.result;
            if (cursor) {
              if (matches(cursor.key)) previous.set(cursor.key, cursor.value);
              cursor.continue();
              return;
            }
            try {
              if (!alreadyRepaired) {
                for (const [key, value] of build(previous)) {
                  store.put(value, key);
                  changes.set(key, value);
                  if (!verify) continue;
                  const readback = store.get(key);
                  readback.onsuccess = () => {
                    if (JSON.stringify(readback.result) === JSON.stringify(value)) return;
                    tx.abort();
                    reject(new Error('旧存档写入后的校验失败'));
                  };
                }
                store.put(true, marker);
              }
              changes.set(marker, true);
            } catch (error) {
              tx.abort();
              reject(error);
            }
          };
        };
      });
    });
    queue = result.catch(() => {});
    return result;
  }

  function clear() {
    const result = queue.then(async () => {
      const db = await connect();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.oncomplete = resolve;
        tx.onabort = () => reject(tx.error || new Error('浏览器取消了清理'));
        tx.objectStore(STORE).clear();
      });
      archived.clear();
      drafts.clear();
    });
    queue = result.catch(() => {});
    return result;
  }

  return { hydrate, write, migrate, repairOnce, clear, archived, drafts, readable:() => !!ready };
}

import { writeStoredJSON } from './storage.js?v=4.3.5-content-6';

const DATABASE = 'wanbanXiaowu-content';
const STORE = 'archives';

export function createContentArchive({ openDatabase, getStorage, warn }) {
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
        request.onupgradeneeded = () => {
          if (abandoned) request.transaction.abort();
          else request.result.createObjectStore(STORE);
        };
        request.onerror = () => reject(request.error);
        request.onblocked = () => {
          abandoned = true;
          reject(new Error('浏览器内容数据库暂时被其他页面占用'));
        };
        request.onsuccess = () => {
          const db = request.result;
          if (abandoned) { db.close(); return; }
          db.onversionchange = () => { db.close(); database = null; };
          resolve(db);
        };
      }).catch(error => { database = null; throw error; });
    }
    return database;
  }

  function hydrate() {
    if (!ready) ready = connect().then(db => new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const request = tx.objectStore(STORE).openCursor();
      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor) { archived.set(cursor.key, cursor.value); cursor.continue(); }
      };
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error);
    })).catch(error => {
      ready = null;
      warn?.(error);
    });
    return ready;
  }

  async function persist(entries, databaseOnly) {
    const previous = new Map();
    try {
      const storage = getStorage();
      for (const [key] of entries) previous.set(key, storage.getItem(key));
      if (!databaseOnly && entries.length === 1 && !archived.has(entries[0][0])) {
        const [key, value] = entries[0];
        writeStoredJSON(storage, key, value, { atomic:true });
        return;
      }
    } catch (_) { /* The database does not use the Web Storage quota. */ }

    const db = await connect();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error || new Error('浏览器取消了内容保存'));
      const store = tx.objectStore(STORE);
      try {
        for (const [key, value] of entries) store.put(value, key);
      } catch (error) {
        tx.abort();
        reject(error);
      }
    });
    for (const [key, value] of entries) {
      archived.set(key, value);
      // Only release the legacy copy once the database transaction commits.
      try {
        const storage = getStorage();
        if (previous.get(key) != null && storage.getItem(key) === previous.get(key)) storage.removeItem(key);
      } catch (_) {}
    }
  }

  function write(build, { keepDraft = true, databaseOnly = false } = {}) {
    const result = queue.then(async () => {
      await hydrate();
      const entries = Object.entries(build());
      if (!entries.length) return;
      try { await persist(entries, databaseOnly); }
      catch (error) {
        if (keepDraft) for (const [key, value] of entries) drafts.set(key, value);
        throw error;
      }
      for (const [key] of entries) drafts.delete(key);
    });
    queue = result.catch(() => {});
    return result;
  }

  return { hydrate, write, archived, drafts };
}

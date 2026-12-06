// Adaptador resiliente para localStorage. Mantém a campanha separada das preferências.
export function createStorageAdapter(storageProvider = () => globalThis.localStorage) {
  function getStorage() { try { return storageProvider(); } catch { return null; } }
  return {
    read(key, fallback = null) {
      try { const value = getStorage()?.getItem(key); return value == null ? fallback : JSON.parse(value); }
      catch { return fallback; }
    },
    write(key, value) {
      try { const storage = getStorage(); if (!storage) return false; storage.setItem(key, JSON.stringify(value)); return true; }
      catch { return false; }
    },
    remove(key) { try { getStorage()?.removeItem(key); return true; } catch { return false; } },
    removeMany(keys = []) {
      let ok = true;
      for (const key of keys) { try { getStorage()?.removeItem(key); } catch { ok = false; } }
      return ok;
    },
  };
}

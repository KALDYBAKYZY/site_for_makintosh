import { useCallback, useEffect, useState } from 'react';
import { api, staffApi } from '../api.js';

const TTL = 5 * 60 * 1000;
const KEY = 'kb_catalog';
let memory = null;
let pending = null;

function readCache() {
  if (memory && Date.now() - memory.at < TTL) return memory.items;
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (v && Date.now() - v.at < TTL) {
      memory = v;
      return v.items;
    }
  } catch (e) {}
  return null;
}

function writeCache(items) {
  memory = { at: Date.now(), items };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(memory));
  } catch (e) {}
}

export function invalidateCatalog() {
  memory = null;
  try {
    sessionStorage.removeItem(KEY);
  } catch (e) {}
}

export function loadCatalog(force) {
  const cached = force ? null : readCache();
  if (cached) return Promise.resolve(cached);
  if (!pending) {
    pending = api('getCatalog')
      .then((items) => {
        writeCache(items);
        return items;
      })
      .finally(() => {
        pending = null;
      });
  }
  return pending;
}

export function useCatalog() {
  const [items, setItems] = useState(() => readCache());
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(!items);

  const reload = useCallback((force) => {
    setLoading(true);
    setError(null);
    return loadCatalog(force)
      .then((list) => {
        setItems(list);
        return list;
      })
      .catch((e) => setError(e))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!items) reload(false);
  }, [items, reload]);

  return { items: items || [], loading, error, reload };
}

export function useStaffCatalog() {
  const [data, setData] = useState({ items: [], lowStock: 15 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const reload = useCallback(() => {
    setLoading(true);
    setError(null);
    return staffApi('staffCatalog')
      .then((d) => setData(d))
      .catch((e) => setError(e))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const replace = useCallback((p) => {
    setData((d) => {
      const has = d.items.some((x) => x.art === p.art);
      return { ...d, items: has ? d.items.map((x) => (x.art === p.art ? p : x)) : [...d.items, p] };
    });
    invalidateCatalog();
  }, []);

  return { ...data, loading, error, reload, replace };
}

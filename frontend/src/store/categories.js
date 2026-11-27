import { useSyncExternalStore } from 'react';
import { api, staffApi } from '../api.js';
import { FALLBACK_CATEGORIES } from '../config.js';
import { PALETTE, DEFAULT_BG } from '../utils/colors.js';

const KEY = 'kb_categories';
const TTL = 5 * 60 * 1000;
const listeners = new Set();
let pending = null;

function normalize(list) {
  return (list || [])
    .filter((c) => c && c.code)
    .map((c) => ({ code: c.code, name: c.name || c.code, nameKz: c.nameKz || '', color: c.color || DEFAULT_BG, order: Number(c.order) || 0, hidden: !!c.hidden }))
    .sort((a, b) => a.order - b.order);
}

function build(all, palette, source) {
  const byCode = Object.fromEntries(all.map((c) => [c.code, c]));
  return {
    all,
    visible: all.filter((c) => !c.hidden),
    byCode,
    palette: palette || PALETTE,
    source,
    color: (code) => byCode[code]?.color || DEFAULT_BG
  };
}

function readCache() {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (v && Date.now() - v.at < TTL && Array.isArray(v.items)) return v.items;
  } catch (e) {}
  return null;
}

let state = build(normalize(readCache() || FALLBACK_CATEGORIES), PALETTE, readCache() ? 'cache' : 'fallback');

function emit() {
  listeners.forEach((fn) => fn());
}

function setAll(items, palette, source) {
  state = build(normalize(items), palette || state.palette, source);
  if (source === 'public') {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), items }));
    } catch (e) {}
  }
  emit();
}

export function loadCategories({ force = false, staff = false } = {}) {
  if (!force && !staff && (state.source === 'cache' || state.source === 'public')) return Promise.resolve(state);
  if (pending) return pending;
  const req = staff ? staffApi('staffCategories').then((d) => setAll(d.items, d.palette, 'staff')) : api('getCategories').then((items) => setAll(items, null, 'public'));
  pending = req
    .catch(() => {})
    .then(() => state)
    .finally(() => {
      pending = null;
    });
  return pending;
}

export function upsertCategory(cat) {
  const has = state.all.some((c) => c.code === cat.code);
  const items = has ? state.all.map((c) => (c.code === cat.code ? { ...c, ...cat } : c)) : [...state.all, cat];
  state = build(normalize(items), state.palette, state.source);
  try {
    sessionStorage.removeItem(KEY);
  } catch (e) {}
  emit();
}

export function replaceCategories(items, palette) {
  setAll(items, palette, 'staff');
  try {
    sessionStorage.removeItem(KEY);
  } catch (e) {}
}

function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useCategories() {
  return useSyncExternalStore(subscribe, () => state);
}

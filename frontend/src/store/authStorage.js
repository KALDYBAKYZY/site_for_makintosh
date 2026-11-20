const KEY = 'kb_auth';
const listeners = new Set();

function read() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!v || !v.token || !v.exp || v.exp * 1000 < Date.now() + 30000) return null;
    return v;
  } catch (e) {
    return null;
  }
}

export function getAuth() {
  return read();
}

export function getToken() {
  const a = read();
  return a ? a.token : null;
}

export function decodeJwt(token) {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(part)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(json);
  } catch (e) {
    return null;
  }
}

export function saveAuth(token, user) {
  const info = decodeJwt(token);
  const value = { token, exp: info ? info.exp : 0, user };
  try {
    localStorage.setItem(KEY, JSON.stringify(value));
  } catch (e) {}
  listeners.forEach((fn) => fn(read()));
}

export function clearAuth() {
  try {
    localStorage.removeItem(KEY);
  } catch (e) {}
  listeners.forEach((fn) => fn(null));
}

export function onAuthChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

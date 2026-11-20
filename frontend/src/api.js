import { API_URL } from './config.js';
import { getToken, clearAuth } from './store/authStorage.js';

export class ApiError extends Error {
  constructor(code, message, details) {
    super(message || code);
    this.code = code;
    this.details = details || null;
  }
}

export async function api(action, payload = {}, { staff = false } = {}) {
  if (!API_URL) throw new ApiError('NO_API_URL');
  const body = { action, payload };
  if (staff) {
    const token = getToken();
    if (!token) throw new ApiError('AUTH_REQUIRED');
    body.idToken = token;
  }
  let res;
  try {
    res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
      redirect: 'follow'
    });
  } catch (e) {
    throw new ApiError('NETWORK');
  }
  let json;
  try {
    json = await res.json();
  } catch (e) {
    throw new ApiError('BAD_RESPONSE');
  }
  if (!json.ok) {
    if (['AUTH_INVALID', 'AUTH_EXPIRED', 'NOT_STAFF'].includes(json.code)) clearAuth();
    throw new ApiError(json.code, json.message, json.details);
  }
  return json.data;
}

export const staffApi = (action, payload) => api(action, payload, { staff: true });

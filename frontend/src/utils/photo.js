import { CLOUD_NAME } from '../config.js';

export function photoUrl(photo, width = 600) {
  if (!photo) return '';
  if (/^https?:\/\//.test(photo)) return photo;
  return `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/f_auto,q_auto,c_limit,w_${width}/${photo}`;
}

export async function uploadPhoto(file, sign) {
  const form = new FormData();
  form.append('file', file);
  form.append('api_key', sign.apiKey);
  form.append('timestamp', sign.timestamp);
  form.append('signature', sign.signature);
  form.append('public_id', sign.publicId);
  form.append('overwrite', 'true');
  const res = await fetch(`https://api.cloudinary.com/v1_1/${sign.cloudName}/image/upload`, { method: 'POST', body: form });
  const json = await res.json();
  if (!res.ok || json.error) throw new Error(json.error?.message || 'UPLOAD_FAILED');
  return `v${json.version}/${json.public_id}`;
}

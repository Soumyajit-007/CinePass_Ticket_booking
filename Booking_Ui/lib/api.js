const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');
export const API_ORIGIN = API_URL.replace(/\/api$/, '');

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

export async function api(path, { token, ...options } = {}) {
  const headers = new Headers(options.headers || {});
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  let response;
  try { response = await fetch(`${API_URL}${path}`, { ...options, headers, cache: 'no-store' }); }
  catch { throw new ApiError('Could not reach CinePass. Check that the API is running.', 0); }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(data.message || 'Something went wrong.', response.status);
  return data;
}

export async function downloadTicket(bookingId, token) {
  let response;
  try {
    response = await fetch(`${API_URL}/bookings/${bookingId}/ticket.pdf`, {
      headers: { Authorization: `Bearer ${token}` }, cache: 'no-store'
    });
  } catch {
    throw new ApiError('Could not reach CinePass. Check that the API is running.', 0);
  }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new ApiError(data.message || 'Could not download this ticket.', response.status);
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = response.headers.get('Content-Disposition')?.match(/filename="?([^";]+)"?/i)?.[1] || 'cinepass-ticket.pdf';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function getPrivateImage(path, token) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
  } catch {
    throw new ApiError('Could not load the image. Check that the API is running.', 0);
  }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new ApiError(data.message || 'Could not load this image.', response.status);
  }
  return URL.createObjectURL(await response.blob());
}

export function getSession() {
  if (typeof window === 'undefined') return null;
  try { return JSON.parse(localStorage.getItem('cinepass-session') || 'null'); } catch { return null; }
}

export function saveSession(session) { localStorage.setItem('cinepass-session', JSON.stringify(session)); }
export function clearSession() { localStorage.removeItem('cinepass-session'); }
export function assetUrl(path) { return path?.startsWith('/') ? `${API_ORIGIN}${path}` : path; }
export const formatDate = value => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
export const formatDay = value => new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date(value));

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { ToastProvider } from './components/ui/Toast';
import { applyTheme } from './theme';

// Set the theme before the first paint
applyTheme();

/**
 * Turns whatever the tester pasted (the token, or the whole link) into the bare token.
 * Tokens are hex; anything else (a "…" from a shortened link, curly quotes, invisible spaces) is
 * dropped. A non-ASCII character in a request header makes the browser refuse to send ANY request.
 */
export function normalizeLanToken(input: string): string {
  let raw = (input || '').trim();
  const fromLink = raw.match(/[?&]token=([^&#\s]+)/i);
  if (fromLink) {
    try {
      raw = decodeURIComponent(fromLink[1]);
    } catch {
      raw = fromLink[1];
    }
  }
  return raw.replace(/[^A-Za-z0-9_-]/g, '');
}

function clearLanToken(): void {
  try {
    localStorage.removeItem('orgwright_token');
    sessionStorage.removeItem('orgwright_token');
  } catch {}
  document.cookie = 'orgwright_token=; path=/; max-age=0; SameSite=Lax';
}

export function getSavedLanToken(): string {
  let saved = '';
  try {
    saved = localStorage.getItem('orgwright_token') || sessionStorage.getItem('orgwright_token') || '';
  } catch {}
  if (!saved) {
    const match = document.cookie.split(';').map(c => c.trim()).find(c => c.startsWith('orgwright_token='));
    try {
      saved = match ? decodeURIComponent(match.slice('orgwright_token='.length)) : '';
    } catch {
      saved = '';
    }
  }
  const clean = normalizeLanToken(saved);
  // A token saved before this check existed may hold stray characters: repair or drop it
  if (saved && clean !== saved) {
    if (clean) saveLanToken(clean);
    else clearLanToken();
  }
  return clean;
}

export function saveLanToken(token: string): void {
  const clean = normalizeLanToken(token);
  if (!clean) return;
  try {
    localStorage.setItem('orgwright_token', clean);
    sessionStorage.setItem('orgwright_token', clean);
  } catch {}
  document.cookie = `orgwright_token=${encodeURIComponent(clean)}; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax`;
}

// 1. Ingest LAN access token from URL query string if provided
(() => {
  const url = new URL(window.location.href);
  const token = url.searchParams.get('token');
  if (token) {
    saveLanToken(token);
    url.searchParams.delete('token');
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  }
})();

// 2. Monkey-patch window.fetch to automatically include x-orgwright-token header and credentials
const originalFetch = window.fetch;
window.fetch = async function (input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const token = getSavedLanToken();
  if (token) {
    init = init || {};
    const headers = new Headers(init.headers || {});
    if (!headers.has('x-orgwright-token')) {
      headers.set('x-orgwright-token', token);
    }
    init.headers = headers;
    if (!init.credentials) {
      init.credentials = 'include';
    }
  }

  const response = await originalFetch(input, init);

  if (response.status === 401) {
    // Clone response to inspect if it is a missing token error
    try {
      const cloned = response.clone();
      const body = await cloned.json();
      if (body?.error && typeof body.error === 'string' && body.error.includes('access token')) {
        window.dispatchEvent(new CustomEvent('orgwright:token-required', { detail: { message: body.error } }));
      }
    } catch {}
  }

  return response;
};

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ToastProvider>
      <App />
    </ToastProvider>
  </React.StrictMode>
);

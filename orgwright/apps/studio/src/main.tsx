import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { ToastProvider } from './components/ui/Toast';
import { applyTheme } from './theme';

// Set the theme before the first paint
applyTheme();

// LAN links look like http://<ip>:5173/?token=...  Keep the token as a cookie (sent automatically with
// every /api request, screenshot and live-view connection) and take it out of the address bar.
(() => {
  const url = new URL(window.location.href);
  const token = url.searchParams.get('token');
  if (!token) return;
  document.cookie = `orgwright_token=${encodeURIComponent(token)}; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Strict`;
  url.searchParams.delete('token');
  window.history.replaceState(null, '', url.pathname + url.search + url.hash);
})();

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ToastProvider>
      <App />
    </ToastProvider>
  </React.StrictMode>
);

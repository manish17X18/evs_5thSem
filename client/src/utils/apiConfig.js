const isLocalHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

export const API_BASE =
  import.meta.env.VITE_SOCKET_URL ||
  (isLocalHost ? 'http://localhost:4000' : 'https://evs-5thsem.onrender.com');

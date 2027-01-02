// API em produção (já publicada). Troque aqui se a URL mudar.
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'https://ebd2-0-mvp.onrender.com/api/v1';

export const API_ROOT_URL = API_BASE_URL.replace(/\/api\/v1\/?$/, '');

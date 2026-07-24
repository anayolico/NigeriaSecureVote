export const FASTAPI_BASE_URL = (import.meta.env.VITE_FASTAPI_URL || 'http://localhost:8000').replace(/\/$/, '');
export const WS_BASE_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws/live-results';
export const NODE_API_BASE_URL = (import.meta.env.VITE_NODE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

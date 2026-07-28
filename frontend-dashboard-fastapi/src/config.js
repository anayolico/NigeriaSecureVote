export const FASTAPI_BASE_URL = (import.meta.env.VITE_FASTAPI_URL || 'http://localhost:8000').replace(/\/$/, '');

let rawWs = import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws/live-results';
if (typeof window !== 'undefined' && window.location.protocol === 'https:' && rawWs.startsWith('ws://')) {
  rawWs = rawWs.replace(/^ws:\/\//, 'wss://');
}
export const WS_BASE_URL = rawWs.replace(/([^:]\/)\/+/g, "$1");

export const NODE_API_BASE_URL = (import.meta.env.VITE_NODE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

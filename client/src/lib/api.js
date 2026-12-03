import { getAuthHeaders } from './auth.js';

const rawApiBase =
  import.meta.env.VITE_API_URL || import.meta.env.VITE_SERVER_URL || '';
const API_BASE = rawApiBase.replace(/\/+$/, '');

async function requestJson(path, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
        ...(options.headers || {}),
      },
      signal: controller.signal,
    });

    let payload = null;
    try {
      payload = await res.json();
    } catch {
      payload = null;
    }

    if (!res.ok) {
      const errMessage =
        payload?.error?.message || payload?.message || `HTTP ${res.status}`;
      return {
        ok: false,
        status: res.status,
        data: null,
        error: errMessage,
        code: payload?.error?.code || 'REQUEST_FAILED',
        details: payload?.error?.details || [],
      };
    }

    const unwrapped =
      payload && typeof payload === 'object' && 'success' in payload && 'data' in payload
        ? payload.data
        : payload;

    return {
      ok: true,
      status: res.status,
      data: unwrapped,
      message: payload?.message || null,
      error: null,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      data: null,
      error: err.name === 'AbortError' ? 'Request timed out' : 'Backend unavailable',
      code: 'NETWORK_ERROR',
      details: [],
    };
  } finally {
    clearTimeout(timeout);
  }
}

export const api = {
  // Auth
  register: (payload) =>
    requestJson('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload) =>
    requestJson('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  guestLogin: (payload) =>
    requestJson('/api/v1/auth/guest', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getMe: () => requestJson('/api/v1/auth/me'),

  // Health & Home summaries
  getHealth: () => requestJson('/api/v1/health'),
  getTodayTop: async () => {
    const res = await requestJson('/api/v1/leaderboard?period=daily&mode=all&limit=5');
    if (!res.ok) return res;
    const mapped = (res.data?.items || []).map((entry) => ({
      ...entry,
      netWpm: entry.bestNetWpm ?? entry.netWpm,
    }));
    return { ...res, data: mapped };
  },
  getOnlineCount: () => requestJson('/api/rooms/stats'),

  // Leaderboard
  getLeaderboard: ({ period = 'daily', mode = 'all', page = 1, limit = 20 } = {}) =>
    requestJson(
      `/api/v1/leaderboard?period=${encodeURIComponent(period)}&mode=${encodeURIComponent(mode)}&page=${page}&limit=${limit}`,
    ),

  // Users & Profile
  getUserProfile: (username) =>
    requestJson(`/api/v1/users/${encodeURIComponent(username)}/stats`),
  getWeakKeys: () => requestJson('/api/v1/users/me/weak-keys'),

  // Texts
  getTexts: ({ mode = 'all', difficulty = 'all', page = 1, limit = 20 } = {}) =>
    requestJson(
      `/api/v1/texts?mode=${encodeURIComponent(mode)}&difficulty=${encodeURIComponent(difficulty)}&page=${page}&limit=${limit}`,
    ),
  submitText: (payload) =>
    requestJson('/api/v1/texts', {
      method: 'POST',
      body: JSON.stringify({
        body: payload.body ?? payload.text,
        mode: payload.mode,
        difficulty: payload.difficulty,
        source: payload.source,
      }),
    }),

  // Admin
  getAdminMetrics: () => requestJson('/api/v1/admin/metrics'),
  getAdminTexts: ({ status = 'all', page = 1, limit = 20 } = {}) =>
    requestJson(
      `/api/v1/admin/texts?status=${encodeURIComponent(status)}&page=${page}&limit=${limit}`,
    ),
  updateAdminText: (id, payload) =>
    requestJson(`/api/v1/admin/texts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  getAdminUsers: ({ search = '', page = 1, limit = 20 } = {}) =>
    requestJson(
      `/api/v1/admin/users?search=${encodeURIComponent(search)}&page=${page}&limit=${limit}`,
    ),
  updateAdminUserBan: (id, isBanned) =>
    requestJson(`/api/v1/admin/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ isBanned }),
    }),
  getAdminOverview: () => requestJson('/api/v1/admin/metrics'),
};

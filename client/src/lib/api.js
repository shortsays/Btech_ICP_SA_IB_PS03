const rawApiBase =
  import.meta.env.VITE_API_URL || import.meta.env.VITE_SERVER_URL || '';
const API_BASE = rawApiBase.replace(/\/+$/, '');

async function requestJson(path, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      signal: controller.signal,
      ...options,
    });

    if (!res.ok) {
      return { ok: false, status: res.status, data: null, error: `HTTP ${res.status}` };
    }

    const data = await res.json();
    return { ok: true, status: res.status, data, error: null };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      data: null,
      error: err.name === 'AbortError' ? 'Request timed out' : 'Backend unavailable',
    };
  } finally {
    clearTimeout(timeout);
  }
}

export const api = {
  getTodayTop: () => requestJson('/api/leaderboard/today'),
  getLeaderboard: ({ period = 'daily', mode = 'all', limit = 10 } = {}) =>
    requestJson(
      `/api/v1/leaderboard?period=${encodeURIComponent(period)}&mode=${encodeURIComponent(mode)}&limit=${limit}`
    ),
  getOnlineCount: () => requestJson('/api/rooms/stats'),
  getUserProfile: (username) => requestJson(`/api/users/${encodeURIComponent(username)}`),
  submitText: (payload) =>
    requestJson('/api/texts', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getAdminOverview: () => requestJson('/api/admin/overview'),
};

import { useCallback, useEffect, useState } from 'react';

const TOKEN_KEY = 'mylearn_token';
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

export async function api(path, { method = 'GET', body, keepalive } = {}) {
  const token = getToken();
  const res = await fetch('/api' + path, {
    method,
    keepalive,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !path.startsWith('/auth/')) {
    setToken(null);
    window.location.href = '/login';
  }
  if (!res.ok) {
    const err = new Error(data.error || 'Có lỗi xảy ra, vui lòng thử lại');
    err.status = res.status;
    throw err;
  }
  return data;
}

/** Hook tải dữ liệu: const { data, loading, error, reload } = useApi('/courses') */
export function useApi(path) {
  const [state, setState] = useState({ data: null, loading: !!path, error: null });

  const load = useCallback(async () => {
    if (!path) return;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await api(path);
      setState({ data, loading: false, error: null });
    } catch (e) {
      setState({ data: null, loading: false, error: e.message });
    }
  }, [path]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}

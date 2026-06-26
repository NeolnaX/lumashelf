export interface User {
  id: number;
  username: string;
  role: 'user' | 'admin';
  disabled?: number;
  created_at?: string;
}

export interface ShelfItem {
  id: number;
  user_id: number;
  username?: string;
  title: string;
  type: string;
  status: string;
  rating: number;
  cover_url: string;
  priority: string;
  source_url: string;
  finish_date: string;
  note: string;
  created_at: string;
  updated_at: string;
}

export interface ItemPayload {
  title: string;
  type: string;
  status: string;
  rating: number;
  cover_url: string;
  priority: string;
  source_url: string;
  finish_date: string;
  note: string;
}

const tokenKey = 'lumashelf_token';

export function getToken() {
  return localStorage.getItem(tokenKey);
}

export function setToken(token: string) {
  localStorage.setItem(tokenKey, token);
}

export function clearToken() {
  localStorage.removeItem(tokenKey);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(path, { ...options, headers });
  const data = (await response.json().catch(() => ({}))) as { message?: string };
  if (!response.ok) throw new Error(data.message || '请求失败');
  return data as T;
}

export const api = {
  register: (body: { username: string; password: string }) =>
    request<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(body)
    }),
  login: (body: { username: string; password: string }) =>
    request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(body)
    }),
  me: () => request<{ user: User }>('/api/auth/me'),
  listItems: (params = '') => request<{ items: ShelfItem[] }>(`/api/items${params}`),
  createItem: (body: ItemPayload) =>
    request<{ item: ShelfItem }>('/api/items', { method: 'POST', body: JSON.stringify(body) }),
  updateItem: (id: number, body: ItemPayload) =>
    request<{ item: ShelfItem }>(`/api/items/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteItem: (id: number) => request<{ ok: true }>(`/api/items/${id}`, { method: 'DELETE' }),
  adminUsers: () => request<{ users: User[] }>('/api/admin/users'),
  adminItems: () => request<{ items: ShelfItem[] }>('/api/admin/items'),
  updateUser: (id: number, body: { role: 'user' | 'admin'; disabled: boolean }) =>
    request<{ user: User }>(`/api/admin/users/${id}`, { method: 'PUT', body: JSON.stringify(body) })
};

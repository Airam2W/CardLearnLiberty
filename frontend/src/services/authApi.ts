const API = import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000';
const TOKEN_KEY = 'cll-auth-token';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export async function registerUser(payload: { name: string; email: string; password: string }): Promise<AuthUser> {
  const res = await fetch(`${API}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Error al registrar');
  localStorage.setItem(TOKEN_KEY, data.token);
  return data.user;
}

export async function loginUser(payload: { email: string; password: string }): Promise<AuthUser> {
  const res = await fetch(`${API}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Error al iniciar sesión');
  localStorage.setItem(TOKEN_KEY, data.token);
  return data.user;
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return null;

  const res = await fetch(`${API}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    localStorage.removeItem(TOKEN_KEY);
    return null;
  }
  const data = await res.json();
  return data.user;
}

export function logoutUser() {
  localStorage.removeItem(TOKEN_KEY);
}

export const API = import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000';

const TOKEN_KEY = 'cll-auth-token';
let memoryToken: string | null = null; // Used when storage is unavailable.

function readToken() {
  try { return localStorage.getItem(TOKEN_KEY) } catch { return memoryToken }
}

function writeToken(token: string | null) {
  memoryToken = token;
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch { /* Storage may be unavailable. */ }
}

export const hasSession = () => Boolean(readToken());

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export class SessionExpiredError extends Error {}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  const token = readToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${API}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (data.code === 'SESSION_EXPIRED') {
      writeToken(null);
      throw new SessionExpiredError(data.message);
    }
    throw new ApiError(data.message || 'Error', res.status);
  }
  return data as T;
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  if (!readToken()) return null;
  try {
    return (await request<{ user: AuthUser }>('/api/auth/me')).user;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 404)) {
      writeToken(null);
      return null;
    }
    throw error;
  }
}

async function startSession(path: string, payload: object): Promise<AuthUser> {
  const data = await request<{ token: string; user: AuthUser }>(path, 'POST', payload);
  writeToken(data.token);
  return data.user;
}

export const registerUser = (payload: { name: string; email: string; password: string }) =>
  startSession('/api/auth/register', payload);

export const loginUser = (payload: { email: string; password: string }) =>
  startSession('/api/auth/login', payload);

export function logoutUser() {
  writeToken(null);
}

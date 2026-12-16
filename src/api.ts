const baseUrl = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

export interface Page<T> {
  items: T[];
  total: number;
}

export interface Direction {
  id: number;
  slug: string;
  name: string;
}

export interface Material {
  id: number;
  title: string;
  description: string;
  url: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  direction: Direction;
}

export interface Program {
  id: number;
  title: string;
  description: string;
  direction: Direction;
}

export interface ProgramDetail extends Program {
  items: Array<{ material: Material; position: number }>;
}

export interface Trajectory {
  id: number;
  title: string;
  description: string;
  total_items: number;
  completed_items: number;
  progress_percent: number;
}

export interface TrajectoryDetail extends Trajectory {
  items: Array<{ material: Material; position: number; completed_at: string | null }>;
}

export interface User {
  id: number;
  email: string;
  username: string;
}

type Options = RequestInit & { token?: string; json?: unknown };

export async function api<T>(path: string, { token, json, ...options }: Options = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (json !== undefined) headers.set('Content-Type', 'application/json');
  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers,
      body: json === undefined ? options.body : JSON.stringify(json),
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new Error('Сервер недоступен. Проверьте подключение и повторите.', { cause: error });
  }
  if (!response.ok) {
    if (response.status === 401 && token) window.dispatchEvent(new Event('contentica:session-expired'));
    const body = await response.json().catch(() => null);
    throw new Error(typeof body?.detail === 'string' ? body.detail : `Ошибка сервера (${response.status})`);
  }
  return response.status === 204 ? undefined as T : response.json() as Promise<T>;
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Не удалось выполнить запрос';
}

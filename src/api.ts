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
  tags: string[];
  format: 'article' | 'video' | 'course' | 'book';
  level: 'beginner' | 'intermediate' | 'advanced';
  direction: Direction;
}

export interface Trajectory {
  source_program_id: number | null;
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

export interface Program {
  id: number;
  title: string;
  description: string;
  level: Material['level'];
  direction: Direction;
  total_items: number;
  tags: string[];
}

export interface ProgramDetail extends Program {
  items: Array<{ material: Material; position: number }>;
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
    if (response.status === 401 && token) {
      window.dispatchEvent(new CustomEvent('contentica:session-expired', { detail: token }));
    }
    const body = await response.json().catch(() => null);
    if (path === '/auth/register' && response.status === 422) {
      throw new Error('Проверьте адрес электронной почты, имя и длину пароля.');
    }
    throw new Error(typeof body?.detail === 'string' ? body.detail : `Ошибка сервера (${response.status})`);
  }
  return response.status === 204 ? undefined as T : response.json() as Promise<T>;
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Не удалось выполнить запрос';
}

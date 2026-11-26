export interface Todo {
  id: number
  title: string
  completed: boolean
  created_at: string
  updated_at: string
}

const BASE = import.meta.env.VITE_API_URL ?? '/api'

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.message ?? `Request failed (${res.status})`)
  }
  return res.status === 204 ? (undefined as T) : res.json()
}

export const api = {
  list: () => request<Todo[]>('/todos'),
  create: (title: string) => request<Todo>('/todos', { method: 'POST', body: JSON.stringify({ title }) }),
  update: (id: number, data: Partial<Pick<Todo, 'title' | 'completed'>>) =>
    request<Todo>(`/todos/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (id: number) => request<void>(`/todos/${id}`, { method: 'DELETE' })
}

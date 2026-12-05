export type Language = 'en' | 'kn';

export interface Source {
  id: string;
  title: string;
  url: string;
  excerpt?: string;
  language: Language;
  page?: number | string | null;
}

export interface ChatResult {
  answer: string;
  language: Language;
  status: 'answered' | 'insufficient_evidence' | 'model_unavailable' | 'rejected';
  citations: Source[];
  tools: { name: string; summary: string; status?: string; origin?: string }[];
  model: string;
  latency_ms: number;
  usage?: { input_tokens?: number | null; output_tokens?: number | null; context_window?: number | null } | null;
  provider?: string | null;
  answer_mode?: 'generated' | 'extractive' | 'tool' | null;
}

export interface SystemStatus {
  status: 'ready' | 'degraded';
  chat_model: string;
  embedding_model: string;
  ollama_available: boolean;
  chat_model_available: boolean;
  embedding_model_available: boolean;
  documents: number;
  index_ready: boolean;
  weather_available: boolean;
  context_window: number;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, init);
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return response.json() as Promise<T>;
}

export function askQuestion(question: string, language: Language, signal: AbortSignal) {
  return request<ChatResult>('/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, language }),
    signal,
  });
}

export function fetchStatus(signal?: AbortSignal) {
  return request<SystemStatus>('/status', { signal });
}

export function fetchSources(signal?: AbortSignal) {
  return request<{ sources: Source[] }>('/sources', { signal });
}

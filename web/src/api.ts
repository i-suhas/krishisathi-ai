export type Language = 'en' | 'kn';

export interface Source {
  id: string;
  title: string;
  url: string;
  excerpt?: string;
  language: Language;
  page?: number | string | null;
}

export interface Evidence {
  id: string;
  text: string;
  source_id: string;
  title: string;
  url: string;
  page?: number | string | null;
  language: Language;
}

export type FieldTopic = 'paddy_water' | 'ragi_soil' | 'drip_check' | 'soil_test' | 'compost_check';
export type FieldCity = 'bengaluru' | 'mysuru' | 'mandya' | 'dharwad' | 'shivamogga';

interface WeatherObservation {
  city: string;
  temperature_c: number;
  precipitation_mm: number;
  wind_kmh: number;
  time: string;
}

export interface FieldBriefResult {
  topic: FieldTopic;
  language: Language;
  steps: Evidence[];
  sources: Source[];
  weather: WeatherObservation | null;
  weather_status: 'not_requested' | 'available' | 'unavailable';
}

export interface ChatResult {
  answer: string;
  language: Language;
  status: 'answered' | 'insufficient_evidence' | 'model_unavailable' | 'rejected';
  citations: Source[];
  evidence?: Evidence[];
  clarification?: string | null;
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

export function createFieldBrief(topic: FieldTopic, city: FieldCity | '', language: Language, signal: AbortSignal) {
  return request<FieldBriefResult>('/field-brief', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topic, city: city || undefined, language }),
    signal,
  });
}

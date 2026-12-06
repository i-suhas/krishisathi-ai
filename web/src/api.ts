export type Language = 'en' | 'kn';

export interface Source {
  id: string;
  title: string;
  url: string;
  excerpt?: string;
  language: Language;
  page?: number | string | null;
  origin?: 'upload';
  document_id?: string;
}

export interface Evidence {
  id: string;
  text: string;
  source_id: string;
  title: string;
  url: string;
  page?: number | string | null;
  language: Language;
  origin?: 'upload';
  document_id?: string;
}

export interface UploadedResource {
  id: string;
  title: string;
  filename: string;
  language: Language;
  media_type: string;
  uploaded_at: string;
  page_count: number;
  chunk_count: number;
  bytes: number;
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

export interface MarketPriceRow {
  commodity: string;
  variety: string | null;
  district: string;
  market: string;
  reported_date: string;
  unit: string;
  currency: string;
  min_price: number | null;
  max_price: number | null;
  modal_price: number | null;
  price_type?: 'weighted_modal' | 'modal';
  is_stale?: boolean;
}

export interface MarketPricesResult {
  status: 'ok' | 'empty' | 'unavailable' | 'stale';
  provider: { name: string; url: string };
  checked_at: string;
  rows: MarketPriceRow[];
  message: string | null;
}

export interface MarketOptions {
  commodities: string[];
  districts: string[];
}

export class AtlasRequestError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const libraryStorageKey = 'nela-library';
const libraryKeyPattern = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;

function libraryKey(create = false): string | null {
  try {
    const stored = localStorage.getItem(libraryStorageKey);
    if (stored && libraryKeyPattern.test(stored)) return stored;
    if (create && typeof globalThis.crypto?.randomUUID === 'function') {
      const key = globalThis.crypto.randomUUID();
      localStorage.setItem(libraryStorageKey, key);
      return key;
    }
  } catch { /* Built-in references remain available if browser storage is blocked. */ }
  return null;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, init);
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const detail = typeof body?.detail === 'string' ? body.detail : `Request failed (${response.status})`;
    throw new AtlasRequestError(response.status, detail);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export function askQuestion(question: string, language: Language, signal: AbortSignal, documentId?: string) {
  const key = libraryKey();
  const headers = new Headers({ 'Content-Type': 'application/json' });
  if (key) headers.set('X-Atlas-Library', key);
  return request<ChatResult>('/chat', {
    method: 'POST',
    headers,
    body: JSON.stringify({ question, language, document_id: documentId }),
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

export function fetchMarketPrices(commodity: string, district: string, signal: AbortSignal) {
  const query = new URLSearchParams({ commodity });
  if (district) query.set('district', district);
  return request<MarketPricesResult>(`/market-prices?${query}`, { signal });
}

export function fetchMarketOptions(signal: AbortSignal) {
  return request<MarketOptions>('/market-options', { signal });
}

export function fetchUploads(signal: AbortSignal) {
  const key = libraryKey();
  return key ? request<{ documents: UploadedResource[] }>('/uploads', { headers: { 'X-Atlas-Library': key }, signal })
    : Promise.resolve({ documents: [] as UploadedResource[] });
}

export async function uploadResource(file: File, title: string, language: Language | 'auto', signal: AbortSignal) {
  const key = libraryKey(true);
  if (!key) throw new AtlasRequestError(0, 'Enable browser storage to add a resource.');
  const body = new FormData();
  body.append('file', file);
  if (title.trim()) body.append('title', title.trim());
  body.append('language', language);
  return request<UploadedResource>('/uploads', { method: 'POST', headers: { 'X-Atlas-Library': key }, body, signal });
}

export async function deleteResource(id: string, signal: AbortSignal) {
  const key = libraryKey();
  if (!key) throw new AtlasRequestError(0, 'Enable browser storage to open your resources.');
  return request<void>(`/uploads/${encodeURIComponent(id)}`, { method: 'DELETE', headers: { 'X-Atlas-Library': key }, signal });
}

import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://192.168.0.8:5556';

const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
});

// === Types ===

export interface Airport {
  id: number;
  iata_code: string;
  name: string;
  city: string;
  country: string;
  is_international: boolean;
}

export interface DestinationGroup {
  id: number;
  name: string;
  description: string;
  icon: string;
  airports: Airport[];
}

export interface AlertSchedule {
  id?: number;
  direction: 'outbound' | 'return';
  day_of_week: number;
  time_start: string;
  time_end: string;
}

export interface AlertDestination {
  id?: number;
  airport_id?: number | null;
  group_id?: number | null;
  airport?: Airport | null;
  group?: DestinationGroup | null;
}

export interface Alert {
  id: number;
  name: string;
  is_active: boolean;
  price_limit: number;
  max_stops: number;
  search_months_ahead: number;
  origins: Airport[];
  destinations: AlertDestination[];
  schedules: AlertSchedule[];
  created_at: string;
  updated_at: string;
}

export interface Price {
  id: number;
  price: number;
  currency: string;
  source: string;
  agency?: string;
  booking_url?: string;
  scraped_at: string;
}

export interface Flight {
  id: number;
  origin_iata: string;
  destination_iata: string;
  departure_date: string;
  departure_time: string;
  arrival_time: string;
  airline: string;
  stops: number;
  direction: 'outbound' | 'return';
  prices: Price[];
}

export interface AppSetting {
  id: number;
  key: string;
  value: string;
  description: string;
}

export interface ScrapingLog {
  id: number;
  source: string;
  status: string;
  message: string;
  duration_ms: number;
  flights_found: number;
  executed_at: string;
}

// === API calls ===

export const airportsApi = {
  search: (q?: string, type?: string) =>
    api.get<Airport[]>('/airports', { params: { search: q, type } }).then((r) => r.data),
};

export const groupsApi = {
  list: () => api.get<DestinationGroup[]>('/destination-groups').then((r) => r.data),
  get: (id: number) => api.get<DestinationGroup>(`/destination-groups/${id}`).then((r) => r.data),
  create: (data: { name: string; description?: string; icon?: string; airport_ids: number[] }) =>
    api.post<DestinationGroup>('/destination-groups', data).then((r) => r.data),
  update: (id: number, data: { name?: string; description?: string; icon?: string; airport_ids?: number[] }) =>
    api.put<DestinationGroup>(`/destination-groups/${id}`, data).then((r) => r.data),
  remove: (id: number) => api.delete(`/destination-groups/${id}`),
};

export const alertsApi = {
  list: () => api.get<Alert[]>('/alerts').then((r) => r.data),
  get: (id: number) => api.get<Alert>(`/alerts/${id}`).then((r) => r.data),
  create: (data: any) => api.post<Alert>('/alerts', data).then((r) => r.data),
  update: (id: number, data: any) => api.put<Alert>(`/alerts/${id}`, data).then((r) => r.data),
  toggle: (id: number) => api.patch<Alert>(`/alerts/${id}/toggle`).then((r) => r.data),
  remove: (id: number) => api.delete(`/alerts/${id}`),
  flights: (id: number) => api.get<Flight[]>(`/alerts/${id}/flights`).then((r) => r.data),
  bestPrice: (id: number) => api.get<Price | null>(`/alerts/${id}/flights/best-price`).then((r) => r.data),
};

export const settingsApi = {
  list: () => api.get<AppSetting[]>('/settings').then((r) => r.data),
  get: (key: string) => api.get<AppSetting>(`/settings/${key}`).then((r) => r.data),
  update: (key: string, value: string) =>
    api.put<AppSetting>(`/settings/${key}`, { value }).then((r) => r.data),
};

export const scrapingApi = {
  logs: (limit = 50) => api.get<ScrapingLog[]>('/scraping/logs', { params: { limit } }).then((r) => r.data),
  run: () => api.post('/scraping/run').then((r) => r.data),
  runAlert: (alertId: number) => api.post(`/scraping/run/${alertId}`).then((r) => r.data),
};

export default api;

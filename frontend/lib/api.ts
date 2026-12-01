export const API_URL = (process.env.NEXT_PUBLIC_API_URL || '/').replace(/\/$/, '');

export async function apiFetch(path: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers);
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  if (token) headers.set('Authorization', 'Bearer ' + token);
  if (options.body) headers.set('Content-Type', 'application/json');
  try {
    const response = await fetch(API_URL + path, {
      ...options,
      headers,
      cache: 'no-store',
      signal: options.signal || AbortSignal.timeout(18000),
    });
    if (
      response.status === 401 &&
      typeof window !== 'undefined' &&
      !['/login', '/register'].includes(window.location.pathname)
    ) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return response;
  } catch (error) {
    if (error instanceof DOMException && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
      throw new Error('The request timed out. Your saved trips are safe — please try again.');
    }
    throw new Error('Unable to reach the Wandiamo backend. Check that the API server is running.');
  }
}

export async function errorMessage(response: Response): Promise<string> {
  try {
    const body = await response.json();
    if (typeof body.detail === 'string') return body.detail;
    if (Array.isArray(body.detail)) {
      return body.detail
        .map((item: { msg?: string }) => (item.msg || 'Invalid value').replace(/^Value error,\s*/i, ''))
        .join('. ');
    }
    return 'Something went wrong. Please try again.';
  } catch {
    return 'Something went wrong. Please try again.';
  }
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await apiFetch(path, options);
  if (!response.ok) throw new Error(await errorMessage(response));
  if (response.status === 204) return undefined as T;
  return response.json();
}

export const money = (value?: number | null) =>
  value == null
    ? 'Not set'
    : new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);

export const niceDate = (value?: string | null) => {
  if (!value) return 'Date not set';
  const parsed = new Date(value + 'T12:00:00');
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(parsed);
};

export type User = { id: number; name: string; email: string; preferences: Record<string, string> };
export type Expense = { id: string; title: string; category: string; amount: number; paid_by: string };
export type ChatMessage = { role: 'user' | 'assistant'; content: string; at: string };
export type Workspace = {
  title?: string;
  checked?: string[];
  notes?: string;
  expenses?: Expense[];
  chat?: ChatMessage[];
  advice?: ChatMessage[];
};
export type Trip = {
  id: number;
  user_id: number;
  destination: string;
  origin: string | null;
  travel_mode: string;
  start_date: string;
  end_date: string;
  travelers: number;
  budget: number | null;
  interests: string;
  trip_brief: string;
  plan_json: string | null;
  created_at: string;
  status: string;
  workspace: Workspace;
  public_slug: string | null;
};
export type Activity = {
  time: string;
  activity: string;
  location: string;
  cost: number;
  description?: string;
  travel_tip?: string;
};
export type Day = {
  day: number;
  date: string;
  title: string;
  activities: Activity[];
  day_cost: number;
  notes?: string;
  overnight?: string;
};
export type Plan = {
  route_summary?: string;
  timing_notes?: string;
  journey?: {
    title: string;
    mode: string;
    route: string;
    departure_window: string;
    duration: string;
    estimated_cost: number;
    booking_tip: string;
  }[];
  budget_line_items?: {
    category: string;
    item: string;
    quantity: number;
    unit_cost: number;
    total: number;
    notes: string;
  }[];
  booking_checklist?: string[];
  alternatives?: string[];
  summary: string;
  days: Day[];
  stay_recommendations: {
    area: string;
    stay_type: string;
    description: string;
    estimated_cost_per_night: number;
    booking_tip: string;
  }[];
  transport_options: {
    mode: string;
    description: string;
    estimated_cost: number;
    booking_tip: string;
  }[];
  budget_breakdown: Record<string, number>;
  tips: string[];
  packing_list: string[];
  booking_guidance: string;
  _meta?: { source: 'gemini' | 'sample'; model?: string; reason?: string };
};

export function parsePlan(trip: { plan_json: string | null; start_date: string; destination: string }): Plan | null {
  if (!trip.plan_json) return null;
  try {
    const p = JSON.parse(trip.plan_json);
    if (!p || typeof p !== 'object') return null;
    const baseTime = new Date(trip.start_date + 'T12:00:00').getTime();
    return {
      ...p,
      summary: p.summary || '',
      packing_list: Array.isArray(p.packing_list) ? p.packing_list : [],
      stay_recommendations: Array.isArray(p.stay_recommendations) ? p.stay_recommendations : [],
      transport_options: Array.isArray(p.transport_options) ? p.transport_options : [],
      tips: Array.isArray(p.tips) ? p.tips : [],
      budget_breakdown: p.budget_breakdown && typeof p.budget_breakdown === 'object' ? p.budget_breakdown : {},
      booking_guidance: p.booking_guidance || '',
      days: (Array.isArray(p.days) ? p.days : []).map((day: Day, index: number) => ({
        ...day,
        date:
          day.date ||
          (Number.isNaN(baseTime) ? '' : new Date(baseTime + index * 86400000).toISOString().slice(0, 10)),
        activities: Array.isArray(day.activities)
          ? day.activities.map((a) => ({ ...a, location: a.location || trip.destination }))
          : [],
      })),
    };
  } catch {
    return null;
  }
}

export function titleOf(trip: Trip) {
  return trip.workspace?.title || trip.destination + ' Trip';
}

export async function downloadTrip(id: number, format: 'pdf' | 'ics') {
  const response = await apiFetch('/api/trips/' + id + '/' + format);
  if (!response.ok) throw new Error(await errorMessage(response));
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = 'wandiamo-' + id + '.' + format;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

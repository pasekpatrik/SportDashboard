import { Match, Tip, Tipster } from '@/types';

// Základní URL pro backend API (bude doplněno při nasazení backendu)
// Aktuálně používáme mock data, dokud backend není připraven
const API_BASE = (import.meta as any).env.VITE_API_BASE || '';

async function request<T>(endpoint: string): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
    },
  });
  if (!response.ok) {
    throw new Error(`API chyba: ${response.status}`);
  }
  return response.json();
}

export const api = {
  matches: () => request<Match[]>('/matches'),
  tips: () => request<Tip[]>('/tips'),
  tipsters: () => request<Tipster[]>('/tipsters'),
};
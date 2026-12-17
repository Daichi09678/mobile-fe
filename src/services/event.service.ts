import { apiClient } from '@/services/api-client';
import type {
  BackendEventDetail,
  BackendEventListItem,
} from '@/types/event.types';

export interface GetEventsParams {
  page?: number;
  limit?: number;
  search?: string;
  city?: string;
  category?: string;
  status?: string;
}

function buildQuery(params?: GetEventsParams): string {
  if (!params) return '';
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      sp.set(k, String(v).trim());
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export const eventService = {
  async getEvents(params?: GetEventsParams) {
    return apiClient<BackendEventListItem[]>(
      `/events${buildQuery(params)}`,
      { method: 'GET', authenticated: false },
    );
  },

  async getEventById(id: string) {
    return apiClient<BackendEventDetail>(
      `/events/${encodeURIComponent(id)}`,
      { method: 'GET', authenticated: false },
    );
  },
};

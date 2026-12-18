import { api } from '../api/client';
import { LocationLog } from '../types';

export interface LocationUpdatePayload {
  latitude: number;
  longitude: number;
  currentDayNumber?: number;
  delayed?: boolean;
  eventType?: 'CHECK_IN' | 'CHECK_OUT';
}

export const trackingService = {
  async getLocations(tourId: number): Promise<LocationLog[]> {
    const res = await api.get<LocationLog[]>(`/tours/${tourId}/locations`);
    return res.data;
  },

  async getMyLocations(): Promise<LocationLog[]> {
    const res = await api.get<LocationLog[]>('/tracking/my');
    return res.data;
  },

  async logLocation(tourId: number, payload: LocationUpdatePayload): Promise<LocationLog> {
    const res = await api.post<LocationLog>(`/tours/${tourId}/location`, payload);
    return res.data;
  },
};

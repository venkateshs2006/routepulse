import { api } from '../api/client';
import { TourPlan } from '../types';

export interface CreateTourPlanPayload {
  destination: string;
  startDate: string;
  endDate: string;
  budget: number;
  travelersCount: number;
  interests?: string;
}

export const tourService = {
  async getMyTours(): Promise<TourPlan[]> {
    const res = await api.get<TourPlan[]>('/tours');
    return res.data;
  },

  async getTourById(tourId: number): Promise<TourPlan> {
    const res = await api.get<TourPlan>(`/tours/${tourId}`);
    return res.data;
  },

  async createTourPlan(payload: CreateTourPlanPayload): Promise<TourPlan> {
    const res = await api.post<TourPlan>('/tours/plan', payload);
    return res.data;
  },

  async updateTourStatus(tourId: number, status: 'PLANNED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED'): Promise<TourPlan> {
    const res = await api.patch<TourPlan>(`/tours/${tourId}/status`, { status });
    return res.data;
  },
};

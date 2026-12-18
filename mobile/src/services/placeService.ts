import { api } from '../api/client';
import { Review, TouristPlace } from '../types';

export const placeService = {
  async listPlaces(city?: string): Promise<TouristPlace[]> {
    const res = await api.get<TouristPlace[]>('/places', {
      params: city ? { city } : {},
    });
    return res.data;
  },

  async getAllReviews(): Promise<Review[]> {
    const res = await api.get<Review[]>('/reviews');
    return res.data;
  },

  async getPlaceReviews(placeId: number): Promise<Review[]> {
    const res = await api.get<Review[]>(`/places/${placeId}/reviews`);
    return res.data;
  },

  async createReview(placeId: number, rating: number, comment: string): Promise<Review> {
    const res = await api.post<Review>('/reviews', { placeId, rating, comment });
    return res.data;
  },
};

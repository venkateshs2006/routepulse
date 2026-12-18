import React, { useEffect, useState } from 'react';
import { CheckCircle2, MapPin, Search, Star } from 'lucide-react';
import { api } from '../api/client';
import { Review, TouristPlace } from '../types';

export const PlacesReviewsPage: React.FC = () => {
  const [places, setPlaces] = useState<TouristPlace[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [cityFilter, setCityFilter] = useState('');
  const [selectedPlaceId, setSelectedPlaceId] = useState<string>('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadAll = async (city = '') => {
    setError('');
    const [placesResult, reviewsResult] = await Promise.allSettled([
      api.get<TouristPlace[]>('/places', { params: city ? { city } : {} }),
      api.get<Review[]>('/reviews'),
    ]);

    if (placesResult.status === 'fulfilled') {
      setPlaces(placesResult.value.data);
      if (placesResult.value.data.length > 0 && !selectedPlaceId) {
        setSelectedPlaceId(String(placesResult.value.data[0].id));
      }
    } else {
      setError('Failed to load tourist places. Ensure backend is running on port 8080.');
    }

    if (reviewsResult.status === 'fulfilled') {
      setReviews(reviewsResult.value.data);
    } else {
      setError((prev) => prev || 'Could not load reviews list. Ensure backend is restarted.');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadAll(cityFilter);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (!selectedPlaceId) {
      setError('Please select a tourist place first.');
      return;
    }
    if (!comment.trim()) {
      setError('Please enter your review comment.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post<Review>('/reviews', {
        placeId: Number(selectedPlaceId),
        rating,
        comment: comment.trim(),
      });
      setReviews((prev) => [res.data, ...prev]);
      setComment('');
      setSuccessMsg('Review submitted successfully!');
      await loadAll(cityFilter);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tourist Places &amp; Reviews</h1>
          <p className="text-sm text-slate-500">Click any place card or choose from the dropdown to write a review</p>
        </div>
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              placeholder="Filter by city (Jaipur, Goa...)"
              className="rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>
          <button type="submit" className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white">
            Filter
          </button>
        </form>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {places.map((p) => {
          const isSelected = String(p.id) === selectedPlaceId;
          return (
            <button
              type="button"
              key={p.id}
              onClick={() => setSelectedPlaceId(String(p.id))}
              className={`flex flex-col justify-between rounded-2xl border bg-white p-5 text-left shadow-sm transition ${
                isSelected ? 'border-brand-600 ring-2 ring-brand-100' : 'border-slate-200 hover:border-brand-300'
              }`}
            >
              <div className="w-full">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700">
                      {p.category}
                    </span>
                    <h3 className="mt-2 text-lg font-bold text-slate-900">{p.name}</h3>
                    <p className="flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5" />
                      {p.city} • Best: {p.bestTimeToVisit}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-xs font-bold text-amber-700">
                    <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                    {p.averageRating || 'New'}
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-slate-600">{p.description}</p>
              </div>
              <div className="mt-4 flex w-full items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span>Avg Cost: ₹{p.avgCost}</span>
                <span>{p.reviewCount} review(s)</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Review Form & Recent Reviews */}
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <h2 className="mb-4 text-lg font-bold text-slate-900">Write a Review</h2>
          <form onSubmit={handleSubmitReview} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Select Place</label>
              <select
                required
                value={selectedPlaceId}
                onChange={(e) => setSelectedPlaceId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900"
              >
                <option value="">-- Choose a Tourist Place --</option>
                {places.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.name} ({p.city})
                  </option>
                ))}
              </select>
              {places.length === 0 && (
                <p className="mt-1 text-xs text-amber-700">
                  No places loaded yet. Ensure the backend is running.
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Rating</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setRating(num)}
                    className={`flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm font-semibold ${
                      rating >= num ? 'border-amber-400 bg-amber-50 text-amber-700' : 'border-slate-200 text-slate-400'
                    }`}
                  >
                    <Star className={`h-4 w-4 ${rating >= num ? 'fill-amber-500 text-amber-500' : ''}`} />
                    {num}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Your Experience</label>
              <textarea
                rows={3}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share tips, best timings, or highlights..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            {error && <div className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</div>}
            {successMsg && (
              <div className="flex items-center gap-1.5 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                {successMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        </div>

        <div className="space-y-3 lg:col-span-7">
          <h2 className="text-lg font-bold text-slate-900">Community Reviews ({reviews.length})</h2>
          {reviews.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No reviews yet. Be the first to review a place!
            </div>
          ) : (
            reviews.map((r) => (
              <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-slate-900">
                      {r.placeName} <span className="text-xs font-normal text-slate-500">({r.city})</span>
                    </p>
                    <p className="text-xs text-slate-500">by {r.userName}</p>
                  </div>
                  <span className="flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">
                    <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                    {r.rating}/5
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-700">{r.comment}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

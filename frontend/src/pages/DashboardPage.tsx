import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, IndianRupee, MapPin, Sparkles, Users, ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { api } from '../api/client';
import { TourPlan } from '../types';

export const DashboardPage: React.FC = () => {
  const [tours, setTours] = useState<TourPlan[]>([]);
  const [loadingTours, setLoadingTours] = useState(true);

  const [destination, setDestination] = useState('Jaipur');
  const [startDate, setStartDate] = useState(() => new Date(Date.now() + 86400000).toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(() => new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0]);
  const [budget, setBudget] = useState('15000');
  const [travelersCount, setTravelersCount] = useState('2');
  const [interests, setInterests] = useState('Heritage, Local Food, Sunset Points');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fetchTours = async () => {
    try {
      const res = await api.get<TourPlan[]>('/tours');
      setTours(res.data);
    } catch {
      // ignore
    } finally {
      setLoadingTours(false);
    }
  };

  useEffect(() => {
    fetchTours();
  }, []);

  const handlePlanTour = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post<TourPlan>('/tours/plan', {
        destination,
        startDate,
        endDate,
        budget: Number(budget),
        travelersCount: Number(travelersCount),
        interests,
      });
      setTours((prev) => [res.data, ...prev]);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Could not generate tour plan');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Hero & Planner Grid */}
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <div className="mb-5 flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Plan a New Tour</h1>
              <p className="text-xs text-slate-500">Powered by Gemini AI + Instant Fallback Engine</p>
            </div>
          </div>

          <form onSubmit={handlePlanTour} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Destination
              </label>
              <div className="relative">
                <MapPin className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="Jaipur, Goa, Manali, Bengaluru..."
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Start Date
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  End Date
                </label>
                <input
                  type="date"
                  required
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Budget (INR)
                </label>
                <div className="relative">
                  <IndianRupee className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="number"
                    min={500}
                    required
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Travelers
                </label>
                <div className="relative">
                  <Users className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="number"
                    min={1}
                    max={20}
                    required
                    value={travelersCount}
                    onChange={(e) => setTravelersCount(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Interests
              </label>
              <input
                type="text"
                value={interests}
                onChange={(e) => setInterests(e.target.value)}
                placeholder="Heritage, Beaches, Street Food, Adventure"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            {error && <div className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</div>}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {submitting ? 'Generating Itinerary...' : 'Generate AI Itinerary'}
            </button>
          </form>
        </div>

        {/* My Planned Tours */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">Your Planned Tours</h2>
            <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">
              {tours.length} {tours.length === 1 ? 'Trip' : 'Trips'}
            </span>
          </div>

          {loadingTours ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Loading your itineraries...
            </div>
          ) : tours.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="font-medium text-slate-700">No trips planned yet</p>
              <p className="mt-1 text-sm text-slate-500">
                Use the planner on the left to generate your first day-by-day itinerary.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {tours.map((tour) => (
                <div
                  key={tour.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-300"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-bold text-slate-900">{tour.destination}</h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            tour.generationSource === 'AI_GEMINI'
                              ? 'bg-purple-100 text-purple-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {tour.generationSource === 'AI_GEMINI' ? 'Gemini AI' : 'Fallback Rule-Based'}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {tour.startDate} → {tour.endDate} ({tour.days.length} days)
                        </span>
                        <span className="flex items-center gap-1">
                          <IndianRupee className="h-3.5 w-3.5" />
                          Budget: ₹{tour.budget.toLocaleString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" />
                          {tour.travelersCount} traveler(s)
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {tour.unlocked ? (
                        <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Unlocked
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                          <Clock className="h-3.5 w-3.5" />
                          Payment Pending
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="text-xs font-medium text-slate-500">
                      Status: <strong className="text-slate-700">{tour.status}</strong>
                    </span>
                    <Link
                      to={`/tours/${tour.id}`}
                      className="flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
                    >
                      View Itinerary &amp; Live Companion
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

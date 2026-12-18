import React, { useEffect, useState } from 'react';
import { AlertTriangle, ExternalLink, LogIn, LogOut, MapPin, Navigation } from 'lucide-react';
import { api } from '../api/client';
import { LocationLog, TourPlan } from '../types';

export const TrackingAlertsPage: React.FC = () => {
  const [tours, setTours] = useState<TourPlan[]>([]);
  const [logs, setLogs] = useState<LocationLog[]>([]);
  const [selectedTourId, setSelectedTourId] = useState<string>('');
  const [lat, setLat] = useState('26.9855');
  const [lng, setLng] = useState('75.8513');
  const [dayNum, setDayNum] = useState('1');
  const [delayed, setDelayed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadData = async () => {
    setError('');
    try {
      const toursRes = await api.get<TourPlan[]>('/tours');
      setTours(toursRes.data);
      const unlocked = toursRes.data.filter((t) => t.unlocked);
      if (unlocked.length > 0 && !selectedTourId) {
        setSelectedTourId(String(unlocked[0].id));
      }

      try {
        const logsRes = await api.get<LocationLog[]>('/tracking/my');
        setLogs(logsRes.data);
      } catch {
        // Fallback: aggregate locations per tour if /tracking/my is unavailable
        const perTour = await Promise.all(
          toursRes.data.map(async (t) => {
            try {
              const r = await api.get<LocationLog[]>(`/tours/${t.id}/locations`);
              return r.data.map((l) => ({ ...l, destination: l.destination || t.destination }));
            } catch {
              return [];
            }
          })
        );
        const merged = perTour
          .flat()
          .sort((a, b) => new Date(b.loggedAt).getTime() - new Date(a.loggedAt).getTime());
        setLogs(merged);
      }
    } catch {
      setError('Could not load GPS logs.');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUseBrowserGps = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(6));
        setLng(pos.coords.longitude.toFixed(6));
        setError('');
      },
      () => setError('Could not read browser GPS; enter coordinates manually.')
    );
  };

  const handleLogEvent = async (eventType: 'CHECK_IN' | 'CHECK_OUT') => {
    if (!selectedTourId) {
      setError('Select an unlocked tour first.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post<LocationLog>(`/tours/${selectedTourId}/location`, {
        latitude: Number(lat),
        longitude: Number(lng),
        currentDayNumber: Number(dayNum),
        delayed,
        eventType,
      });
      setLogs((prev) => [res.data, ...prev]);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to log GPS event.');
    } finally {
      setSubmitting(false);
    }
  };

  const unlockedTours = tours.filter((t) => t.unlocked);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Check-In / Check-Out &amp; GPS Alerts</h1>
        <p className="text-sm text-slate-500">
          Log live GPS coordinates during your trips and review all check-in, check-out, and proximity alerts.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Log Check-in / Check-out Form */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <div className="mb-4 flex items-center gap-2">
            <Navigation className="h-5 w-5 text-brand-600" />
            <h2 className="text-lg font-bold text-slate-900">Log GPS Check-In / Check-Out</h2>
          </div>

          {unlockedTours.length === 0 ? (
            <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
              You have no unlocked tours yet. Plan and unlock a tour (or upgrade to Pro Pass) to enable GPS tracking.
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Select Unlocked Tour</label>
                <select
                  value={selectedTourId}
                  onChange={(e) => setSelectedTourId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                >
                  {unlockedTours.map((t) => (
                    <option key={t.id} value={String(t.id)}>
                      {t.destination} ({t.startDate} → {t.endDate})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Latitude</label>
                  <input
                    type="number"
                    step="any"
                    value={lat}
                    onChange={(e) => setLat(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Longitude</label>
                  <input
                    type="number"
                    step="any"
                    value={lng}
                    onChange={(e) => setLng(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex-1">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Trip Day</label>
                  <input
                    type="number"
                    min={1}
                    value={dayNum}
                    onChange={(e) => setDayNum(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <label className="mt-5 flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={delayed}
                    onChange={(e) => setDelayed(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-brand-600"
                  />
                  Running Behind Schedule
                </label>
              </div>

              <button
                type="button"
                onClick={handleUseBrowserGps}
                className="w-full rounded-xl border border-slate-300 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Use Current Browser GPS
              </button>

              {error && <div className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</div>}

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleLogEvent('CHECK_IN')}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  <LogIn className="h-4 w-4" />
                  Check-In
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleLogEvent('CHECK_OUT')}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  <LogOut className="h-4 w-4" />
                  Check-Out
                </button>
              </div>
            </div>
          )}
        </div>

        {/* GPS & Alerts History */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          <h2 className="mb-4 text-lg font-bold text-slate-900">
            GPS Check-In / Check-Out &amp; Alert History ({logs.length})
          </h2>

          {logs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
              No GPS check-ins or check-outs recorded yet.
            </div>
          ) : (
            <div className="space-y-3">
              {logs.map((log) => (
                <div key={log.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-bold text-brand-700">
                        {log.destination || `Tour #${log.tourRequestId}`}
                      </span>
                      <span className="flex items-center gap-1 font-mono text-xs text-slate-600">
                        <MapPin className="h-3.5 w-3.5 text-brand-600" />
                        {log.latitude.toFixed(5)}, {log.longitude.toFixed(5)}
                      </span>
                      <a
                        href={`https://www.google.com/maps?q=${log.latitude},${log.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
                      >
                        Map <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                    <span className="text-xs text-slate-500">
                      {new Date(log.loggedAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-2 flex items-start gap-2 text-sm font-medium text-slate-800">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                    <span>{log.alertGenerated}</span>
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Crown, Receipt } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { PaymentRecord } from '../types';
import { RazorpayModal } from '../components/RazorpayModal';

export const SubscriptionPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [subOpen, setSubOpen] = useState(false);

  const loadPayments = async () => {
    const res = await api.get<PaymentRecord[]>('/payments/my');
    setPayments(res.data);
  };

  useEffect(() => {
    loadPayments();
  }, []);

  const handleSuccess = async () => {
    await refreshUser();
    await loadPayments();
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="rounded-2xl bg-gradient-to-r from-brand-700 to-indigo-800 p-8 text-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-xl space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              <Crown className="h-4 w-4 text-amber-300" />
              Hybrid Payment Model
            </div>
            <h1 className="text-3xl font-bold">Pro Traveler Pass — ₹1,499</h1>
            <p className="text-sm text-brand-100">
              Frequent traveler? Unlock unlimited AI itineraries, automatic real-time GPS companion alerts, and priority fallback support across all your trips.
            </p>
          </div>
          <div>
            {user?.subscriptionStatus === 'ACTIVE_PRO' ? (
              <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white">
                <CheckCircle2 className="h-5 w-5" />
                Pro Pass Active
              </div>
            ) : (
              <button
                onClick={() => setSubOpen(true)}
                className="rounded-xl bg-amber-400 px-6 py-3 text-sm font-bold text-slate-900 shadow hover:bg-amber-300"
              >
                Upgrade to Pro Pass (₹1,499)
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <Receipt className="h-5 w-5 text-brand-600" />
          <h2 className="text-lg font-bold text-slate-900">Your Payment History</h2>
        </div>

        {payments.length === 0 ? (
          <p className="text-sm text-slate-500">No payments recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-3 pr-4">Order Ref</th>
                  <th className="py-3 pr-4">Type</th>
                  <th className="py-3 pr-4">Method</th>
                  <th className="py-3 pr-4">Amount</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-700">{p.gatewayRefId}</td>
                    <td className="py-3 pr-4 font-medium">{p.type}</td>
                    <td className="py-3 pr-4">{p.paymentMethod}</td>
                    <td className="py-3 pr-4 font-semibold">₹{p.amount}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          p.status === 'SUCCESS'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 text-xs text-slate-500">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <RazorpayModal
        isOpen={subOpen}
        onClose={() => setSubOpen(false)}
        type="SUBSCRIPTION"
        amount={1499}
        title="Pro Traveler Subscription"
        onSuccess={handleSuccess}
      />
    </div>
  );
};

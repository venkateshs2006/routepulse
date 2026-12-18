import React, { useState } from 'react';
import { CreditCard, ShieldCheck, Smartphone, X } from 'lucide-react';
import { api } from '../api/client';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  type: 'PER_TOUR' | 'SUBSCRIPTION';
  tourRequestId?: number;
  amount: number;
  title: string;
  onSuccess: () => void;
}

const METHODS = [
  { id: 'UPI', label: 'UPI / QR', icon: Smartphone },
  { id: 'GPAY', label: 'Google Pay', icon: Smartphone },
  { id: 'PHONEPE', label: 'PhonePe', icon: Smartphone },
  { id: 'CARD', label: 'Credit / Debit Card', icon: CreditCard },
];

export const RazorpayModal: React.FC<Props> = ({
  isOpen,
  onClose,
  type,
  tourRequestId,
  amount,
  title,
  onSuccess,
}) => {
  const [selectedMethod, setSelectedMethod] = useState('UPI');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handlePay = async () => {
    setProcessing(true);
    setError('');
    try {
      const orderRes = await api.post('/payments/create-order', {
        type,
        tourRequestId: type === 'PER_TOUR' ? tourRequestId : null,
        paymentMethod: selectedMethod,
      });

      const { razorpayOrderId } = orderRes.data;

      // Test/Mock Razorpay checkout completion
      await api.post('/payments/verify', {
        razorpayOrderId,
        razorpayPaymentId: 'pay_mock_' + Date.now(),
        razorpaySignature: 'mock_signature_verified',
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Payment failed. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-brand-700 px-6 py-4 text-white">
          <div>
            <p className="text-xs uppercase tracking-wider text-brand-100">Razorpay Test Checkout</p>
            <h3 className="text-lg font-semibold">{title}</h3>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4">
            <span className="text-sm font-medium text-slate-600">Total Payable</span>
            <span className="text-2xl font-bold text-slate-900">₹{amount.toFixed(2)}</span>
          </div>

          <div>
            <p className="mb-2.5 text-sm font-medium text-slate-700">Select Payment Method (India)</p>
            <div className="grid grid-cols-2 gap-2.5">
              {METHODS.map((m) => {
                const Icon = m.icon;
                const active = selectedMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMethod(m.id)}
                    className={`flex items-center gap-2 rounded-xl border p-3 text-left text-sm font-medium transition ${
                      active
                        ? 'border-brand-600 bg-brand-50 text-brand-700'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
          )}

          <button
            onClick={handlePay}
            disabled={processing}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4" />
            {processing ? 'Processing Payment...' : `Pay ₹${amount.toFixed(0)} via ${selectedMethod}`}
          </button>

          <p className="text-center text-xs text-slate-400">
            Secured by Razorpay Test Mode • Instant unlock &amp; receipt
          </p>
        </div>
      </div>
    </div>
  );
};

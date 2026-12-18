import { api } from '../api/client';
import { PaymentRecord } from '../types';

export interface CreateOrderResponse {
  paymentId: number;
  razorpayOrderId: string;
  razorpayKeyId: string;
  amount: number;
  currency: string;
  type: string;
  mockMode: boolean;
}

export const paymentService = {
  async createOrder(
    type: 'PER_TOUR' | 'SUBSCRIPTION',
    tourRequestId: number | null,
    paymentMethod: string
  ): Promise<CreateOrderResponse> {
    const res = await api.post<CreateOrderResponse>('/payments/create-order', {
      type,
      tourRequestId,
      paymentMethod,
    });
    return res.data;
  },

  async verifyPayment(
    razorpayOrderId: string,
    razorpayPaymentId: string,
    razorpaySignature: string
  ): Promise<PaymentRecord> {
    const res = await api.post<PaymentRecord>('/payments/verify', {
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });
    return res.data;
  },

  async getMyPayments(): Promise<PaymentRecord[]> {
    const res = await api.get<PaymentRecord[]>('/payments/my');
    return res.data;
  },
};

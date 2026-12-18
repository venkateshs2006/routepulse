import React, { useState } from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { paymentService } from '../services/paymentService';

interface Props {
  visible: boolean;
  onClose: () => void;
  type: 'PER_TOUR' | 'SUBSCRIPTION';
  tourRequestId?: number;
  amount: number;
  title: string;
  onSuccess: () => void;
}

const METHODS = ['UPI', 'GPAY', 'PHONEPE', 'CARD'] as const;

export const RazorpaySheet: React.FC<Props> = ({
  visible,
  onClose,
  type,
  tourRequestId,
  amount,
  title,
  onSuccess,
}) => {
  const [method, setMethod] = useState<string>('UPI');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  const handlePay = async () => {
    setProcessing(true);
    setError('');
    try {
      const order = await paymentService.createOrder(
        type,
        type === 'PER_TOUR' ? tourRequestId ?? null : null,
        method
      );

      await paymentService.verifyPayment(
        order.razorpayOrderId,
        'pay_mobile_' + Date.now(),
        'mock_signature_verified'
      );

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Payment failed. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <Text style={styles.headerSub}>RAZORPAY TEST CHECKOUT</Text>
              <Text style={styles.headerTitle}>{title}</Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.closeBtn}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.body}>
            <View style={styles.amountBox}>
              <Text style={styles.amountLabel}>Total Payable</Text>
              <Text style={styles.amountValue}>₹{amount.toFixed(0)}</Text>
            </View>

            <Text style={styles.sectionLabel}>Select Indian Payment Method</Text>
            <View style={styles.methodGrid}>
              {METHODS.map((m) => (
                <TouchableOpacity
                  key={m}
                  onPress={() => setMethod(m)}
                  style={[styles.methodBtn, method === m && styles.methodBtnActive]}
                >
                  <Text style={[styles.methodText, method === m && styles.methodTextActive]}>
                    {m}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {!!error && <Text style={styles.errorText}>{error}</Text>}

            <TouchableOpacity
              onPress={handlePay}
              disabled={processing}
              style={[styles.payBtn, processing && { opacity: 0.6 }]}
            >
              {processing ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.payBtnText}>Pay ₹{amount.toFixed(0)} via {method}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.6)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
  header: { backgroundColor: '#1d4ed8', padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerSub: { color: '#bfdbfe', fontSize: 11, fontWeight: '700' },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '700', marginTop: 2 },
  closeBtn: { color: '#fff', fontSize: 20, padding: 4 },
  body: { padding: 20, gap: 14 },
  amountBox: { backgroundColor: '#f8fafc', padding: 16, borderRadius: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  amountLabel: { color: '#475569', fontSize: 14, fontWeight: '600' },
  amountValue: { color: '#0f172a', fontSize: 22, fontWeight: '800' },
  sectionLabel: { color: '#334155', fontSize: 13, fontWeight: '600' },
  methodGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  methodBtn: { width: '48%', paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: '#cbd5e1', alignItems: 'center' },
  methodBtnActive: { borderColor: '#2563eb', backgroundColor: '#eff6ff' },
  methodText: { color: '#334155', fontWeight: '600', fontSize: 13 },
  methodTextActive: { color: '#1d4ed8' },
  errorText: { color: '#dc2626', fontSize: 13 },
  payBtn: { backgroundColor: '#2563eb', paddingVertical: 15, borderRadius: 14, alignItems: 'center', marginTop: 4 },
  payBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});

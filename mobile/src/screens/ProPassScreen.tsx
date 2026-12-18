import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { RazorpaySheet } from '../components/RazorpaySheet';
import { useAuth } from '../context/AuthContext';
import { paymentService } from '../services/paymentService';
import { PaymentRecord } from '../types';

export const ProPassScreen: React.FC = () => {
  const { user, logout, refreshUser } = useAuth();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [subOpen, setSubOpen] = useState(false);

  const loadPayments = async () => {
    try {
      const data = await paymentService.getMyPayments();
      setPayments(data);
    } catch {
      // ignore
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadPayments();
    }, [])
  );

  const handleSuccess = async () => {
    await refreshUser();
    await loadPayments();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.heroTag}>HYBRID PAYMENT PASS</Text>
        <Text style={styles.heroTitle}>Pro Traveler Pass — ₹1,499</Text>
        <Text style={styles.heroDesc}>
          Unlock unlimited AI itineraries and real-time GPS companion alerts across all your trips.
        </Text>
        {user?.subscriptionStatus === 'ACTIVE_PRO' ? (
          <View style={styles.activePill}>
            <Text style={styles.activeText}>✓ Pro Pass Active</Text>
          </View>
        ) : (
          <TouchableOpacity onPress={() => setSubOpen(true)} style={styles.upgradeBtn}>
            <Text style={styles.upgradeText}>Upgrade via Razorpay (₹1,499)</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Account</Text>
        <Text style={styles.meta}>
          {user?.name} ({user?.email})
        </Text>
        <Text style={styles.meta}>Plan: {user?.subscriptionStatus}</Text>
        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Payment History</Text>
      {payments.length === 0 ? (
        <Text style={styles.meta}>No payments yet.</Text>
      ) : (
        payments.map((p) => (
          <View key={p.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.payType}>
                {p.type} ({p.paymentMethod})
              </Text>
              <Text style={styles.payAmt}>₹{p.amount}</Text>
            </View>
            <Text style={styles.meta}>
              {p.gatewayRefId} • {p.status}
            </Text>
          </View>
        ))
      )}

      <RazorpaySheet
        visible={subOpen}
        onClose={() => setSubOpen(false)}
        type="SUBSCRIPTION"
        amount={1499}
        title="Pro Traveler Pass"
        onSuccess={handleSuccess}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { padding: 16, gap: 14, paddingBottom: 36 },
  hero: { backgroundColor: '#1e3a8a', borderRadius: 20, padding: 20, gap: 8 },
  heroTag: { color: '#93c5fd', fontSize: 11, fontWeight: '800' },
  heroTitle: { color: '#fff', fontSize: 22, fontWeight: '800' },
  heroDesc: { color: '#dbeafe', fontSize: 13 },
  upgradeBtn: { backgroundColor: '#fbbf24', borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 6 },
  upgradeText: { color: '#0f172a', fontWeight: '800', fontSize: 14 },
  activePill: { backgroundColor: '#10b981', borderRadius: 10, paddingVertical: 10, alignItems: 'center', marginTop: 6 },
  activeText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#e2e8f0', gap: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  meta: { fontSize: 12, color: '#64748b' },
  logoutBtn: { marginTop: 10, borderWidth: 1, borderColor: '#ef4444', borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  logoutText: { color: '#dc2626', fontWeight: '700', fontSize: 13 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between' },
  payType: { fontWeight: '700', fontSize: 14, color: '#0f172a' },
  payAmt: { fontWeight: '800', fontSize: 15, color: '#15803d' },
});

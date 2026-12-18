import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { tourService } from '../services/tourService';
import { TourPlan } from '../types';

export const PlannerScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const [tours, setTours] = useState<TourPlan[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const [destination, setDestination] = useState('Jaipur');
  const [startDate, setStartDate] = useState(() => new Date(Date.now() + 86400000).toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(() => new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0]);
  const [budget, setBudget] = useState('12000');
  const [travelersCount, setTravelersCount] = useState('2');
  const [interests, setInterests] = useState('Heritage, Food');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  const loadTours = async () => {
    try {
      const data = await tourService.getMyTours();
      setTours(data);
    } catch {
      // ignore
    } finally {
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadTours();
    }, [])
  );

  const handlePlan = async () => {
    setError('');
    setCreating(true);
    try {
      const created = await tourService.createTourPlan({
        destination,
        startDate,
        endDate,
        budget: Number(budget),
        travelersCount: Number(travelersCount),
        interests,
      });
      setTours((prev) => [created, ...prev]);
      navigation.navigate('TourDetail', { tourId: created.id });
    } catch (err: any) {
      setError(err.response?.data?.error || 'Could not generate tour plan');
    } finally {
      setCreating(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadTours(); }} />}
    >
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Plan a New AI Tour</Text>
        <Text style={styles.cardSub}>Gemini AI with instant PostgreSQL fallback</Text>

        <Text style={styles.label}>Destination</Text>
        <TextInput style={styles.input} value={destination} onChangeText={setDestination} />

        <View style={styles.row}>
          <View style={styles.half}>
            <Text style={styles.label}>Start (YYYY-MM-DD)</Text>
            <TextInput style={styles.input} value={startDate} onChangeText={setStartDate} />
          </View>
          <View style={styles.half}>
            <Text style={styles.label}>End (YYYY-MM-DD)</Text>
            <TextInput style={styles.input} value={endDate} onChangeText={setEndDate} />
          </View>
        </View>

        <View style={styles.row}>
          <View style={styles.half}>
            <Text style={styles.label}>Budget (INR)</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={budget} onChangeText={setBudget} />
          </View>
          <View style={styles.half}>
            <Text style={styles.label}>Travelers</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={travelersCount} onChangeText={setTravelersCount} />
          </View>
        </View>

        <Text style={styles.label}>Interests</Text>
        <TextInput style={styles.input} value={interests} onChangeText={setInterests} />

        {!!error && <Text style={styles.error}>{error}</Text>}

        <TouchableOpacity
          onPress={handlePlan}
          disabled={creating}
          style={[styles.primaryBtn, creating && { opacity: 0.6 }]}
        >
          {creating ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.primaryBtnText}>Generate Itinerary</Text>
          )}
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Your Planned Trips ({tours.length})</Text>
      {tours.map((t) => (
        <TouchableOpacity
          key={t.id}
          onPress={() => navigation.navigate('TourDetail', { tourId: t.id })}
          style={styles.tripCard}
        >
          <View style={styles.tripHeader}>
            <Text style={styles.tripDest}>{t.destination}</Text>
            <Text style={[styles.badge, t.unlocked ? styles.badgeGreen : styles.badgeAmber]}>
              {t.unlocked ? 'Unlocked' : 'Pay to Unlock'}
            </Text>
          </View>
          <Text style={styles.tripMeta}>
            {t.startDate} → {t.endDate} • ₹{t.budget.toLocaleString()} • {t.days.length} days
          </Text>
          <Text style={styles.tripSource}>
            Engine: {t.generationSource === 'AI_GEMINI' ? 'Gemini AI' : 'Rule-Based Fallback'}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  card: { backgroundColor: '#fff', borderRadius: 18, padding: 18, borderWidth: 1, borderColor: '#e2e8f0' },
  cardTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  cardSub: { fontSize: 12, color: '#64748b', marginBottom: 10 },
  label: { fontSize: 11, fontWeight: '700', color: '#475569', marginTop: 10, marginBottom: 4, textTransform: 'uppercase' },
  input: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14 },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  error: { color: '#dc2626', fontSize: 12, marginTop: 8 },
  primaryBtn: { backgroundColor: '#2563eb', borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 14 },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a', marginTop: 6 },
  tripCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#e2e8f0', gap: 4 },
  tripHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tripDest: { fontSize: 17, fontWeight: '700', color: '#0f172a' },
  badge: { fontSize: 11, fontWeight: '700', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, overflow: 'hidden' },
  badgeGreen: { backgroundColor: '#dcfce7', color: '#15803d' },
  badgeAmber: { backgroundColor: '#fef3c7', color: '#b45309' },
  tripMeta: { fontSize: 12, color: '#475569' },
  tripSource: { fontSize: 11, color: '#6366f1', fontWeight: '600', marginTop: 2 },
});

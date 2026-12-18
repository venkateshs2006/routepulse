import React, { useCallback, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { placeService } from '../services/placeService';
import { Review, TouristPlace } from '../types';

export const PlacesScreen: React.FC = () => {
  const [places, setPlaces] = useState<TouristPlace[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [city, setCity] = useState('');
  const [selectedPlaceId, setSelectedPlaceId] = useState<number | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadAll = async (cityFilter = '') => {
    setError('');
    const [placesResult, reviewsResult] = await Promise.allSettled([
      placeService.listPlaces(cityFilter),
      placeService.getAllReviews(),
    ]);

    if (placesResult.status === 'fulfilled') {
      setPlaces(placesResult.value);
      if (placesResult.value.length > 0 && !selectedPlaceId) {
        setSelectedPlaceId(placesResult.value[0].id);
      }
    } else {
      setError('Could not load tourist places. Ensure backend is running.');
    }

    if (reviewsResult.status === 'fulfilled') {
      setReviews(reviewsResult.value);
    } else {
      setError((prev) => prev || 'Could not load reviews list. Ensure backend is restarted.');
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [])
  );

  const handleSubmitReview = async () => {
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
      const created = await placeService.createReview(selectedPlaceId, rating, comment.trim());
      setReviews((prev) => [created, ...prev]);
      setComment('');
      setSuccessMsg('Review submitted!');
      await loadAll(city);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="Filter by city (Jaipur, Goa...)"
          value={city}
          onChangeText={setCity}
        />
        <TouchableOpacity onPress={() => loadAll(city)} style={styles.searchBtn}>
          <Text style={styles.searchBtnText}>Filter</Text>
        </TouchableOpacity>
      </View>

      {places.map((p) => (
        <TouchableOpacity
          key={p.id}
          onPress={() => setSelectedPlaceId(p.id)}
          style={[styles.card, selectedPlaceId === p.id && styles.cardSelected]}
        >
          <View style={styles.rowBetween}>
            <Text style={styles.placeName}>{p.name}</Text>
            <Text style={styles.ratingBadge}>★ {p.averageRating || 'New'}</Text>
          </View>
          <Text style={styles.placeMeta}>
            {p.city} • {p.category} • Avg ₹{p.avgCost}
          </Text>
          <Text style={styles.placeDesc}>{p.description}</Text>
        </TouchableOpacity>
      ))}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Write a Review</Text>
        <Text style={styles.label}>Select Place</Text>
        {places.length === 0 ? (
          <Text style={styles.metaText}>No places available yet. Check backend connection.</Text>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll}>
            {places.map((p) => {
              const active = selectedPlaceId === p.id;
              return (
                <TouchableOpacity
                  key={p.id}
                  onPress={() => setSelectedPlaceId(p.id)}
                  style={[styles.placeChip, active && styles.placeChipActive]}
                >
                  <Text style={[styles.placeChipText, active && styles.placeChipTextActive]}>
                    {p.name} ({p.city})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        <View style={styles.starsRow}>
          {[1, 2, 3, 4, 5].map((n) => (
            <TouchableOpacity
              key={n}
              onPress={() => setRating(n)}
              style={[styles.starBtn, rating >= n && styles.starBtnActive]}
            >
              <Text style={styles.starText}>★ {n}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <TextInput
          style={[styles.searchInput, { minHeight: 70, textAlignVertical: 'top' }]}
          multiline
          placeholder="Share your experience..."
          value={comment}
          onChangeText={setComment}
        />
        {!!error && <Text style={styles.errorText}>{error}</Text>}
        {!!successMsg && <Text style={styles.successText}>{successMsg}</Text>}
        <TouchableOpacity
          onPress={handleSubmitReview}
          disabled={submitting}
          style={styles.submitBtn}
        >
          <Text style={styles.submitBtnText}>{submitting ? 'Submitting...' : 'Submit Review'}</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Recent Traveler Reviews ({reviews.length})</Text>
      {reviews.map((r) => (
        <View key={r.id} style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.placeName}>{r.placeName}</Text>
            <Text style={styles.ratingBadge}>★ {r.rating}/5</Text>
          </View>
          <Text style={styles.placeMeta}>
            {r.city} • by {r.userName}
          </Text>
          <Text style={styles.placeDesc}>{r.comment}</Text>
        </View>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { padding: 16, gap: 12, paddingBottom: 36 },
  searchRow: { flexDirection: 'row', gap: 8 },
  searchInput: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13 },
  searchBtn: { backgroundColor: '#2563eb', borderRadius: 12, paddingHorizontal: 16, justifyContent: 'center' },
  searchBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#e2e8f0', gap: 5 },
  cardSelected: { borderColor: '#2563eb', borderWidth: 2 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  placeName: { fontSize: 15, fontWeight: '700', color: '#0f172a', flex: 1 },
  ratingBadge: { backgroundColor: '#fef3c7', color: '#b45309', fontWeight: '700', fontSize: 12, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, overflow: 'hidden' },
  placeMeta: { fontSize: 12, color: '#64748b' },
  placeDesc: { fontSize: 12, color: '#334155', marginTop: 2 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a', marginTop: 6 },
  label: { fontSize: 11, fontWeight: '700', color: '#475569', textTransform: 'uppercase', marginTop: 4 },
  metaText: { fontSize: 12, color: '#b45309' },
  chipsScroll: { marginVertical: 4 },
  placeChip: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 7, marginRight: 8, backgroundColor: '#f8fafc' },
  placeChipActive: { borderColor: '#2563eb', backgroundColor: '#eff6ff' },
  placeChipText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  placeChipTextActive: { color: '#1d4ed8' },
  starsRow: { flexDirection: 'row', gap: 8, marginVertical: 4 },
  starBtn: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  starBtnActive: { backgroundColor: '#fef3c7', borderColor: '#f59e0b' },
  starText: { fontSize: 12, fontWeight: '700', color: '#b45309' },
  errorText: { color: '#dc2626', fontSize: 12 },
  successText: { color: '#15803d', fontSize: 12, fontWeight: '600' },
  submitBtn: { backgroundColor: '#2563eb', borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 6 },
  submitBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});

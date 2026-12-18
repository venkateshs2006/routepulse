import * as Location from 'expo-location';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { tourService } from '../services/tourService';
import { trackingService } from '../services/trackingService';
import { LocationLog, TourPlan } from '../types';

export const TrackingAlertsScreen: React.FC = () => {
  const [tours, setTours] = useState<TourPlan[]>([]);
  const [logs, setLogs] = useState<LocationLog[]>([]);
  const [selectedTourId, setSelectedTourId] = useState<number | null>(null);
  const [lat, setLat] = useState('26.9855');
  const [lng, setLng] = useState('75.8513');
  const [dayNum, setDayNum] = useState('1');
  const [delayed, setDelayed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const loadData = async () => {
    try {
      const toursData = await tourService.getMyTours();
      setTours(toursData);
      const unlocked = toursData.filter((t) => t.unlocked);
      if (unlocked.length > 0 && !selectedTourId) {
        setSelectedTourId(unlocked[0].id);
      }

      try {
        const logsData = await trackingService.getMyLocations();
        setLogs(logsData);
      } catch {
        const perTour = await Promise.all(
          toursData.map(async (t) => {
            try {
              const list = await trackingService.getLocations(t.id);
              return list.map((l) => ({ ...l, destination: l.destination || t.destination }));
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
      setStatusMsg('Could not load GPS logs.');
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const handleFetchDeviceGps = async () => {
    setStatusMsg('Requesting GPS...');
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setStatusMsg('Location permission denied. Enter coordinates manually.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setLat(pos.coords.latitude.toFixed(6));
      setLng(pos.coords.longitude.toFixed(6));
      setStatusMsg('Device GPS loaded.');
    } catch {
      setStatusMsg('Could not read device GPS.');
    }
  };

  const handleLogEvent = async (eventType: 'CHECK_IN' | 'CHECK_OUT') => {
    if (!selectedTourId) {
      setStatusMsg('Select an unlocked tour first.');
      return;
    }
    setSubmitting(true);
    setStatusMsg('');
    try {
      const created = await trackingService.logLocation(selectedTourId, {
        latitude: Number(lat),
        longitude: Number(lng),
        currentDayNumber: Number(dayNum),
        delayed,
        eventType,
      });
      setLogs((prev) => [created, ...prev]);
      setStatusMsg(`${eventType} logged!`);
    } catch (err: any) {
      setStatusMsg(err.response?.data?.error || 'Failed to log GPS event.');
    } finally {
      setSubmitting(false);
    }
  };

  const unlockedTours = tours.filter((t) => t.unlocked);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.title}>Check-In / Check-Out &amp; GPS</Text>
        {unlockedTours.length === 0 ? (
          <Text style={styles.warnText}>
            No unlocked tours yet. Unlock a tour or upgrade to Pro Pass to log GPS check-ins.
          </Text>
        ) : (
          <View style={styles.form}>
            <Text style={styles.label}>Select Unlocked Tour</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {unlockedTours.map((t) => {
                const active = selectedTourId === t.id;
                return (
                  <TouchableOpacity
                    key={t.id}
                    onPress={() => setSelectedTourId(t.id)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {t.destination}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={styles.row}>
              <View style={styles.half}>
                <Text style={styles.label}>Latitude</Text>
                <TextInput style={styles.input} keyboardType="numeric" value={lat} onChangeText={setLat} />
              </View>
              <View style={styles.half}>
                <Text style={styles.label}>Longitude</Text>
                <TextInput style={styles.input} keyboardType="numeric" value={lng} onChangeText={setLng} />
              </View>
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Day #</Text>
                <TextInput style={styles.input} keyboardType="numeric" value={dayNum} onChangeText={setDayNum} />
              </View>
              <View style={{ alignItems: 'center', marginTop: 14 }}>
                <Text style={styles.label}>Delayed?</Text>
                <Switch value={delayed} onValueChange={setDelayed} />
              </View>
            </View>

            <TouchableOpacity onPress={handleFetchDeviceGps} style={styles.gpsBtn}>
              <Text style={styles.gpsBtnText}>Use Device GPS</Text>
            </TouchableOpacity>

            {!!statusMsg && <Text style={styles.statusMsg}>{statusMsg}</Text>}

            <View style={styles.row}>
              <TouchableOpacity
                disabled={submitting}
                onPress={() => handleLogEvent('CHECK_IN')}
                style={[styles.actionBtn, { backgroundColor: '#16a34a' }]}
              >
                <Text style={styles.actionBtnText}>Check-In</Text>
              </TouchableOpacity>
              <TouchableOpacity
                disabled={submitting}
                onPress={() => handleLogEvent('CHECK_OUT')}
                style={[styles.actionBtn, { backgroundColor: '#2563eb' }]}
              >
                <Text style={styles.actionBtnText}>Check-Out</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      <Text style={styles.sectionTitle}>GPS Check-In / Check-Out &amp; Alerts ({logs.length})</Text>
      {logs.length === 0 ? (
        <Text style={styles.emptyText}>No GPS events recorded yet.</Text>
      ) : (
        logs.map((l) => (
          <View key={l.id} style={styles.logCard}>
            <View style={styles.logHeader}>
              <Text style={styles.logDest}>{l.destination || `Tour #${l.tourRequestId}`}</Text>
              <Text style={styles.logTime}>{new Date(l.loggedAt).toLocaleString()}</Text>
            </View>
            <Text style={styles.logCoords}>
              GPS: {l.latitude.toFixed(5)}, {l.longitude.toFixed(5)}
            </Text>
            <Text style={styles.logAlert}>{l.alertGenerated}</Text>
          </View>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { padding: 16, gap: 12, paddingBottom: 36 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#e2e8f0', gap: 8 },
  title: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  warnText: { fontSize: 12, color: '#92400e', backgroundColor: '#fef3c7', padding: 12, borderRadius: 10 },
  form: { gap: 10 },
  label: { fontSize: 11, fontWeight: '700', color: '#475569', textTransform: 'uppercase', marginBottom: 4 },
  chip: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6, marginRight: 8, backgroundColor: '#f8fafc' },
  chipActive: { borderColor: '#2563eb', backgroundColor: '#eff6ff' },
  chipText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  chipTextActive: { color: '#1d4ed8' },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  input: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, fontSize: 13 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  gpsBtn: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  gpsBtnText: { fontSize: 12, fontWeight: '700', color: '#334155' },
  statusMsg: { fontSize: 12, color: '#1d4ed8', fontWeight: '600' },
  actionBtn: { flex: 1, borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  actionBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a', marginTop: 4 },
  emptyText: { fontSize: 12, color: '#64748b' },
  logCard: { backgroundColor: '#fff', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#e2e8f0', gap: 4 },
  logHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  logDest: { fontSize: 13, fontWeight: '800', color: '#1d4ed8' },
  logTime: { fontSize: 11, color: '#64748b' },
  logCoords: { fontSize: 12, fontFamily: 'monospace', color: '#475569' },
  logAlert: { fontSize: 12, fontWeight: '600', color: '#0f172a', marginTop: 2 },
});

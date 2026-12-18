import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { API_BASE_URL, checkBackendHealth } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';

export const LoginScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('arjun@traveler.in');
  const [password, setPassword] = useState('User@123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [backendUp, setBackendUp] = useState<boolean | null>(null);

  useEffect(() => {
    checkBackendHealth().then(setBackendUp);
  }, []);

  const handleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const data = await authService.login(email, password);
      await login(data.token, data.user);
    } catch (err: any) {
      setError(
        err.response?.data?.error ||
          (err.code === 'ECONNABORTED' || !err.response
            ? `Cannot reach backend at ${API_BASE_URL}`
            : 'Invalid credentials')
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <View style={styles.card}>
        <Text style={styles.brand}>RoutePulse</Text>
        <Text style={styles.subtitle}>AI Tour Planner &amp; Live Travel Companion</Text>

        <View style={[styles.statusPill, backendUp ? styles.statusUp : styles.statusDown]}>
          <Text style={styles.statusText}>
            {backendUp === null
              ? 'Checking backend...'
              : backendUp
                ? `Backend Connected (${API_BASE_URL})`
                : `Backend Unreachable (${API_BASE_URL})`}
          </Text>
        </View>

        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.input}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          placeholder="••••••••"
        />

        {!!error && <Text style={styles.error}>{error}</Text>}

        <TouchableOpacity
          onPress={handleLogin}
          disabled={loading}
          style={[styles.primaryBtn, loading && { opacity: 0.6 }]}
        >
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Sign In</Text>}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('Register')} style={styles.linkBtn}>
          <Text style={styles.linkText}>New traveler? Create an account</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', justifyContent: 'center', padding: 20 },
  card: { backgroundColor: '#fff', borderRadius: 20, padding: 24, borderWidth: 1, borderColor: '#e2e8f0' },
  brand: { fontSize: 28, fontWeight: '800', color: '#1d4ed8', textAlign: 'center' },
  subtitle: { fontSize: 13, color: '#64748b', textAlign: 'center', marginTop: 4, marginBottom: 12 },
  statusPill: { borderRadius: 10, paddingVertical: 6, paddingHorizontal: 10, marginBottom: 8, alignItems: 'center' },
  statusUp: { backgroundColor: '#dcfce7' },
  statusDown: { backgroundColor: '#fef3c7' },
  statusText: { fontSize: 11, fontWeight: '600', color: '#334155', textAlign: 'center' },
  label: { fontSize: 12, fontWeight: '600', color: '#475569', marginBottom: 6, marginTop: 10 },
  input: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14, backgroundColor: '#fff' },
  error: { color: '#dc2626', fontSize: 13, marginTop: 10 },
  primaryBtn: { backgroundColor: '#2563eb', borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 18 },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  linkBtn: { marginTop: 16, alignItems: 'center' },
  linkText: { color: '#2563eb', fontWeight: '600', fontSize: 13 },
});

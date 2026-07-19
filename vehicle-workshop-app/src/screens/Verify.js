import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import api from '../config/api';

export default function VerifyScreen({ navigation, route }) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (route?.params?.email) {
      setEmail(route.params.email);
    }
  }, [route?.params?.email]);

  const handleVerify = async () => {
    if (!email || !code) return Alert.alert('Error', 'Email and code are required');
    try {
      setLoading(true);
      await api.post('/auth/verify', { email, code });
      Alert.alert('Verified', 'Email verified successfully. You can now login.');
      navigation.replace('Login');
    } catch (err) {
      console.error('Verify error:', err);
      Alert.alert('Error', err.response?.data?.error || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email) return Alert.alert('Error', 'Email required to resend verification code');
    try {
      setResending(true);
      await api.post('/auth/verify/resend', { email });
      Alert.alert('Sent', 'A new verification code was sent to your email.');
    } catch (err) {
      console.error('Resend error:', err);
      Alert.alert('Error', err.response?.data?.error || 'Could not resend code');
    } finally {
      setResending(false);
    }
  };

  return (
    <View style={styles.page}>
      <Text style={styles.title}>Verify your email</Text>
      <Text style={styles.subtitle}>
        Enter the 6-digit code sent to your email{email ? ` (${email})` : ''}.
      </Text>
      <TextInput
        placeholder="Email"
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <TextInput
        placeholder="6-digit code"
        style={styles.input}
        value={code}
        onChangeText={setCode}
        keyboardType="numeric"
      />
      <TouchableOpacity style={styles.btn} onPress={handleVerify} disabled={loading}>
        <Text style={styles.btnText}>{loading ? 'Verifying…' : 'Verify'}</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.secondaryBtn} onPress={handleResend} disabled={resending || !email}>
        <Text style={styles.secondaryText}>{resending ? 'Resending…' : 'Resend code'}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate('Login')}>
        <Text style={styles.link}>Back to login</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 20, justifyContent: 'center', backgroundColor: '#0F172A' },
  title: { color: '#fff', fontSize: 24, fontWeight: '700', marginBottom: 10 },
  subtitle: { color: '#CBD5E1', marginBottom: 18, fontSize: 14 },
  input: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 12 },
  btn: { backgroundColor: '#22C55E', padding: 14, borderRadius: 12, alignItems: 'center', marginBottom: 12 },
  btnText: { color: '#fff', fontWeight: '700' },
  secondaryBtn: { borderWidth: 1, borderColor: '#FFFFFF', padding: 14, borderRadius: 12, alignItems: 'center', marginBottom: 12 },
  secondaryText: { color: '#fff', fontWeight: '700' },
  link: { color: '#94A3B8', textAlign: 'center', marginTop: 8 },
});

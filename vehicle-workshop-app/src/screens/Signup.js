import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../config/api';

const roles = ['CUSTOMER', 'MECHANIC'];

export default function SignupScreen({ navigation }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [workshop, setWorkshop] = useState('');
  const [role, setRole] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignup = async () => {
    console.log('🔘 Signup button clicked');
    
    if (!name || !email || !phone || !password || !confirmPassword || !role) {
      Alert.alert('Error', 'All fields are required');
      return;
    }

    if (!email.includes('@')) {
      Alert.alert('Error', 'Invalid email');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    if (role === 'MECHANIC' && !workshop.trim()) {
      Alert.alert('Error', 'Workshop name is required for mechanic signup');
      return;
    }

    try {
      setLoading(true);
      console.log('📤 Sending signup request...');

      // Prepare user data
      const userData = {
        name,
        email,
        phone,
        password,
        role: role.toLowerCase(),
        workshopName: role === 'MECHANIC' ? workshop.trim() : undefined,
        city: 'Rawalpindi', // Default city, can be updated later
      };

      console.log('Data being sent:', userData);

      // Call backend signup API
      const response = await api.post('/auth/signup', userData);
      console.log('✅ Signup response:', response.data);
      Alert.alert('Success', 'Account created. A verification code was sent to your email. Please verify before logging in.');
      navigation.replace('Verify', { email });
    } catch (error) {
      console.error('Signup error:', error);
      Alert.alert('Error', error.response?.data?.error || 'Signup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <Text style={styles.appName}>WRENTCHUP</Text>
      <Text style={styles.tagline}>Smart solutions for car problems</Text>
      <Text style={styles.title}>Create Account</Text>

      <TextInput placeholder="Full Name" style={styles.input} value={name} onChangeText={setName} />
      <TextInput placeholder="Email" style={styles.input} value={email} onChangeText={setEmail} />
      <TextInput placeholder="Phone" style={styles.input} value={phone} onChangeText={setPhone} />
      <TextInput placeholder="Password" style={styles.input} secureTextEntry value={password} onChangeText={setPassword} />
      <TextInput placeholder="Confirm Password" style={styles.input} secureTextEntry value={confirmPassword} onChangeText={setConfirmPassword} />

      <Text style={styles.roleTitle}>Signup as</Text>

      <View style={styles.roleContainer}>
        {roles.map(item => (
          <TouchableOpacity
            key={item}
            style={[
              styles.roleButton,
              role === item && styles.roleActive,
            ]}
            onPress={() => setRole(item)}
          >
            <Text
              style={[
                styles.roleText,
                role === item && styles.roleTextActive,
              ]}
            >
              {item}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {role === 'MECHANIC' && (
        <TextInput
          placeholder="Workshop Name"
          style={styles.input}
          value={workshop}
          onChangeText={setWorkshop}
        />
      )}

      <TouchableOpacity style={styles.button} onPress={handleSignup} disabled={loading}>
        <Text style={styles.buttonText}>{loading ? 'Creating account...' : 'Sign Up'}</Text>
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
    padding: 20,
    justifyContent: 'center',
  },

  /* ---------- HEADER ---------- */
  header: {
    marginBottom: 30,
  },
  appName: {
    fontSize: 34,
    fontWeight: '800',
    color: '#22C55E',
  },
  tagline: {
    color: '#CBD5E1',
    marginTop: 6,
    fontSize: 15,
  },

  /* ---------- CARD ---------- */
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    elevation: 6,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 15,
    color: '#0F172A',
  },

  /* ---------- INPUTS ---------- */
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 15,
    marginBottom: 12,
    backgroundColor: '#F8FAFC',
    color: '#0F172A',
  },

  /* ---------- ROLES ---------- */
  roleTitle: {
    fontWeight: '600',
    marginVertical: 10,
    color: '#0F172A',
  },
  roleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 15,
  },
  roleButton: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleActive: {
    backgroundColor: '#22C55E',
    borderColor: '#22C55E',
  },
  roleText: {
    fontWeight: '700',
    fontSize: 13,
    color: '#0F172A',
    textAlign: 'center',
  },
  roleTextActive: {
    color: '#FFFFFF',
  },

  /* ---------- BUTTON ---------- */
  button: {
    backgroundColor: '#0F172A',
    height: 50,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },

  /* ---------- LINK ---------- */
  link: {
    textAlign: 'center',
    marginTop: 15,
    color: '#475569',
    fontSize: 14,
  },
});


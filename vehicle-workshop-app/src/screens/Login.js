import React, { useState, useContext } from 'react';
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
import { CustomerContext } from '../context/CustomerContext';

const roles = ['CUSTOMER', 'MECHANIC','ADMIN'];

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('');
  const [loading, setLoading] = useState(false);
  const { loadProfile } = useContext(CustomerContext);

  const handleLogin = async () => {
    console.log('🔘 Login button clicked');
    
    if (!email || !password) {
      Alert.alert('Error', 'Email and password are required');
      return;
    }

    if (!role) {
      Alert.alert('Error', 'Please select your login role');
      return;
    }

    if (!email.includes('@')) {
      Alert.alert('Error', 'Enter a valid email');
      return;
    }

    try {
      setLoading(true);
      console.log('📤 Sending login request...');
      console.log('Email:', email, 'Role selected:', role);

      // Call backend login API
      const response = await api.post('/auth/login', {
        email,
        password,
        role: role.toLowerCase(),
      });

      console.log('✅ Login response:', response.data);

      const { token, user } = response.data;

      // Save token to AsyncStorage
      await AsyncStorage.setItem('authToken', token);
      await AsyncStorage.setItem('user', JSON.stringify(user));

      // Load profile data
      await loadProfile();

      // Navigate based on role
      if (user.role === 'customer') {
        console.log('Navigating to CustomerDashboard');
        navigation.replace('CustomerDashboard');
      } else if (user.role === 'mechanic') {
        console.log('Navigating to MechanicDashboard');
        navigation.replace('MechanicDashboard');
      } else if (user.role === 'admin') {
        console.log('Navigating to AdminDashboard');
        navigation.replace('AdminDashboard');
      }

      Alert.alert('Success', 'Logged in successfully!');
    } catch (error) {
      console.error('❌ Login error:', error.message, error.response?.data);
      const errorMessage = error.response?.data?.error || 'Login failed. Please try again.';
      if (error.response?.status === 403 || errorMessage.toLowerCase().includes('not verified')) {
        Alert.alert('Verify Email', 'Your account needs verification. Redirecting to verification screen.');
        navigation.navigate('Verify', { email });
      } else {
        Alert.alert('Error', errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.appName}>WRENTCHUP</Text>
        <Text style={styles.tagline}>
          Smart solutions for car problems
        </Text>
      </View>

      {/* Card */}
      <View style={styles.card}>
        <Text style={styles.title}>Welcome Back 👋</Text>

        <TextInput
          placeholder="Email"
          placeholderTextColor="#94A3B8"
          style={styles.input}
          value={email}
          onChangeText={setEmail}
        />

        <TextInput
          placeholder="Password"
          placeholderTextColor="#94A3B8"
          style={styles.input}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <Text style={styles.roleTitle}>Login as</Text>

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

        <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
          <Text style={styles.buttonText}>{loading ? 'Logging in...' : 'Login'}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
          <Text style={styles.link}>
            Don’t have an account? Sign up
          </Text>
        </TouchableOpacity>
      </View>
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

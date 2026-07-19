import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// If you're running on a real Android phone, use your laptop's local IP on the same Wi-Fi.
// The laptop IP seen in Expo logs was 192.168.100.10.
// Use the development machine's LAN IP so physical devices can reach the backend.
// Update this to your laptop's IP when testing on a phone. Detected dev IP used in logs: 192.168.100.7
const MANUAL_ANDROID_API_URL = 'http://192.168.100.7:5002/api';

const defaultBaseUrl = Platform.OS === 'web'
  ? 'http://localhost:5000/api'
  : Platform.OS === 'android'
    ? MANUAL_ANDROID_API_URL
    : 'http://localhost:5000/api';

const getBaseUrl = async () => {
  if (Platform.OS === 'web') return defaultBaseUrl;

  // Prefer the Expo host address from the manifest when running on a physical Expo device.
  try {
    const ConstantsModule = await import('expo-constants');
    const Constants = ConstantsModule.default || ConstantsModule;
    const expoManifest = Constants.manifest || Constants.expoConfig || {};
    const hostString = expoManifest.debuggerHost || expoManifest.hostUri || expoManifest?.packagerOpts?.host || expoManifest?.packagerOpts?.devClient?.host;
    if (hostString) {
      const hostPart = hostString.split(':')[0];
      if (hostPart && hostPart !== '127.0.0.1' && hostPart !== 'localhost') {
        return `http://${hostPart}:5002/api`;
      }
    }
  } catch (constErr) {
    console.warn('expo-constants unavailable or could not parse host:', constErr?.message || constErr);
  }

  try {
    let netMod = null;
    try {
      netMod = await import('expo-network');
      netMod = netMod.default || netMod;
    } catch (impErr) {
      netMod = null;
    }

    if (!netMod) {
      console.warn('expo-network unavailable; using default base URL', defaultBaseUrl);
      return defaultBaseUrl;
    }

    let ip = null;
    if (typeof netMod.getIpAddressAsync === 'function') {
      try {
        const state = await netMod.getIpAddressAsync();
        ip = state.ip || state.ipv4 || null;
      } catch (e) {
        ip = null;
      }
    }

    if (!ip && typeof netMod.getNetworkStateAsync === 'function') {
      try {
        const status = await netMod.getNetworkStateAsync();
        ip = status.ipAddress || status.ipAddressIPv4 || null;
      } catch (e) {
        ip = null;
      }
    }

    if (!ip || ip === '127.0.0.1') {
      return defaultBaseUrl;
    }

    return `http://${ip}:5002/api`;
  } catch (err) {
    console.error('Network error while resolving API host:', err);
    return defaultBaseUrl;
  }
};

const api = axios.create({
  baseURL: defaultBaseUrl,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

getBaseUrl().then((base) => {
  if (base !== api.defaults.baseURL) {
    api.defaults.baseURL = base;
    console.log('API baseURL updated to', base);
  } else {
    console.log('API baseURL initialized to', base);
  }
});

api.interceptors.request.use(async (config) => {
  try {
    const token = await AsyncStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch (error) {
    console.error('Error getting token:', error);
  }
  console.log('API Request:', config.method.toUpperCase(), config.baseURL ? `${config.baseURL}${config.url}` : config.url);
  return config;
});

api.interceptors.response.use(
  (response) => {
    console.log('API Response:', response.status, response.data);
    return response;
  },
  async (error) => {
    console.error('API Error:', error.response?.status, error.response?.data || error.message);
    if (error.response?.status === 401) {
      await AsyncStorage.removeItem('authToken');
      await AsyncStorage.removeItem('user');
    }
    return Promise.reject(error);
  }
);

export { getBaseUrl };
export default api;

import React, { createContext, useState, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { io } from 'socket.io-client';
import api, { getBaseUrl } from '../config/api';

export const CustomerContext = createContext(null);

export function CustomerProvider({ children }) {
  const [profile, setProfile] = useState({ name: '', city: '', avatar: null, contact: '' });
  const [sessionMechanicId] = useState(() => `mech_${Date.now()}`);
  const [vehicles, setVehicles] = useState([]);
  const [workshops, setWorkshops] = useState([]);
  const [locationInfo, setLocationInfo] = useState(null);
  const [serviceAreaAvailable, setServiceAreaAvailable] = useState(true);
  const [serviceAreaMessage, setServiceAreaMessage] = useState('');
  const [requests, setRequests] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [workshopsLoading, setWorkshopsLoading] = useState(false);
  const [workshopsError, setWorkshopsError] = useState('');
  const [loading, setLoading] = useState(false);
  const [vehicleLoading, setVehicleLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const socketRef = useRef(null);

  const getSocketServerUrl = async () => {
    const baseUrl = await getBaseUrl();
    return baseUrl.replace(/\/api$/, '');
  };

  const connectSocket = async (user) => {
    if (!user || socketRef.current) return;
    try {
      const socketUrl = await getSocketServerUrl();
      const socket = io(socketUrl, { transports: ['websocket'] });
      socketRef.current = socket;

      socket.on('connect', () => {
        console.log('Socket connected:', socket.id);
        socket.emit('joinRoom', user.id, user.role ? user.role.toLowerCase() : user.role);
      });

      socket.on('requestNotification', async (data) => {
        console.log('Request notification:', data);
        setNotifications((prev) => [data, ...prev]);
        if ((user.role || '').toLowerCase() === 'mechanic') {
          await loadRequests('mechanic');
        }
      });

      socket.on('bidNotification', async (data) => {
        console.log('Bid notification:', data);
        setNotifications((prev) => [data, ...prev]);
        if ((user.role || '').toLowerCase() === 'customer') {
          await loadRequests('customer');
        }
      });

      socket.on('bidAcceptedNotification', async (data) => {
        console.log('Bid accepted:', data);
        setNotifications((prev) => [data, ...prev]);
        if ((user.role || '').toLowerCase() === 'mechanic') {
          await loadAppointments('mechanic');
        }
        await loadRequests(user.role);
      });

      socket.on('appointmentCreated', async (data) => {
        console.log('Appointment created:', data);
        setNotifications((prev) => [data, ...prev]);
        if ((user.role || '').toLowerCase() === 'mechanic') {
          await loadAppointments('mechanic');
        } else if ((user.role || '').toLowerCase() === 'customer') {
          await loadAppointments('customer');
        }
      });

      socket.on('bidRejectedNotification', (data) => {
        console.log('Bid rejected:', data);
        setNotifications((prev) => [data, ...prev]);
      });

      socket.on('newChatMessage', (data) => {
        console.log('New chat message:', data);
        setNotifications((prev) => [data, ...prev]);
      });

      socket.on('aiResponseReceived', (data) => {
        console.log('AI response:', data);
        setNotifications((prev) => [data, ...prev]);
      });

      socket.on('disconnect', () => {
        console.log('Socket disconnected');
      });
    } catch (error) {
      console.error('Socket connect error:', error);
    }
  };

  // Load requests from backend depending on user role
  const loadRequests = async (role = profile.role) => {
    try {
      const normalizedRole = (role || '').toLowerCase();
      const endpoint = normalizedRole === 'mechanic'
        ? '/requests'
        : normalizedRole === 'customer'
          ? '/requests/my-requests'
          : normalizedRole === 'admin'
            ? '/requests'
            : '/requests';
      const response = await api.get(endpoint);
      setRequests(response.data);
    } catch (error) {
      console.error('Error loading requests:', error);
    }
  };

  const calculateDistanceKm = (lat1, lon1, lat2, lon2) => {
    const toRad = (value) => (value * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Robust reverse geocoding: retry native call then fallback to Nominatim
  const reverseWithRetry = async (lat, lng) => {
    const max = 3;
    for (let i = 0; i < max; i++) {
      try {
        const res = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
        if (Array.isArray(res) && res.length) return res[0];
      } catch (err) {
        console.warn('reverseGeocodeAsync attempt failed', i + 1, err?.message || err);
      }
      await new Promise((r) => setTimeout(r, 700 * (i + 1)));
    }

    // Fallback to OpenStreetMap Nominatim (no API key required)
    try {
      const resp = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
        { headers: { 'User-Agent': 'VehicleWorkshopApp/1.0' } }
      );
      const j = await resp.json();
      return {
        city: j.address?.city || j.address?.town || j.address?.village || j.address?.state || '',
        region: j.address?.state || '',
      };
    } catch (e) {
      console.warn('Nominatim fallback failed', e?.message || e);
      return null;
    }
  };

  const loadWorkshops = async (coords) => {
    setWorkshopsLoading(true);
    setWorkshopsError('');

    const fallbackWorkshops = (items) => items.map((item) => {
      const distance = coords
        ? parseFloat(calculateDistanceKm(coords.latitude, coords.longitude, item.lat, item.lng).toFixed(1))
        : (item.distance || null);
      const name = item.name || item.owner_name || item.address || item.city || 'Unnamed Workshop';
      return {
        ...item,
        name,
        dist: typeof distance === 'number' ? distance : item.dist,
        distanceText: item.distanceText || (distance !== null ? `${distance.toFixed(1)} km` : 'N/A'),
      };
    });

    try {
      const response = await api.get('/workshops');
      const items = Array.isArray(response.data) ? response.data : [];
      const enriched = fallbackWorkshops(items);
      const nearby = enriched;
      setWorkshops(nearby);
    } catch (error) {
      console.error('Workshop load error:', error);
      setWorkshopsError('Unable to load workshop data from server.');
      setWorkshops([]);
    } finally {
      setWorkshopsLoading(false);
    }
  };

  const loadLocation = async () => {
    try {
      setLocationLoading(true);
      if (Platform.OS === 'web') {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setServiceAreaMessage('Location permission needed to show nearby service availability.');
          setServiceAreaAvailable(false);
          await loadWorkshops(null);
          return;
        }
      }
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setServiceAreaMessage('Location access denied. Please enable location permissions.');
        setServiceAreaAvailable(false);
        await loadWorkshops(null);
        return;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest });
      const coords = position.coords;
      const info = await reverseWithRetry(coords.latitude, coords.longitude);
      const city = info?.city || info?.region || info?.subregion || '';
      const normalizedCity = city.toLowerCase();
      const allowed = normalizedCity.includes('rawalpindi') || normalizedCity.includes('islamabad');
      setLocationInfo({ city, region: info?.region, coords });
      setServiceAreaAvailable(allowed);
      setServiceAreaMessage(allowed
        ? `Service available in ${city}`
        : 'Service is currently only available in Rawalpindi and Islamabad.');
      await loadWorkshops(coords);
    } catch (error) {
      console.error('Location load error:', error);
      setServiceAreaMessage('Could not determine location. Service available only in Rawalpindi and Islamabad.');
      setServiceAreaAvailable(false);
      await loadWorkshops(null);
    } finally {
      setLocationLoading(false);
    }
  };

  const loadVehicles = async () => {
    try {
      setVehicleLoading(true);
      const response = await api.get('/vehicles');
      setVehicles(response.data || []);
    } catch (error) {
      console.error('Error loading vehicles:', error);
    } finally {
      setVehicleLoading(false);
    }
  };

  const updateVehicle = async (id, patch) => {
    try {
      setLoading(true);
      const { name, make, model, year, plate, licensePlate } = patch;
      const payload = { name, make, model, year, licensePlate: licensePlate || plate };
      const response = await api.put(`/vehicles/${id}`, payload);
      setVehicles((prev) => prev.map((v) => (v.id === id ? response.data : v)));
      return response.data;
    } catch (error) {
      console.error('Error updating vehicle:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const deleteVehicle = async (id) => {
    try {
      setLoading(true);
      await api.delete(`/vehicles/${id}`);
      setVehicles((prev) => prev.filter((v) => v.id !== id));
      return true;
    } catch (error) {
      console.error('Error deleting vehicle:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const normalizeUser = (user) => ({
    ...user,
    role: user.role ? user.role.toLowerCase() : user.role,
    avatar: user.avatar_url || user.avatar || null,
    contact: user.phone || user.contact || '',
    cnic: user.cnic || user.CNIC || '',
  });

  // Load profile from backend
  const loadProfile = async () => {
    try {
      const baseUrl = await getBaseUrl();
      api.defaults.baseURL = baseUrl;
      const response = await api.get('/auth/profile');
      const normalized = normalizeUser(response.data);
      setProfile(normalized);
      await connectSocket(normalized);

      const role = (normalized.role || '').toLowerCase();
      if (role === 'customer') {
        await loadVehicles();
        await loadLocation();
        await loadRequests(role);
        await loadAppointments(role);
      } else if (role === 'mechanic') {
        await loadRequests(role);
        await loadAppointments(role);
      } else if (role === 'admin') {
        await loadAppointments(role);
      }

      return normalized;
    } catch (error) {
      console.error('Error loading profile:', error);
      return null;
    }
  };

  // Load appointments from backend
  const loadAppointments = async (role = profile.role) => {
    try {
      const normalizedRole = (role || '').toLowerCase();
      const endpoint = normalizedRole === 'mechanic'
        ? '/appointments/mechanic'
        : normalizedRole === 'customer'
          ? '/appointments/customer'
          : normalizedRole === 'admin'
            ? '/appointments'
            : '/appointments/customer';
      const response = await api.get(endpoint);
      setAppointments(response.data);
    } catch (error) {
      console.error('Error loading appointments:', error);
    }
  };

  // Add vehicle
  const addVehicle = async (vehicle) => {
    try {
      setLoading(true);
      const response = await api.post('/vehicles', {
        name: vehicle.name,
        make: vehicle.make,
        model: vehicle.model,
        year: vehicle.year,
        licensePlate: vehicle.licensePlate || vehicle.plate || '',
      });
      setVehicles((p) => [response.data, ...p]);
      return response.data;
    } catch (error) {
      console.error('Error adding vehicle:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Add request (post issue)
  const addRequest = async (request) => {
    try {
      setLoading(true);
      const response = await api.post('/requests', {
        title: request.title,
        description: request.description,
        vehicleId: request.vehicleId,
        images: request.images || [],
      });
      setRequests((p) => [response.data.request || response.data, ...p]);
      return response.data.request || response.data;
    } catch (error) {
      console.error('Error adding request:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Update request
  const updateRequest = async (id, patch) => {
    try {
      const response = await api.put(`/requests/${id}`, patch);
      setRequests((p) => p.map((r) => (r.id === id ? response.data : r)));
    } catch (error) {
      console.error('Error updating request:', error);
      throw error;
    }
  };

  // Remove request
  const removeRequest = async (id) => {
    try {
      await api.delete(`/requests/${id}`);
      setRequests((p) => p.filter((r) => r.id !== id));
    } catch (error) {
      console.error('Error removing request:', error);
      throw error;
    }
  };

  // Add bid
  const addBid = async (requestId, bid) => {
    try {
      setLoading(true);
      const response = await api.post('/bids', {
        requestId,
        amount: bid.amount,
        description: bid.description,
      });
      // Reload requests to get updated bid list
      await loadRequests(profile.role);
      return response.data;
    } catch (error) {
      console.error('Error adding bid:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Update bid
  const updateBid = async (bidId, patch) => {
    try {
      setLoading(true);
      const response = await api.put(`/bids/${bidId}`, patch);
      // Reload requests
      await loadRequests(profile.role);
      return response.data;
    } catch (error) {
      console.error('Error updating bid:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Remove bid
  const removeBid = async (bidId) => {
    try {
      setLoading(true);
      await api.delete(`/bids/${bidId}`);
      // Reload requests
      await loadRequests(profile.role);
    } catch (error) {
      console.error('Error removing bid:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Accept bid
  const acceptBid = async (bidId) => {
    try {
      setLoading(true);
      const response = await api.post(`/bids/${bidId}/accept`);
      // Reload requests and appointments
      await loadRequests(profile.role);
      await loadAppointments(profile.role);
      return response.data;
    } catch (error) {
      console.error('Error accepting bid:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Add complaint
  const addComplaint = async (complaint) => {
    try {
      setLoading(true);
      const response = await api.post('/complaints', {
        subject: complaint.subject,
        details: complaint.details,
        contactNumber: complaint.contactNumber,
        workshopName: complaint.workshopName,
      });
      const payload = response.data.complaint || response.data;
      setComplaints((p) => [payload, ...p]);
      return payload;
    } catch (error) {
      console.error('Error adding complaint:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Add appointment
  const addAppointment = async (appointmentData) => {
    try {
      setLoading(true);
      const response = await api.post('/appointments', {
        mechanicId: appointmentData.mechanicId,
        requestId: appointmentData.requestId,
        appointmentDate: appointmentData.appointmentDate,
      });
      setAppointments((p) => [response.data, ...p]);
      return response.data;
    } catch (error) {
      console.error('Error adding appointment:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Cancel appointment
  const cancelAppointment = async (appointmentId) => {
    try {
      setLoading(true);
      await updateAppointmentStatus(appointmentId, 'cancelled');
      // reload appointments for current role
      await loadAppointments(profile.role);
      return true;
    } catch (error) {
      console.error('Error cancelling appointment:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const updateAppointmentStatus = async (appointmentId, status) => {
    try {
      const response = await api.put(`/appointments/${appointmentId}`, { status });
      await loadAppointments(profile.role);
      return response.data.appointment || response.data;
    } catch (error) {
      console.error('Error updating appointment status:', error);
      throw error;
    }
  };

  // Submit review (customer -> mechanic or mechanic -> customer)
  const submitReview = async (reviewedId, rating, reviewText, reviewedRole, appointmentId = null) => {
    try {
      setLoading(true);
      const response = await api.post('/reviews', {
        reviewedId,
        rating,
        reviewText,
        reviewedRole,
      });
      await loadAppointments(profile.role);
      await loadRequests(profile.role);
      return response.data;
    } catch (error) {
      console.error('Error submitting review:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const getReviewsByUserId = async (userId) => {
    try {
      const response = await api.get(`/reviews/${userId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching reviews for user:', error);
      return { success: false, reviews: [], summary: { review_count: 0, avg_rating: null } };
    }
  };

  // Logout
  const logout = async () => {
    try {
      await AsyncStorage.removeItem('authToken');
      await AsyncStorage.removeItem('user');
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setProfile({ name: '', city: '', avatar: null });
      setVehicles([]);
      setAppointments([]);
      setRequests([]);
      setNotifications([]);
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  // Update profile
  const updateProfile = async (patch) => {
    try {
      setLoading(true);
      const outgoing = {
        ...patch,
        phone: patch.contact || patch.phone,
        avatarUrl: patch.avatarUrl || patch.avatar,
      };
      delete outgoing.contact;
      delete outgoing.avatar;
      const response = await api.put('/auth/profile', outgoing);
      const normalized = normalizeUser(response.data.user || response.data);
      setProfile(normalized);
      return normalized;
    } catch (error) {
      console.error('Error updating profile:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Load initial data when component mounts
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const token = await AsyncStorage.getItem('authToken');
        if (token) {
          await loadProfile();
        }
      } catch (error) {
        console.error('Error loading initial data:', error);
      }
    };

    loadInitialData();
  }, []);

  return (
    <CustomerContext.Provider value={{
      profile,
      vehicles,
      workshops,
      locationInfo,
      serviceAreaAvailable,
      serviceAreaMessage,
      requests,
      complaints,
      appointments,
      notifications,
      sessionMechanicId,
      loading,
      locationLoading,
      addVehicle,
      updateVehicle,
      deleteVehicle,
      addRequest,
      addBid,
      updateBid,
      removeBid,
      acceptBid,
      addComplaint,
      updateRequest,
      removeRequest,
      addAppointment,
      cancelAppointment,
      submitReview,
      updateProfile,
      logout,
      loadRequests,
      loadAppointments,
      loadProfile,
      loadVehicles,
      loadLocation,
      loadWorkshops,
      getReviewsByUserId,
      updateAppointmentStatus,
      workshopsLoading,
      workshopsError,
      vehicleLoading,
    }}>
      {children}
    </CustomerContext.Provider>
  );
}

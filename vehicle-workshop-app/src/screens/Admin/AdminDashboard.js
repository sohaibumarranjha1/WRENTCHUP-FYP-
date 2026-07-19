import React, { useCallback, useContext, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { CustomerContext } from '../../context/CustomerContext';
import api from '../../config/api';

export default function AdminDashboard() {
  const navigation = useNavigation();
  const { logout } = useContext(CustomerContext);
  const [stats, setStats] = useState({
    customersCount: 0,
    workshopsCount: 0,
    complaintsOpenCount: 0,
  });

  const loadStats = useCallback(async () => {
    try {
      const response = await api.get('/admin/stats');
      setStats({
        customersCount: response.data?.customersCount || 0,
        workshopsCount: response.data?.workshopsCount || 0,
        complaintsOpenCount: response.data?.complaintsOpenCount || 0,
      });
    } catch (error) {
      console.error('Admin stats load error:', error);
      Alert.alert('Error', 'Could not load dashboard stats.');
    }
  }, []);

  useEffect(() => {
    loadStats();
    const timer = setInterval(loadStats, 10000);
    return () => clearInterval(timer);
  }, [loadStats]);

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Admin Panel</Text>
        <Text style={styles.subtitle}>System Management</Text>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statNum}>{stats.customersCount}</Text>
          <Text style={styles.statLabel}>Total Customers</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNum}>{stats.workshopsCount}</Text>
          <Text style={styles.statLabel}>Workshops</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNum}>{stats.complaintsOpenCount}</Text>
          <Text style={styles.statLabel}>Open Complaints</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Management</Text>

      <TouchableOpacity style={styles.menuBtn} onPress={() => navigation.navigate('ManageCustomers')}>
        <Text style={styles.menuBtnText}>👥 Manage Customers</Text>
        <Text style={styles.menuBtnDesc}>View, suspend, or remove customer accounts</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.menuBtn} onPress={() => navigation.navigate('ManageWorkshops')}>
        <Text style={styles.menuBtnText}>🔧 Manage Workshops</Text>
        <Text style={styles.menuBtnDesc}>Approve or block workshop registrations</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.menuBtn} onPress={() => navigation.navigate('ComplaintsInbox')}>
        <Text style={styles.menuBtnText}>📬 Complaints Inbox</Text>
        <Text style={styles.menuBtnDesc}>View and resolve customer complaints</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.menuBtn} onPress={() => navigation.navigate('RatingsReviews')}>
        <Text style={styles.menuBtnText}>⭐ Ratings & Reviews</Text>
        <Text style={styles.menuBtnDesc}>Moderate reviews and monitor platform ratings</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.menuBtn} onPress={() => navigation.navigate('AdminSettings')}>
        <Text style={styles.menuBtnText}>⚙️ Settings</Text>
        <Text style={styles.menuBtnDesc}>Configure system settings and policies</Text>
      </TouchableOpacity>

      <TouchableOpacity style={[styles.menuBtn, styles.logoutMenuBtn]} onPress={() => { logout(); navigation.replace('Login'); }}>
        <Text style={[styles.menuBtnText, { color: '#DC2626' }]}>🚪 Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: '#0F172A', flex: 1 },
  container: { padding: 20, paddingBottom: 60 },
  header: { marginBottom: 24 },
  title: { color: '#fff', fontSize: 26, fontWeight: '800' },
  subtitle: { color: '#9AA6B2', fontSize: 14, marginTop: 4 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  statCard: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 12, marginRight: 8, alignItems: 'center' },
  statNum: { color: '#0F172A', fontSize: 20, fontWeight: '800' },
  statLabel: { color: '#6B7280', fontSize: 12, marginTop: 4 },
  sectionTitle: { color: '#fff', fontSize: 16, fontWeight: '700', marginBottom: 12 },
  menuBtn: { backgroundColor: '#fff', borderRadius: 14, padding: 16, marginBottom: 12, elevation: 3 },
  menuBtnText: { color: '#0F172A', fontSize: 16, fontWeight: '700', marginBottom: 4 },
  menuBtnDesc: { color: '#6B7280', fontSize: 13 },
  logoutMenuBtn: { backgroundColor: '#FFF7F7', borderLeftWidth: 3, borderLeftColor: '#DC2626' }
});

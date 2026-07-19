import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Switch, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import api from '../../config/api';

export default function AdminSettings() {
  const navigation = useNavigation();
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [autoApproveWorkshops, setAutoApproveWorkshops] = useState(false);
  const [stats, setStats] = useState({ totalUsers: 0, totalWorkshops: 0, openComplaints: 0 });
  const [lastBackupAt, setLastBackupAt] = useState(null);

  const loadSettings = useCallback(async () => {
    try {
      const response = await api.get('/admin/settings');
      setMaintenanceMode(Boolean(response.data?.maintenanceMode));
      setEmailNotifications(Boolean(response.data?.emailNotifications));
      setAutoApproveWorkshops(Boolean(response.data?.autoApproveWorkshops));
      setStats(response.data?.stats || { totalUsers: 0, totalWorkshops: 0, openComplaints: 0 });
      setLastBackupAt(response.data?.lastBackupAt || null);
    } catch (error) {
      console.error('Load settings error:', error);
      Alert.alert('Error', 'Could not load settings.');
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const updateSettings = async (patch) => {
    try {
      await api.put('/admin/settings', patch);
    } catch (error) {
      console.error('Update settings error:', error);
      Alert.alert('Error', 'Could not update settings.');
      await loadSettings();
    }
  };

  const runAction = async (action) => {
    try {
      if (action === 'clear-cache') {
        await api.post('/admin/actions/clear-cache');
        Alert.alert('Success', 'Cache cleared.');
      } else if (action === 'backup') {
        const response = await api.post('/admin/actions/backup');
        setLastBackupAt(response.data?.backupAt || null);
        Alert.alert('Success', 'System backup completed.');
      } else if (action === 'export') {
        await api.get('/admin/actions/export');
        Alert.alert('Success', 'Data export generated from backend.');
      }
      await loadSettings();
    } catch (error) {
      console.error('Admin action error:', error);
      Alert.alert('Error', 'Action failed.');
    }
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Admin Settings</Text>
      </View>

      <Text style={styles.sectionTitle}>System Configuration</Text>

      <View style={styles.settingCard}>
        <View>
          <Text style={styles.settingName}>Maintenance Mode</Text>
          <Text style={styles.settingDesc}>Temporarily disable app for maintenance</Text>
        </View>
        <Switch
          value={maintenanceMode}
          onValueChange={(value) => {
            setMaintenanceMode(value);
            updateSettings({ maintenanceMode: value });
          }}
        />
      </View>

      <View style={styles.settingCard}>
        <View>
          <Text style={styles.settingName}>Email Notifications</Text>
          <Text style={styles.settingDesc}>Send notifications to admins</Text>
        </View>
        <Switch
          value={emailNotifications}
          onValueChange={(value) => {
            setEmailNotifications(value);
            updateSettings({ emailNotifications: value });
          }}
        />
      </View>

      <View style={styles.settingCard}>
        <View>
          <Text style={styles.settingName}>Auto-Approve Workshops</Text>
          <Text style={styles.settingDesc}>Automatically approve new workshop registrations</Text>
        </View>
        <Switch
          value={autoApproveWorkshops}
          onValueChange={(value) => {
            setAutoApproveWorkshops(value);
            updateSettings({ autoApproveWorkshops: value });
          }}
        />
      </View>

      <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Database Actions</Text>

      <TouchableOpacity style={styles.actionBtn} onPress={() => runAction('clear-cache')}>
        <Text style={styles.actionText}>🗑️ Clear Cache</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.actionBtn} onPress={() => runAction('export')}>
        <Text style={styles.actionText}>📥 Export Data</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.actionBtn} onPress={() => runAction('backup')}>
        <Text style={styles.actionText}>🔄 Backup System</Text>
      </TouchableOpacity>

      <Text style={[styles.sectionTitle, { marginTop: 24 }]}>System Info</Text>

      <View style={styles.infoCard}>
        <View style={styles.infoPair}>
          <Text style={styles.infoLabel}>App Version</Text>
          <Text style={styles.infoValue}>1.0.0</Text>
        </View>
        <View style={styles.infoPair}>
          <Text style={styles.infoLabel}>Last Backup</Text>
          <Text style={styles.infoValue}>{lastBackupAt ? new Date(lastBackupAt).toLocaleString() : 'Never'}</Text>
        </View>
        <View style={styles.infoPair}>
          <Text style={styles.infoLabel}>Total Users</Text>
          <Text style={styles.infoValue}>{stats.totalUsers}</Text>
        </View>
        <View style={styles.infoPair}>
          <Text style={styles.infoLabel}>Total Workshops</Text>
          <Text style={styles.infoValue}>{stats.totalWorkshops}</Text>
        </View>
        <View style={[styles.infoPair, { borderBottomWidth: 0 }]}>
          <Text style={styles.infoLabel}>Open Complaints</Text>
          <Text style={styles.infoValue}>{stats.openComplaints}</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#0F172A' },
  container: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 60 },
  header: { marginBottom: 24 },
  backBtn: { color: '#22C55E', fontWeight: '700', marginBottom: 8 },
  title: { color: '#fff', fontSize: 20, fontWeight: '800' },
  sectionTitle: { color: '#fff', fontSize: 15, fontWeight: '700', marginBottom: 12 },
  settingCard: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', elevation: 2 },
  settingName: { color: '#0F172A', fontWeight: '700', fontSize: 14 },
  settingDesc: { color: '#6B7280', fontSize: 12, marginTop: 2 },
  actionBtn: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, elevation: 2 },
  actionText: { color: '#0F172A', fontWeight: '700', fontSize: 14 },
  infoCard: { backgroundColor: '#fff', borderRadius: 12, padding: 14, elevation: 2 },
  infoPair: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  infoLabel: { color: '#6B7280', fontSize: 13 },
  infoValue: { color: '#0F172A', fontWeight: '700', fontSize: 13 }
});

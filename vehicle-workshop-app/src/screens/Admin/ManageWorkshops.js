import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SectionList,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import api from '../../config/api';

export default function ManageWorkshops() {
  const navigation = useNavigation();
  const [mechanicUsers, setMechanicUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  const loadWorkshops = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/users/mechanic', { params: { search } });
      const list = Array.isArray(response.data) ? response.data : [];
      const normalized = list
        .filter((item) => (item?.role || '').toLowerCase() === 'mechanic' && item?.id)
        .map((item) => ({
          ...item,
          workshop_name: item.workshop_name || `${item.name || 'Mechanic'}'s Workshop`,
          workshop_status: (item.workshop_status || 'pending').toLowerCase(),
          account_status: (item.account_status || 'active').toLowerCase(),
        }));
      setMechanicUsers(normalized);
    } catch (error) {
      console.error('Load workshops error:', error);
      Alert.alert('Error', 'Could not load workshops');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadWorkshops();
  }, [loadWorkshops]);

  useFocusEffect(
    useCallback(() => {
      loadWorkshops();
      return undefined;
    }, [loadWorkshops])
  );

  useEffect(() => {
    const timer = setInterval(loadWorkshops, 10000);
    return () => clearInterval(timer);
  }, [loadWorkshops]);

  const updateWorkshopApproval = async (id, status) => {
    try {
      await api.put(`/admin/workshops/${id}/status`, { status });
      await loadWorkshops();
    } catch (error) {
      console.error('Update workshop status error:', error);
      Alert.alert('Error', 'Could not update workshop approval status');
    }
  };

  const updateAccountStatus = async (id, status) => {
    try {
      await api.put(`/admin/users/${id}/status`, { status });
      await loadWorkshops();
    } catch (error) {
      console.error('Update account status error:', error);
      Alert.alert('Error', 'Could not update workshop owner account status');
    }
  };

  const deleteWorkshopOwner = async (id, name) => {
    try {
      await api.delete(`/admin/users/${id}`);
      await loadWorkshops();
      Alert.alert('Deleted', `${name || 'Mechanic'} account deleted.`);
    } catch (error) {
      console.error('Delete workshop owner error:', error);
      Alert.alert('Error', 'Could not delete workshop owner');
    }
  };

  const pendingWorkshops = useMemo(
    () => mechanicUsers.filter((item) => item.workshop_status === 'pending'),
    [mechanicUsers]
  );

  const registeredWorkshops = useMemo(
    () => mechanicUsers.filter((item) => item.workshop_status !== 'pending'),
    [mechanicUsers]
  );

  const sections = useMemo(
    () => [
      {
        key: 'pending',
        title: 'Pending Workshop Approvals',
        emptyText: 'No pending mechanic workshop signups.',
        data: pendingWorkshops,
      },
      {
        key: 'registered',
        title: 'Registered Mechanic Workshops',
        emptyText: 'No registered mechanic workshops yet.',
        data: registeredWorkshops,
      },
    ],
    [pendingWorkshops, registeredWorkshops]
  );

  const renderWorkshopRow = ({ item }) => (
    <View style={styles.workshopCard}>
      <View style={styles.cardTopRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{item.workshop_name}</Text>
          <Text style={styles.owner}>Owner: {item.name || 'Unknown mechanic'}</Text>
          <Text style={styles.info}>{item.email || 'No email'} • {item.phone || 'No phone'}</Text>
          <Text style={styles.info}>City: {item.city || 'N/A'}</Text>
        </View>

        <View style={styles.badgesCol}>
          <View
            style={[
              styles.badge,
              item.workshop_status === 'approved'
                ? styles.badgeApproved
                : item.workshop_status === 'pending'
                  ? styles.badgePending
                  : styles.badgeRejected,
            ]}
          >
            <Text style={styles.badgeText}>{(item.workshop_status || 'pending').toUpperCase()}</Text>
          </View>
          <View
            style={[
              styles.badge,
              item.account_status === 'active' ? styles.badgeApproved : styles.badgeRejected,
              { marginTop: 6 },
            ]}
          >
            <Text style={styles.badgeText}>ACCOUNT {(item.account_status || 'active').toUpperCase()}</Text>
          </View>
        </View>
      </View>

      <View style={styles.actionsWrap}>
        <TouchableOpacity style={[styles.actionBtn, styles.actionApprove]} onPress={() => updateWorkshopApproval(item.id, 'approved')}>
          <Text style={[styles.actionText, styles.actionApproveText]}>Approve</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, styles.actionPending]} onPress={() => updateWorkshopApproval(item.id, 'pending')}>
          <Text style={[styles.actionText, styles.actionPendingText]}>Pending</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, styles.actionReject]} onPress={() => updateWorkshopApproval(item.id, 'rejected')}>
          <Text style={[styles.actionText, styles.actionRejectText]}>Reject</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, styles.actionReject]} onPress={() => updateAccountStatus(item.id, 'blocked')}>
          <Text style={[styles.actionText, styles.actionRejectText]}>Block</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, styles.actionPending]} onPress={() => updateAccountStatus(item.id, 'suspended')}>
          <Text style={[styles.actionText, styles.actionPendingText]}>Suspend</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, styles.actionApprove]} onPress={() => updateAccountStatus(item.id, 'active')}>
          <Text style={[styles.actionText, styles.actionApproveText]}>Unblock</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionBtn, styles.actionDelete]}
          onPress={() =>
            Alert.alert('Delete workshop owner', `Delete ${item.name || 'this mechanic'} account?`, [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete', style: 'destructive', onPress: () => deleteWorkshopOwner(item.id, item.name) },
            ])
          }
        >
          <Text style={[styles.actionText, styles.actionDeleteText]}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.page}>
      <SectionList
        sections={sections}
        keyExtractor={(item, index) => `${item.id}-${index}`}
        renderItem={renderWorkshopRow}
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHeaderWrap}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            {section.data.length === 0 ? <Text style={styles.emptyText}>{section.emptyText}</Text> : null}
          </View>
        )}
        refreshing={loading}
        onRefresh={loadWorkshops}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <View style={styles.header}>
              <TouchableOpacity onPress={() => navigation.goBack()}>
                <Text style={styles.backBtn}>← Back</Text>
              </TouchableOpacity>
              <Text style={styles.title}>Manage Workshops</Text>
            </View>

            <TextInput
              placeholder="Search by workshop/owner name, email, or phone"
              placeholderTextColor="#9AA6B2"
              style={styles.searchInput}
              value={search}
              onChangeText={setSearch}
            />

            <Text style={styles.summary}>
              Pending Approvals: {pendingWorkshops.length} • Registered Mechanics: {registeredWorkshops.length} • Total Mechanics: {mechanicUsers.length}
            </Text>
            {loading ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator size="small" color="#22C55E" />
                <Text style={styles.loadingText}>Refreshing workshops...</Text>
              </View>
            ) : null}
          </View>
        }
        contentContainerStyle={styles.sectionListContent}
        stickySectionHeadersEnabled={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#0F172A' },
  headerBlock: { paddingHorizontal: 20, paddingTop: 12 },
  header: { marginBottom: 16 },
  backBtn: { color: '#22C55E', fontWeight: '700', marginBottom: 8 },
  title: { color: '#fff', fontSize: 20, fontWeight: '800' },
  searchInput: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    color: '#0F172A',
  },
  summary: { color: '#CBD5E1', marginBottom: 8 },
  loadingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  loadingText: { color: '#CBD5E1', marginLeft: 8, fontSize: 12 },
  sectionListContent: { paddingBottom: 80 },
  sectionHeaderWrap: { paddingHorizontal: 20, marginTop: 10, marginBottom: 8 },
  sectionTitle: { color: '#fff', fontSize: 15, fontWeight: '700' },
  emptyText: { color: '#9AA6B2', marginTop: 6, marginBottom: 4 },
  workshopCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    marginHorizontal: 20,
    marginBottom: 10,
    elevation: 2,
  },
  cardTopRow: { flexDirection: 'row' },
  badgesCol: { alignItems: 'flex-end', marginLeft: 8 },
  name: { color: '#0F172A', fontWeight: '700', fontSize: 15 },
  owner: { color: '#6B7280', fontSize: 12, marginTop: 2 },
  info: { color: '#6B7280', fontSize: 12, marginTop: 4 },
  badge: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 },
  badgeApproved: { backgroundColor: '#DCFCE7' },
  badgePending: { backgroundColor: '#FEF3C7' },
  badgeRejected: { backgroundColor: '#FEE2E2' },
  badgeText: { fontSize: 10, fontWeight: '700', color: '#111827' },
  actionsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  actionBtn: { paddingVertical: 7, paddingHorizontal: 10, borderRadius: 9 },
  actionText: { fontSize: 11, fontWeight: '700' },
  actionApprove: { backgroundColor: '#DCFCE7' },
  actionPending: { backgroundColor: '#FEF3C7' },
  actionReject: { backgroundColor: '#FEE2E2' },
  actionDelete: { backgroundColor: '#111827' },
  actionApproveText: { color: '#166534' },
  actionPendingText: { color: '#92400E' },
  actionRejectText: { color: '#B91C1C' },
  actionDeleteText: { color: '#F9FAFB' },
});

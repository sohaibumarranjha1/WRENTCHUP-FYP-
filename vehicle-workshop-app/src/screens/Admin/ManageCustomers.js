import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, FlatList, TextInput, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import api from '../../config/api';

export default function ManageCustomers() {
  const navigation = useNavigation();
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  const loadCustomers = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/users/customer', { params: { search } });
      setCustomers(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Load customers error:', error);
      Alert.alert('Error', 'Could not load customers');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const updateStatus = async (id, status) => {
    try {
      await api.put(`/admin/users/${id}/status`, { status });
      await loadCustomers();
    } catch (error) {
      console.error('Update status error:', error);
      Alert.alert('Error', 'Could not update customer status');
    }
  };

  const deleteCustomer = async (id) => {
    try {
      await api.delete(`/admin/users/${id}`);
      await loadCustomers();
    } catch (error) {
      console.error('Delete customer error:', error);
      Alert.alert('Error', 'Could not delete customer');
    }
  };

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Manage Customers</Text>
      </View>

      <TextInput
        placeholder="Search by name, email, or phone"
        placeholderTextColor="#9AA6B2"
        style={styles.searchInput}
        value={search}
        onChangeText={setSearch}
      />

      <FlatList
        data={customers}
        keyExtractor={c => String(c.id)}
        contentContainerStyle={styles.list}
        refreshing={loading}
        onRefresh={loadCustomers}
        renderItem={({ item }) => (
          <View style={styles.customerCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.email}>{item.email}</Text>
              <Text style={styles.email}>{item.phone || 'No phone'}</Text>
              <Text style={styles.info}>Status: {(item.account_status || 'active').toUpperCase()}</Text>
            </View>
            <View style={{ alignItems: 'flex-end', justifyContent: 'space-between', height: 90 }}>
              <Text style={[styles.status, { color: (item.account_status || 'active') === 'active' ? '#22C55E' : '#DC2626' }]}>
                {(item.account_status || 'active').toUpperCase()}
              </Text>
              <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#DCFCE7' }]} onPress={() => updateStatus(item.id, 'active')}>
                  <Text style={[styles.actionText, { color: '#166534' }]}>Unblock</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#FEF3C7' }]} onPress={() => updateStatus(item.id, 'suspended')}>
                  <Text style={[styles.actionText, { color: '#92400E' }]}>Suspend</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#FEE2E2' }]} onPress={() => updateStatus(item.id, 'blocked')}>
                  <Text style={[styles.actionText, { color: '#B91C1C' }]}>Block</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#FEE2E2' }]} onPress={() => Alert.alert('Delete customer', 'Delete this customer account?', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Delete', style: 'destructive', onPress: () => deleteCustomer(item.id) },
                ])}>
                  <Text style={[styles.actionText, { color: '#B91C1C' }]}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#0F172A', paddingHorizontal: 20, paddingTop: 12 },
  header: { marginBottom: 16 },
  backBtn: { color: '#22C55E', fontWeight: '700', marginBottom: 8 },
  title: { color: '#fff', fontSize: 20, fontWeight: '800' },
  searchInput: { backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 12, color: '#0F172A' },
  list: { paddingBottom: 60 },
  customerCard: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, flexDirection: 'row', elevation: 2 },
  name: { color: '#0F172A', fontWeight: '700', fontSize: 15 },
  email: { color: '#6B7280', fontSize: 12, marginTop: 2 },
  info: { color: '#9AA6B2', fontSize: 11, marginTop: 6 },
  status: { fontWeight: '700', fontSize: 12 },
  actionBtn: { paddingVertical: 6, paddingHorizontal: 8, borderRadius: 8 },
  actionText: { fontSize: 11, fontWeight: '600' }
});

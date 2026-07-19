import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, FlatList, Modal, TextInput, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import api from '../../config/api';

export default function ComplaintsInbox() {
  const navigation = useNavigation();
  const [complaintData, setComplaintData] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  const [modal, setModal] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [response, setResponse] = useState('');

  const loadComplaints = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/complaints', { params: { search } });
      setComplaintData(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Load complaints error:', error);
      Alert.alert('Error', 'Could not load complaints');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  const resolve = async () => {
    if (!selectedComplaint || !response.trim()) return;
    try {
      await api.put(`/admin/complaints/${selectedComplaint.id}`, {
        status: 'resolved',
        adminResponse: response.trim(),
      });
      setModal(false);
      setResponse('');
      setSelectedComplaint(null);
      await loadComplaints();
    } catch (error) {
      console.error('Resolve complaint error:', error);
      Alert.alert('Error', 'Could not resolve complaint');
    }
  };

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Complaints Inbox</Text>
      </View>

      <TextInput
        placeholder="Search by name, email, phone, or subject"
        placeholderTextColor="#9AA6B2"
        style={styles.searchInput}
        value={search}
        onChangeText={setSearch}
      />

      <FlatList
        data={complaintData}
        keyExtractor={c => String(c.id)}
        contentContainerStyle={styles.list}
        refreshing={loading}
        onRefresh={loadComplaints}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.complaintCard} onPress={() => { setSelectedComplaint(item); setModal(true); }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.subject}>{item.subject || item.title}</Text>
              <Text style={styles.from}>From: {item.user_name || item.user_name_joined || 'Unknown'} ({item.email || item.user_email_joined || 'N/A'})</Text>
              <Text style={styles.desc} numberOfLines={2}>{item.details || item.description || ''}</Text>
              <Text style={styles.date}>{item.created_at ? new Date(item.created_at).toLocaleString() : 'N/A'}</Text>
              <Text style={styles.date}>Contact: {item.contact_number || item.user_phone || 'N/A'}</Text>
            </View>
            <Text style={[styles.status, { color: (item.status || '').toLowerCase() === 'open' ? '#DC2626' : '#22C55E' }]}>
              {(item.status || 'open').toUpperCase()}
            </Text>
          </TouchableOpacity>
        )}
      />

      <Modal visible={modal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{selectedComplaint?.subject || selectedComplaint?.title}</Text>
            <Text style={styles.modalDesc}>{selectedComplaint?.details || selectedComplaint?.description}</Text>
            <Text style={styles.modalFrom}>From: {selectedComplaint?.user_name || selectedComplaint?.user_name_joined}</Text>

            <TextInput
              placeholder="Write response..."
              placeholderTextColor="#9AA6B2"
              style={styles.responseInput}
              value={response}
              onChangeText={setResponse}
              multiline
            />

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <TouchableOpacity style={[styles.modalBtn, { flex: 1, backgroundColor: '#E5E7EB' }]} onPress={() => { setModal(false); setSelectedComplaint(null); }}>
                <Text style={[styles.modalBtnText, { color: '#374151' }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, { flex: 1, backgroundColor: '#22C55E' }]} onPress={resolve}>
                <Text style={[styles.modalBtnText, { color: '#fff' }]}>Resolve</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  complaintCard: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, flexDirection: 'row', elevation: 2 },
  subject: { color: '#0F172A', fontWeight: '700', fontSize: 15 },
  from: { color: '#6B7280', fontSize: 12, marginTop: 2 },
  desc: { color: '#9AA6B2', fontSize: 11, marginTop: 6 },
  date: { color: '#9CA3AF', fontSize: 10, marginTop: 6 },
  status: { fontWeight: '700', fontSize: 12, textAlign: 'right' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '80%' },
  modalTitle: { color: '#0F172A', fontSize: 18, fontWeight: '700', marginBottom: 8 },
  modalDesc: { color: '#6B7280', fontSize: 14, marginBottom: 12 },
  modalFrom: { color: '#9AA6B2', fontSize: 12, marginBottom: 16 },
  responseInput: { backgroundColor: '#F3F4F6', borderRadius: 12, padding: 12, color: '#0F172A', minHeight: 100, textAlignVertical: 'top', marginBottom: 16 },
  modalBtn: { paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  modalBtnText: { fontWeight: '700', fontSize: 14 }
});

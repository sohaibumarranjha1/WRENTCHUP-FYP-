import React, { useContext, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, FlatList, Alert, Modal, ScrollView, ActivityIndicator } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Linking } from 'react-native';
import { CustomerContext } from '../../context/CustomerContext';

export default function RequestDetails() {
  const route = useRoute();
  const navigation = useNavigation();
  const { id } = route.params || {};
  const { requests, removeRequest, addAppointment, updateRequest, addBid, acceptBid, workshops, getReviewsByUserId } = useContext(CustomerContext);

  const req = requests.find((r) => r.id === id) || {};
  const pendingBids = (req.bidList || []).filter((b) => (b.status || 'pending').toLowerCase() === 'pending');
  const acceptedBid = (req.bidList || []).find((b) => (b.status || '').toLowerCase() === 'accepted');
  const [acceptedModalVisible, setAcceptedModalVisible] = useState(false);
  const [acceptedPhone, setAcceptedPhone] = useState('');
  const [previewVisible, setPreviewVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [mechanicReviewModalVisible, setMechanicReviewModalVisible] = useState(false);
  const [mechanicReviewLoading, setMechanicReviewLoading] = useState(false);
  const [mechanicReviews, setMechanicReviews] = useState([]);
  const [mechanicReviewSummary, setMechanicReviewSummary] = useState({ avg_rating: null, review_count: 0 });
  const [selectedMechanicName, setSelectedMechanicName] = useState('Mechanic');

  const handleDelete = () => {
    Alert.alert('Delete', 'Delete this request?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => { removeRequest(id); navigation.goBack(); } }
    ]);
  };

  const loadMechanicReviews = async (mechanicId, mechanicName) => {
    try {
      setSelectedMechanicName(mechanicName || 'Mechanic');
      setMechanicReviewLoading(true);
      const response = await getReviewsByUserId(mechanicId);
      setMechanicReviews(response.reviews || []);
      setMechanicReviewSummary(response.summary || { avg_rating: null, review_count: 0 });
      setMechanicReviewModalVisible(true);
    } catch (error) {
      console.error('Error loading mechanic reviews:', error);
      Alert.alert('Error', 'Could not load mechanic reviews.');
    } finally {
      setMechanicReviewLoading(false);
    }
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent} nestedScrollEnabled>
      <Text style={styles.title}>{req.title || 'Request Details'}</Text>
      <Text style={styles.muted}>Request ID: {req.id}</Text>
      <Text style={[styles.muted, { marginTop: 8 }]}>{req.desc}</Text>

      {req.images && req.images.length > 0 && (
        <FlatList horizontal data={req.images} keyExtractor={(i, idx) => (i.id || i) + idx} renderItem={({ item }) => {
          const uri = typeof item === 'string' ? item : item.url || item.uri;
          return item.placeholder ? (
            <View style={styles.imagePlaceholder} />
          ) : uri ? (
            <TouchableOpacity onPress={() => { setSelectedImage(uri); setPreviewVisible(true); }}>
              <Image source={{ uri }} style={styles.imagePreview} />
            </TouchableOpacity>
          ) : null;
        }} />
      )}

      <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
        <TouchableOpacity style={[styles.saveBtn, { flex: 1 }]} onPress={() => navigation.navigate('PostIssue', { editId: id })}>
          <Text style={styles.saveBtnText}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.saveBtn, { flex: 1, backgroundColor: '#DC2626' }]} onPress={handleDelete}>
          <Text style={styles.saveBtnText}>Delete</Text>
        </TouchableOpacity>
      </View>

      

      <Text style={[styles.title, { marginTop: 18 }]}>Bids</Text>
      {!acceptedBid && pendingBids.length === 0 && <Text style={styles.muted}>No bids yet.</Text>}
      {acceptedBid ? (
        <View style={[styles.bidRow, { backgroundColor: '#DCFCE7' }]}>
          <View>
            <Text style={styles.cardTitle}>{acceptedBid.mechanicName}</Text>
            <Text style={styles.muted}>PKR {acceptedBid.amount} • Accepted</Text>
            <Text style={styles.muted}>Contact: {acceptedBid.mechanic_phone || acceptedBid.mechanicContact || 'N/A'}</Text>
          </View>
        </View>
      ) : null}
      {pendingBids.map((b) => (
        <View key={b.id} style={styles.bidRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{b.mechanicName}</Text>
            <Text style={styles.muted}>PKR {b.amount}</Text>
            {b.eta ? <Text style={styles.muted}>{b.eta}</Text> : null}
            <Text style={[styles.muted, { marginTop: 4 }]}>{b.description || b.note || 'No description provided.'}</Text>
            <Text style={[styles.muted, { marginTop: 4 }]}>Contact: {b.mechanic_phone || b.mechanicContact || 'N/A'}</Text>
            <View style={styles.ratingRow}>
              <Text style={styles.ratingText}>{b.rating != null ? `★ ${b.rating}` : 'No rating yet'}</Text>
              <Text style={styles.reviewText}>{b.reviews ? `${b.reviews} reviews` : 'No reviews yet'}</Text>
            </View>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <TouchableOpacity style={[styles.ctaChip, { width: '100%' }]} onPress={async () => {
              try {
                const resp = await acceptBid(b.id);
                const phone = resp?.bid?.mechanic_phone || resp?.bid?.mechanicContact || b.mechanic_phone || b.mechanicContact || (resp?.appointment?.mechanic_phone);
                setAcceptedPhone(phone || 'Not available');
                setAcceptedModalVisible(true);
              } catch (err) {
                console.error('Accept bid error:', err);
                Alert.alert('Error', 'Could not accept bid');
              }
            }}>
              <Text style={[styles.ctaChipText, { color: '#fff' }]}>Accept</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.saveBtn, { marginTop: 8, backgroundColor: '#0B84FF', width: '100%' }]} onPress={() => loadMechanicReviews(b.mechanic_id, b.mechanicName)}>
              <Text style={styles.saveBtnText}>Reviews</Text>
            </TouchableOpacity>
            <Text style={[styles.muted, { marginTop: 8 }]}>{b.mechanic_phone || b.mechanicContact}</Text>
          </View>
        </View>
      ))}
      <Modal visible={acceptedModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Appointment Confirmed</Text>
            <Text style={styles.modalText}>Mechanic contact: {acceptedPhone}</Text>
            <TouchableOpacity style={[styles.saveBtn, { marginTop: 12 }]} onPress={() => { setAcceptedModalVisible(false); navigation.goBack(); }}>
              <Text style={styles.saveBtnText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={mechanicReviewModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { width: '90%', maxHeight: '80%' }]}>
            <Text style={styles.modalTitle}>{selectedMechanicName}</Text>
            <Text style={styles.modalText}>{mechanicReviewSummary.avg_rating ? `Rating: ${mechanicReviewSummary.avg_rating} ★` : 'New mechanic'}</Text>
            <Text style={styles.modalText}>{mechanicReviewSummary.review_count} review{mechanicReviewSummary.review_count === 1 ? '' : 's'}</Text>
            {mechanicReviewLoading ? (
              <ActivityIndicator size="small" color="#22C55E" style={{ marginTop: 12 }} />
            ) : mechanicReviews.length === 0 ? (
              <Text style={[styles.modalText, { marginTop: 12 }]}>No reviews available yet.</Text>
            ) : (
              <ScrollView style={{ marginTop: 12 }}>
                {mechanicReviews.map((item) => (
                  <View key={item.id} style={{ marginBottom: 12, borderBottomWidth: 1, borderBottomColor: '#E5E7EB', paddingBottom: 10 }}>
                    <Text style={{ fontWeight: '700', color: '#0F172A' }}>{item.reviewer_name}</Text>
                    <Text style={{ color: '#FACC15', marginTop: 4 }}>{'★'.repeat(item.rating)}{item.rating ? ` ${item.rating}` : ''}</Text>
                    <Text style={{ color: '#4B5563', marginTop: 4 }}>{item.review_text || item.reviewText || 'No written review provided.'}</Text>
                  </View>
                ))}
              </ScrollView>
            )}
            <TouchableOpacity style={[styles.saveBtn, { marginTop: 12 }]} onPress={() => setMechanicReviewModalVisible(false)}>
              <Text style={styles.saveBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <Modal visible={previewVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.previewCloseArea} onPress={() => setPreviewVisible(false)} />
          <View style={styles.previewCard}>
            {selectedImage ? <Image source={{ uri: selectedImage }} style={styles.previewImageFull} resizeMode="contain" /> : null}
            <View style={{ marginTop: 12, width: '100%', alignItems: 'center' }}>
              <TouchableOpacity style={[styles.saveBtn, { width: '60%' }]} onPress={() => setPreviewVisible(false)}>
                <Text style={styles.saveBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 20, backgroundColor: '#0F172A' },
  pageContent: { paddingBottom: 30 },
  title: { color: '#fff', fontSize: 18, fontWeight: '700', marginBottom: 8 },
  muted: { color: '#9AA6B2', marginBottom: 12 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 12 },
  cardTitle: { color: '#0F172A', fontWeight: '600' },
  saveBtn: { backgroundColor: '#22C55E', padding: 12, borderRadius: 12, alignItems: 'center' },
  saveBtnText: { color: '#fff', fontWeight: '700' },
  bidRow: { backgroundColor: '#fff', borderRadius: 14, padding: 14, marginTop: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  imagePreview: { width: 140, height: 100, marginRight: 8, borderRadius: 12, backgroundColor: '#E5E7EB' },
  imagePlaceholder: { width: 140, height: 100, marginRight: 8, borderRadius: 12, backgroundColor: '#E6EEF2' },
  previewCard: { width: '90%', height: '80%', backgroundColor: '#111827', borderRadius: 16, padding: 16, justifyContent: 'center', alignItems: 'center' },
  previewImageFull: { width: '100%', height: '85%', borderRadius: 16 },
  previewCloseArea: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center' },
  modalCard: { backgroundColor: '#fff', padding: 18, borderRadius: 12, width: '85%', alignItems: 'center' },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 8 },
  modalText: { color: '#374151' }
});

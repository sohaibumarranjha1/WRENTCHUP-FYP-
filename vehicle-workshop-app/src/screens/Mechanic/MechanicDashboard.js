import React, { useContext, useState, useMemo, useEffect } from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet, FlatList, Alert, Modal, TextInput } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { CustomerContext } from '../../context/CustomerContext';

export default function MechanicDashboard() {
  const navigation = useNavigation();
  const { profile, requests, appointments, logout, removeBid, sessionMechanicId, cancelAppointment, submitReview, updateAppointmentStatus, getReviewsByUserId } = useContext(CustomerContext);
  const [reviewModalVisible, setReviewModalVisible] = useState(false);
  const [historyModalVisible, setHistoryModalVisible] = useState(false);
  const [currentReviewTarget, setCurrentReviewTarget] = useState(null);
  const [currentAppointmentId, setCurrentAppointmentId] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [activeTab, setActiveTab] = useState('issues'); // 'issues' | 'bids' | 'appointments'
  const [customerReviewMap, setCustomerReviewMap] = useState({});

  const appointmentHistory = appointments.filter((a) => ['completed', 'cancelled'].includes((a.status || '').toLowerCase()));
  const activeAppointments = useMemo(() => appointments.filter((a) => !['completed', 'cancelled', 'mechanic_completed'].includes((a.status || '').toLowerCase())), [appointments]);

  useEffect(() => {
    let active = true;
    const loadCustomerReviews = async () => {
      if (activeTab !== 'issues') return;
      const customerIds = [...new Set(requests.map((request) => request.customer_id).filter(Boolean))];
      if (customerIds.length === 0) {
        if (active) setCustomerReviewMap({});
        return;
      }

      try {
        const entries = await Promise.all(customerIds.map(async (customerId) => {
          const response = await getReviewsByUserId(customerId);
          return [customerId, {
            avgRating: response?.summary?.avg_rating ?? null,
            reviewCount: response?.summary?.review_count ?? 0,
            latestReview: response?.reviews?.[0]?.review_text || response?.reviews?.[0]?.reviewText || '',
          }];
        }));
        if (active) setCustomerReviewMap(Object.fromEntries(entries));
      } catch (error) {
        console.error('Error loading customer reviews:', error);
      }
    };

    loadCustomerReviews();
    return () => { active = false; };
  }, [activeTab, requests, getReviewsByUserId]);

  const mechanicBids = useMemo(() => {
    const myId = profile?.id;
    return requests.flatMap((r) => (r.bidList || []).map((b) => ({ ...b, requestId: r.id, requestTitle: r.title, mechanicId: b.mechanic_id, description: b.description || b.note }))).filter((b) => b.mechanicId === myId);
  }, [requests, profile]);

  return (
    <View style={styles.page}>
      <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.appName}>Vehicle Workshop</Text>
          <Text style={styles.welcome}>Welcome, Mechanic</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.avatarWrap} onPress={() => navigation.navigate('MechanicEditProfile')}>
            {profile?.avatar ? (
              <Image source={{ uri: profile.avatar }} style={styles.avatar} />
            ) : (
              <Image source={require('../../../assets/user.png')} style={styles.avatar} />
            )}
          </TouchableOpacity>
        </View>
      </View>
      <View style={styles.cardRow}>
        <TouchableOpacity style={[styles.cardSmall, activeTab === 'issues' ? styles.cardSmallActive : null]} onPress={() => setActiveTab('issues')}>
          <Text style={styles.stat}>{requests.length}</Text>
          <Text style={styles.statLabel}>Total Issues</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.cardSmall, activeTab === 'bids' ? styles.cardSmallActive : null]} onPress={() => setActiveTab('bids')}>
          <Text style={styles.stat}>{mechanicBids.length}</Text>
          <Text style={styles.statLabel}>Total Bids</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.cardSmall, activeTab === 'appointments' ? styles.cardSmallActive : null]} onPress={() => setActiveTab('appointments')}>
          <Text style={styles.stat}>{activeAppointments.length}</Text>
          <Text style={styles.statLabel}>Appointments</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <View>
          <Text style={styles.cardTitle}>{profile.name || 'Your Workshop'}</Text>
          <Text style={styles.muted}>{profile.city || 'Location'}</Text>
        </View>
        <TouchableOpacity style={styles.editBtn} onPress={() => navigation.navigate('MechanicEditProfile')}>
          <Text style={styles.editBtnText}>Edit Profile</Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'issues' && (
        <>
          <Text style={styles.sectionTitle}>Open Issues</Text>
          {requests.length === 0 && <Text style={styles.empty}>No issues posted yet.</Text>}
          <FlatList
            data={requests}
            keyExtractor={(i) => i.id}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.issueCard} onPress={() => navigation.navigate('MechanicBid', { id: item.id })}>
                <View>
                  <Text style={styles.cardTitle}>{item.title}</Text>
                  <Text style={styles.muted}>{item.vehicle} • {item.bids || 0} bids</Text>
                  <Text style={styles.muted}>Customer: {item.customer_name || item.customerName || 'Customer'} • {item.customer_phone || item.customerContact || 'N/A'}</Text>
                  <Text style={styles.muted}>
                    {customerReviewMap[item.customer_id]?.avgRating != null
                      ? `Customer rating: ★ ${customerReviewMap[item.customer_id].avgRating} (${customerReviewMap[item.customer_id].reviewCount})`
                      : 'Customer rating: New'}
                  </Text>
                  <Text style={styles.muted} numberOfLines={2}>{customerReviewMap[item.customer_id]?.latestReview || 'No customer review text yet.'}</Text>
                </View>
                <Text style={styles.viewText}>View</Text>
              </TouchableOpacity>
            )} contentContainerStyle={{ paddingBottom: 80 }} />
        </>
      )}

      {activeTab === 'bids' && (
        <>
          <Text style={styles.sectionTitle}>Your Placed Bids</Text>
          {mechanicBids.length === 0 && <Text style={styles.empty}>You have not placed any bids yet.</Text>}
          <FlatList data={mechanicBids} keyExtractor={(i) => i.id} renderItem={({ item }) => (
            <View style={styles.bidItemCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle} numberOfLines={1}>{item.requestTitle}</Text>
                <Text style={[styles.muted, { fontSize: 11 }]} numberOfLines={1}>PKR {item.amount} • {item.description}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 8 }}>
                <TouchableOpacity style={styles.smallBtn} onPress={() => navigation.navigate('MechanicBid', { id: item.requestId, bidId: item.id })}>
                  <Text style={styles.smallBtnText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.smallBtn, { marginLeft: 8, backgroundColor: '#FEE2E2' }]} onPress={() => removeBid(item.id)}>
                  <Text style={[styles.smallBtnText, { color: '#B91C1C' }]}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          )} contentContainerStyle={{ paddingBottom: 80 }} />
        </>
      )}

      {activeTab === 'appointments' && (
        <>
          <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Appointments</Text>
          <TouchableOpacity onPress={() => setHistoryModalVisible(true)}>
            <Text style={styles.viewAll}>History</Text>
          </TouchableOpacity>
        </View>
          {activeAppointments.length === 0 && <Text style={styles.empty}>No confirmed appointments yet.</Text>}
          <FlatList data={activeAppointments} keyExtractor={(i) => i.id} renderItem={({ item }) => (
            <View style={styles.appCard}>
              <Text style={styles.cardTitle}>{item.customerName || 'Customer'}</Text>
              <Text style={styles.muted}>Status: {item.status || 'Scheduled'} • Req: {item.requestId}</Text>
              {item.appointment_date && <Text style={styles.muted}>On: {new Date(item.appointment_date).toLocaleString()}</Text>}
              <Text style={styles.muted}>Contact: {item.customerContact}</Text>
              <View style={{ flexDirection: 'row', marginTop: 8 }}>
                <TouchableOpacity style={[styles.smallBtn, { backgroundColor: '#FEE2E2' }]} onPress={() => {
                  Alert.alert('Cancel Appointment', 'Cancel this appointment?', [
                    { text: 'No', style: 'cancel' },
                    { text: 'Yes', style: 'destructive', onPress: async () => {
                      try {
                        await cancelAppointment(item.id);
                        Alert.alert('Cancelled', 'Appointment cancelled successfully');
                      } catch (err) {
                        console.error('Cancel error:', err);
                        Alert.alert('Error', 'Could not cancel appointment');
                      }
                    } }
                  ]);
                }}>
                  <Text style={[styles.smallBtnText, { color: '#B91C1C' }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.smallBtn, { marginLeft: 8 }]} onPress={() => {
                  setCurrentReviewTarget(item.customer_id || item.customerId || item.customerId);
                  setCurrentAppointmentId(item.id);
                  setReviewRating(5);
                  setReviewText('');
                  const normalizedStatus = (item.status || '').toLowerCase();
                  const nextStatus = normalizedStatus === 'customer_completed'
                    ? 'completed'
                    : normalizedStatus === 'completed'
                      ? 'completed'
                      : 'mechanic_completed';
                  updateAppointmentStatus(item.id, nextStatus)
                    .then(() => setReviewModalVisible(true))
                    .catch((err) => {
                      console.error('Mark finished error:', err);
                      Alert.alert('Error', 'Could not mark appointment as finished');
                    });
                }}>
                  <Text style={styles.smallBtnText}>Mark as finished</Text>
                </TouchableOpacity>
              </View>
            </View>
          )} contentContainerStyle={{ paddingBottom: 80 }} />

          <Modal visible={reviewModalVisible} transparent animationType="fade">
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' }}>
              <View style={{ width: '85%', backgroundColor: '#fff', borderRadius: 12, padding: 16 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', marginBottom: 8 }}>Rate Customer</Text>
                <View style={{ flexDirection: 'row', marginBottom: 8 }}>
                  {[1,2,3,4,5].map(n => (
                    <TouchableOpacity key={n} onPress={() => setReviewRating(n)} style={{ padding: 8, marginRight: 6, backgroundColor: reviewRating >= n ? '#FDE68A' : '#F3F4F6', borderRadius: 6 }}>
                      <Text style={{ fontWeight: '700' }}>{n} ⭐</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TextInput placeholder="Write a short review (optional)" value={reviewText} onChangeText={setReviewText} multiline style={{ minHeight: 80, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 8, padding: 8, marginBottom: 12 }} />
                <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
                  <TouchableOpacity style={{ marginRight: 8 }} onPress={() => setReviewModalVisible(false)}>
                    <Text style={{ color: '#6B7280' }}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={{ backgroundColor: '#22C55E', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 }} onPress={async () => {
                    try {
                      if (!currentReviewTarget) return;
                      await submitReview(currentReviewTarget, reviewRating, reviewText, 'customer', currentAppointmentId);
                      setReviewModalVisible(false);
                      Alert.alert('Thanks', 'Your review has been submitted');
                    } catch (err) {
                      console.error('submit review err', err);
                      Alert.alert('Error', 'Could not submit review');
                    }
                  }}>
                    <Text style={{ color: '#fff', fontWeight: '700' }}>Submit</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Modal>

          <Modal visible={historyModalVisible} transparent animationType="fade">
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'center', alignItems: 'center' }}>
              <View style={{ width: '90%', maxHeight: '80%', backgroundColor: '#111827', borderRadius: 18, padding: 16 }}>
                <Text style={{ color: '#fff', fontSize: 18, fontWeight: '700', marginBottom: 10 }}>Appointment History</Text>
                {appointmentHistory.length === 0 ? (
                  <Text style={{ color: '#CBD5E1' }}>No completed or cancelled appointments yet.</Text>
                ) : (
                  <FlatList
                    data={appointmentHistory}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => (
                      <View style={{ backgroundColor: '#1F2937', borderRadius: 14, padding: 12, marginBottom: 10 }}>
                        <Text style={{ color: '#fff', fontWeight: '700' }}>Customer Name: {item.customerName || item.customer_name || 'Customer'}</Text>
                        <Text style={{ color: '#9CA3AF', marginTop: 4 }}>Customer Contact: {item.customerContact || item.customer_contact || item.customer_phone || 'N/A'}</Text>
                        <Text style={{ color: '#9CA3AF', marginTop: 4 }}>Mechanic Name: {item.mechanicName || item.mechanic_name || 'Mechanic'}</Text>
                        <Text style={{ color: '#9CA3AF', marginTop: 4 }}>Mechanic Contact: {item.mechanicContact || item.mechanic_contact || item.mechanic_phone || 'N/A'}</Text>
                        <Text style={{ color: '#9CA3AF', marginTop: 4 }}>Status: {(item.status || 'N/A').toUpperCase()}</Text>
                        {item.appointment_date ? <Text style={{ color: '#9CA3AF', marginTop: 4 }}>Scheduled for: {new Date(item.appointment_date).toLocaleString()}</Text> : null}
                        {item.created_at ? <Text style={{ color: '#9CA3AF', marginTop: 4 }}>Booked on: {new Date(item.created_at).toLocaleString()}</Text> : null}
                      </View>
                    )}
                  />
                )}
                <TouchableOpacity style={[styles.saveBtn, { marginTop: 8 }]} onPress={() => setHistoryModalVisible(false)}>
                  <Text style={styles.saveBtnText}>Close</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Modal>
        </>
      )}

      <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
        <TouchableOpacity style={[styles.helpBtn, { flex: 1, marginTop: 0 }]} onPress={() => navigation.navigate('HelpComplaints')}>
          <Text style={{ color: '#fff', fontWeight: '700' }}>Raise Complaint</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.helpBtn, { flex: 1, marginTop: 0, backgroundColor: '#2563EB' }]} onPress={() => navigation.navigate('ContactSupport')}>
          <Text style={{ color: '#fff', fontWeight: '700' }}>Contact Support</Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: 12 }} />

      <TouchableOpacity style={styles.logoutBtn} onPress={() => { logout(); navigation.replace('Login'); }}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: '#0F172A', flex: 1 },
  container: { padding: 20, paddingBottom: 60 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  appName: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  welcome: { color: '#9AA6B2', fontSize: 12 },
  avatarWrap: { width: 48, height: 48, borderRadius: 24, overflow: 'hidden', backgroundColor: '#E5E7EB', alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 48, height: 48 },

  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, marginBottom: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', shadowColor: '#000', elevation: 3 },
  cardTitle: { color: '#0F172A', fontSize: 16, fontWeight: '600' },
  muted: { color: '#6B7280', fontSize: 13 },
  editBtn: { backgroundColor: '#22C55E', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12 },
  editBtnText: { color: '#fff', fontWeight: '600' },

  sectionTitle: { color: '#fff', fontSize: 15, fontWeight: '700', marginTop: 8, marginBottom: 8 },
  empty: { color: '#9AA6B2', marginBottom: 8 },
  issueCard: { backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  viewText: { color: '#22C55E', fontWeight: '700' },

  helpBtn: { marginTop: 16, backgroundColor: '#22C55E', padding: 14, borderRadius: 12, alignItems: 'center' },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  cardSmall: { flex: 1, minWidth: 100, backgroundColor: '#fff', borderRadius: 12, padding: 12, marginRight: 8, alignItems: 'center' },
  stat: { color: '#0F172A', fontSize: 20, fontWeight: '800' },
  statLabel: { color: '#6B7280', marginTop: 6, fontSize: 12, textAlign: 'center' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 },
  viewAll: { color: '#22C55E', fontWeight: '600' },
  saveBtn: { backgroundColor: '#22C55E', padding: 12, borderRadius: 12, alignItems: 'center' },
  saveBtnText: { color: '#fff', fontWeight: '700' },
  appliedBidRow: { backgroundColor: '#F8FAFC', padding: 10, borderRadius: 10, marginTop: 6, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  appliedText: { color: '#0F172A' },
  appliedActions: { flexDirection: 'row' },
  logoutBtn: { marginTop: 12, backgroundColor: '#FFF7F7', padding: 12, borderRadius: 12, alignItems: 'center' },
  logoutText: { color: '#DC2626', fontWeight: '700' },
  smallBtn: { backgroundColor: '#E6F9EE', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10 },
  smallBtnText: { color: '#0F172A', fontWeight: '600' },
  bidItemCard: { backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }
});

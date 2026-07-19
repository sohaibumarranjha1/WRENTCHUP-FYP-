import React, { useContext, useMemo, useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet, ScrollView, Alert, Modal, TextInput, Linking, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { CustomerContext } from '../../context/CustomerContext';
import AIChatModal from '../../components/AIChatModal';
import ChatbotAPI from '../../services/ChatbotAPI';

export default function CustomerDashboard() {
  const navigation = useNavigation();

  const { profile, vehicles, workshops, locationInfo, serviceAreaAvailable, serviceAreaMessage, updateVehicle, deleteVehicle, loadLocation, requests, appointments, logout, cancelAppointment, workshopsLoading, workshopsError, submitReview, acceptBid, updateAppointmentStatus } = useContext(CustomerContext);

  const [reviewModalVisible, setReviewModalVisible] = useState(false);
  const [historyModalVisible, setHistoryModalVisible] = useState(false);
  const [currentReviewTarget, setCurrentReviewTarget] = useState(null);
  const [currentAppointmentId, setCurrentAppointmentId] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [assistantVisible, setAssistantVisible] = useState(false);
  const chatbotRef = useRef(new ChatbotAPI());

  const appointmentHistory = appointments.filter((a) => ['completed', 'cancelled'].includes((a.status || '').toLowerCase()));
  const activeAppointments = appointments.filter((a) => !['completed', 'cancelled', 'customer_completed'].includes((a.status || '').toLowerCase()));

  const openMechanicLocation = (appointment) => {
    const hasCoords = appointment.mechanicLat != null && appointment.mechanicLng != null;
    const mapsQuery = hasCoords
      ? `${appointment.mechanicLat},${appointment.mechanicLng}`
      : encodeURIComponent(`${appointment.mechanicName || ''} ${appointment.mechanicCity || ''}`.trim());
    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`;
    Linking.openURL(mapsUrl).catch((err) => {
      console.error('Google Maps open error:', err);
      Alert.alert('Error', 'Unable to open Maps.');
    });
  };

  const [mapModule, setMapModule] = useState(null);
  const [mapStatus, setMapStatus] = useState('loading');
  const [mapRegion, setMapRegion] = useState(null);

  useEffect(() => {
    let active = true;
    const loadMap = async () => {
      try {
        const module = await import('react-native-maps');
        if (!active) return;
        setMapModule(module);
        setMapStatus('ready');
      } catch (error) {
        console.warn('react-native-maps load failed:', error);
        if (!active) return;
        setMapStatus('failed');
      }
    };
    loadMap();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const region = locationInfo?.coords
      ? {
          latitude: locationInfo.coords.latitude,
          longitude: locationInfo.coords.longitude,
          latitudeDelta: 0.08,
          longitudeDelta: 0.08,
        }
      : {
          latitude: 33.6844,
          longitude: 73.0479,
          latitudeDelta: 0.12,
          longitudeDelta: 0.12,
        };
    setMapRegion(region);
  }, [locationInfo]);

  const receivedBids = useMemo(() => {
    return requests.flatMap((request) => (request.bidList || []).map((bid) => ({
      ...bid,
      requestTitle: request.title,
      requestDesc: request.desc || request.description,
      requestId: request.id,
      requestStatus: request.status,
    }))).filter((bid) => ((bid.status || 'pending').toLowerCase() === 'pending'));
  }, [requests]);

  const handleAssistantSend = async (message) => {
    const result = await chatbotRef.current.sendMessage(message, 'customer', profile?.id || `user_${Date.now()}`);
    return result.response;
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.appName}>Vehicle Workshop</Text>
          <Text style={styles.welcome}>Welcome, {profile.name || 'Customer'}</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.avatarWrap} onPress={() => navigation.navigate('EditProfile')}>
            {profile?.avatar ? (
              <Image source={{ uri: profile.avatar }} style={styles.avatar} />
            ) : (
              <Image source={require('../../../assets/user.png')} style={styles.avatar} />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Quick Profile Card */}
      <View style={styles.card}>
        <View>
          <Text style={styles.cardTitle}>{profile.name || 'Your Name'}</Text>
          <Text style={styles.muted}>{vehicles.length} vehicles • {profile.city || '—'}</Text>
        </View>
        <TouchableOpacity style={styles.editBtn} onPress={() => navigation.navigate('EditProfile')}>
          <Text style={styles.editBtnText}>Edit Profile</Text>
        </TouchableOpacity>
      </View>

      {/* Post Issue CTA */}
      <TouchableOpacity style={[styles.card, styles.ctaCard]} onPress={() => navigation.navigate('PostIssue')}>
        <View>
          <Text style={styles.ctaTitle}>Post Vehicle Issue</Text>
          <Text style={styles.ctaDesc}>Get mechanics to bid for your repair</Text>
        </View>
        <View>
          <Text style={styles.ctaAction}>Post</Text>
        </View>
      </TouchableOpacity>

      {!serviceAreaAvailable && (
        <View style={[styles.banner, styles.bannerWarning]}>
          <Text style={styles.bannerText}>{serviceAreaMessage || 'Service is currently only available in Rawalpindi and Islamabad.'}</Text>
        </View>
      )}
      {serviceAreaAvailable && serviceAreaMessage && (
        <View style={[styles.banner, styles.bannerSuccess]}>
          <Text style={styles.bannerText}>{serviceAreaMessage}</Text>
        </View>
      )}

      <Text style={styles.sectionTitle}>Saved Vehicles</Text>
      {vehicles.length === 0 && <Text style={styles.emptyText}>No saved vehicles yet. Add one to post issues faster.</Text>}
      {vehicles.map((v) => (
        <View key={v.id} style={styles.vehicleCardAlt}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{v.name}</Text>
            <Text style={styles.muted}>{v.model || 'Unknown model'}</Text>
            <Text style={styles.smallMuted}>{v.license_plate || v.plate || 'No plate added'}</Text>
          </View>
          <View style={styles.vehicleActions}>
            <TouchableOpacity style={styles.smallBtn} onPress={() => navigation.navigate('AddVehicle', { editId: v.id })}>
              <Text style={styles.smallBtnText}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.smallBtn, { backgroundColor: '#FEE2E2', marginTop: 8 }]} onPress={() => {
              Alert.alert('Delete vehicle', 'Remove this saved vehicle?', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: async () => {
                  try {
                    await deleteVehicle(v.id);
                  } catch (err) {
                    Alert.alert('Error', 'Unable to delete vehicle');
                  }
                } }
              ]);
            }}>
              <Text style={[styles.smallBtnText, { color: '#B91C1C' }]}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
      <TouchableOpacity style={styles.addBtn} onPress={() => navigation.navigate('AddVehicle')}>
        <Text style={styles.addBtnText}>Add New Vehicle</Text>
      </TouchableOpacity>

      <Text style={[styles.sectionTitle, { marginTop: 14 }]}>Received Bids</Text>
      {receivedBids.length === 0 && <Text style={styles.emptyText}>No bids yet — your active issues will show incoming proposals here.</Text>}
      {receivedBids.map((bid) => (
        <View key={`${bid.id}-${bid.requestId}`} style={styles.receivedBidCard}>
          <View style={styles.bidHeader}>
            <View style={styles.bidAvatar}>
              <Image source={require('../../../assets/user.png')} style={styles.bidAvatarImage} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.cardTitle}>{bid.mechanicName || 'Mechanic'}</Text>
              <Text style={styles.muted}>{bid.requestTitle}</Text>
              <View style={styles.ratingRow}>
                <Text style={styles.ratingText}>{typeof bid.rating === 'number' ? `★ ${bid.rating}` : 'New'}</Text>
                <Text style={styles.reviewText}>{bid.reviews ? `${bid.reviews} reviews` : 'No reviews yet'}</Text>
              </View>
            </View>
          </View>
          <View style={styles.bidMetaRow}>
            <Text style={styles.bidAmount}>PKR {bid.amount}</Text>
            {bid.eta ? <Text style={styles.bidEta}>{bid.eta}</Text> : null}
          </View>
          <Text style={styles.bidMessage}>{bid.description || bid.note || 'No description provided'}</Text>
          <View style={styles.bidFooter}>
            <TouchableOpacity style={styles.viewBidsBtn} onPress={() => navigation.navigate('RequestDetails', { id: bid.requestId })}>
              <Text style={{ color: '#fff', fontWeight: '700' }}>View details</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.acceptBidBtn]}
              onPress={async () => {
                try {
                  await acceptBid(bid.id);
                  Alert.alert('Bid accepted', 'The mechanic has been notified and the appointment has been created.');
                } catch (error) {
                  console.error('Accept bid error:', error);
                  Alert.alert('Error', 'Could not accept bid.');
                }
              }}
            >
              <Text style={{ color: '#fff', fontWeight: '700' }}>Accept</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.ctaChip} onPress={() => Linking.openURL(`tel:${bid.mechanic_phone || bid.mechanicContact || '03000000000'}`)}>
              <Text style={styles.ctaChipText}>Call</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}

      <Text style={[styles.sectionTitle, { marginTop: 14 }]}>Nearby Workshops</Text>
      <View style={styles.mapCard}>
        {mapStatus === 'loading' && (
          <View style={styles.mapCenter}>
            <ActivityIndicator size="large" color="#22C55E" />
            <Text style={styles.mapFallbackText}>Loading map...</Text>
          </View>
        )}
        {mapStatus === 'failed' && (
          <View style={styles.mapCenter}>
            <Text style={styles.mapFallbackTitle}>Map unavailable</Text>
            <Text style={styles.mapFallbackText}>OpenStreetMap view is unavailable in this build.</Text>
            <Text style={styles.mapFallbackText}>Please restart Expo or use a supported Expo Go version.</Text>
          </View>
        )}
        {mapStatus === 'ready' && mapModule && (() => {
          const MapViewComponent = mapModule.default;
          const MarkerComponent = mapModule.Marker;
          const UrlTileComponent = mapModule.UrlTile;
          return (
            <MapViewComponent
              style={styles.map}
              region={mapRegion || {
                latitude: 33.6844,
                longitude: 73.0479,
                latitudeDelta: 0.12,
                longitudeDelta: 0.12,
              }}
              minZoomLevel={10}
              maxZoomLevel={16}
              showsUserLocation={Boolean(locationInfo?.coords)}
              showsMyLocationButton={Boolean(locationInfo?.coords)}
            >
              <UrlTileComponent urlTemplate="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" maximumZ={19} />
              {workshops.map((workshop) => (
                <MarkerComponent
                  key={workshop.id}
                  coordinate={{ latitude: workshop.lat, longitude: workshop.lng }}
                  title={workshop.name}
                  description={`${workshop.rating} ★ • ${workshop.distanceText || 'N/A'}`}
                />
              ))}
            </MapViewComponent>
          );
        })()}
      </View>
      {workshopsLoading && (
        <View style={styles.mapInfoRow}>
          <ActivityIndicator size="small" color="#2563EB" />
          <Text style={styles.mapInfoText}>Loading nearby workshops…</Text>
        </View>
      )}
      {workshopsError ? (
        <Text style={[styles.mapInfoText, styles.errorText]}>{workshopsError}</Text>
      ) : null}
      <ScrollView style={styles.workshopListScroll} nestedScrollEnabled contentContainerStyle={{ paddingBottom: 8 }}>
        {workshops.map((w) => (
          <View key={w.id} style={styles.workshopCardAlt}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{w.name}</Text>
              <Text style={styles.muted}>{w.address}</Text>
              <Text style={styles.smallMuted}>{w.distanceText || 'N/A'} • {w.rating} ★</Text>
            </View>
            <TouchableOpacity style={styles.ctaChip} onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${w.lat},${w.lng}`)}>
              <Text style={styles.ctaChipText}>Open</Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>

      {/* My Requests / Bids */}
      <Text style={styles.sectionTitle}>My Requests</Text>
      {requests.length === 0 && <Text style={styles.emptyText}>No requests yet — post an issue to get bids.</Text>}
      <ScrollView nestedScrollEnabled style={styles.requestsScroll} contentContainerStyle={{ paddingBottom: 8 }}>
        {requests.map(r => (
          <TouchableOpacity key={r.id} style={styles.requestCard} onPress={() => navigation.navigate('RequestDetails', { id: r.id })}>
            <View>
              <Text style={styles.cardTitle}>{r.title}</Text>
              <Text style={styles.muted}>{(r.bids || 0)} bids • {r.status || 'Pending'}</Text>
            </View>
            <Text style={styles.smallMuted}>›</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Booked Appointments */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { marginTop: 14 }]}>Booked Appointments</Text>
        <TouchableOpacity onPress={() => setHistoryModalVisible(true)}>
          <Text style={styles.viewAll}>History</Text>
        </TouchableOpacity>
      </View>
      {activeAppointments.length === 0 && <Text style={styles.emptyText}>No confirmed appointments yet.</Text>}
      {activeAppointments.map(a => (
        <View key={a.id} style={styles.appCard}>
          <Text style={styles.cardTitle}>{a.mechanicName}</Text>
          <Text style={styles.muted}>Status: {a.status || 'Scheduled'} • Req: {a.requestId}</Text>
          {a.appointment_date && <Text style={styles.muted}>On: {new Date(a.appointment_date).toLocaleString()}</Text>}
          <Text style={styles.muted}>Contact: {a.mechanicContact}</Text>
          <View style={{ flexDirection: 'row', marginTop: 8 }}>
            <TouchableOpacity style={[styles.smallBtn, { backgroundColor: '#FEE2E2' }]} onPress={() => {
              Alert.alert('Cancel Appointment', 'Are you sure you want to cancel this appointment?', [
                { text: 'No', style: 'cancel' },
                { text: 'Yes, cancel', style: 'destructive', onPress: async () => {
                  try {
                    await cancelAppointment(a.id);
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
              setCurrentReviewTarget(a.mechanic_id || a.mechanicId || a.mechanicId);
              setCurrentAppointmentId(a.id);
              setReviewRating(5);
              setReviewText('');
              const normalizedStatus = (a.status || '').toLowerCase();
              const nextStatus = normalizedStatus === 'mechanic_completed'
                ? 'completed'
                : normalizedStatus === 'completed'
                  ? 'completed'
                  : 'customer_completed';
              updateAppointmentStatus(a.id, nextStatus)
                .then(() => setReviewModalVisible(true))
                .catch((err) => {
                  console.error('Mark completed error:', err);
                  Alert.alert('Error', 'Could not mark appointment as completed');
                });
            }}>
              <Text style={styles.smallBtnText}>Mark as completed</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.smallBtn, { marginLeft: 8, backgroundColor: '#0B84FF' }]} onPress={() => openMechanicLocation(a)}>
              <Text style={[styles.smallBtnText, { color: '#fff' }]}>Location</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}

      <Modal visible={reviewModalVisible} transparent animationType="fade">
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ width: '85%', backgroundColor: '#fff', borderRadius: 12, padding: 16 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', marginBottom: 8 }}>Rate Mechanic</Text>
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
                  await submitReview(currentReviewTarget, reviewRating, reviewText, 'mechanic', currentAppointmentId);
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
              <ScrollView style={{ marginBottom: 12 }}>
                {appointmentHistory.map((item) => (
                  <View key={item.id} style={{ backgroundColor: '#1F2937', borderRadius: 14, padding: 12, marginBottom: 10 }}>
                    <Text style={{ color: '#fff', fontWeight: '700' }}>Mechanic Name: {item.mechanicName || item.mechanic_name || 'Mechanic'}</Text>
                    <Text style={{ color: '#9CA3AF', marginTop: 4 }}>Mechanic Contact: {item.mechanicContact || item.mechanic_contact || item.mechanic_phone || 'N/A'}</Text>
                    <Text style={{ color: '#9CA3AF', marginTop: 4 }}>Customer Name: {item.customerName || item.customer_name || 'Customer'}</Text>
                    <Text style={{ color: '#9CA3AF', marginTop: 4 }}>Customer Contact: {item.customerContact || item.customer_contact || item.customer_phone || 'N/A'}</Text>
                    <Text style={{ color: '#9CA3AF', marginTop: 4 }}>Status: {(item.status || 'N/A').toUpperCase()}</Text>
                    {item.appointment_date ? <Text style={{ color: '#9CA3AF', marginTop: 4 }}>Scheduled for: {new Date(item.appointment_date).toLocaleString()}</Text> : null}
                    {item.created_at ? <Text style={{ color: '#9CA3AF', marginTop: 4 }}>Booked on: {new Date(item.created_at).toLocaleString()}</Text> : null}
                  </View>
                ))}
              </ScrollView>
            )}
                <TouchableOpacity style={[styles.saveBtn, { marginTop: 8 }]} onPress={() => setHistoryModalVisible(false)}>
                  <Text style={styles.saveBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Help / Contact / FAQ and Logout */}
      <View style={{ marginTop: 12 }}>
        <View style={styles.helpRow}>
          <TouchableOpacity style={styles.helpSmall} onPress={() => navigation.navigate('HelpComplaints')}>
            <Text style={styles.helpTitle}>Raise Complaint</Text>
            <Text style={styles.helpDesc}>Submit an issue to support</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.helpSmall} onPress={() => navigation.navigate('ContactSupport')}>
            <Text style={styles.helpTitle}>Contact Support</Text>
            <Text style={styles.helpDesc}>Call or email us</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.helpSmall, { marginRight: 0 }]} onPress={() => navigation.navigate('FAQ')}>
            <Text style={styles.helpTitle}>FAQ</Text>
            <Text style={styles.helpDesc}>Common questions & answers</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={[styles.card, styles.logout]} onPress={() => { logout(); navigation.replace('Login'); }}>
          <Text style={[styles.cardTitle, { color: '#DC2626' }]}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Floating AI Chat Button */}
      <TouchableOpacity style={styles.fab} onPress={() => setAssistantVisible(true)}>
        <Text style={{ fontSize: 20 }}>💬</Text>
      </TouchableOpacity>

      <AIChatModal
        visible={assistantVisible}
        onClose={() => setAssistantVisible(false)}
        onSend={handleAssistantSend}
        initialPrompt="Assalamualaikum! Please tell me your vehicle issue."
      />

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: '#0F172A', flex: 1 },
  container: { padding: 20, paddingBottom: 60 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  appName: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  welcome: { color: '#9AA6B2', fontSize: 12 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#E5E7EB' },
  headerRight: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { marginLeft: 8 },

  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, marginBottom: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', shadowColor: '#000', elevation: 3 },
  cardTitle: { color: '#0F172A', fontSize: 16, fontWeight: '600' },
  muted: { color: '#6B7280', fontSize: 13 },
  editBtn: { backgroundColor: '#22C55E', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12 },
  editBtnText: { color: '#fff', fontWeight: '600' },

  ctaCard: { backgroundColor: '#0F172A', borderColor: '#334155', borderWidth: 1 },
  ctaTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
  ctaDesc: { color: '#9AA6B2' },
  ctaAction: { color: '#22C55E', fontWeight: '700' },

  sectionTitle: { color: '#fff', fontSize: 15, fontWeight: '700', marginTop: 8, marginBottom: 8 },
  vehicleCard: { backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  smallBtn: { backgroundColor: '#E6F9EE', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10 },
  smallBtnText: { color: '#0F172A', fontWeight: '600' },
  addBtn: { backgroundColor: '#22C55E', padding: 12, borderRadius: 12, alignItems: 'center', marginBottom: 12 },
  addBtnText: { color: '#fff', fontWeight: '700' },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  viewAll: { color: '#22C55E', fontWeight: '600' },
  workshopCard: { backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 8 },

  requestCard: { backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  smallMuted: { color: '#9AA6B2' },

  bidCard: { backgroundColor: '#07203A', borderRadius: 12, padding: 14, marginBottom: 8 },
  receivedBidCard: { backgroundColor: '#111827', borderRadius: 16, padding: 16, marginBottom: 12, shadowColor: '#000', elevation: 4 },
  bidHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  bidAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#1F2937', alignItems: 'center', justifyContent: 'center' },
  bidAvatarImage: { width: 44, height: 44, borderRadius: 22 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  ratingText: { color: '#FACC15', fontWeight: '700' },
  reviewText: { color: '#9CA3AF', fontSize: 12 },
  bidMetaRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  bidAmount: { color: '#fff', fontWeight: '700' },
  bidEta: { color: '#9CA3AF' },
  bidMessage: { color: '#CBD5E1', marginBottom: 12, lineHeight: 20 },
  bidFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  acceptBidBtn: { backgroundColor: '#2563EB', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, alignItems: 'center' },
  ctaChip: { backgroundColor: '#1F2937', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, },
  ctaChipText: { color: '#22C55E', fontWeight: '700' },
  banner: { borderRadius: 16, padding: 14, marginBottom: 12 },
  bannerSuccess: { backgroundColor: '#ECFDF5', borderColor: '#22C55E', borderWidth: 1 },
  bannerWarning: { backgroundColor: '#FEF3C7', borderColor: '#F59E0B', borderWidth: 1 },
  bannerText: { color: '#0F172A', fontWeight: '600' },
  vehicleCardAlt: { backgroundColor: '#111827', borderRadius: 16, padding: 14, marginBottom: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  vehicleActions: { alignItems: 'flex-end' },
  mapCard: { height: 220, borderRadius: 18, overflow: 'hidden', marginBottom: 12, backgroundColor: '#111827' },
  map: { flex: 1 },
  mapCenter: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
  mapFallbackTitle: { color: '#fff', fontSize: 16, fontWeight: '700', marginBottom: 6, textAlign: 'center' },
  mapFallbackText: { color: '#D1D5DB', fontSize: 13, textAlign: 'center', lineHeight: 18 },
  mapInfoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  mapInfoText: { color: '#CBD5E1', fontSize: 13, marginLeft: 8 },
  errorText: { color: '#FCA5A5' },
  workshopCardAlt: { backgroundColor: '#111827', borderRadius: 16, padding: 14, marginBottom: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  requestsScroll: { maxHeight: 270 },
  viewBidsBtn: { backgroundColor: '#22C55E', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, alignSelf: 'flex-end', marginTop: 8 },
  workshopListScroll: { maxHeight: 280, marginBottom: 12 },

  emptyText: { color: '#9AA6B2', marginBottom: 8 },

  helpCard: { backgroundColor: '#fff', borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  helpTitle: { color: '#0F172A', fontWeight: '700', marginBottom: 6 },
  helpDesc: { color: '#6B7280', maxWidth: '75%' },
  helpAction: { paddingHorizontal: 8 },
  helpRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  helpSmall: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 12, marginRight: 8 },

  appCard: { backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 8 },

  avatarWrap: { width: 48, height: 48, borderRadius: 24, overflow: 'hidden', backgroundColor: '#E5E7EB', alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 48, height: 48 },

  fab: { position: 'absolute', right: 18, bottom: 18, backgroundColor: '#22C55E', width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', elevation: 6 },

  logout: { alignItems: 'center', justifyContent: 'center' }
});

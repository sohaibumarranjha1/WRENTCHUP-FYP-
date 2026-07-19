import React, { useState, useContext } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, Animated, Image, FlatList, KeyboardAvoidingView, Platform, ScrollView, Modal, Linking } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { CustomerContext } from '../../context/CustomerContext';

export default function MechanicBid() {
  const route = useRoute();
  const navigation = useNavigation();
  const { id } = route.params || {};
  const { bidId } = route.params || {};
  const { requests, addBid, updateBid, profile } = useContext(CustomerContext);
  const req = requests.find((r) => r.id === id) || {};

  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);

  React.useEffect(() => {
    if (bidId) {
      const existing = (req.bidList || []).find((b) => b.id === bidId);
      if (existing) {
        setAmount(String(existing.amount || ''));
        setNote(existing.description || existing.note || '');
      }
    }
  }, [bidId, req.bidList]);

  const submit = async () => {
    if (!amount) { Alert.alert('Error', 'Enter bid amount'); return; }
    const parsedAmount = parseInt(amount, 10);
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      Alert.alert('Error', 'Enter a valid bid amount');
      return;
    }

    setIsSubmitting(true);
    const bidPayload = {
      amount: parsedAmount,
      description: note,
    };

    try {
      // simulate network latency for better UX
      await new Promise((resolve) => setTimeout(resolve, 600));
      if (bidId) {
        await updateBid(bidId, { amount: bidPayload.amount, description: bidPayload.description });
      } else {
        await addBid(id, bidPayload);
      }
      setShowToast(true);
      setTimeout(() => {
        setShowToast(false);
        navigation.goBack();
      }, 900);
    } catch (error) {
      console.error('Bid submission error:', error);
      Alert.alert('Error', error.response?.data?.error || 'Unable to submit bid. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
    <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.pageContent} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{req.title || 'Issue'}</Text>
      <Text style={styles.muted}>{req.desc}</Text>

      {req.images && req.images.length > 0 && (
        <FlatList
          data={req.images}
          horizontal
          keyExtractor={(item, index) => item.id ? String(item.id) : String(index)}
          renderItem={({ item }) => {
            const uri = typeof item === 'string' ? item : item.url || item.uri;
            return uri ? (
              <TouchableOpacity onPress={() => { setSelectedImage(uri); setPreviewVisible(true); }}>
                <Image source={{ uri }} style={styles.previewImage} />
              </TouchableOpacity>
            ) : null;
          }}
          showsHorizontalScrollIndicator={false}
          style={{ marginBottom: 14 }}
        />
      )}

      <Text style={styles.label}>Your price (PKR)</Text>
      <TextInput placeholder="Amount" keyboardType="numeric" placeholderTextColor="#9AA6B2" style={styles.input} value={amount} onChangeText={setAmount} />
      <Text style={styles.label}>Note / Explanation</Text>
      <TextInput placeholder="Short explanation" placeholderTextColor="#9AA6B2" style={[styles.input, { height: 100 }]} multiline value={note} onChangeText={setNote} />

      <TouchableOpacity style={[styles.saveBtn, isSubmitting ? styles.disabledBtn : null]} onPress={submit} disabled={isSubmitting} activeOpacity={0.8}>
        <Text style={styles.saveBtnText}>{isSubmitting ? 'Placing…' : 'Place Bid'}</Text>
      </TouchableOpacity>

      {showToast && (
        <View style={styles.toast} pointerEvents="none">
          <Text style={styles.toastText}>Bid placed successfully</Text>
        </View>
      )}
    </ScrollView>
    </KeyboardAvoidingView>
      <Modal visible={previewVisible} transparent animationType="fade" onRequestClose={() => setPreviewVisible(false)}>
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
          </>
        );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 20, backgroundColor: '#0F172A' },
  title: { color: '#fff', fontSize: 18, fontWeight: '700', marginBottom: 8 },
  muted: { color: '#9AA6B2', marginBottom: 12 },
  label: { color: '#9AA6B2', marginBottom: 6 },
  input: { backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 12 },
  saveBtn: { backgroundColor: '#22C55E', padding: 14, borderRadius: 12, alignItems: 'center' },
  saveBtnText: { color: '#fff', fontWeight: '700' },
  disabledBtn: { opacity: 0.6 },
  previewImage: { width: 140, height: 100, borderRadius: 12, marginRight: 10, backgroundColor: '#E5E7EB' },
  toast: { position: 'absolute', left: 20, right: 20, bottom: 20, backgroundColor: '#0F172A', padding: 12, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: '#22C55E' },
  toastText: { color: '#fff', fontWeight: '700' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center' },
  previewCard: { width: '90%', height: '80%', backgroundColor: '#111827', borderRadius: 16, padding: 16, justifyContent: 'center', alignItems: 'center' },
  previewImageFull: { width: '100%', height: '85%', borderRadius: 16 },
  previewCloseArea: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }
});

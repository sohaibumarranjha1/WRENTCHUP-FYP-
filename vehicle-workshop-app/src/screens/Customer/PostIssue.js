import React, { useState, useContext, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, FlatList, Image, Alert, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Modal } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { CustomerContext } from '../../context/CustomerContext';
import api from '../../config/api';
import AIChatModal from '../../components/AIChatModal';
import ChatbotAPI from '../../services/ChatbotAPI';
import { LinearGradient } from 'expo-linear-gradient';

export default function PostIssue() {
  const navigation = useNavigation();
  const route = useRoute();
  const editId = route.params?.editId;
  const { vehicles, addRequest, requests, updateRequest, profile } = useContext(CustomerContext);
  const [vehicleId, setVehicleId] = useState(vehicles[0]?.id || '');
  const [desc, setDesc] = useState('');
  const [images, setImages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [aiVisible, setAiVisible] = useState(false);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState(false);
  const [thumbStatus, setThumbStatus] = useState({});
  const thumbTimersRef = useRef({});
  const previewTimerRef = useRef(null);
  const chatbotRef = useRef(new ChatbotAPI());

  useEffect(() => {
    if (editId) {
      const req = requests.find((r) => r.id === editId);
      if (req) {
        const v = vehicles.find((vv) => vv.name === req.vehicle);
        setVehicleId(v?.id || vehicles[0]?.id || '');
        setDesc(req.description || '');
        setImages(req.images || []);
      }
    }
  }, [editId, requests, vehicles]);

  const handleAIPromptSend = async (text) => {
    try {
      const result = await chatbotRef.current.sendMessage(text || '', profile?.role || 'customer', profile?.id || `user_${Date.now()}`);
      return result.response || 'No reply';
    } catch (err) {
      console.error('AI send error', err?.response?.data || err.message || err);
      return 'Sorry, assistant is unavailable right now.';
    }
  };

  const addPlaceholderImage = () => {
    setImages((p) => [{ id: Date.now().toString(), placeholder: true }, ...p]);
  };

  const pickAndUpload = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission required', 'Permission to access photos is required');
        return;
      }
      const mediaTypes = ImagePicker.MediaType?.Images || ImagePicker.MediaTypeOptions?.Images || ImagePicker.MediaTypeOptions?.All;
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes,
        base64: true,
        quality: 0.7,
      });

      const canceled = result.canceled ?? result.cancelled;
      const asset = result.assets?.[0] || result;
      const base64Value = asset?.base64 || result.base64;

      if (!canceled && base64Value) {
        setUploading(true);
        const base64 = `data:image/jpeg;base64,${base64Value}`;
        const resp = await api.post('/uploads', { image: base64 }, {
          headers: { 'Content-Type': 'application/json' },
          maxBodyLength: Infinity,
          maxContentLength: Infinity,
        });
        console.log('Upload response:', resp?.data);
        if (resp.data && resp.data.url) {
          const newItem = { id: Date.now().toString(), url: resp.data.url };
          setImages((p) => [newItem, ...p]);
          // Try to prefetch image into cache to avoid slow loading on first render
          try {
            Image.prefetch(resp.data.url).then((ok) => console.log('Prefetch result for', resp.data.url, ok)).catch((e) => console.warn('Prefetch failed', e));
          } catch (e) {
            console.warn('Prefetch exception', e);
          }
        } else {
          Alert.alert('Upload failed');
        }
      }
    } catch (err) {
      console.error('Image pick/upload error:', err);
      Alert.alert('Error uploading image');
    } finally {
      setUploading(false);
    }
  };

  const removeImage = (idOrUrl) => {
    setImages((p) => p.filter((it) => {
      const val = typeof it === 'string' ? it : (it.url || it.id || it.uri);
      return val !== idOrUrl && it.id !== idOrUrl;
    }));
  };

  const setThumb = (key, state) => {
    setThumbStatus((s) => ({ ...s, [key]: { ...(s[key] || {}), ...state } }));
  };

  const startThumbTimer = (key) => {
    // clear previous if any
    if (thumbTimersRef.current[key]) {
      clearTimeout(thumbTimersRef.current[key]);
    }
    const t = setTimeout(() => {
      // mark as error after timeout
      setThumbStatus((s) => ({ ...s, [key]: { ...(s[key] || {}), loading: false, error: true } }));
      delete thumbTimersRef.current[key];
    }, 8000);
    thumbTimersRef.current[key] = t;
  };

  const clearThumbTimer = (key) => {
    const t = thumbTimersRef.current[key];
    if (t) {
      clearTimeout(t);
      delete thumbTimersRef.current[key];
    }
  };

  const startPreviewTimer = () => {
    if (previewTimerRef.current) clearTimeout(previewTimerRef.current);
    previewTimerRef.current = setTimeout(() => {
      setPreviewLoading(false);
      setPreviewError(true);
      previewTimerRef.current = null;
    }, 10000);
  };

  const clearPreviewTimer = () => {
    if (previewTimerRef.current) {
      clearTimeout(previewTimerRef.current);
      previewTimerRef.current = null;
    }
  };

  const submit = async () => {
    if (!vehicleId || !desc) {
      Alert.alert('Please select a vehicle and describe the issue.');
      return;
    }

    const vehicle = vehicles.find((v) => v.id === vehicleId) || { name: 'Unknown' };
    const imageUrls = images.filter((i) => i.url).map((i) => i.url);
    const payload = {
      title: desc.split('\n')[0] || 'Vehicle Issue',
      vehicle: vehicle.name,
      description: desc,
      vehicleId,
      images: imageUrls,
      status: 'Pending',
    };

    try {
      if (editId) {
        await updateRequest(editId, payload);
      } else {
        await addRequest(payload);
      }
      navigation.goBack();
    } catch (err) {
      console.error('Error posting issue:', err);
      Alert.alert('Unable to post issue', 'Please try again.');
    }
  };

  return (
    <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.pageContent} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Post Vehicle Issue</Text>

      <Text style={styles.label}>Select vehicle</Text>
      <View style={[styles.input, { justifyContent: 'center' }]}>
        <FlatList horizontal data={vehicles} keyExtractor={(i) => i.id} renderItem={({ item }) => (
          <TouchableOpacity style={{ padding: 8, marginRight: 8, backgroundColor: vehicleId === item.id ? '#22C55E' : '#fff', borderRadius: 8 }} onPress={() => setVehicleId(item.id)}>
            <Text style={{ color: vehicleId === item.id ? '#fff' : '#0F172A' }}>{item.name}</Text>
          </TouchableOpacity>
        )} />
      </View>

      <Text style={styles.label}>Describe the issue</Text>

      {/* Inline AI prompt CTA */}
      <View style={styles.aiPromptCard}>
        <Text style={styles.aiPromptTitle}>Need help describing your issue?</Text>
        <Text style={styles.aiPromptDesc}>The AI assistant can help craft a clear problem description for mechanics.</Text>
        <TouchableOpacity style={styles.aiPromptBtn} onPress={() => setAiVisible(true)} activeOpacity={0.9}>
          <LinearGradient colors={["#0B84FF","#22C55E"]} start={[0,0]} end={[1,1]} style={styles.aiPromptBtnInner}>
            <Text style={styles.aiPromptBtnText}>Get help</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      <TextInput multiline numberOfLines={4} placeholder="Describe the problem" placeholderTextColor="#9AA6B2" style={[styles.input, { height: 120 }]} value={desc} onChangeText={setDesc} />

      <Text style={styles.label}>Add photos</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
        <TouchableOpacity style={styles.photoPlaceholderBtn} onPress={pickAndUpload} disabled={uploading}>
          {uploading ? (
            <ActivityIndicator color="#22C55E" />
          ) : (
            <Text style={{ color: '#22C55E', fontWeight: '700' }}>+ Add Photo</Text>
          )}
        </TouchableOpacity>
        <Text style={{ color: '#9AA6B2', marginLeft: 12 }}>{uploading ? 'Uploading…' : 'Pick and upload a photo'}</Text>
      </View>

      {images.length > 0 && (
        <FlatList horizontal data={images} keyExtractor={(i) => (i.id || i)} renderItem={({ item }) => {
          const key = item.id || item.url || item;
          const uri = typeof item === 'string' ? item : (item.url || item.uri);
          const status = thumbStatus[key] || {};
          return item.placeholder ? (
            <View style={styles.imageBox} />
          ) : (
            <View style={[styles.thumbWrap, { marginRight: 8 }]}>
              <TouchableOpacity onPress={() => { setSelectedImage(uri); setPreviewVisible(true); }}>
                <Image
                  source={{ uri }}
                  style={styles.imageBox}
                  resizeMode="cover"
                  onLoadStart={() => { setThumb(key, { loading: true, error: false }); startThumbTimer(key); }}
                  onLoadEnd={() => {
                    // clear timers and clear any previous error state when image finishes loading
                    clearThumbTimer(key);
                    setThumb(key, { loading: false, error: false });
                  }}
                  onError={(e) => { console.error('Thumbnail load error', key, e); clearThumbTimer(key); setThumb(key, { loading: false, error: true }); }}
                />
                {status?.loading ? (
                  <View style={styles.thumbOverlay}><ActivityIndicator color="#fff" /></View>
                ) : null}
                {status?.error ? (
                  <View style={styles.thumbOverlay}><Text style={{ color: '#fff' }}>!</Text></View>
                ) : null}
              </TouchableOpacity>
              <TouchableOpacity style={styles.removeIcon} onPress={() => removeImage(uri || item.id)}>
                <Text style={styles.removeIconText}>✕</Text>
              </TouchableOpacity>
            </View>
          );
        }} />
      )}

      <Modal visible={previewVisible} transparent animationType="fade" onRequestClose={() => setPreviewVisible(false)}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.previewCloseArea} onPress={() => setPreviewVisible(false)} />
          <View style={styles.previewCard}>
            {selectedImage ? (
              <View style={{ width: '100%', height: '85%', alignItems: 'center', justifyContent: 'center' }}>
                {previewLoading && <ActivityIndicator size="large" color="#22C55E" />}
                {previewError && (
                  <Text style={{ color: '#E5E7EB' }}>Unable to load image</Text>
                )}
                <Image
                  source={{ uri: selectedImage }}
                  style={[styles.previewImageFull, { position: 'absolute' }]}
                  resizeMode="contain"
                  onLoadStart={() => { setPreviewLoading(true); setPreviewError(false); startPreviewTimer(); }}
                  onLoadEnd={() => { clearPreviewTimer(); setPreviewLoading(false); }}
                  onError={(e) => { console.error('Preview image error', e); clearPreviewTimer(); setPreviewLoading(false); setPreviewError(true); }}
                />
              </View>
            ) : null}
            <TouchableOpacity style={[styles.saveBtn, { marginTop: 12 }]} onPress={() => setPreviewVisible(false)}>
              <Text style={styles.saveBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <View style={styles.postRow}>
        <TouchableOpacity style={styles.saveBtn} onPress={submit}>
          <Text style={styles.saveBtnText}>Post Issue</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.aiInlineCircle} onPress={() => setAiVisible(true)} activeOpacity={0.9}>
          <Text style={styles.aiInlineIcon}>🤖</Text>
        </TouchableOpacity>
      </View>

      <AIChatModal visible={aiVisible} onClose={() => setAiVisible(false)} onSend={handleAIPromptSend} initialPrompt={"I can help you write a clear issue description — tell me what's happening or tap Get help."} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 20, backgroundColor: '#0F172A' },
  title: { color: '#fff', fontSize: 18, fontWeight: '700', marginBottom: 16 },
  label: { color: '#9AA6B2', marginBottom: 6 },
  input: { backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 12 },
  saveBtn: { backgroundColor: '#22C55E', padding: 14, borderRadius: 12, alignItems: 'center' },
  saveBtnText: { color: '#fff', fontWeight: '700' },
  photoPlaceholderBtn: { backgroundColor: '#0F172A', borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14, borderWidth: 1, borderColor: '#22C55E' },
  imageBox: { width: 100, height: 80, marginRight: 8, borderRadius: 8, backgroundColor: '#E6EEF2' },
  pageContent: { paddingBottom: 40 },
  aiPromptCard: { backgroundColor: 'transparent', borderRadius: 12, padding: 12, marginBottom: 8 },
  aiPromptTitle: { color: '#fff', fontWeight: '800', fontSize: 15, marginBottom: 4 },
  aiPromptDesc: { color: '#E6EEF2', marginBottom: 8 },
  aiPromptBtn: { alignSelf: 'flex-start', borderRadius: 12, overflow: 'hidden' },
  aiPromptBtnInner: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 12 },
  aiPromptBtnText: { color: '#fff', fontWeight: '800' },
  postRow: { marginTop: 8, flexDirection: 'row', alignItems: 'center' },
  aiInlineCircle: { marginLeft: 12, width: 48, height: 48, borderRadius: 24, backgroundColor: '#0B84FF', alignItems: 'center', justifyContent: 'center', elevation: 6, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 6, shadowOffset: { width: 0, height: 4 } },
  aiInlineIcon: { fontSize: 20 },
  thumbWrap: { position: 'relative' },
  thumbOverlay: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.28)', borderRadius: 8 },
  removeIcon: { position: 'absolute', right: 6, top: 6, backgroundColor: 'rgba(0,0,0,0.6)', width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  removeIconText: { color: '#fff', fontWeight: '700' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center' },
  previewCard: { width: '90%', height: '80%', backgroundColor: '#111827', borderRadius: 16, padding: 16, justifyContent: 'center', alignItems: 'center' },
  previewImageFull: { width: '100%', height: '85%', borderRadius: 16 },
  previewCloseArea: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
});

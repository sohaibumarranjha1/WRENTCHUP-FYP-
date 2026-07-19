import React, { useState, useContext } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import api from '../../config/api';
import { CustomerContext } from '../../context/CustomerContext';

export default function MechanicEditProfile() {
  const navigation = useNavigation();
  const { profile, updateProfile } = useContext(CustomerContext);
  const [name, setName] = useState(profile.name || '');
  const [city, setCity] = useState(profile.city || 'Rawalpindi');
  const [contact, setContact] = useState(profile.contact || '');
  const [cnic, setCnic] = useState(profile.cnic || '');
  const [avatar, setAvatar] = useState(profile.avatar || '');
  const [uploading, setUploading] = useState(false);

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission required', 'Permission to access photos is required.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.7,
      });

      const uri = result.assets?.[0]?.uri || result.uri;
      if (result.canceled || !uri) return;

      setUploading(true);
      const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
      const payload = `data:image/jpeg;base64,${base64}`;
      const uploadResponse = await api.post('/uploads', { image: payload }, {
        headers: { 'Content-Type': 'application/json' },
        maxBodyLength: Infinity,
        maxContentLength: Infinity,
      });
      setAvatar(uploadResponse.data.url);
      Alert.alert('Photo saved', 'Profile photo uploaded successfully.');
    } catch (err) {
      console.error('Photo upload failed:', err);
      Alert.alert('Upload failed', 'Could not upload photo. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    try {
      await updateProfile({ name, city, contact, cnic, avatar });
      navigation.goBack();
    } catch (err) {
      Alert.alert('Save failed', 'Unable to update profile. Please try again.');
    }
  };

  return (
    <View style={styles.page}>
      <Text style={styles.title}>Edit Mechanic Profile</Text>
      <View style={{ alignItems: 'center', marginBottom: 12 }}>
        {avatar ? (
          <Image source={{ uri: avatar }} style={{ width: 100, height: 100, borderRadius: 50 }} />
        ) : (
          <Image source={require('../../../assets/user.png')} style={{ width: 100, height: 100, borderRadius: 50 }} />
        )}
      </View>
      <TextInput placeholder="Workshop / Name" placeholderTextColor="#9AA6B2" style={styles.input} value={name} onChangeText={setName} />
      <TextInput placeholder="City / Area" placeholderTextColor="#9AA6B2" style={styles.input} value={city} onChangeText={setCity} />
      <TextInput placeholder="Contact Number" placeholderTextColor="#9AA6B2" style={styles.input} value={contact} onChangeText={setContact} />
      <TextInput placeholder="CNIC" placeholderTextColor="#9AA6B2" style={styles.input} value={cnic} onChangeText={setCnic} />
      <TouchableOpacity style={styles.photoPlaceholderBtn} onPress={pickImage} disabled={uploading}>
        <Text style={{ color: '#22C55E', fontWeight: '700', fontSize: 16 }}>{uploading ? 'Uploading…' : avatar ? 'Change Photo' : 'Add Photo'}</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.saveBtn} onPress={save}>
        <Text style={styles.saveBtnText}>Save</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 20, backgroundColor: '#0F172A' },
  title: { color: '#fff', fontSize: 18, fontWeight: '700', marginBottom: 16 },
  input: { backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 12, color: '#0F172A' },
  saveBtn: { backgroundColor: '#22C55E', padding: 14, borderRadius: 12, alignItems: 'center' },
  saveBtnText: { color: '#fff', fontWeight: '700' },
  photoPlaceholderBtn: { backgroundColor: '#0F172A', borderRadius: 12, paddingVertical: 14, paddingHorizontal: 14, borderWidth: 1, borderColor: '#22C55E', alignItems: 'center', marginBottom: 12 }
});

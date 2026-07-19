import React, { useState, useContext, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { CustomerContext } from '../../context/CustomerContext';

export default function AddVehicle() {
  const navigation = useNavigation();
  const route = useRoute();
  const { addVehicle, updateVehicle, deleteVehicle, vehicles } = useContext(CustomerContext);
  const editId = route.params?.editId;

  const [name, setName] = useState('');
  const [model, setModel] = useState('');
  const [plate, setPlate] = useState('');

  useEffect(() => {
    if (editId) {
      const v = vehicles.find((x) => x.id === editId);
      if (v) {
        setName(v.name || '');
        setModel(v.model || '');
        setPlate(v.license_plate || v.plate || '');
      }
    }
  }, [editId, vehicles]);

  const save = async () => {
    if (!name || !model) {
      Alert.alert('Missing fields', 'Please enter a vehicle name and model/year.');
      return;
    }

    try {
      if (editId) {
        await updateVehicle(editId, { name, model, plate });
      } else {
        await addVehicle({ name, model, plate });
      }
      navigation.goBack();
    } catch (error) {
      console.error('Vehicle save error:', error);
      Alert.alert('Error', 'Unable to save vehicle. Please try again.');
    }
  };

  const handleDelete = () => {
    if (!editId) return;
    Alert.alert('Delete Vehicle', 'Are you sure you want to delete this saved vehicle?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try {
          await deleteVehicle(editId);
          navigation.goBack();
        } catch (error) {
          console.error('Delete vehicle error:', error);
          Alert.alert('Error', 'Unable to delete vehicle.');
        }
      }}
    ]);
  };

  return (
    <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <Text style={styles.title}>{editId ? 'Edit Vehicle' : 'Add Vehicle'}</Text>
      <TextInput placeholder="Vehicle name (e.g. Honda Civic)" placeholderTextColor="#9AA6B2" style={styles.input} value={name} onChangeText={setName} />
      <TextInput placeholder="Model / Year" placeholderTextColor="#9AA6B2" style={styles.input} value={model} onChangeText={setModel} />
      <TextInput placeholder="Number plate (optional)" placeholderTextColor="#9AA6B2" style={styles.input} value={plate} onChangeText={setPlate} />
      <TouchableOpacity style={styles.saveBtn} onPress={save}>
        <Text style={styles.saveBtnText}>{editId ? 'Update Vehicle' : 'Save Vehicle'}</Text>
      </TouchableOpacity>
      {editId && (
        <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
          <Text style={styles.deleteBtnText}>Delete Vehicle</Text>
        </TouchableOpacity>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 20, backgroundColor: '#0F172A' },
  title: { color: '#fff', fontSize: 18, fontWeight: '700', marginBottom: 16 },
  input: { backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 12, color: '#0F172A' },
  saveBtn: { backgroundColor: '#22C55E', padding: 14, borderRadius: 12, alignItems: 'center' },
  saveBtnText: { color: '#fff', fontWeight: '700' },
  deleteBtn: { marginTop: 12, backgroundColor: '#FEE2E2', padding: 14, borderRadius: 12, alignItems: 'center' },
  deleteBtnText: { color: '#B91C1C', fontWeight: '700' }
});

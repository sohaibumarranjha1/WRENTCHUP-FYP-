import React, { useState, useContext } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { CustomerContext } from '../../context/CustomerContext';

export default function MechanicHelp() {
  const navigation = useNavigation();
  const { addComplaint, profile } = useContext(CustomerContext);
  const [subject, setSubject] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [desc, setDesc] = useState('');

  const submit = async () => {
    if (!subject || !desc || !contactNumber) { Alert.alert('Error', 'Please fill subject, contact number and description'); return; }
    try {
      await addComplaint({ subject, details: desc, contactNumber });
      Alert.alert('Submitted', 'Your complaint was submitted');
      navigation.goBack();
    } catch (error) {
      Alert.alert('Error', 'Could not submit complaint');
    }
  };

  return (
    <View style={styles.page}>
      <Text style={styles.title}>Mechanic Help & Complaints</Text>
      <TextInput placeholder="Subject" placeholderTextColor="#9AA6B2" style={styles.input} value={subject} onChangeText={setSubject} />
      <TextInput placeholder="Customer Contact Number" placeholderTextColor="#9AA6B2" style={styles.input} value={contactNumber} onChangeText={setContactNumber} keyboardType="phone-pad" />
      <TextInput placeholder="Describe your issue" placeholderTextColor="#9AA6B2" style={[styles.input, { height: 140 }]} multiline value={desc} onChangeText={setDesc} />
      <TouchableOpacity style={styles.saveBtn} onPress={submit}>
        <Text style={styles.saveBtnText}>Submit</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 20, backgroundColor: '#0F172A' },
  title: { color: '#fff', fontSize: 18, fontWeight: '700', marginBottom: 16 },
  input: { backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 12, color: '#0F172A' },
  saveBtn: { backgroundColor: '#22C55E', padding: 14, borderRadius: 12, alignItems: 'center' },
  saveBtnText: { color: '#fff', fontWeight: '700' }
});

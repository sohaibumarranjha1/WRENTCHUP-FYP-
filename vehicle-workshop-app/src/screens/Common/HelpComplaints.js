import React, { useContext, useMemo, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { CustomerContext } from '../../context/CustomerContext';

export default function HelpComplaints() {
  const navigation = useNavigation();
  const route = useRoute();
  const { profile, addComplaint } = useContext(CustomerContext);

  const [subject, setSubject] = useState('');
  const [contactNumber, setContactNumber] = useState(route.params?.contactNumber || '');
  const [details, setDetails] = useState('');
  const [workshopName, setWorkshopName] = useState(route.params?.workshopName || '');
  const [submitting, setSubmitting] = useState(false);

  const role = (profile?.role || '').toLowerCase();
  const isCustomer = role === 'customer';

  const headerText = useMemo(() => {
    if (isCustomer) return 'Help & Complaints (Customer)';
    if (role === 'mechanic') return 'Help & Complaints (Mechanic)';
    return 'Help & Complaints';
  }, [isCustomer, role]);

  const contactHint = isCustomer
    ? 'Enter mechanic/workshop contact number'
    : 'Enter customer contact number';

  const submit = async () => {
    if (!subject.trim() || !details.trim() || !contactNumber.trim()) {
      Alert.alert('Missing fields', 'Subject, contact number, and details are required.');
      return;
    }

    try {
      setSubmitting(true);
      await addComplaint({
        subject: subject.trim(),
        details: details.trim(),
        contactNumber: contactNumber.trim(),
        workshopName: isCustomer ? (workshopName.trim() || null) : null,
      });
      Alert.alert('Submitted', 'Your complaint has been submitted.');
      navigation.goBack();
    } catch (error) {
      console.error('Complaint submit error:', error);
      Alert.alert('Error', 'Could not submit complaint.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.container}>
      <TouchableOpacity onPress={() => navigation.goBack()}>
        <Text style={styles.backBtn}>← Back</Text>
      </TouchableOpacity>

      <Text style={styles.title}>{headerText}</Text>
      <Text style={styles.meta}>Logged in as: {profile?.name || 'User'} ({role || 'n/a'})</Text>

      <Text style={styles.label}>Subject</Text>
      <TextInput
        placeholder="Enter complaint subject"
        placeholderTextColor="#94A3B8"
        style={styles.input}
        value={subject}
        onChangeText={setSubject}
      />

      <Text style={styles.label}>Contact Number</Text>
      <TextInput
        placeholder={contactHint}
        placeholderTextColor="#94A3B8"
        style={styles.input}
        keyboardType="phone-pad"
        value={contactNumber}
        onChangeText={setContactNumber}
      />

      {isCustomer && (
        <>
          <Text style={styles.label}>Workshop Name (optional)</Text>
          <TextInput
            placeholder="Enter workshop name"
            placeholderTextColor="#94A3B8"
            style={styles.input}
            value={workshopName}
            onChangeText={setWorkshopName}
          />
        </>
      )}

      <Text style={styles.label}>Details / Description</Text>
      <TextInput
        placeholder="Describe your complaint in detail"
        placeholderTextColor="#94A3B8"
        style={[styles.input, styles.textArea]}
        multiline
        value={details}
        onChangeText={setDetails}
      />

      <TouchableOpacity style={styles.submitBtn} onPress={submit} disabled={submitting}>
        <Text style={styles.submitText}>{submitting ? 'Submitting...' : 'Submit Complaint'}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#0F172A' },
  container: { padding: 20, paddingBottom: 40 },
  backBtn: { color: '#22C55E', fontWeight: '700', marginBottom: 8 },
  title: { color: '#fff', fontSize: 20, fontWeight: '800', marginBottom: 6 },
  meta: { color: '#CBD5E1', fontSize: 12, marginBottom: 14 },
  label: { color: '#E2E8F0', fontWeight: '700', marginBottom: 6, marginTop: 8 },
  input: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    color: '#0F172A',
  },
  textArea: { minHeight: 130, textAlignVertical: 'top' },
  submitBtn: {
    backgroundColor: '#22C55E',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  submitText: { color: '#fff', fontWeight: '800', fontSize: 15 },
});

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Linking, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';

export default function ContactSupport() {
  const navigation = useNavigation();
  const phone = '03225035971';
  const email = 'support@wrentchup.com';

  const call = () => {
    Linking.openURL(`tel:${phone}`).catch(() => Alert.alert('Error', 'Unable to open phone dialer'));
  };
  const mail = () => {
    Linking.openURL(`mailto:${email}`).catch(() => Alert.alert('Error', 'Unable to open mail app'));
  };

  return (
    <View style={styles.page}>
      <Text style={styles.title}>Contact Support</Text>
      <Text style={styles.desc}>If you need help, reach out to our support team.</Text>
      <View style={{ marginTop: 18 }}>
        <TouchableOpacity style={styles.btn} onPress={call}>
          <Text style={styles.btnText}>Call Support: {phone}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, { marginTop: 12 }]} onPress={mail}>
          <Text style={styles.btnText}>Email Support: {email}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 20, backgroundColor: '#0F172A' },
  title: { color: '#fff', fontSize: 18, fontWeight: '700' },
  desc: { color: '#9AA6B2', marginTop: 8 },
  btn: { backgroundColor: '#fff', padding: 12, borderRadius: 12 },
  btnText: { color: '#0F172A', fontWeight: '700' }
});

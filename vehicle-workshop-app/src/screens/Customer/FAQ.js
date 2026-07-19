import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';

export default function FAQ() {
  return (
    <ScrollView style={styles.page} contentContainerStyle={{ padding: 20 }}>
      <Text style={styles.title}>FAQ</Text>
      <View style={styles.q}>
        <Text style={styles.qTitle}>How do I post an issue?</Text>
        <Text style={styles.a}>Go to Post Issue from the dashboard, pick a vehicle and describe the problem.</Text>
      </View>
      <View style={styles.q}>
        <Text style={styles.qTitle}>How do bids work?</Text>
        <Text style={styles.a}>Mechanics place bids. You can view them and accept one to create an appointment.</Text>
      </View>
      <View style={styles.q}>
        <Text style={styles.qTitle}>Can I edit my request?</Text>
        <Text style={styles.a}>Yes — open your request and use Edit to modify details.</Text>
      </View>
      <View style={styles.q}>
        <Text style={styles.qTitle}>How do I contact support?</Text>
        <Text style={styles.a}>Use Contact Support from the dashboard to call or email our team.</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: '#0F172A', flex: 1 },
  title: { color: '#fff', fontSize: 18, fontWeight: '700', marginBottom: 12 },
  q: { backgroundColor: '#fff', padding: 12, borderRadius: 12, marginBottom: 10 },
  qTitle: { color: '#0F172A', fontWeight: '700' },
  a: { color: '#6B7280', marginTop: 6 }
});

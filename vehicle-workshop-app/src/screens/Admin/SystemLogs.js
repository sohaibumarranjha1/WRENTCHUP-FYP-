import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, FlatList } from 'react-native';
import { useNavigation } from '@react-navigation/native';

export default function SystemLogs() {
  const navigation = useNavigation();

  const logs = [
    { id: '1', action: 'Customer Login', user: 'Ahmed Hassan', timestamp: '2024-12-23 14:32:10', type: 'login' },
    { id: '2', action: 'Bid Placed', user: 'Ali Workshop', timestamp: '2024-12-23 14:30:45', type: 'transaction' },
    { id: '3', action: 'Complaint Submitted', user: 'Fatima Khan', timestamp: '2024-12-23 14:28:20', type: 'complaint' },
    { id: '4', action: 'Workshop Registered', user: 'Hassan Mechanic', timestamp: '2024-12-23 14:15:00', type: 'signup' },
    { id: '5', action: 'Request Posted', user: 'Hassan Ali', timestamp: '2024-12-23 14:10:30', type: 'transaction' },
    { id: '6', action: 'Mechanic Logout', user: 'Murtaza Khan', timestamp: '2024-12-23 13:45:15', type: 'logout' }
  ];

  const getTypeColor = (type) => {
    switch (type) {
      case 'login': return '#3B82F6';
      case 'logout': return '#6B7280';
      case 'transaction': return '#22C55E';
      case 'complaint': return '#DC2626';
      case 'signup': return '#8B5CF6';
      default: return '#9AA6B2';
    }
  };

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>System Activity Logs</Text>
      </View>

      <FlatList
        data={logs}
        keyExtractor={l => l.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.logCard}>
            <View style={[styles.typeBadge, { backgroundColor: getTypeColor(item.type) }]}>
              <Text style={styles.typeBadgeText}>{item.type.charAt(0).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.action}>{item.action}</Text>
              <Text style={styles.user}>{item.user}</Text>
              <Text style={styles.timestamp}>{item.timestamp}</Text>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#0F172A', paddingHorizontal: 20, paddingTop: 12 },
  header: { marginBottom: 16 },
  backBtn: { color: '#22C55E', fontWeight: '700', marginBottom: 8 },
  title: { color: '#fff', fontSize: 20, fontWeight: '800' },
  list: { paddingBottom: 60 },
  logCard: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, flexDirection: 'row', elevation: 2 },
  typeBadge: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  typeBadgeText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  action: { color: '#0F172A', fontWeight: '700', fontSize: 14 },
  user: { color: '#6B7280', fontSize: 12, marginTop: 2 },
  timestamp: { color: '#9CA3AF', fontSize: 11, marginTop: 4 }
});

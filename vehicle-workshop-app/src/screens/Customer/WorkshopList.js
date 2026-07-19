import React, { useContext } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, FlatList } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { CustomerContext } from '../../context/CustomerContext';

export default function WorkshopList() {
  const navigation = useNavigation();
  const { workshops } = useContext(CustomerContext);
  return (
    <View style={styles.page}>
      <Text style={styles.title}>Workshops Nearby</Text>
      <FlatList data={workshops} keyExtractor={i => i.id} renderItem={({ item }) => (
        <TouchableOpacity style={styles.card} onPress={() => {}}>
          <View>
            <Text style={styles.cardTitle}>{item.name}</Text>
            <Text style={styles.muted}>{item.dist} km • {item.rating} ⭐</Text>
          </View>
        </TouchableOpacity>
      )} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 20, backgroundColor: '#0F172A' },
  title: { color: '#fff', fontSize: 18, fontWeight: '700', marginBottom: 12 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 10 },
  cardTitle: { color: '#0F172A', fontWeight: '600' },
  muted: { color: '#6B7280' }
});

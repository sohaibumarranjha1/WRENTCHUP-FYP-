import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, FlatList, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import api from '../../config/api';

export default function RatingsReviews() {
  const navigation = useNavigation();
  const [reviews, setReviews] = useState([]);
  const [averages, setAverages] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(false);

  const loadReviews = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/reviews', { params: { target: filter } });
      setReviews(response.data?.reviews || []);
      setAverages(response.data?.averages || []);
    } catch (error) {
      console.error('Load reviews error:', error);
      Alert.alert('Error', 'Could not load ratings and reviews.');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadReviews();
    const timer = setInterval(loadReviews, 10000);
    return () => clearInterval(timer);
  }, [loadReviews]);

  const deleteReview = async (reviewId) => {
    try {
      await api.delete(`/admin/reviews/${reviewId}`);
      await loadReviews();
    } catch (error) {
      console.error('Delete review error:', error);
      Alert.alert('Error', 'Failed to delete review.');
    }
  };

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Ratings & Reviews</Text>
      </View>

      <View style={styles.filterRow}>
        {['all', 'mechanic', 'customer'].map((key) => (
          <TouchableOpacity
            key={key}
            style={[styles.filterBtn, filter === key ? styles.filterActive : null]}
            onPress={() => setFilter(key)}
          >
            <Text style={[styles.filterText, filter === key ? styles.filterTextActive : null]}>{key.toUpperCase()}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.statsWrap}>
        {averages.map((item) => (
          <View key={item.role} style={styles.statCard}>
            <Text style={styles.statRole}>{String(item.role || 'unknown').toUpperCase()}</Text>
            <Text style={styles.statValue}>★ {item.avg_rating ?? 'N/A'}</Text>
            <Text style={styles.statCount}>{item.review_count || 0} reviews</Text>
          </View>
        ))}
      </View>

      <FlatList
        data={reviews}
        keyExtractor={(item) => String(item.id)}
        onRefresh={loadReviews}
        refreshing={loading}
        contentContainerStyle={{ paddingBottom: 60 }}
        ListEmptyComponent={<Text style={styles.empty}>No reviews found.</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.rating}>★ {item.rating}</Text>
            <Text style={styles.line}>Reviewer: {item.reviewer_name} ({item.reviewer_email})</Text>
            <Text style={styles.line}>Reviewed: {item.reviewed_name} ({item.reviewed_email})</Text>
            <Text style={styles.line}>Role: {(item.reviewed_role || item.reviewed_user_role || 'n/a').toUpperCase()}</Text>
            <Text style={styles.text}>{item.review_text || 'No text review provided.'}</Text>
            <Text style={styles.time}>{item.created_at ? new Date(item.created_at).toLocaleString() : 'N/A'}</Text>
            <TouchableOpacity
              style={styles.deleteBtn}
              onPress={() => Alert.alert('Delete review', 'Remove this review?', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: () => deleteReview(item.id) },
              ])}
            >
              <Text style={styles.deleteText}>Delete</Text>
            </TouchableOpacity>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#0F172A', paddingHorizontal: 20, paddingTop: 12 },
  header: { marginBottom: 14 },
  backBtn: { color: '#22C55E', fontWeight: '700', marginBottom: 8 },
  title: { color: '#fff', fontSize: 20, fontWeight: '800' },
  filterRow: { flexDirection: 'row', marginBottom: 12 },
  filterBtn: { backgroundColor: '#1F2937', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8, marginRight: 8 },
  filterActive: { backgroundColor: '#22C55E' },
  filterText: { color: '#CBD5E1', fontWeight: '700' },
  filterTextActive: { color: '#0F172A' },
  statsWrap: { flexDirection: 'row', marginBottom: 12 },
  statCard: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 10, marginRight: 8 },
  statRole: { color: '#6B7280', fontSize: 12, fontWeight: '700' },
  statValue: { color: '#0F172A', fontSize: 18, fontWeight: '800', marginTop: 4 },
  statCount: { color: '#6B7280', fontSize: 12 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10 },
  rating: { color: '#111827', fontSize: 16, fontWeight: '800' },
  line: { color: '#374151', fontSize: 12, marginTop: 3 },
  text: { color: '#111827', marginTop: 8 },
  time: { color: '#6B7280', marginTop: 8, fontSize: 11 },
  deleteBtn: { marginTop: 10, backgroundColor: '#FEE2E2', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  deleteText: { color: '#B91C1C', fontWeight: '700', fontSize: 12 },
  empty: { color: '#CBD5E1', textAlign: 'center', marginTop: 20 },
});

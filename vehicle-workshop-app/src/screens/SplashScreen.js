import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';

export default function SplashScreen() {
  const navigation = useNavigation();

  useEffect(() => {
    // Skip splash instantly on web, 2 seconds on mobile
    const delay = Platform.OS === 'web' ? 500 : 2000;
    
    const timer = setTimeout(() => {
      navigation.replace('Login');
    }, delay);

    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <View style={styles.container}>
      <View style={{ alignItems: 'center' }}>
        <Text style={styles.logo}>WRENTCHUP</Text>
        <Text style={styles.tagline}>
          Smart solutions for car problems
        </Text>
      </View>
      <Text style={styles.copyright}>Copyright@WRENTCHUP BY SSS</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    fontSize: 42,
    fontWeight: '800',
    color: '#22C55E',
    letterSpacing: 1,
  },
  tagline: {
    color: '#CBD5E1',
    marginTop: 8,
    fontSize: 15,
  },
  copyright: {
    color: '#94A3B8',
    marginTop: 18,
    fontSize: 12,
  },
});

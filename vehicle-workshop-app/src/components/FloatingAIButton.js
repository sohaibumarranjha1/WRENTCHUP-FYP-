import React from 'react';
import { TouchableOpacity, Animated, StyleSheet, View, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export default function FloatingAIButton({ onPress, style, badge, label, unreadCount }) {
  const pulse = React.useRef(new Animated.Value(0)).current;
  const scale = React.useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    const anim = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 1600, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 1600, useNativeDriver: true }),
    ]));
    anim.start();
    return () => anim.stop();
  }, [pulse]);

  const pulseScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] });

  const onPressIn = () => Animated.spring(scale, { toValue: 0.94, useNativeDriver: true }).start();
  const onPressOut = () => Animated.spring(scale, { toValue: 1, useNativeDriver: true }).start();

  return (
    <Animated.View style={[styles.wrapper, { transform: [{ scale: pulseScale }] }, style]}>
      <Animated.View style={{ transform: [{ scale }] }}>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={onPress}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          activeOpacity={0.9}
        >
          <LinearGradient colors={["#0B84FF", "#22C55E"]} start={[0, 0]} end={[1, 1]} style={styles.fab}>
            <Text style={styles.icon}>🤖</Text>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>

      {typeof unreadCount === 'number' && unreadCount > 0 ? (
        <View style={styles.badge}><Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : String(unreadCount)}</Text></View>
      ) : badge ? (
        <View style={styles.badge}><Text style={styles.badgeText}>{badge}</Text></View>
      ) : null}

      {label ? <View style={styles.labelWrap}><Text style={styles.labelText}>{label}</Text></View> : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: 'absolute', right: 18, bottom: 18, alignItems: 'center', zIndex: 30 },
  fab: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', elevation: 8, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
  icon: { fontSize: 26 },
  badge: { position: 'absolute', right: -6, top: -6, backgroundColor: '#EF4444', minWidth: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5, borderWidth: 2, borderColor: '#0F172A' },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  labelWrap: { marginTop: 8, backgroundColor: 'transparent' },
  labelText: { color: '#fff', fontSize: 12 },
});

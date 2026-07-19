import React, { useEffect, useRef, useState } from 'react';
import { Modal, View, Text, StyleSheet, Animated, KeyboardAvoidingView, Platform, TextInput, TouchableOpacity, FlatList, Keyboard } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export default function AIChatModal({ visible, onClose, onSend, title = 'AI Assistant', initialPrompt }) {
  const slide = useRef(new Animated.Value(0)).current;
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    if (visible) {
      Animated.timing(slide, { toValue: 1, duration: 320, useNativeDriver: true }).start();
      setMessages([]);
      if (initialPrompt) setMessages([{ id: 'p0', from: 'ai', text: initialPrompt }]);
    } else {
      Animated.timing(slide, { toValue: 0, duration: 220, useNativeDriver: true }).start();
    }
  }, [visible]);

  const handleSend = async () => {
    if (!input.trim()) return;
    const userMsg = { id: `u${Date.now()}`, from: 'user', text: input.trim() };
    setMessages((m) => [...m, userMsg]);
    setInput('');
    Keyboard.dismiss();
    try {
      const aiResp = onSend ? await onSend(userMsg.text) : `Echo: ${userMsg.text}`;
      const aiMsg = { id: `a${Date.now()}`, from: 'ai', text: aiResp || 'No response' };
      setMessages((m) => [...m, aiMsg]);
    } catch (err) {
      const errMsg = { id: `e${Date.now()}`, from: 'ai', text: 'Error contacting assistant' };
      setMessages((m) => [...m, errMsg]);
    }
  };

  const translateY = slide.interpolate({ inputRange: [0, 1], outputRange: [600, 0] });

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.avoid} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.overlay}>
          <Animated.View style={[styles.sheet, { transform: [{ translateY }] }]}>
            <LinearGradient colors={["#0F172A","#071233"]} style={styles.header} start={[0,0]} end={[1,0]}>
              <Text style={styles.title}>{title}</Text>
              <TouchableOpacity onPress={onClose}><Text style={styles.close}>Close</Text></TouchableOpacity>
            </LinearGradient>
            <FlatList data={messages} keyExtractor={(i) => i.id} style={styles.chatList} renderItem={({ item }) => (
              <View style={[styles.msgRow, item.from === 'ai' ? styles.aiRow : styles.userRow]}>
                <Text style={item.from === 'ai' ? styles.aiText : styles.userText}>{item.text}</Text>
              </View>
            )} />

            <View style={styles.composerRow}>
              <TextInput value={input} onChangeText={setInput} placeholder="Describe your issue…" placeholderTextColor="#9AA6B2" style={styles.input} />
              <TouchableOpacity onPress={handleSend} style={styles.sendBtn}><Text style={styles.sendText}>Send</Text></TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  avoid: { flex: 1 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: 'transparent', paddingTop: 0, borderTopLeftRadius: 16, borderTopRightRadius: 16, maxHeight: '85%', minHeight: 260, overflow: 'hidden' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  title: { color: '#fff', fontSize: 16, fontWeight: '800' },
  close: { color: '#9AA6B2' },
  chatList: { paddingHorizontal: 12, paddingBottom: 12, backgroundColor: '#071233' },
  msgRow: { marginVertical: 6, padding: 12, borderRadius: 12, maxWidth: '85%' },
  aiRow: { backgroundColor: '#0B1220', alignSelf: 'flex-start', borderColor: '#0B84FF', borderWidth: 0.5 },
  userRow: { backgroundColor: '#22C55E', alignSelf: 'flex-end' },
  aiText: { color: '#D1D5DB' },
  userText: { color: '#05202A', fontWeight: '700' },
  composerRow: { flexDirection: 'row', alignItems: 'center', padding: 12, backgroundColor: '#071233', borderTopWidth: 0.5, borderTopColor: '#0B1220' },
  input: { flex: 1, backgroundColor: '#fff', borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12, marginRight: 8 },
  sendBtn: { backgroundColor: '#0B84FF', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10 },
  sendText: { color: '#fff', fontWeight: '700' },
});

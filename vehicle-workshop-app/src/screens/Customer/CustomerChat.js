import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import ChatbotAPI from '../../services/ChatbotAPI';

export default function CustomerChat() {
  const apiRef = useRef(new ChatbotAPI());
  const listRef = useRef(null);
  const [messages, setMessages] = useState([
    { id: '1', from: 'bot', text: 'Assalamualaikum! Please tell me your vehicle issue.' }
  ]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [connected, setConnected] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const health = await apiRef.current.healthCheck();
        setConnected(Boolean(health.success));
      } catch (error) {
        setConnected(false);
      }
    })();
  }, []);

  const send = async () => {
    const message = text.trim();
    if (!message || loading || !connected) return;

    const userId = `user_${Date.now()}`;
    setMessages((previous) => [...previous, { id: userId, from: 'user', text: message }]);
    setText('');
    setLoading(true);

    try {
      const result = await apiRef.current.sendMessage(message, 'customer', userId);
      setMessages((previous) => [...previous, {
        id: `${userId}-reply`,
        from: 'bot',
        text: result.response,
        intent: result.intent,
        confidence: result.confidence,
      }]);
    } catch (error) {
      setMessages((previous) => [...previous, {
        id: `${userId}-error`,
        from: 'bot',
        text: 'Sorry, assistant is unavailable right now.',
      }]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (listRef.current) {
      setTimeout(() => listRef.current.scrollToEnd?.({ animated: true }), 50);
    }
  }, [messages]);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.page} keyboardVerticalOffset={80}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Vehicle Assistant</Text>
          <Text style={styles.subtitle}>{connected ? 'Live and ready' : 'Connecting...'}</Text>
        </View>
        {loading ? <ActivityIndicator color="#22C55E" /> : null}
      </View>

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.chatContainer}
        renderItem={({ item }) => (
          <View style={[styles.msgWrap, item.from === 'user' ? styles.msgWrapUser : styles.msgWrapBot]}>
            <View style={[styles.msg, item.from === 'user' ? styles.msgUser : styles.msgBot]}>
              <Text style={{ color: item.from === 'user' ? '#fff' : '#0F172A' }}>{item.text}</Text>
              {item.intent ? <Text style={styles.meta}>{item.intent} • {(Number(item.confidence || 0) * 100).toFixed(0)}%</Text> : null}
            </View>
          </View>
        )}
      />

      <View style={styles.inputRow}>
        <TextInput
          placeholder={connected ? 'Ask about your vehicle...' : 'Connecting assistant...'}
          placeholderTextColor="#94A3B8"
          value={text}
          onChangeText={setText}
          style={styles.input}
          editable={!loading && connected}
          multiline
        />
        <TouchableOpacity style={[styles.sendBtn, (!text.trim() || loading || !connected) && { opacity: 0.6 }]} onPress={send} disabled={!text.trim() || loading || !connected}>
          <Text style={{ color: '#fff', fontWeight: '700' }}>Send</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#0F172A' },
  header: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: '#fff', fontSize: 18, fontWeight: '800' },
  subtitle: { color: '#94A3B8', marginTop: 2, fontSize: 12 },
  chatContainer: { padding: 16, paddingBottom: 10 },
  msgWrap: { flexDirection: 'row', marginVertical: 6 },
  msgWrapUser: { justifyContent: 'flex-end' },
  msgWrapBot: { justifyContent: 'flex-start' },
  msg: { padding: 12, borderRadius: 14, maxWidth: '82%' },
  msgUser: { backgroundColor: '#22C55E' },
  msgBot: { backgroundColor: '#fff' },
  meta: { marginTop: 6, fontSize: 11, color: '#64748B' },
  inputRow: { flexDirection: 'row', padding: 12, backgroundColor: '#0F172A', alignItems: 'flex-end' },
  input: { backgroundColor: '#fff', flex: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, color: '#0F172A', minHeight: 44, maxHeight: 120 },
  sendBtn: { backgroundColor: '#22C55E', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12, marginLeft: 8, justifyContent: 'center' },
});

/**
 * Vehicle Workshop AI Chatbot - React Native Component
 * Complete ChatBot UI component for Expo
 */

import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StyleSheet,
  Alert
} from 'react-native';
import ChatbotAPI from './ChatbotAPI';

const ChatbotComponent = ({ apiBaseURL = 'http://localhost:5000' }) => {
  // Initialize API
  const apiRef = useRef(new ChatbotAPI(apiBaseURL));

  // State management
  const [messages, setMessages] = useState([
    {
      id: '0',
      type: 'bot',
      text: 'Assalam-o-Alaikum! 👋 Welcome to Vehicle Workshop AI Chatbot. How can I help you today?',
      timestamp: new Date()
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [userType, setUserType] = useState('customer');
  const [connected, setConnected] = useState(false);
  const flatListRef = useRef(null);

  // Check API connection on mount
  useEffect(() => {
    checkConnection();
  }, []);

  const checkConnection = async () => {
    const health = await apiRef.current.healthCheck();
    setConnected(health.success);
    if (!health.success) {
      Alert.alert(
        'Connection Error',
        'Unable to connect to chatbot server. Please ensure the backend is running.',
        [{ text: 'OK' }]
      );
    }
  };

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    if (flatListRef.current && messages.length > 0) {
      flatListRef.current.scrollToEnd({ animated: true });
    }
  }, [messages]);

  // Handle sending message
  const handleSendMessage = useCallback(async () => {
    if (!inputText.trim()) {
      return;
    }

    if (!connected) {
      Alert.alert('Not Connected', 'Cannot send message. Server is not reachable.');
      return;
    }

    // Add user message to chat
    const userMessage = {
      id: Date.now().toString(),
      type: 'user',
      text: inputText,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setLoading(true);

    try {
      // Send to API
      const response = await apiRef.current.sendMessage(
        inputText,
        userType,
        `user_${Date.now()}`
      );

      if (response.success) {
        // Add bot response
        const botMessage = {
          id: (Date.now() + 1).toString(),
          type: 'bot',
          text: response.response,
          intent: response.intent,
          confidence: response.confidence,
          entities: response.entities,
          timestamp: new Date()
        };

        setMessages(prev => [...prev, botMessage]);
      } else {
        // Error response
        const errorMessage = {
          id: (Date.now() + 1).toString(),
          type: 'bot',
          text: `Error: ${response.error}. Please try again.`,
          error: true,
          timestamp: new Date()
        };

        setMessages(prev => [...prev, errorMessage]);
      }
    } catch (error) {
      console.error('Message send error:', error);

      const errorMessage = {
        id: (Date.now() + 1).toString(),
        type: 'bot',
        text: 'Sorry, an error occurred while processing your message.',
        error: true,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  }, [inputText, userType, connected]);

  // Render message bubble
  const renderMessage = ({ item }) => {
    const isUserMessage = item.type === 'user';
    const isError = item.error;

    return (
      <View style={[
        styles.messageBubble,
        isUserMessage ? styles.userBubble : styles.botBubble,
        isError && styles.errorBubble
      ]}>
        <Text style={[
          styles.messageText,
          isUserMessage && styles.userMessageText
        ]}>
          {item.text}
        </Text>

        {item.intent && (
          <View style={styles.intentTag}>
            <Text style={styles.intentText}>
              🎯 {item.intent.replace('_', ' ').toUpperCase()}
            </Text>
            {item.confidence && (
              <Text style={styles.confidenceText}>
                Confidence: {(item.confidence * 100).toFixed(1)}%
              </Text>
            )}
          </View>
        )}

        {item.entities && item.entities.length > 0 && (
          <View style={styles.entitiesTag}>
            <Text style={styles.entitiesLabel}>🏷️  Entities:</Text>
            <Text style={styles.entitiesText}>
              {item.entities.join(', ')}
            </Text>
          </View>
        )}

        <Text style={styles.timestamp}>
          {item.timestamp?.toLocaleTimeString()}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>🚗 Vehicle Workshop AI</Text>
          <View style={[
            styles.statusIndicator,
            connected ? styles.connectedStatus : styles.disconnectedStatus
          ]} />
        </View>
        <Text style={styles.headerSubtitle}>
          Type: {userType.charAt(0).toUpperCase() + userType.slice(1)}
        </Text>
      </View>

      {/* Chat messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() => {
          flatListRef.current?.scrollToEnd({ animated: true });
        }}
      />

      {/* Loading indicator */}
      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color="#007AFF" />
          <Text style={styles.loadingText}>Processing...</Text>
        </View>
      )}

      {/* Input area */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.inputContainer}
      >
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="Ask about your vehicle..."
            placeholderTextColor="#999"
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={500}
            editable={!loading}
          />
          <TouchableOpacity
            style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
            onPress={handleSendMessage}
            disabled={!inputText.trim() || loading || !connected}
          >
            <Text style={styles.sendButtonText}>➤</Text>
          </TouchableOpacity>
        </View>

        {/* User type selector */}
        <ScrollView
          horizontal
          style={styles.userTypeContainer}
          showsHorizontalScrollIndicator={false}
        >
          {['customer', 'mechanic', 'admin'].map(type => (
            <TouchableOpacity
              key={type}
              style={[
                styles.userTypeButton,
                userType === type && styles.userTypeButtonActive
              ]}
              onPress={() => setUserType(type)}
            >
              <Text style={[
                styles.userTypeButtonText,
                userType === type && styles.userTypeButtonTextActive
              ]}>
                {type === 'customer' ? '👤' : type === 'mechanic' ? '🔧' : '👨‍💼'} {type}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Additional buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => {
              apiRef.current.clearMessageHistory();
              setMessages([{
                id: '0',
                type: 'bot',
                text: 'Chat cleared. How can I help you?',
                timestamp: new Date()
              }]);
            }}
          >
            <Text style={styles.actionButtonText}>🗑️ Clear</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={checkConnection}
          >
            <Text style={styles.actionButtonText}>
              {connected ? '✅ Connected' : '❌ Reconnect'}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5'
  },
  header: {
    backgroundColor: '#1a1a1a',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333'
  },
  headerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginRight: 8
  },
  statusIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5
  },
  connectedStatus: {
    backgroundColor: '#4CAF50'
  },
  disconnectedStatus: {
    backgroundColor: '#f44336'
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#999'
  },
  messagesList: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexGrow: 1
  },
  messageBubble: {
    marginVertical: 6,
    maxWidth: '85%',
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#fff'
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#007AFF'
  },
  botBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#e0e0e0'
  },
  errorBubble: {
    backgroundColor: '#ffebee',
    borderColor: '#f44336',
    borderWidth: 1
  },
  messageText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20
  },
  userMessageText: {
    color: '#fff'
  },
  intentTag: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#ddd'
  },
  intentText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#1976d2',
    marginBottom: 4
  },
  confidenceText: {
    fontSize: 11,
    color: '#666'
  },
  entitiesTag: {
    marginTop: 6,
    backgroundColor: '#f0f0f0',
    padding: 6,
    borderRadius: 6
  },
  entitiesLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#666',
    marginBottom: 2
  },
  entitiesText: {
    fontSize: 11,
    color: '#333'
  },
  timestamp: {
    fontSize: 10,
    color: '#999',
    marginTop: 4
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#f9f9f9'
  },
  loadingText: {
    marginLeft: 8,
    color: '#666',
    fontSize: 12
  },
  inputContainer: {
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#ddd',
    paddingHorizontal: 8,
    paddingVertical: 8
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end'
  },
  input: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxHeight: 100,
    fontSize: 14,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#ddd'
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 2
  },
  sendButtonDisabled: {
    backgroundColor: '#ccc'
  },
  sendButtonText: {
    fontSize: 18,
    color: '#fff',
    fontWeight: 'bold'
  },
  userTypeContainer: {
    marginTop: 8,
    marginBottom: 8
  },
  userTypeButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 6,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
    borderWidth: 1,
    borderColor: '#ddd'
  },
  userTypeButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF'
  },
  userTypeButtonText: {
    fontSize: 12,
    color: '#666'
  },
  userTypeButtonTextActive: {
    color: '#fff',
    fontWeight: 'bold'
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  actionButton: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 6,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center'
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333'
  }
});

export default ChatbotComponent;

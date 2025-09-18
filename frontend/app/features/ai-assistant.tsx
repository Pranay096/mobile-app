import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
  followUpQuestions?: string[];
  contextUsed?: any[];
}

const SUGGESTED_QUESTIONS = [
  "What are the best fishing spots near my location?",
  "How do weather conditions affect fishing today?",
  "What are current fish prices in Mumbai?",
  "What fishing regulations should I know?",
  "How can I improve my catch quality?",
  "What safety measures should I take at sea?"
];

export default function AIAssistantScreen() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const router = useRouter();

  useEffect(() => {
    // Add welcome message
    const welcomeMessage: Message = {
      id: 'welcome',
      text: "Hello! I'm your BlueNet AI Assistant. I can help you with fishing forecasts, market prices, regulations, and safety advice. What would you like to know?",
      isUser: false,
      timestamp: new Date(),
      followUpQuestions: SUGGESTED_QUESTIONS.slice(0, 3),
    };
    setMessages([welcomeMessage]);
  }, []);

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return;

    // Add user message
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      text: text.trim(),
      isUser: true,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setLoading(true);
    setIsTyping(true);

    try {
      const token = await AsyncStorage.getItem('access_token');
      if (!token) {
        router.replace('/auth/login');
        return;
      }

      // Scroll to bottom
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);

      const response = await axios.post(
        `${API_BASE_URL}/api/assistant`,
        {
          query: text.trim(),
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const aiResponse: Message = {
        id: `ai-${Date.now()}`,
        text: response.data.answer,
        isUser: false,
        timestamp: new Date(),
        followUpQuestions: response.data.follow_up_questions || [],
        contextUsed: response.data.context_used || [],
      };

      setMessages(prev => [...prev, aiResponse]);
    } catch (error: any) {
      console.error('AI Assistant error:', error);
      const errorMessage: Message = {
        id: `error-${Date.now()}`,
        text: "I'm sorry, I'm having trouble processing your request right now. Please try again in a moment.",
        isUser: false,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
      setIsTyping(false);
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  };

  const handleSuggestedQuestion = (question: string) => {
    sendMessage(question);
  };

  const formatTime = (timestamp: Date) => {
    return timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient colors={['#001D3D', '#003566', '#0077B6']} style={styles.gradient}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>AI Assistant</Text>
            <Text style={styles.headerSubtitle}>BlueNet Fishing Expert</Text>
          </View>
          <View style={styles.headerRight}>
            <Ionicons name="bulb" size={24} color="#FFCC00" />
          </View>
        </View>

        <KeyboardAvoidingView 
          style={styles.chatContainer}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          {/* Messages */}
          <ScrollView
            ref={scrollViewRef}
            style={styles.messagesContainer}
            contentContainerStyle={styles.messagesContent}
            showsVerticalScrollIndicator={false}
          >
            {messages.map((message) => (
              <View key={message.id}>
                <View style={[
                  styles.messageBubble,
                  message.isUser ? styles.userBubble : styles.aiBubble
                ]}>
                  {!message.isUser && (
                    <View style={styles.aiHeader}>
                      <Ionicons name="bulb" size={16} color="#FFCC00" />
                      <Text style={styles.aiLabel}>BlueNet AI</Text>
                    </View>
                  )}
                  <Text style={[
                    styles.messageText,
                    message.isUser ? styles.userText : styles.aiText
                  ]}>
                    {message.text}
                  </Text>
                  <Text style={[
                    styles.messageTime,
                    message.isUser ? styles.userTime : styles.aiTime
                  ]}>
                    {formatTime(message.timestamp)}
                  </Text>
                </View>

                {/* Follow-up Questions */}
                {!message.isUser && message.followUpQuestions && message.followUpQuestions.length > 0 && (
                  <View style={styles.followUpContainer}>
                    <Text style={styles.followUpTitle}>Suggested questions:</Text>
                    <View style={styles.followUpButtons}>
                      {message.followUpQuestions.map((question, index) => (
                        <TouchableOpacity
                          key={index}
                          style={styles.followUpButton}
                          onPress={() => handleSuggestedQuestion(question)}
                          disabled={loading}
                        >
                          <Text style={styles.followUpButtonText}>{question}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                )}

                {/* Context Indicator */}
                {!message.isUser && message.contextUsed && message.contextUsed.length > 0 && (
                  <View style={styles.contextContainer}>
                    <Ionicons name="library" size={12} color="#90E0EF" />
                    <Text style={styles.contextText}>
                      Used {message.contextUsed.length} knowledge source(s)
                    </Text>
                  </View>
                )}
              </View>
            ))}

            {/* Typing Indicator */}
            {isTyping && (
              <View style={[styles.messageBubble, styles.aiBubble, styles.typingBubble]}>
                <View style={styles.aiHeader}>
                  <Ionicons name="bulb" size={16} color="#FFCC00" />
                  <Text style={styles.aiLabel}>BlueNet AI</Text>
                </View>
                <View style={styles.typingIndicator}>
                  <View style={styles.typingDot} />
                  <View style={styles.typingDot} />
                  <View style={styles.typingDot} />
                </View>
              </View>
            )}
          </ScrollView>

          {/* Input Area */}
          <View style={styles.inputContainer}>
            <View style={styles.inputWrapper}>
              <TextInput
                style={styles.textInput}
                placeholder="Ask me anything about fishing..."
                placeholderTextColor="#90E0EF"
                value={inputText}
                onChangeText={setInputText}
                multiline
                maxLength={500}
                editable={!loading}
              />
              <TouchableOpacity
                style={[
                  styles.sendButton,
                  (!inputText.trim() || loading) && styles.sendButtonDisabled
                ]}
                onPress={() => sendMessage(inputText)}
                disabled={!inputText.trim() || loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons name="send" size={20} color="#FFFFFF" />
                )}
              </TouchableOpacity>
            </View>

            {/* Quick Questions */}
            {messages.length === 1 && !loading && (
              <View style={styles.quickQuestionsContainer}>
                <Text style={styles.quickQuestionsTitle}>Quick questions:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.quickQuestionsRow}>
                    {SUGGESTED_QUESTIONS.slice(0, 4).map((question, index) => (
                      <TouchableOpacity
                        key={index}
                        style={styles.quickQuestionChip}
                        onPress={() => handleSuggestedQuestion(question)}
                      >
                        <Text style={styles.quickQuestionText}>{question}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </View>
            )}
          </View>
        </KeyboardAvoidingView>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  backButton: {
    padding: 8,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#90E0EF',
    marginTop: 2,
  },
  headerRight: {
    padding: 8,
  },
  chatContainer: {
    flex: 1,
  },
  messagesContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  messagesContent: {
    paddingVertical: 20,
  },
  messageBubble: {
    marginVertical: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    maxWidth: '85%',
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#00B4D8',
  },
  aiBubble: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  typingBubble: {
    paddingVertical: 16,
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  aiLabel: {
    color: '#FFCC00',
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  userText: {
    color: '#FFFFFF',
  },
  aiText: {
    color: '#FFFFFF',
  },
  messageTime: {
    fontSize: 10,
    marginTop: 8,
    opacity: 0.7,
  },
  userTime: {
    color: '#FFFFFF',
    textAlign: 'right',
  },
  aiTime: {
    color: '#90E0EF',
  },
  followUpContainer: {
    marginLeft: 20,
    marginTop: 8,
    marginBottom: 16,
  },
  followUpTitle: {
    color: '#90E0EF',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  followUpButtons: {
    gap: 6,
  },
  followUpButton: {
    backgroundColor: 'rgba(0,180,216,0.2)',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,180,216,0.4)',
    alignSelf: 'flex-start',
  },
  followUpButtonText: {
    color: '#00B4D8',
    fontSize: 13,
    fontWeight: '600',
  },
  contextContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 20,
    marginTop: 4,
    marginBottom: 8,
  },
  contextText: {
    color: '#90E0EF',
    fontSize: 10,
    marginLeft: 4,
    fontStyle: 'italic',
  },
  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  typingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#90E0EF',
    opacity: 0.6,
  },
  inputContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  textInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 16,
    maxHeight: 100,
    minHeight: 40,
    textAlignVertical: 'center',
  },
  sendButton: {
    backgroundColor: '#00B4D8',
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  sendButtonDisabled: {
    backgroundColor: '#90E0EF',
    opacity: 0.5,
  },
  quickQuestionsContainer: {
    marginTop: 16,
  },
  quickQuestionsTitle: {
    color: '#90E0EF',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
  },
  quickQuestionsRow: {
    flexDirection: 'row',
    gap: 12,
    paddingRight: 20,
  },
  quickQuestionChip: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(0,180,216,0.3)',
    minWidth: 200,
  },
  quickQuestionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
});
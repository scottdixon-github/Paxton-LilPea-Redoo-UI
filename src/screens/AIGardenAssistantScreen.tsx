import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { aiGardenAssistant, ChatMessage, ChatAction } from '../services/aiGardenAssistantService';
import { theme } from '../theme';

interface AIGardenAssistantScreenProps {
  onBack: () => void;
}

export function AIGardenAssistantScreen({ onBack }: AIGardenAssistantScreenProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    initializeAssistant();
  }, []);

  const initializeAssistant = async () => {
    try {
      await aiGardenAssistant.initializeContext();
      const welcomeMessage = await aiGardenAssistant.processMessage('hello');
      setMessages([welcomeMessage]);
    } catch (error) {
      console.error('Failed to initialize assistant:', error);
    }
  };

  const sendMessage = async (messageText: string) => {
    if (!messageText.trim() || isLoading) return;

    const userMessage = messageText.trim();
    setInputText('');
    setIsLoading(true);
    setIsTyping(true);

    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      const userChatMessage: ChatMessage = {
        id: `user_${Date.now()}`,
        text: userMessage,
        sender: 'user',
        timestamp: new Date().toISOString(),
        type: 'text',
      };

      setMessages(prev => [...prev, userChatMessage]);

      // Scroll to bottom after user message
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 50);

      const response = await aiGardenAssistant.processMessage(userMessage);

      // Simulate typing delay for better UX
      setTimeout(() => {
        setMessages(prev => [...prev, response]);
        setIsTyping(false);
        setIsLoading(false);

        setTimeout(() => {
          scrollViewRef.current?.scrollToEnd({ animated: true });
        }, 100);
      }, 800 + Math.random() * 800);

    } catch (error) {
      console.error('Failed to get AI response:', error);
      setIsLoading(false);
      setIsTyping(false);

      const errorMessage: ChatMessage = {
        id: `error_${Date.now()}`,
        text: 'Sorry, I had trouble processing that. Could you try rephrasing your question?',
        sender: 'assistant',
        timestamp: new Date().toISOString(),
        type: 'warning',
      };
      setMessages(prev => [...prev, errorMessage]);
    }
  };

  const handleSendPress = () => {
    sendMessage(inputText);
  };

  const handleActionPress = async (action: ChatAction) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setInputText(action.label);
    inputRef.current?.focus();
  };

  const formatTime = (timestamp: string): string => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getMessageStyle = (type: string): any => {
    switch (type) {
      case 'suggestion':
        return styles.suggestionMessage;
      case 'tip':
        return styles.tipMessage;
      case 'warning':
        return styles.warningMessage;
      default:
        return styles.defaultMessage;
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={onBack}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
        <Text style={styles.title}>🌱 Li'l PeaPod</Text>
        <Text style={styles.subtitle}>Ask me anything about gardening!</Text>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.messagesContainer}
          contentContainerStyle={styles.messagesContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          {messages.length === 0 && !isLoading && (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🌻</Text>
              <Text style={styles.emptyTitle}>Hi, I'm Li'l PeaPod!</Text>
              <Text style={styles.emptyText}>
                Type your gardening question below and I'll help you out!
              </Text>
            </View>
          )}

          {messages.map((message) => (
            <View key={message.id} style={styles.messageContainer}>
              <View style={[
                styles.messageBubble,
                message.sender === 'user' ? styles.userMessage : styles.assistantMessage,
                message.sender === 'assistant' && getMessageStyle(message.type)
              ]}>
                {message.sender === 'assistant' && (
                  <Text style={styles.assistantIcon}>🤖</Text>
                )}
                <Text style={[
                  styles.messageText,
                  message.sender === 'user' ? styles.userText : styles.assistantText
                ]}>
                  {message.text}
                </Text>
                <Text style={[
                  styles.messageTime,
                  message.sender === 'user' && styles.userTimeText
                ]}>
                  {formatTime(message.timestamp)}
                </Text>
              </View>

              {message.actions && message.actions.length > 0 && (
                <View style={styles.actionsContainer}>
                  {message.actions.map((action, index) => (
                    <Pressable
                      key={index}
                      style={styles.actionButton}
                      onPress={() => handleActionPress(action)}
                    >
                      <Text style={styles.actionButtonText}>{action.label}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          ))}

          {isTyping && (
            <View style={styles.messageContainer}>
              <View style={[styles.messageBubble, styles.assistantMessage, styles.typingBubble]}>
                <Text style={styles.assistantIcon}>🤖</Text>
                <View style={styles.typingIndicator}>
                  <Text style={styles.typingDot}>•</Text>
                  <Text style={[styles.typingDot, { opacity: 0.6 }]}>•</Text>
                  <Text style={[styles.typingDot, { opacity: 0.3 }]}>•</Text>
                </View>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Input Area */}
        <View style={styles.inputContainer}>
          <View style={styles.inputRow}>
            <TextInput
              ref={inputRef}
              style={styles.textInput}
              placeholder="Ask Li'l PeaPod a question..."
              placeholderTextColor="rgba(0,0,0,0.4)"
              value={inputText}
              onChangeText={setInputText}
              onSubmitEditing={handleSendPress}
              returnKeyType="send"
              blurOnSubmit={false}
              autoFocus={true}
              multiline
              maxLength={500}
              editable={!isLoading}
            />
            <Pressable
              style={[
                styles.sendButton,
                (!inputText.trim() || isLoading) && styles.sendButtonDisabled
              ]}
              onPress={handleSendPress}
              disabled={!inputText.trim() || isLoading}
            >
              <Text style={styles.sendButtonText}>
                {isLoading ? '⏳' : '➤'}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.InterfaceBG,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0,0,0,0.08)',
  },
  backButton: {
    marginBottom: 8,
  },
  backText: {
    fontSize: 17,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
  },
  title: {
    fontSize: 28,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.4,
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
  },

  // ── Messages ───────────────────────────────────────────────────────────────
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 30,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 22,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
    textAlign: 'center',
    lineHeight: 22,
  },
  messageContainer: {
    marginBottom: 16,
  },
  messageBubble: {
    maxWidth: '85%',
    padding: 14,
    borderRadius: 18,
    position: 'relative',
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: theme.colors.Accent,
    borderBottomRightRadius: 4,
  },
  assistantMessage: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  defaultMessage: {},
  suggestionMessage: {
    backgroundColor: '#E8F5E9',
    borderWidth: 1,
    borderColor: '#81C784',
  },
  tipMessage: {
    backgroundColor: '#E3F2FD',
    borderWidth: 1,
    borderColor: '#64B5F6',
  },
  warningMessage: {
    backgroundColor: '#FFF3E0',
    borderWidth: 1,
    borderColor: '#FFB74D',
  },
  assistantIcon: {
    fontSize: 18,
    marginBottom: 6,
  },
  messageText: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    lineHeight: 22,
  },
  userText: {
    color: '#FFFFFF',
  },
  assistantText: {
    color: theme.colors.TextPrimary,
  },
  messageTime: {
    fontSize: 11,
    fontFamily: theme.fonts.telemetry.family,
    opacity: 0.5,
    marginTop: 6,
  },
  userTimeText: {
    color: 'rgba(255,255,255,0.7)',
  },
  actionsContainer: {
    marginTop: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  actionButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1.5,
    borderColor: theme.colors.Accent,
  },
  actionButtonText: {
    fontSize: 13,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.Accent,
  },
  typingBubble: {
    backgroundColor: '#FFFFFF',
  },
  typingIndicator: {
    flexDirection: 'row',
    gap: 4,
    alignItems: 'center',
  },
  typingDot: {
    fontSize: 22,
    color: theme.colors.TextPrimary,
    opacity: 0.4,
  },

  // ── Input ──────────────────────────────────────────────────────────────────
  keyboardView: {
    flex: 1,
  },
  inputContainer: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 90 : 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(0,0,0,0.08)',
    backgroundColor: theme.colors.InterfaceBG,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
    borderWidth: 1.5,
    borderColor: 'rgba(0,0,0,0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    maxHeight: 100,
    minHeight: 36,
    paddingVertical: 8,
  },
  sendButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: theme.colors.Accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.35,
  },
  sendButtonText: {
    fontSize: 18,
    color: '#FFFFFF',
  },
});

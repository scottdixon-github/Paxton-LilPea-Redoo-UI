import * as Haptics from 'expo-haptics';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FEATURES } from '../config/apiKeys';
import { PhotoAnalysisResult, getHealthEmoji, getHealthLabel } from '../services/photoAnalysis';
import { buildConversationHistory, getAIResponse } from '../services/aiService';
import { theme } from '../theme';

type Message = {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
};


export function AIChatScreen({ onBack, photoAnalysis }: { onBack: () => void; photoAnalysis?: { analysis: PhotoAnalysisResult; imageUri: string } | null }) {
  const [messages, setMessages] = useState<Message[]>(() => {
    if (photoAnalysis) {
      const { analysis } = photoAnalysis;
      return [
        {
          id: '1',
          text: `I analyzed your garden photo! Here's what I found:\n\n${getHealthEmoji(analysis.health)} **${getHealthLabel(analysis.health)}** (${analysis.confidence}% confidence)\n\n**Plants identified:** ${analysis.plants.join(', ') || 'None specifically identified'}\n\n**Description:** ${analysis.description}\n\n${analysis.issues.length > 0 ? `**Issues detected:**\n${analysis.issues.map(i => `• ${i}`).join('\n')}\n\n` : ''}${analysis.recommendations.length > 0 ? `**Recommendations:**\n${analysis.recommendations.map(r => `• ${r}`).join('\n')}\n\n` : ''}Feel free to ask me any follow-up questions about your garden!`,
          isUser: false,
          timestamp: new Date(),
        },
      ];
    }
    return [
      {
        id: '1',
        text: "Hello! I'm your AI gardening assistant powered by live plant data. Ask me anything about specific plants, gardening techniques, or wellness tips! 🌱",
        isUser: false,
        timestamp: new Date(),
      },
    ];
  });
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const [inputHeight, setInputHeight] = useState(44);

  const handleInputSizeChange = useCallback((event: { nativeEvent: { contentSize: { height: number } } }) => {
    const nextHeight = Math.max(44, Math.min(140, event.nativeEvent.contentSize.height));
    setInputHeight(nextHeight);
  }, []);

  const handleSend = useCallback(async () => {
    if (!inputText.trim() || isLoading) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Keyboard.dismiss();

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputText.trim(),
      isUser: true,
      timestamp: new Date(),
    };

    const currentInput = inputText.trim();
    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    try {
      // Build conversation history for context
      const history = buildConversationHistory(messages);
      
      // Get AI response from live API
      const responseText = await getAIResponse(currentInput, history);
      
      const aiResponse: Message = {
        id: (Date.now() + 1).toString(),
        text: responseText,
        isUser: false,
        timestamp: new Date(),
      };
      
      setMessages((prev) => [...prev, aiResponse]);
      
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (error) {
      console.error('Failed to get AI response:', error);
      
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: "I'm having trouble connecting right now. Please try again in a moment.",
        isUser: false,
        timestamp: new Date(),
      };
      
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  }, [inputText, isLoading, messages]);

  const renderMessage = useCallback(({ item }: { item: Message }) => {
    return (
      <View
        style={[
          styles.messageContainer,
          item.isUser ? styles.userMessageContainer : styles.aiMessageContainer,
        ]}
      >
        <View
          style={[
            styles.messageBubble,
            item.isUser ? styles.userBubble : styles.aiBubble,
          ]}
        >
          <Text
            style={[
              styles.messageText,
              item.isUser ? styles.userMessageText : styles.aiMessageText,
            ]}
          >
            {item.text}
          </Text>
        </View>
      </View>
    );
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.flexFill}>
        <View style={styles.header}>
          <Pressable onPress={onBack} style={styles.backButton}>
            <Text style={styles.backText}>‹ Back</Text>
          </Pressable>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>AI Garden Assistant</Text>
            <Text style={styles.headerSubtitle}>
              Live: {FEATURES.USE_LIVE_PLANT_DATA || FEATURES.USE_OPENAI ? 'On' : 'Off'}
            </Text>
          </View>
          <View style={styles.headerSpacer} />
        </View>

        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messagesList}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          ListFooterComponent={
            isLoading ? (
              <View style={styles.loadingContainer}>
                <View style={styles.loadingBubble}>
                  <ActivityIndicator size="small" color={theme.colors.Accent} />
                  <Text style={styles.loadingText}>Thinking...</Text>
                </View>
              </View>
            ) : null
          }
        />

        <View style={styles.inputWrapper}>
          <View style={styles.inputContainer}>
            <TextInput
              style={[styles.input, { height: inputHeight }]}
              value={inputText}
              onChangeText={setInputText}
              placeholder="Ask about gardening, health, or mindfulness..."
              placeholderTextColor="rgba(0,0,0,0.4)"
              multiline
              maxLength={500}
              returnKeyType="send"
              onSubmitEditing={handleSend}
              onContentSizeChange={handleInputSizeChange}
              textAlignVertical="top"
            />
            <Pressable
              onPress={handleSend}
              style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
              disabled={!inputText.trim()}
            >
              <Text style={styles.sendButtonText}>Send</Text>
            </Pressable>
          </View>
        </View>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.InterfaceBG,
  },
  flexFill: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  backButton: {
    paddingVertical: 8,
  },
  backText: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.Accent,
  },
  headerTitle: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.3,
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerSubtitle: {
    fontSize: 11,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
    marginTop: 2,
  },
  headerSpacer: {
    width: 50,
  },
  messagesList: {
    padding: 20,
    paddingBottom: 100,
  },
  inputWrapper: {
    paddingBottom: 20,
    marginBottom: 50,
  },
  messageContainer: {
    marginBottom: 12,
  },
  userMessageContainer: {
    alignItems: 'flex-end',
  },
  aiMessageContainer: {
    alignItems: 'flex-start',
  },
  messageBubble: {
    maxWidth: '80%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 18,
  },
  userBubble: {
    backgroundColor: theme.colors.Accent,
  },
  aiBubble: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 20,
  },
  userMessageText: {
    color: '#FFFFFF',
    fontFamily: theme.fonts.telemetry.family,
  },
  aiMessageText: {
    color: theme.colors.TextPrimary,
    fontFamily: theme.fonts.telemetry.family,
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(0,0,0,0.1)',
    alignItems: 'flex-end',
  },
  input: {
    flex: 1,
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    marginRight: 8,
  },
  sendButton: {
    backgroundColor: theme.colors.Accent,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  sendButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: theme.fonts.headings.family,
    letterSpacing: -0.2,
  },
  loadingContainer: {
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  loadingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    gap: 8,
  },
  loadingText: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
});

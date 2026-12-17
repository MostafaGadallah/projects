import React, { useState, useRef } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppScreen, AppCard, AppButton, AppInput, ThemedText, LoadingView } from '@/components';
import { useTheme } from '@/hooks/use-theme';
import { aiApi } from '@/services/api';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

const QUICK_PROMPTS = [
  'Explain a concept',
  'Create practice questions',
  'Help me study for an exam',
  'Create a study plan',
];

export function AiAssistantScreen() {
  const { colors } = useTheme();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg_welcome',
      sender: 'assistant',
      text: "Hello! I am your AI Study Assistant. Ask me anything about your courses, concepts, practice questions, or exam preparation!",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const flatListRef = useRef<FlatList>(null);

  const handleSend = async (textToSend?: string) => {
    const prompt = textToSend || inputText;
    if (!prompt.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: `usr_${Date.now()}`,
      sender: 'user',
      text: prompt.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const res = await aiApi.chat(prompt.trim());
      if (res.success && res.data?.message) {
        const assistantMsg: ChatMessage = {
          id: `ai_${Date.now()}`,
          sender: 'assistant',
          text: res.data.message,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } else {
        throw new Error(res.message || 'Unable to fetch response from AI Assistant');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Network error while contacting AI Assistant');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickPrompt = (prompt: string) => {
    setInputText(prompt);
  };

  return (
    <AppScreen scrollable={false}>
      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <View style={styles.headerTitleRow}>
            <Ionicons name="sparkles" size={24} color={colors.primary} />
            <ThemedText type="title" style={styles.titleText}>
              AI Study Assistant
            </ThemedText>
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            Powered by academic context & AI model
          </ThemedText>
        </View>

        {/* Quick Action Chips */}
        <View style={styles.chipsContainer}>
          <FlatList
            horizontal
            data={QUICK_PROMPTS}
            keyExtractor={(item) => item}
            showsHorizontalScrollIndicator={false}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[styles.chip, { backgroundColor: colors.surfaceSelected, borderColor: colors.border }]}
                onPress={() => handleQuickPrompt(item)}
              >
                <Ionicons name="bulb-outline" size={14} color={colors.primary} />
                <ThemedText type="smallBold" style={{ color: colors.primary }}>
                  {item}
                </ThemedText>
              </TouchableOpacity>
            )}
          />
        </View>

        {/* Chat Message List */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          renderItem={({ item }) => {
            const isUser = item.sender === 'user';
            return (
              <View
                style={[
                  styles.messageBubble,
                  isUser
                    ? [styles.userBubble, { backgroundColor: colors.primary }]
                    : [styles.assistantBubble, { backgroundColor: colors.surface, borderColor: colors.border }],
                ]}
              >
                <ThemedText
                  type="default"
                  style={{ color: isUser ? '#FFFFFF' : colors.text }}
                >
                  {item.text}
                </ThemedText>
                <ThemedText
                  type="small"
                  style={[
                    styles.timestamp,
                    { color: isUser ? 'rgba(255,255,255,0.7)' : colors.textSecondary },
                  ]}
                >
                  {item.timestamp}
                </ThemedText>
              </View>
            );
          }}
          contentContainerStyle={styles.messagesList}
        />

        {/* Loading Indicator */}
        {isLoading && (
          <View style={styles.loadingRow}>
            <LoadingView message="AI is thinking..." />
          </View>
        )}

        {/* Error message / Retry */}
        {errorMsg && (
          <View style={styles.errorContainer}>
            <ThemedText style={{ color: colors.error, fontSize: 13, flex: 1 }}>
              {errorMsg}
            </ThemedText>
            <TouchableOpacity onPress={() => handleSend(messages[messages.length - 1]?.text)}>
              <ThemedText type="link">Retry</ThemedText>
            </TouchableOpacity>
          </View>
        )}

        {/* Input Bar */}
        <View style={styles.inputBar}>
          <AppInput
            placeholder="Ask your study question..."
            value={inputText}
            onChangeText={setInputText}
            disabled={isLoading}
            containerStyle={styles.inputField}
            rightIcon={
              <TouchableOpacity onPress={() => handleSend()} disabled={isLoading || !inputText.trim()}>
                <Ionicons
                  name="send"
                  size={20}
                  color={inputText.trim() && !isLoading ? colors.primary : colors.textSecondary}
                />
              </TouchableOpacity>
            }
          />
        </View>
      </KeyboardAvoidingView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  header: {
    marginBottom: 12,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  titleText: {
    fontSize: 22,
  },
  chipsContainer: {
    marginBottom: 12,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    marginRight: 8,
  },
  messagesList: {
    paddingBottom: 16,
    gap: 12,
  },
  messageBubble: {
    padding: 14,
    borderRadius: 16,
    maxWidth: '85%',
  },
  userBubble: {
    alignSelf: 'flex-end',
    borderBottomRightRadius: 2,
  },
  assistantBubble: {
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 2,
    borderWidth: 1,
  },
  timestamp: {
    marginTop: 6,
    fontSize: 10,
    alignSelf: 'flex-end',
  },
  loadingRow: {
    paddingVertical: 8,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    marginBottom: 8,
  },
  inputBar: {
    paddingTop: 8,
  },
  inputField: {
    marginBottom: 0,
  },
});

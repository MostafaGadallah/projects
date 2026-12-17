import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { messageService } from '../../services/message.service';
import {
  getSocket,
  joinSocketRoom,
  leaveSocketRoom,
  sendSocketMessage,
  sendSocketTyping,
  sendSocketStopTyping,
  markSocketMessageRead,
} from '../../services/socket';
import { Message } from '../../types';
import { ScreenContainer } from '../../components/ui/ScreenContainer';
import { LoadingIndicator } from '../../components/ui/LoadingIndicator';
import { Avatar } from '../../components/ui/Avatar';

interface ChatScreenProps {
  route: any;
  navigation: any;
}

export const ChatScreen: React.FC<ChatScreenProps> = ({ route, navigation }) => {
  const { conversationId, recipientName } = route.params || {};
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputContent, setInputContent] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [typingText, setTypingText] = useState<string | null>(null);

  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load message history via REST
  const fetchMessageHistory = useCallback(async () => {
    if (!conversationId) return;
    try {
      const data = await messageService.getMessages(conversationId, 1, 50);
      setMessages(data.messages);
    } catch (error) {
      console.error('[ChatScreen] Failed to fetch message history:', error);
    } finally {
      setIsLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    fetchMessageHistory();
  }, [fetchMessageHistory]);

  // Join room and set up Socket.IO listeners
  useEffect(() => {
    if (!conversationId) return;

    // Join conversation room
    joinSocketRoom(conversationId);

    const socket = getSocket();
    if (!socket) return;

    // 1. Listen for receiveMessage
    const handleReceiveMessage = (newMessage: Message) => {
      if (newMessage.conversationId !== conversationId) return;

      setMessages((prev) => {
        // Prevent duplicate messages by ID
        if (prev.some((m) => m.id === newMessage.id)) {
          return prev;
        }
        return [...prev, newMessage];
      });

      // Automatically mark message as read if sent by recipient
      if (newMessage.senderId !== user?.id) {
        markSocketMessageRead(conversationId, newMessage.id);
      }
    };

    // 2. Listen for typing status
    const handleTyping = (payload: { conversationId: string; userId: string; userName: string }) => {
      if (payload.conversationId === conversationId && payload.userId !== user?.id) {
        setTypingText(`${payload.userName} is typing...`);

        // Fallback auto-clear timeout (3 seconds)
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => {
          setTypingText(null);
        }, 3000);
      }
    };

    // 3. Listen for stopTyping status
    const handleStopTyping = (payload: { conversationId: string; userId: string }) => {
      if (payload.conversationId === conversationId && payload.userId !== user?.id) {
        setTypingText(null);
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      }
    };

    // 4. Listen for messageRead receipt updates
    const handleMessageRead = (payload: { conversationId: string; messageId: string; readAt: string }) => {
      if (payload.conversationId === conversationId) {
        setMessages((prev) =>
          prev.map((m) => (m.id === payload.messageId ? { ...m, readAt: payload.readAt } : m))
        );
      }
    };

    socket.on('receiveMessage', handleReceiveMessage);
    socket.on('typing', handleTyping);
    socket.on('stopTyping', handleStopTyping);
    socket.on('messageRead', handleMessageRead);

    // Cleanup listeners and leave room on unmount
    return () => {
      socket.off('receiveMessage', handleReceiveMessage);
      socket.off('typing', handleTyping);
      socket.off('stopTyping', handleStopTyping);
      socket.off('messageRead', handleMessageRead);

      leaveSocketRoom(conversationId);

      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (inputDebounceRef.current) clearTimeout(inputDebounceRef.current);
    };
  }, [conversationId, user?.id]);

  // Handle typing input changes with debounced stopTyping
  const handleInputChange = (text: string) => {
    setInputContent(text);

    if (!conversationId) return;

    if (text.trim().length > 0) {
      sendSocketTyping(conversationId);

      if (inputDebounceRef.current) clearTimeout(inputDebounceRef.current);
      inputDebounceRef.current = setTimeout(() => {
        sendSocketStopTyping(conversationId);
      }, 1500);
    } else {
      sendSocketStopTyping(conversationId);
    }
  };

  const handleSendMessage = async () => {
    const trimmed = inputContent.trim();
    if (!trimmed || isSending || !conversationId) return;

    setIsSending(true);
    setInputContent('');
    sendSocketStopTyping(conversationId);

    const socket = getSocket();
    if (socket && socket.connected) {
      // Send via Socket.IO
      sendSocketMessage(conversationId, trimmed, (response) => {
        setIsSending(false);
        if (response.success && response.data) {
          setMessages((prev) => {
            if (prev.some((m) => m.id === response.data!.id)) return prev;
            return [...prev, response.data!];
          });
        }
      });
    } else {
      // Fallback to REST API if socket is disconnected
      try {
        const newMessage = await messageService.createMessage(conversationId, trimmed);
        setMessages((prev) => {
          if (prev.some((m) => m.id === newMessage.id)) return prev;
          return [...prev, newMessage];
        });
      } catch (error) {
        console.error('[ChatScreen] REST send fallback failed:', error);
      } finally {
        setIsSending(false);
      }
    }
  };

  const renderMessageBubble = ({ item }: { item: Message }) => {
    const isMyMessage = item.senderId === user?.id;

    return (
      <View
        style={[
          styles.bubbleWrapper,
          isMyMessage ? styles.myBubbleWrapper : styles.theirBubbleWrapper,
        ]}
      >
        {!isMyMessage && (
          <Avatar name={item.sender.name} url={item.sender.avatarUrl} size={28} />
        )}
        <View
          style={[
            styles.bubbleContainer,
            isMyMessage ? styles.myBubble : styles.theirBubble,
          ]}
        >
          {!isMyMessage && <Text style={styles.senderName}>{item.sender.name}</Text>}
          <Text style={styles.messageContent}>{item.content}</Text>
          <View style={styles.bubbleFooter}>
            <Text style={styles.timestamp}>
              {new Date(item.createdAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </Text>
            {isMyMessage && (
              <Text style={styles.readStatus}>
                {item.readAt ? ' ✓✓ Read' : ' ✓ Sent'}
              </Text>
            )}
          </View>
        </View>
      </View>
    );
  };

  if (isLoading) {
    return <LoadingIndicator message="Loading message history..." />;
  }

  return (
    <ScreenContainer style={styles.screen}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
        >
          <Text style={styles.backBtnText}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {recipientName || 'Chat'}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <FlatList
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessageBubble}
          contentContainerStyle={styles.messagesList}
        />

        {typingText && (
          <View style={styles.typingContainer}>
            <Text style={styles.typingText}>{typingText}</Text>
          </View>
        )}

        <View style={styles.inputBar}>
          <TextInput
            style={styles.textInput}
            placeholder="Type a message..."
            placeholderTextColor="#64748B"
            value={inputContent}
            onChangeText={handleInputChange}
            multiline
          />
          <TouchableOpacity
            style={[
              styles.sendBtn,
              (!inputContent.trim() || isSending) && styles.sendBtnDisabled,
            ]}
            onPress={handleSendMessage}
            disabled={!inputContent.trim() || isSending}
          >
            <Text style={styles.sendBtnText}>Send</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  screen: {
    paddingHorizontal: 0,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  backBtn: {
    minHeight: 44,
    justifyContent: 'center',
    paddingRight: 12,
  },
  backBtnText: {
    color: '#A5B4FC',
    fontSize: 16,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#F8FAFC',
    textAlign: 'center',
  },
  headerSpacer: {
    width: 50,
  },
  messagesList: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    // On the web build the window can be any width; cap the reading column so a
    // message line never runs the full width of a desktop screen.
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  bubbleWrapper: {
    flexDirection: 'row',
    marginVertical: 6,
    alignItems: 'flex-end',
  },
  myBubbleWrapper: {
    justifyContent: 'flex-end',
  },
  theirBubbleWrapper: {
    justifyContent: 'flex-start',
  },
  bubbleContainer: {
    maxWidth: '75%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    marginLeft: 8,
  },
  myBubble: {
    backgroundColor: '#4F46E5',
    borderBottomRightRadius: 4,
    marginLeft: 'auto',
  },
  theirBubble: {
    backgroundColor: '#1E293B',
    borderBottomLeftRadius: 4,
  },
  senderName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
    marginBottom: 2,
  },
  messageContent: {
    fontSize: 15,
    color: '#F8FAFC',
    lineHeight: 20,
  },
  bubbleFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  timestamp: {
    fontSize: 12,
    color: 'rgba(248, 250, 252, 0.82)',
  },
  readStatus: {
    fontSize: 12,
    color: '#E0E7FF',
    marginLeft: 6,
    fontWeight: '500',
  },
  typingContainer: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    backgroundColor: '#0F172A',
  },
  typingText: {
    fontSize: 12,
    fontStyle: 'italic',
    color: '#A5B4FC',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#0F172A',
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
  },
  textInput: {
    flex: 1,
    minHeight: 42,
    maxHeight: 100,
    backgroundColor: '#1E293B',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    color: '#F8FAFC',
    fontSize: 15,
  },
  sendBtn: {
    backgroundColor: '#4F46E5',
    borderRadius: 22,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    marginLeft: 10,
  },
  sendBtnDisabled: {
    opacity: 0.5,
  },
  sendBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
});

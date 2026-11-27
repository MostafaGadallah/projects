import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Modal,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { conversationService } from '../../services/conversation.service';
import { authService } from '../../services/auth.service';
import { getSocket } from '../../services/socket';
import { Conversation, User, Message } from '../../types';
import { ScreenContainer } from '../../components/ui/ScreenContainer';
import { Avatar } from '../../components/ui/Avatar';
import { LoadingIndicator } from '../../components/ui/LoadingIndicator';
import { EmptyState } from '../../components/ui/EmptyState';
import { Button } from '../../components/ui/Button';

interface ConversationsListScreenProps {
  navigation: any;
}

export const ConversationsListScreen: React.FC<ConversationsListScreenProps> = ({
  navigation,
}) => {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [isModalVisible, setIsModalVisible] = useState<boolean>(false);
  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());

  const fetchConversations = useCallback(async () => {
    try {
      const data = await conversationService.getConversations();
      setConversations(data);
    } catch (error) {
      console.error('[ConversationsListScreen] Failed to fetch conversations:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Real-time socket updates for conversation list & online presence
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    // 1. Handle incoming real-time messages across conversations
    const handleReceiveMessage = (newMessage: Message) => {
      setConversations((prevConversations) => {
        const index = prevConversations.findIndex((c) => c.id === newMessage.conversationId);

        if (index === -1) {
          // If conversation is new, refresh full list
          fetchConversations();
          return prevConversations;
        }

        const updatedConv: Conversation = {
          ...prevConversations[index]!,
          updatedAt: newMessage.createdAt,
          messages: [newMessage],
        };

        // Remove from current position and place at top of list
        const filtered = prevConversations.filter((c) => c.id !== newMessage.conversationId);
        return [updatedConv, ...filtered];
      });
    };

    // 2. Handle user presence events
    const handleUserOnline = (payload: { userId: string }) => {
      setOnlineUserIds((prev) => new Set(prev).add(payload.userId));
    };

    const handleUserOffline = (payload: { userId: string }) => {
      setOnlineUserIds((prev) => {
        const next = new Set(prev);
        next.delete(payload.userId);
        return next;
      });
    };

    socket.on('receiveMessage', handleReceiveMessage);
    socket.on('userOnline', handleUserOnline);
    socket.on('userOffline', handleUserOffline);

    return () => {
      socket.off('receiveMessage', handleReceiveMessage);
      socket.off('userOnline', handleUserOnline);
      socket.off('userOffline', handleUserOffline);
    };
  }, [fetchConversations]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchConversations();
  };

  const openNewChatModal = async () => {
    try {
      setIsModalVisible(true);
      const users = await authService.getAllUsers();
      setAvailableUsers(users);
    } catch (error) {
      console.error('[ConversationsListScreen] Failed to fetch available users:', error);
    }
  };

  const startConversation = async (recipientId: string) => {
    try {
      setIsCreating(true);
      const conv = await conversationService.createConversation(recipientId);
      setIsModalVisible(false);
      await fetchConversations();
      navigation.navigate('Chat', {
        conversationId: conv.id,
        recipientName: conv.members.find((m) => m.userId !== user?.id)?.user.name || 'Chat',
      });
    } catch (error) {
      console.error('[ConversationsListScreen] Failed to create conversation:', error);
    } finally {
      setIsCreating(false);
    }
  };

  const renderConversationItem = ({ item }: { item: Conversation }) => {
    const otherMember = item.members.find((m) => m.userId !== user?.id);
    const otherUser = otherMember?.user || { id: '', name: 'Unknown', avatarUrl: null };
    const latestMessage = item.messages[0];
    const isOnline = onlineUserIds.has(otherUser.id);

    return (
      <TouchableOpacity
        style={styles.itemContainer}
        activeOpacity={0.7}
        onPress={() =>
          navigation.navigate('Chat', {
            conversationId: item.id,
            recipientName: otherUser.name,
          })
        }
      >
        <View style={styles.avatarWrapper}>
          <Avatar name={otherUser.name} url={otherUser.avatarUrl} size={48} />
          {isOnline && <View style={styles.onlineBadge} />}
        </View>

        <View style={styles.itemContent}>
          <View style={styles.itemHeader}>
            <Text style={styles.nameText} numberOfLines={1}>
              {otherUser.name}
            </Text>
            {latestMessage && (
              <Text style={styles.timeText}>
                {new Date(latestMessage.createdAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Text>
            )}
          </View>
          <Text style={styles.messageText} numberOfLines={1}>
            {latestMessage ? latestMessage.content : 'No messages yet'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return <LoadingIndicator message="Loading conversations..." />;
  }

  return (
    <ScreenContainer style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Messages</Text>
        <TouchableOpacity
          style={styles.profileBtn}
          onPress={() => navigation.navigate('Profile')}
        >
          <Avatar name={user?.name || 'User'} url={user?.avatarUrl} size={36} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id}
        renderItem={renderConversationItem}
        contentContainerStyle={
          conversations.length === 0 ? styles.emptyList : styles.listContent
        }
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#6366F1"
          />
        }
        ListEmptyComponent={
          <EmptyState
            title="No Conversations Yet"
            description="Tap the button below to start chatting with other users!"
          />
        }
      />

      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.85}
        onPress={openNewChatModal}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {/* New Chat User Selection Modal */}
      <Modal visible={isModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>New Conversation</Text>
            <Text style={styles.modalSubtitle}>Select a user to chat with</Text>

            <FlatList
              data={availableUsers}
              keyExtractor={(item) => item.id}
              style={styles.userList}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.userItem}
                  onPress={() => startConversation(item.id)}
                  disabled={isCreating}
                >
                  <View style={styles.avatarWrapper}>
                    <Avatar name={item.name} url={item.avatarUrl} size={40} />
                    {onlineUserIds.has(item.id) && <View style={styles.onlineBadgeSmall} />}
                  </View>
                  <View style={styles.userInfo}>
                    <Text style={styles.userName}>{item.name}</Text>
                    <Text style={styles.userEmail}>{item.email}</Text>
                  </View>
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                <Text style={styles.noUsersText}>No other registered users found.</Text>
              }
            />

            <Button
              title="Close"
              variant="secondary"
              onPress={() => setIsModalVisible(false)}
            />
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  screen: {
    paddingHorizontal: 0,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  profileBtn: {
    padding: 2,
  },
  listContent: {
    paddingVertical: 8,
  },
  emptyList: {
    flexGrow: 1,
  },
  itemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(30, 41, 59, 0.5)',
  },
  avatarWrapper: {
    position: 'relative',
  },
  onlineBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#22C55E',
    borderWidth: 2,
    borderColor: '#0F172A',
  },
  onlineBadgeSmall: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#22C55E',
    borderWidth: 2,
    borderColor: '#1E293B',
  },
  itemContent: {
    flex: 1,
    marginLeft: 14,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  nameText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F8FAFC',
    flex: 1,
  },
  timeText: {
    fontSize: 12,
    color: '#64748B',
    marginLeft: 8,
  },
  messageText: {
    fontSize: 14,
    color: '#94A3B8',
  },
  fab: {
    position: 'absolute',
    bottom: 28,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#6366F1',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  fabText: {
    fontSize: 28,
    color: '#FFFFFF',
    lineHeight: 30,
    fontWeight: '300',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#1E293B',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#94A3B8',
    marginBottom: 16,
  },
  userList: {
    marginVertical: 12,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  userInfo: {
    marginLeft: 12,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  userEmail: {
    fontSize: 13,
    color: '#94A3B8',
  },
  noUsersText: {
    color: '#64748B',
    textAlign: 'center',
    paddingVertical: 20,
  },
});

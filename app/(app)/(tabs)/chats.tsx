import { useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, RefreshControl, Image,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppDispatch, useAppSelector } from '../../../hooks/redux';
import { fetchChats, setActiveChat } from '../../../store/slices/chatSlice';
import { useTheme } from '../../../hooks/useTheme';
import { Spacing, Typography, Radius } from '../../../constants/theme';
import { formatChatTime } from '../../../utils/time';
import type { Chat } from '../../../types';

export default function ChatsScreen() {
  const { colors } = useTheme();
  const dispatch = useAppDispatch();
  const { chats, isLoadingChats } = useAppSelector((s) => s.chat);
  const { user } = useAppSelector((s) => s.auth);
  const presence = useAppSelector((s) => s.presence.onlineUsers);
  const s = styles(colors);

  useEffect(() => { dispatch(fetchChats()); }, []);

  const openChat = (chat: Chat) => {
    dispatch(setActiveChat(chat));
    router.push({ pathname: '/(app)/chat/[chatId]', params: { chatId: chat.id } });
  };

  const renderItem = useCallback(({ item }: { item: Chat }) => {
    const peer = item.peer;
    const isOnline = peer ? (presence[peer.id]?.isOnline ?? peer.isOnline) : false;
    const lastMsg = item.lastMessage;

    const preview = lastMsg?.isDeleted
      ? '🚫 Message deleted'
      : lastMsg?.type === 'IMAGE' ? '📷 Photo'
      : lastMsg?.type === 'VIDEO' ? '🎥 Video'
      : lastMsg?.type === 'VOICE' ? '🎤 Voice message'
      : lastMsg?.type === 'FILE' ? '📎 File'
      : lastMsg?.content ?? '';

    return (
      <TouchableOpacity style={s.chatItem} onPress={() => openChat(item)} activeOpacity={0.7}>
        <View style={s.avatarContainer}>
          {peer?.avatarUrl ? (
            <Image source={{ uri: peer.avatarUrl }} style={s.avatar} />
          ) : (
            <View style={[s.avatarPlaceholder, { backgroundColor: colors.primaryLight }]}>
              <Text style={s.avatarInitial}>
                {(peer?.fullName ?? item.groupName ?? '?')[0].toUpperCase()}
              </Text>
            </View>
          )}
          {isOnline && <View style={[s.onlineDot, { backgroundColor: colors.online, borderColor: colors.background }]} />}
        </View>

        <View style={s.chatInfo}>
          <View style={s.chatTop}>
            <Text style={[s.chatName, { color: colors.text }]} numberOfLines={1}>
              {peer?.fullName ?? item.groupName ?? 'Chat'}
            </Text>
            {lastMsg && (
              <Text style={[s.timestamp, { color: colors.textMuted }]}>
                {formatChatTime(lastMsg.createdAt)}
              </Text>
            )}
          </View>
          <Text style={[s.preview, { color: colors.textSecondary }]} numberOfLines={1}>
            {lastMsg?.senderId === user?.id ? `You: ${preview}` : preview}
          </Text>
        </View>
      </TouchableOpacity>
    );
  }, [presence, user]);

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.background }]}>
      <View style={[s.header, { borderBottomColor: colors.border }]}>
        <Text style={[s.headerTitle, { color: colors.text }]}>Chats</Text>
        <TouchableOpacity onPress={() => router.push('/(app)/(tabs)/contacts')}>
          <Text style={{ fontSize: 24 }}>✏️</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={chats}
        keyExtractor={(c) => c.id}
        renderItem={renderItem}
        refreshControl={
          <RefreshControl
            refreshing={isLoadingChats}
            onRefresh={() => dispatch(fetchChats())}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={
          !isLoadingChats ? (
            <View style={s.empty}>
              <Text style={s.emptyEmoji}>💬</Text>
              <Text style={[s.emptyText, { color: colors.textSecondary }]}>
                No chats yet.{'\n'}Add a contact to start chatting.
              </Text>
            </View>
          ) : null
        }
        ItemSeparatorComponent={() => (
          <View style={[s.separator, { backgroundColor: colors.border }]} />
        )}
      />
    </SafeAreaView>
  );
}

const styles = (colors: any) =>
  StyleSheet.create({
    container: { flex: 1 },
    header: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
    },
    headerTitle: { fontSize: Typography.sizes.xl, fontWeight: Typography.weights.bold },
    chatItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md },
    avatarContainer: { position: 'relative', marginRight: Spacing.md },
    avatar: { width: 52, height: 52, borderRadius: 26 },
    avatarPlaceholder: {
      width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center',
    },
    avatarInitial: { color: '#fff', fontSize: Typography.sizes.lg, fontWeight: Typography.weights.bold },
    onlineDot: {
      position: 'absolute', bottom: 1, right: 1,
      width: 14, height: 14, borderRadius: 7, borderWidth: 2,
    },
    chatInfo: { flex: 1 },
    chatTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 },
    chatName: { fontSize: Typography.sizes.md, fontWeight: Typography.weights.semibold, flex: 1, marginRight: Spacing.sm },
    timestamp: { fontSize: Typography.sizes.xs },
    preview: { fontSize: Typography.sizes.sm },
    separator: { height: StyleSheet.hairlineWidth, marginLeft: 84 },
    empty: { flex: 1, alignItems: 'center', paddingTop: 80 },
    emptyEmoji: { fontSize: 48, marginBottom: Spacing.lg },
    emptyText: { fontSize: Typography.sizes.md, textAlign: 'center', lineHeight: 24 },
  });

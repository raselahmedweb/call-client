import {
  useEffect, useRef, useCallback, useState,
} from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform, Image,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import {
  fetchMessages, addOptimisticMessage, confirmMessage,
  fetchChats,
} from '../../store/slices/chatSlice';
import { useTheme } from '../../hooks/useTheme';
import { useTyping } from '../../hooks/useTyping';
import { socketService } from '../../services/socket';
import { api } from '../../services/api';
import { mediaService } from '../../services/media';
import { Spacing, Typography, Radius } from '../../constants/theme';
import { formatMessageTime, formatLastSeen } from '../../utils/time';
import type { Message } from '../../types';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { showMessage } from 'react-native-flash-message';
import { MessageBubble } from '../../components/chat/MessageBubble';
import { TypingIndicator } from '../../components/chat/TypingIndicator';

export default function ChatScreen() {
  const { chatId } = useLocalSearchParams<{ chatId: string }>();
  const { colors } = useTheme();
  const dispatch = useAppDispatch();

  const { user } = useAppSelector((s) => s.auth);
  const messages = useAppSelector((s) => s.chat.messages[chatId] ?? []);
  const isLoading = useAppSelector((s) => s.chat.isLoadingMessages[chatId]);
  const hasMore = useAppSelector((s) => s.chat.hasMoreMessages[chatId]);
  const currentPage = useAppSelector((s) => s.chat.currentPages[chatId] ?? 1);
  const typingUsers = useAppSelector((s) => s.chat.typingUsers[chatId] ?? []);
  const activeChat = useAppSelector((s) => s.chat.activeChat);
  const presence = useAppSelector((s) => s.presence.onlineUsers);

  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  const { startTyping, stopTyping } = useTyping(chatId);
  const s = styles(colors);

  const peer = activeChat?.peer;
  const peerIsOnline = peer ? (presence[peer.id]?.isOnline ?? peer.isOnline) : false;
  const peerLastSeen = peer ? (presence[peer.id]?.lastSeen ?? peer.lastSeen) : null;

  useEffect(() => {
    dispatch(fetchMessages({ chatId, page: 1 }));
    socketService.joinChat(chatId);
    socketService.emit('message:delivered', chatId);

    return () => {
      socketService.leaveChat(chatId);
      stopTyping();
    };
  }, [chatId]);

  useEffect(() => {
    if (messages.length > 0) {
      socketService.emit('message:read', chatId);
    }
  }, [messages.length]);

  const loadMore = () => {
    if (hasMore && !isLoading) {
      dispatch(fetchMessages({ chatId, page: currentPage + 1 }));
    }
  };

  const sendTextMessage = async () => {
    const text = inputText.trim();
    if (!text || isSending) return;

    const tempId = `temp_${Date.now()}`;
    setInputText('');
    stopTyping();

    dispatch(addOptimisticMessage({
      chatId,
      message: {
        tempId,
        chatId,
        senderId: user!.id,
        content: text,
        type: 'TEXT',
        mediaUrl: null,
        mediaMime: null,
        duration: null,
        isDeleted: false,
        status: 'SENT',
        createdAt: new Date().toISOString(),
        sender: { id: user!.id, fullName: user!.fullName, avatarUrl: user!.avatarUrl },
      },
    }));

    flatListRef.current?.scrollToEnd({ animated: true });

    socketService.emit('message:send', { chatId, content: text, type: 'TEXT', tempId });
  };

  const handlePickMedia = async (type: 'image' | 'video' | 'file') => {
    try {
      if (type === 'file') {
        const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
        if (result.canceled || !result.assets[0]) return;
        await uploadAndSend(result.assets[0].uri, result.assets[0].mimeType ?? 'application/octet-stream', 'FILE');
      } else {
        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: type === 'image' ? ImagePicker.MediaTypeOptions.Images : ImagePicker.MediaTypeOptions.Videos,
          quality: 0.85,
          allowsEditing: false,
        });
        if (result.canceled || !result.assets[0]) return;
        const asset = result.assets[0];
        const mime = asset.type === 'video' ? 'video/mp4' : 'image/jpeg';
        await uploadAndSend(asset.uri, mime, type === 'video' ? 'VIDEO' : 'IMAGE');
      }
    } catch (err) {
      showMessage({ message: 'Failed to pick file', type: 'danger' });
    }
  };

  const uploadAndSend = async (uri: string, mime: string, msgType: Message['type']) => {
    setIsUploading(true);
    try {
      const media = await mediaService.uploadFile(uri, mime);
      socketService.emit('message:send', {
        chatId,
        content: null,
        type: msgType,
        media: { url: media.url, publicId: media.publicId, mime: media.mimeType },
      });
    } catch (err: any) {
      showMessage({ message: err.message ?? 'Upload failed', type: 'danger' });
    } finally {
      setIsUploading(false);
    }
  };

  const handleInputChange = (text: string) => {
    setInputText(text);
    if (text.length > 0) startTyping();
    else stopTyping();
  };

  const initiateCall = (type: 'AUDIO' | 'VIDEO') => {
    if (!peer) return;
    router.push({
      pathname: '/(app)/call/[callId]',
      params: { callId: 'new', peerId: peer.id, callType: type },
    });
  };

  const renderMessage = useCallback(({ item, index }: { item: Message; index: number }) => {
    const isOwn = item.senderId === user?.id;
    const prev = messages[index - 1];
    const showAvatar = !isOwn && (!prev || prev.senderId !== item.senderId);
    return (
      <MessageBubble
        message={item}
        isOwn={isOwn}
        showAvatar={showAvatar}
        colors={colors}
      />
    );
  }, [user?.id, messages, colors]);

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Header */}
      <View style={[s.header, { backgroundColor: colors.primary }]}>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
          <Text style={s.backArrow}>←</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={s.headerInfo}
          onPress={() => peer && router.push({ pathname: '/(app)/profile/[userId]', params: { userId: peer.id } })}
        >
          {peer?.avatarUrl ? (
            <Image source={{ uri: peer.avatarUrl }} style={s.headerAvatar} />
          ) : (
            <View style={[s.headerAvatarPlaceholder]}>
              <Text style={s.headerAvatarInitial}>
                {(peer?.fullName ?? 'C')[0].toUpperCase()}
              </Text>
            </View>
          )}
          <View>
            <Text style={s.headerName} numberOfLines={1}>{peer?.fullName ?? 'Chat'}</Text>
            <Text style={s.headerStatus}>
              {peerIsOnline ? 'online' : formatLastSeen(peerLastSeen)}
            </Text>
          </View>
        </TouchableOpacity>

        <View style={s.headerActions}>
          <TouchableOpacity onPress={() => initiateCall('AUDIO')} style={s.headerBtn}>
            <Text style={{ fontSize: 20, color: '#fff' }}>📞</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => initiateCall('VIDEO')} style={s.headerBtn}>
            <Text style={{ fontSize: 20, color: '#fff' }}>📹</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Messages */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(m) => m.id}
          renderItem={renderMessage}
          contentContainerStyle={s.messagesList}
          onStartReachedThreshold={0.2}
          onStartReached={loadMore}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
          ListHeaderComponent={
            isLoading && hasMore ? (
              <ActivityIndicator color={colors.primary} style={{ marginVertical: Spacing.md }} />
            ) : null
          }
          ListFooterComponent={typingUsers.length > 0 ? <TypingIndicator colors={colors} /> : null}
        />

        {/* Uploading indicator */}
        {isUploading && (
          <View style={[s.uploadingBar, { backgroundColor: colors.surface }]}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={[s.uploadingText, { color: colors.textSecondary }]}>Uploading…</Text>
          </View>
        )}

        {/* Input bar */}
        <View style={[s.inputBar, { backgroundColor: colors.background, borderTopColor: colors.border }]}>
          <TouchableOpacity onPress={() => handlePickMedia('image')} style={s.attachBtn}>
            <Text style={{ fontSize: 22 }}>📎</Text>
          </TouchableOpacity>

          <TextInput
            style={[s.input, { backgroundColor: colors.inputBg, color: colors.text }]}
            value={inputText}
            onChangeText={handleInputChange}
            placeholder="Message"
            placeholderTextColor={colors.textMuted}
            multiline
            maxLength={4096}
          />

          <TouchableOpacity
            style={[s.sendBtn, { backgroundColor: colors.primary }, (!inputText.trim() && !isSending) && s.sendBtnDisabled]}
            onPress={sendTextMessage}
            disabled={!inputText.trim() || isSending}
          >
            <Text style={{ fontSize: 18, color: '#fff' }}>➤</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = (colors: any) =>
  StyleSheet.create({
    container: { flex: 1 },
    header: {
      flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.sm,
      paddingVertical: Spacing.sm, elevation: 2, shadowOpacity: 0.1,
    },
    backBtn: { padding: Spacing.sm },
    backArrow: { fontSize: 22, color: '#fff', fontWeight: '600' },
    headerInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    headerAvatar: { width: 40, height: 40, borderRadius: 20 },
    headerAvatarPlaceholder: {
      width: 40, height: 40, borderRadius: 20,
      backgroundColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center',
    },
    headerAvatarInitial: { color: '#fff', fontWeight: '700', fontSize: 16 },
    headerName: { color: '#fff', fontWeight: '600', fontSize: Typography.sizes.md, maxWidth: 160 },
    headerStatus: { color: 'rgba(255,255,255,0.8)', fontSize: Typography.sizes.xs },
    headerActions: { flexDirection: 'row', gap: 4 },
    headerBtn: { padding: Spacing.sm },
    messagesList: { paddingHorizontal: Spacing.sm, paddingVertical: Spacing.md, gap: 2 },
    uploadingBar: {
      flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
      paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm,
    },
    uploadingText: { fontSize: Typography.sizes.sm },
    inputBar: {
      flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.sm,
      paddingHorizontal: Spacing.sm, paddingVertical: Spacing.sm,
      borderTopWidth: StyleSheet.hairlineWidth,
    },
    attachBtn: { padding: Spacing.sm, paddingBottom: 12 },
    input: {
      flex: 1, borderRadius: Radius.xl, paddingHorizontal: Spacing.md,
      paddingTop: 10, paddingBottom: 10, fontSize: Typography.sizes.md,
      maxHeight: 120, minHeight: 44,
    },
    sendBtn: {
      width: 44, height: 44, borderRadius: 22,
      alignItems: 'center', justifyContent: 'center',
    },
    sendBtnDisabled: { opacity: 0.5 },
  });

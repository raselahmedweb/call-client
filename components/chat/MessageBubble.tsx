import { View, Text, Image, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Spacing, Typography, Radius } from '../../constants/theme';
import { formatMessageTime } from '../../utils/time';
import type { Message } from '../../types';
import { useAppDispatch } from '../../hooks/redux';
import { api } from '../../services/api';
import { messageDeleted } from '../../store/slices/chatSlice';
import { showMessage } from 'react-native-flash-message';

interface Props {
  message: Message;
  isOwn: boolean;
  showAvatar: boolean;
  colors: any;
}

const StatusIcon = ({ status }: { status: Message['status'] }) => {
  if (status === 'READ') return <Text style={{ fontSize: 10, color: '#53bdeb' }}>✓✓</Text>;
  if (status === 'DELIVERED') return <Text style={{ fontSize: 10, color: '#8696A0' }}>✓✓</Text>;
  return <Text style={{ fontSize: 10, color: '#8696A0' }}>✓</Text>;
};

export function MessageBubble({ message, isOwn, showAvatar, colors }: Props) {
  const dispatch = useAppDispatch();
  const s = styles(colors);

  const handleLongPress = () => {
    if (!isOwn || message.isDeleted) return;
    Alert.alert('Delete message?', 'This will remove the message for everyone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/chats/messages/${message.id}`);
            dispatch(messageDeleted({ messageId: message.id, chatId: message.chatId }));
          } catch (err: any) {
            showMessage({ message: err.message, type: 'danger' });
          }
        },
      },
    ]);
  };

  const bubbleBg = isOwn ? colors.outgoingBubble : colors.incomingBubble;
  const textColor = colors.text;

  return (
    <Animated.View
      entering={FadeInDown.duration(150).springify()}
      style={[s.row, isOwn && s.rowOwn]}
    >
      {/* Avatar for incoming messages */}
      {!isOwn && (
        <View style={s.avatarSlot}>
          {showAvatar && message.sender.avatarUrl ? (
            <Image source={{ uri: message.sender.avatarUrl }} style={s.avatar} />
          ) : showAvatar ? (
            <View style={[s.avatarPlaceholder, { backgroundColor: colors.primaryLight }]}>
              <Text style={s.avatarInitial}>{(message.sender.fullName ?? '?')[0].toUpperCase()}</Text>
            </View>
          ) : null}
        </View>
      )}

      <TouchableOpacity
        onLongPress={handleLongPress}
        activeOpacity={0.85}
        style={[s.bubble, { backgroundColor: bubbleBg }, isOwn && s.bubbleOwn]}
      >
        {message.isDeleted ? (
          <Text style={[s.deletedText, { color: colors.textMuted }]}>🚫 Message deleted</Text>
        ) : (
          <>
            {message.type === 'IMAGE' && message.mediaUrl && (
              <Image source={{ uri: message.mediaUrl }} style={s.mediaImage} resizeMode="cover" />
            )}
            {message.type === 'VIDEO' && (
              <View style={[s.mediaImage, s.videoPlaceholder]}>
                <Text style={{ fontSize: 32 }}>▶️</Text>
              </View>
            )}
            {message.type === 'FILE' && (
              <View style={s.fileRow}>
                <Text style={{ fontSize: 24 }}>📎</Text>
                <Text style={[s.fileText, { color: textColor }]} numberOfLines={1}>
                  {message.mediaUrl?.split('/').pop() ?? 'File'}
                </Text>
              </View>
            )}
            {message.type === 'VOICE' && (
              <View style={s.voiceRow}>
                <Text style={{ fontSize: 20 }}>🎤</Text>
                <Text style={[s.voiceDuration, { color: textColor }]}>
                  {message.duration ? `${Math.round(message.duration)}s` : 'Voice'}
                </Text>
              </View>
            )}
            {message.type === 'CALL_LOG' && (
              <Text style={[s.callLog, { color: textColor }]}>
                {message.content}
              </Text>
            )}
            {message.content && message.type === 'TEXT' && (
              <Text style={[s.messageText, { color: textColor }]}>{message.content}</Text>
            )}
          </>
        )}

        <View style={s.meta}>
          <Text style={[s.time, { color: colors.textMuted }]}>{formatMessageTime(message.createdAt)}</Text>
          {isOwn && !message.isDeleted && <StatusIcon status={message.status} />}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = (colors: any) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'flex-end', marginVertical: 2 },
    rowOwn: { flexDirection: 'row-reverse' },
    avatarSlot: { width: 32, marginRight: Spacing.xs, alignSelf: 'flex-end' },
    avatar: { width: 28, height: 28, borderRadius: 14 },
    avatarPlaceholder: {
      width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
    },
    avatarInitial: { color: '#fff', fontSize: 12, fontWeight: '700' },
    bubble: {
      maxWidth: '75%', borderRadius: Radius.lg, padding: Spacing.sm,
      paddingHorizontal: Spacing.md, elevation: 1,
      shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 2, shadowOffset: { width: 0, height: 1 },
    },
    bubbleOwn: { borderBottomRightRadius: 4 },
    messageText: { fontSize: Typography.sizes.md, lineHeight: 21 },
    deletedText: { fontSize: Typography.sizes.sm, fontStyle: 'italic' },
    meta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4, alignSelf: 'flex-end' },
    time: { fontSize: 10 },
    mediaImage: { width: 200, height: 200, borderRadius: Radius.md, marginBottom: 4 },
    videoPlaceholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#000' },
    fileRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingVertical: 4 },
    fileText: { fontSize: Typography.sizes.sm, flex: 1 },
    voiceRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingVertical: 4 },
    voiceDuration: { fontSize: Typography.sizes.sm },
    callLog: { fontSize: Typography.sizes.sm, fontStyle: 'italic' },
  });

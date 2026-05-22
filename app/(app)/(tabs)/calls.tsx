import { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Image, RefreshControl,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../../hooks/useTheme';
import { useAppSelector } from '../../../hooks/redux';
import { api } from '../../../services/api';
import { Spacing, Typography, Radius } from '../../../constants/theme';
import { formatChatTime, formatCallDuration } from '../../../utils/time';
import type { Call } from '../../../types';

export default function CallsScreen() {
  const { colors } = useTheme();
  const { user } = useAppSelector((s) => s.auth);
  const [calls, setCalls] = useState<Call[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const s = styles(colors);

  const loadCalls = async () => {
    setIsLoading(true);
    try {
      const res = await api.get<{ calls: Call[] }>('/calls/history');
      setCalls(res.calls);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { loadCalls(); }, []);

  const initiateCall = (call: Call, type: 'AUDIO' | 'VIDEO') => {
    const peerId = call.callerId === user?.id ? call.receiverId : call.callerId;
    router.push({ pathname: '/(app)/call/[callId]', params: { callId: 'new', peerId, callType: type } });
  };

  const renderItem = ({ item }: { item: Call }) => {
    const isOutgoing = item.callerId === user?.id;
    const peer = isOutgoing ? item.receiver : item.caller;
    const isMissed = item.status === 'MISSED' && !isOutgoing;

    const statusLabel =
      item.status === 'MISSED' ? (isOutgoing ? 'No answer' : 'Missed')
      : item.status === 'REJECTED' ? (isOutgoing ? 'Declined' : 'Declined')
      : item.status === 'ENDED' && item.duration ? formatCallDuration(item.duration)
      : item.status;

    return (
      <View style={s.item}>
        <View style={s.avatarWrap}>
          {peer.avatarUrl ? (
            <Image source={{ uri: peer.avatarUrl }} style={s.avatar} />
          ) : (
            <View style={[s.avatarPlaceholder, { backgroundColor: colors.primaryLight }]}>
              <Text style={s.avatarInitial}>{peer.fullName[0].toUpperCase()}</Text>
            </View>
          )}
        </View>

        <View style={s.info}>
          <Text style={[s.name, { color: colors.text }]}>{peer.fullName}</Text>
          <View style={s.metaRow}>
            <Text style={{ fontSize: 12, marginRight: 4 }}>
              {isOutgoing ? '↗' : '↙'}
            </Text>
            <Text style={[s.statusText, { color: isMissed ? colors.danger : colors.textSecondary }]}>
              {statusLabel}
            </Text>
            <Text style={[s.dot, { color: colors.textMuted }]}> · </Text>
            <Text style={[s.timeText, { color: colors.textMuted }]}>
              {formatChatTime(item.createdAt)}
            </Text>
          </View>
        </View>

        <View style={s.actions}>
          <TouchableOpacity onPress={() => initiateCall(item, 'AUDIO')} style={s.callBtn}>
            <Text style={{ fontSize: 20, color: colors.primary }}>📞</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => initiateCall(item, 'VIDEO')} style={s.callBtn}>
            <Text style={{ fontSize: 20, color: colors.primary }}>📹</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.background }]}>
      <View style={[s.header, { borderBottomColor: colors.border }]}>
        <Text style={[s.headerTitle, { color: colors.text }]}>Calls</Text>
      </View>

      <FlatList
        data={calls}
        keyExtractor={(c) => c.id}
        renderItem={renderItem}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={loadCalls} tintColor={colors.primary} />
        }
        ItemSeparatorComponent={() => (
          <View style={[s.separator, { backgroundColor: colors.border }]} />
        )}
        ListEmptyComponent={
          !isLoading ? (
            <View style={s.empty}>
              <Text style={s.emptyEmoji}>📞</Text>
              <Text style={[s.emptyText, { color: colors.textSecondary }]}>No call history yet</Text>
            </View>
          ) : null
        }
      />
    </SafeAreaView>
  );
}

const styles = (colors: any) =>
  StyleSheet.create({
    container: { flex: 1 },
    header: {
      paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
    },
    headerTitle: { fontSize: Typography.sizes.xl, fontWeight: Typography.weights.bold },
    item: {
      flexDirection: 'row', alignItems: 'center',
      paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
    },
    avatarWrap: { marginRight: Spacing.md },
    avatar: { width: 48, height: 48, borderRadius: 24 },
    avatarPlaceholder: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
    avatarInitial: { color: '#fff', fontSize: Typography.sizes.lg, fontWeight: Typography.weights.bold },
    info: { flex: 1 },
    name: { fontSize: Typography.sizes.md, fontWeight: Typography.weights.semibold, marginBottom: 3 },
    metaRow: { flexDirection: 'row', alignItems: 'center' },
    statusText: { fontSize: Typography.sizes.sm },
    dot: { fontSize: Typography.sizes.sm },
    timeText: { fontSize: Typography.sizes.sm },
    actions: { flexDirection: 'row', gap: Spacing.sm },
    callBtn: { padding: Spacing.sm },
    separator: { height: StyleSheet.hairlineWidth, marginLeft: 76 },
    empty: { alignItems: 'center', paddingTop: 80 },
    emptyEmoji: { fontSize: 48, marginBottom: Spacing.lg },
    emptyText: { fontSize: Typography.sizes.md },
  });

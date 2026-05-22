import { useEffect, useState } from 'react';
import {
  View, Text, Image, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../hooks/useTheme';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { getOrCreateDirectChat } from '../../store/slices/chatSlice';
import { api } from '../../services/api';
import { Spacing, Typography, Radius } from '../../constants/theme';
import { formatLastSeen } from '../../utils/time';
import type { User } from '../../types';

export default function ProfileScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const { colors } = useTheme();
  const dispatch = useAppDispatch();
  const { user: currentUser } = useAppSelector((s) => s.auth);
  const presence = useAppSelector((s) => s.presence.onlineUsers);

  const [profile, setProfile] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const s = styles(colors);

  const isOwnProfile = userId === currentUser?.id;
  const isOnline = profile ? (presence[profile.id]?.isOnline ?? profile.isOnline) : false;
  const lastSeen = profile ? (presence[profile.id]?.lastSeen ?? profile.lastSeen) : null;

  useEffect(() => {
    const loadProfile = async () => {
      setIsLoading(true);
      try {
        // Use own user from store if own profile
        if (isOwnProfile && currentUser) {
          setProfile(currentUser as User);
        } else {
          // Search contacts for profile info
          const contacts = await api.get<any[]>('/contacts');
          const found = (contacts as User[]).find((c) => c.id === userId);
          if (found) setProfile(found);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };
    loadProfile();
  }, [userId]);

  const handleMessage = async () => {
    if (!profile) return;
    const result = await dispatch(getOrCreateDirectChat(profile.id));
    if (getOrCreateDirectChat.fulfilled.match(result)) {
      router.push({ pathname: '/(app)/chat/[chatId]', params: { chatId: result.payload.id } });
    }
  };

  const handleCall = (type: 'AUDIO' | 'VIDEO') => {
    if (!profile) return;
    router.push({ pathname: '/(app)/call/[callId]', params: { callId: 'new', peerId: profile.id, callType: type } });
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[s.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} style={{ marginTop: 60 }} />
      </SafeAreaView>
    );
  }

  if (!profile) {
    return (
      <SafeAreaView style={[s.container, { backgroundColor: colors.background }]}>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
          <Text style={[s.backText, { color: colors.primary }]}>← Back</Text>
        </TouchableOpacity>
        <Text style={[s.notFound, { color: colors.textSecondary }]}>Profile not found</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.background }]}>
      <ScrollView>
        {/* Header bar */}
        <View style={[s.headerBar, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
            <Text style={[s.backText, { color: colors.primary }]}>← Back</Text>
          </TouchableOpacity>
          <Text style={[s.headerTitle, { color: colors.text }]}>Profile</Text>
          <View style={{ width: 60 }} />
        </View>

        {/* Avatar hero */}
        <View style={[s.hero, { backgroundColor: colors.primary }]}>
          {profile.avatarUrl ? (
            <Image source={{ uri: profile.avatarUrl }} style={s.avatar} />
          ) : (
            <View style={[s.avatarPlaceholder]}>
              <Text style={s.avatarInitial}>{profile.fullName[0].toUpperCase()}</Text>
            </View>
          )}
          <Text style={s.heroName}>{profile.fullName}</Text>
          <Text style={s.heroStatus}>
            {isOnline ? '● online' : formatLastSeen(lastSeen)}
          </Text>
        </View>

        {/* Info card */}
        <View style={[s.card, { backgroundColor: colors.surface }]}>
          {profile.bio && (
            <InfoRow label="About" value={profile.bio} colors={colors} />
          )}
          <InfoRow label="Phone" value={profile.phoneNumber} colors={colors} />
        </View>

        {/* Action buttons */}
        {!isOwnProfile && (
          <View style={s.actions}>
            <TouchableOpacity style={[s.actionBtn, { backgroundColor: colors.primary }]} onPress={handleMessage}>
              <Text style={{ fontSize: 24 }}>💬</Text>
              <Text style={s.actionLabel}>Message</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.actionBtn, { backgroundColor: colors.primaryLight }]} onPress={() => handleCall('AUDIO')}>
              <Text style={{ fontSize: 24 }}>📞</Text>
              <Text style={s.actionLabel}>Audio call</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.actionBtn, { backgroundColor: colors.primaryLight }]} onPress={() => handleCall('VIDEO')}>
              <Text style={{ fontSize: 24 }}>📹</Text>
              <Text style={s.actionLabel}>Video call</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoRow({ label, value, colors }: { label: string; value: string; colors: any }) {
  return (
    <View style={{ paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md }}>
      <Text style={{ fontSize: Typography.sizes.xs, color: colors.textMuted, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 }}>
        {label}
      </Text>
      <Text style={{ fontSize: Typography.sizes.md, color: colors.text }}>{value}</Text>
    </View>
  );
}

const styles = (colors: any) =>
  StyleSheet.create({
    container: { flex: 1 },
    headerBar: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
    },
    headerTitle: { fontSize: Typography.sizes.lg, fontWeight: Typography.weights.semibold },
    backBtn: { width: 60 },
    backText: { fontSize: Typography.sizes.md },
    hero: { alignItems: 'center', paddingVertical: Spacing.xxxl, gap: Spacing.sm },
    avatar: { width: 100, height: 100, borderRadius: 50, borderWidth: 3, borderColor: 'rgba(255,255,255,0.4)' },
    avatarPlaceholder: {
      width: 100, height: 100, borderRadius: 50, backgroundColor: 'rgba(255,255,255,0.3)',
      alignItems: 'center', justifyContent: 'center',
    },
    avatarInitial: { color: '#fff', fontSize: 40, fontWeight: Typography.weights.bold },
    heroName: { color: '#fff', fontSize: Typography.sizes.xxl, fontWeight: Typography.weights.bold },
    heroStatus: { color: 'rgba(255,255,255,0.75)', fontSize: Typography.sizes.sm },
    card: { margin: Spacing.lg, borderRadius: Radius.lg, overflow: 'hidden' },
    actions: { flexDirection: 'row', gap: Spacing.md, marginHorizontal: Spacing.lg, marginBottom: Spacing.xl },
    actionBtn: {
      flex: 1, alignItems: 'center', justifyContent: 'center',
      paddingVertical: Spacing.md, borderRadius: Radius.lg, gap: Spacing.xs,
    },
    actionLabel: { color: '#fff', fontSize: Typography.sizes.xs, fontWeight: Typography.weights.medium },
    notFound: { textAlign: 'center', marginTop: 60, fontSize: Typography.sizes.md },
  });

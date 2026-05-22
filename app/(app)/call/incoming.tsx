import { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, Vibration } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { clearCall } from '../../store/slices/callSlice';
import { socketService } from '../../services/socket';
import { Colors, Typography, Spacing, Radius } from '../../constants/theme';

export default function IncomingCallScreen() {
  const dispatch = useAppDispatch();
  const incomingCall = useAppSelector((s) => s.call.incomingCall);
  const colors = Colors.dark;

  useEffect(() => {
    // Pulse vibration pattern for incoming call
    const pattern = [0, 1000, 1000];
    Vibration.vibrate(pattern, true);
    return () => Vibration.cancel();
  }, []);

  if (!incomingCall) {
    router.back();
    return null;
  }

  const handleAccept = () => {
    Vibration.cancel();
    router.replace({
      pathname: '/(app)/call/[callId]',
      params: {
        callId: incomingCall.callId,
        peerId: incomingCall.callerId,
        callType: incomingCall.type,
      },
    });
  };

  const handleDecline = () => {
    Vibration.cancel();
    socketService.emit('call:reject', { callId: incomingCall.callId });
    dispatch(clearCall());
    router.back();
  };

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.callBg }]}>
      <View style={s.inner}>
        <View style={s.topSection}>
          <Text style={s.incomingLabel}>
            Incoming {incomingCall.type.toLowerCase()} call
          </Text>

          {incomingCall.caller.avatarUrl ? (
            <Image source={{ uri: incomingCall.caller.avatarUrl }} style={s.avatar} />
          ) : (
            <View style={[s.avatarPlaceholder, { backgroundColor: Colors.light.primaryLight }]}>
              <Text style={s.avatarInitial}>
                {incomingCall.caller.fullName[0].toUpperCase()}
              </Text>
            </View>
          )}

          <Text style={s.callerName}>{incomingCall.caller.fullName}</Text>
          <Text style={s.callTypeEmoji}>
            {incomingCall.type === 'VIDEO' ? '📹' : '📞'}
          </Text>
        </View>

        <View style={s.actions}>
          <View style={s.actionItem}>
            <TouchableOpacity style={[s.actionBtn, s.declineBtn]} onPress={handleDecline}>
              <Text style={{ fontSize: 32 }}>📵</Text>
            </TouchableOpacity>
            <Text style={s.actionLabel}>Decline</Text>
          </View>

          <View style={s.actionItem}>
            <TouchableOpacity style={[s.actionBtn, s.acceptBtn]} onPress={handleAccept}>
              <Text style={{ fontSize: 32 }}>📞</Text>
            </TouchableOpacity>
            <Text style={s.actionLabel}>Accept</Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  inner: { flex: 1, justifyContent: 'space-between', paddingHorizontal: Spacing.xl, paddingVertical: 60 },
  topSection: { alignItems: 'center', gap: Spacing.lg },
  incomingLabel: { color: 'rgba(255,255,255,0.6)', fontSize: Typography.sizes.md },
  avatar: { width: 120, height: 120, borderRadius: 60 },
  avatarPlaceholder: { width: 120, height: 120, borderRadius: 60, alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { color: '#fff', fontSize: 48, fontWeight: Typography.weights.bold },
  callerName: { color: '#fff', fontSize: Typography.sizes.xxxl, fontWeight: Typography.weights.bold },
  callTypeEmoji: { fontSize: 32 },
  actions: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  actionItem: { alignItems: 'center', gap: Spacing.md },
  actionBtn: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  declineBtn: { backgroundColor: '#FF3B30' },
  acceptBtn: { backgroundColor: '#34C759' },
  actionLabel: { color: '#fff', fontSize: Typography.sizes.sm, fontWeight: Typography.weights.medium },
});

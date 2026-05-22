import { useEffect, useRef, useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Image, Alert,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  RTCPeerConnection,
  RTCSessionDescription,
  RTCIceCandidate,
  mediaDevices,
  RTCView,
  MediaStream,
} from 'react-native-webrtc';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { setActiveCall, clearCall } from '../../store/slices/callSlice';
import { socketService } from '../../services/socket';
import { api } from '../../services/api';
import { Colors, Spacing, Typography, Radius } from '../../constants/theme';
import { formatCallDuration } from '../../utils/time';

const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

export default function CallScreen() {
  const { callId, peerId, callType } = useLocalSearchParams<{
    callId: string; peerId: string; callType: string;
  }>();
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((s) => s.auth);
  const incomingCall = useAppSelector((s) => s.call.incomingCall);
  const colors = Colors.dark; // Call screen always dark

  const isVideo = callType === 'VIDEO';
  const isNewCall = callId === 'new';

  const [callStatus, setCallStatus] = useState<'ringing' | 'connected' | 'ended'>('ringing');
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(isVideo);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [duration, setDuration] = useState(0);
  const [peerInfo, setPeerInfo] = useState<{ fullName: string; avatarUrl: string | null } | null>(null);
  const [activeCallId, setActiveCallId] = useState<string | null>(isNewCall ? null : callId);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const durationInterval = useRef<ReturnType<typeof setInterval>>();

  const socket = socketService.getSocket();

  useEffect(() => {
    setupCall();
    return () => cleanup();
  }, []);

  useEffect(() => {
    if (!socket) return;

    socket.on('call:answered', handleCallAnswered);
    socket.on('call:ice-candidate', handleIceCandidate);
    socket.on('call:rejected', handleCallRejected);
    socket.on('call:ended', handleCallEnded);
    socket.on('call:busy', handleCallBusy);

    return () => {
      socket.off('call:answered', handleCallAnswered);
      socket.off('call:ice-candidate', handleIceCandidate);
      socket.off('call:rejected', handleCallRejected);
      socket.off('call:ended', handleCallEnded);
      socket.off('call:busy', handleCallBusy);
    };
  }, [socket, activeCallId]);

  const setupCall = async () => {
    // Load peer info
    if (peerId) {
      try {
        const contacts = await api.get<any[]>('/contacts');
        const contact = (contacts as any[]).find((c: any) => c.id === peerId);
        if (contact) setPeerInfo({ fullName: contact.fullName, avatarUrl: contact.avatarUrl });
      } catch {}
    } else if (incomingCall) {
      setPeerInfo({ fullName: incomingCall.caller.fullName, avatarUrl: incomingCall.caller.avatarUrl });
    }

    // Get local media
    const stream = await mediaDevices.getUserMedia({
      audio: true,
      video: isVideo ? { facingMode: 'user', width: 640, height: 480 } : false,
    });
    localStreamRef.current = stream;
    setLocalStream(stream);

    // Create peer connection
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    pcRef.current = pc;

    stream.getTracks().forEach((track) => pc.addTrack(track, stream));

    pc.ontrack = (event) => {
      const [remote] = event.streams;
      remoteStreamRef.current = remote;
      setRemoteStream(remote);
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        const targetId = peerId || incomingCall?.callerId;
        if (targetId) {
          socketService.emit('call:ice-candidate', { peerId: targetId, candidate: event.candidate });
        }
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        setCallStatus('connected');
        startDurationTimer();
      } else if (['disconnected', 'failed', 'closed'].includes(pc.connectionState)) {
        handleCallEnded();
      }
    };

    // If new outgoing call, create offer
    if (isNewCall && peerId) {
      const offer = await pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: isVideo });
      await pc.setLocalDescription(offer);
      socketService.emit('call:initiate', { receiverId: peerId, type: callType, offer });
    }

    // If answering incoming call
    if (!isNewCall && incomingCall) {
      await pc.setRemoteDescription(new RTCSessionDescription(incomingCall.offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socketService.emit('call:answer', { callId: incomingCall.callId, answer });
      setActiveCallId(incomingCall.callId);
    }
  };

  const handleCallAnswered = useCallback(async (data: { callId: string; answer: RTCSessionDescriptionInit }) => {
    setActiveCallId(data.callId);
    await pcRef.current?.setRemoteDescription(new RTCSessionDescription(data.answer));
  }, []);

  const handleIceCandidate = useCallback(async (data: { from: string; candidate: RTCIceCandidateInit }) => {
    await pcRef.current?.addIceCandidate(new RTCIceCandidate(data.candidate));
  }, []);

  const handleCallRejected = useCallback(() => {
    Alert.alert('Call Declined', `${peerInfo?.fullName ?? 'User'} declined your call.`);
    endCallAndNavigate();
  }, [peerInfo]);

  const handleCallEnded = useCallback(() => {
    endCallAndNavigate();
  }, []);

  const handleCallBusy = useCallback(() => {
    Alert.alert('Line Busy', `${peerInfo?.fullName ?? 'User'} is on another call.`);
    endCallAndNavigate();
  }, [peerInfo]);

  const startDurationTimer = () => {
    durationInterval.current = setInterval(() => setDuration((d) => d + 1), 1000);
  };

  const hangUp = () => {
    if (activeCallId) socketService.emit('call:end', { callId: activeCallId });
    endCallAndNavigate();
  };

  const endCallAndNavigate = () => {
    cleanup();
    dispatch(clearCall());
    router.back();
  };

  const cleanup = () => {
    clearInterval(durationInterval.current);
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    pcRef.current?.close();
    pcRef.current = null;
    localStreamRef.current = null;
    setCallStatus('ended');
  };

  const toggleMute = () => {
    localStreamRef.current?.getAudioTracks().forEach((t) => { t.enabled = isMuted; });
    setIsMuted((v) => !v);
  };

  const toggleCamera = () => {
    localStreamRef.current?.getVideoTracks().forEach((t) => { t.enabled = isCameraOff; });
    setIsCameraOff((v) => !v);
  };

  const flipCamera = () => {
    localStreamRef.current?.getVideoTracks().forEach((t) => (t as any)._switchCamera());
  };

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.callBg }]}>
      {/* Remote video / audio background */}
      {isVideo && remoteStream ? (
        <RTCView streamURL={remoteStream.toURL()} style={StyleSheet.absoluteFill} objectFit="cover" />
      ) : (
        <View style={[StyleSheet.absoluteFill, s.audioBg]}>
          {peerInfo?.avatarUrl ? (
            <Image source={{ uri: peerInfo.avatarUrl }} style={s.peerAvatar} />
          ) : (
            <View style={[s.peerAvatarPlaceholder, { backgroundColor: colors.primaryLight }]}>
              <Text style={s.peerAvatarInitial}>{(peerInfo?.fullName ?? '?')[0].toUpperCase()}</Text>
            </View>
          )}
        </View>
      )}

      {/* Overlay gradient */}
      <View style={s.overlay}>
        {/* Top info */}
        <View style={s.topInfo}>
          <Text style={s.peerName}>{peerInfo?.fullName ?? 'Calling…'}</Text>
          <Text style={s.callStatusText}>
            {callStatus === 'ringing' ? 'Ringing…'
              : callStatus === 'connected' ? formatCallDuration(duration)
              : 'Call ended'}
          </Text>
        </View>

        {/* Local video pip */}
        {isVideo && localStream && (
          <View style={s.localPip}>
            <RTCView streamURL={localStream.toURL()} style={s.localVideo} objectFit="cover" zOrder={1} />
          </View>
        )}

        {/* Controls */}
        <View style={s.controls}>
          {isVideo && (
            <ControlButton icon="🔄" label="Flip" onPress={flipCamera} />
          )}
          <ControlButton icon={isMuted ? '🔇' : '🎙'} label={isMuted ? 'Unmute' : 'Mute'} onPress={toggleMute} active={isMuted} />
          {isVideo && (
            <ControlButton icon={isCameraOff ? '📷' : '📸'} label={isCameraOff ? 'Show' : 'Hide'} onPress={toggleCamera} active={isCameraOff} />
          )}
          <ControlButton icon="🔊" label="Speaker" onPress={() => setIsSpeaker((v) => !v)} active={isSpeaker} />
          <TouchableOpacity style={s.hangupBtn} onPress={hangUp}>
            <Text style={{ fontSize: 28 }}>📵</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

function ControlButton({ icon, label, onPress, active }: {
  icon: string; label: string; onPress: () => void; active?: boolean;
}) {
  return (
    <TouchableOpacity style={[s.controlBtn, active && s.controlBtnActive]} onPress={onPress}>
      <Text style={{ fontSize: 24 }}>{icon}</Text>
      <Text style={s.controlLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  audioBg: { alignItems: 'center', justifyContent: 'center' },
  overlay: { flex: 1, justifyContent: 'space-between', padding: Spacing.xl },
  topInfo: { alignItems: 'center', paddingTop: Spacing.xxl },
  peerName: { color: '#fff', fontSize: Typography.sizes.xxl, fontWeight: Typography.weights.bold, marginBottom: Spacing.sm },
  callStatusText: { color: 'rgba(255,255,255,0.7)', fontSize: Typography.sizes.md },
  peerAvatar: { width: 120, height: 120, borderRadius: 60 },
  peerAvatarPlaceholder: { width: 120, height: 120, borderRadius: 60, alignItems: 'center', justifyContent: 'center' },
  peerAvatarInitial: { color: '#fff', fontSize: 48, fontWeight: Typography.weights.bold },
  localPip: {
    position: 'absolute', top: 80, right: Spacing.xl,
    width: 100, height: 140, borderRadius: Radius.lg, overflow: 'hidden',
    borderWidth: 2, borderColor: '#fff',
  },
  localVideo: { flex: 1 },
  controls: {
    flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center',
    gap: Spacing.xl, paddingBottom: Spacing.xxl, flexWrap: 'wrap',
  },
  controlBtn: {
    alignItems: 'center', gap: Spacing.xs,
    backgroundColor: 'rgba(255,255,255,0.15)', padding: Spacing.md, borderRadius: Radius.full,
    minWidth: 64,
  },
  controlBtnActive: { backgroundColor: 'rgba(255,255,255,0.35)' },
  controlLabel: { color: '#fff', fontSize: Typography.sizes.xs },
  hangupBtn: {
    backgroundColor: '#FF3B30', padding: Spacing.lg,
    borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center',
  },
});

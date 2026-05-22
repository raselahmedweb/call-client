import { useEffect } from 'react';
import { socketService } from '../services/socket';
import { useAppDispatch, useAppSelector } from './redux';
import {
  receiveMessage,
  messageDeleted,
  updateMessageStatus,
  setTyping,
} from '../store/slices/chatSlice';
import { setIncomingCall, clearCall } from '../store/slices/callSlice';
import { updatePresence } from '../store/slices/presenceSlice';
import type { Message, IncomingCall } from '../types';
import { router } from 'expo-router';

export const useSocket = () => {
  const dispatch = useAppDispatch();
  const { isAuthenticated } = useAppSelector((s) => s.auth);

  useEffect(() => {
    if (!isAuthenticated) return;

    let mounted = true;

    const initSocket = async () => {
      const socket = await socketService.connect();
      if (!mounted) return;

      socket.on('message:new', (message: Message) => {
        dispatch(receiveMessage(message));
      });

      socket.on('message:deleted', (data: { messageId: string; chatId: string }) => {
        dispatch(messageDeleted(data));
      });

      socket.on('message:read', (data: { chatId: string; userId: string }) => {
        dispatch(updateMessageStatus({ ...data, status: 'READ' }));
      });

      socket.on('message:delivered', (data: { chatId: string; userId: string }) => {
        dispatch(updateMessageStatus({ ...data, status: 'DELIVERED' }));
      });

      socket.on('typing:start', (data: { chatId: string; userId: string }) => {
        dispatch(setTyping({ ...data, isTyping: true }));
      });

      socket.on('typing:stop', (data: { chatId: string; userId: string }) => {
        dispatch(setTyping({ ...data, isTyping: false }));
      });

      socket.on('presence:update', (data: { userId: string; isOnline: boolean; lastSeen: string | null }) => {
        dispatch(updatePresence(data));
      });

      socket.on('call:incoming', (call: IncomingCall) => {
        dispatch(setIncomingCall(call));
        router.push({ pathname: '/(app)/call/incoming', params: { callId: call.callId } });
      });

      socket.on('call:ended', () => {
        dispatch(clearCall());
      });

      socket.on('call:rejected', () => {
        dispatch(clearCall());
      });
    };

    initSocket();

    return () => {
      mounted = false;
    };
  }, [isAuthenticated, dispatch]);
};

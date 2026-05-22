import { useEffect, useRef, ReactNode } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useRouter, useSegments } from 'expo-router';
import { useAppDispatch, useAppSelector } from '../hooks/redux';
import { loadCurrentUser } from '../store/slices/authSlice';
import { useSocket } from '../hooks/useSocket';
import { registerForPushNotifications, savePushToken } from '../services/notifications';
import * as Notifications from 'expo-notifications';

interface Props {
  children: ReactNode;
}

export function AppBootstrap({ children }: Props) {
  const dispatch = useAppDispatch();
  const { isAuthenticated } = useAppSelector((s) => s.auth);
  const router = useRouter();
  const segments = useSegments();
  const notifListener = useRef<Notifications.EventSubscription>();

  // Bootstrap auth
  useEffect(() => {
    dispatch(loadCurrentUser());
  }, []);

  // Guard routes
  useEffect(() => {
    const inAuthGroup = segments[0] === '(auth)';
    if (isAuthenticated && inAuthGroup) {
      router.replace('/(app)/(tabs)/chats');
    } else if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/login');
    }
  }, [isAuthenticated, segments]);

  // Push notifications
  useEffect(() => {
    if (!isAuthenticated) return;

    registerForPushNotifications().then((token) => {
      if (token) savePushToken(token);
    });

    notifListener.current = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as any;
      if (data?.chatId) {
        router.push({ pathname: '/(app)/chat/[chatId]', params: { chatId: data.chatId } });
      }
    });

    return () => notifListener.current?.remove();
  }, [isAuthenticated]);

  // Initialize socket listeners
  useSocket();

  return <>{children}</>;
}

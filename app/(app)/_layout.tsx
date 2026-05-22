import { Stack } from 'expo-router';

export default function AppLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="chat/[chatId]" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="call/[callId]" options={{ animation: 'fade', presentation: 'fullScreenModal' }} />
      <Stack.Screen name="call/incoming" options={{ animation: 'fade', presentation: 'fullScreenModal' }} />
      <Stack.Screen name="profile/[userId]" options={{ animation: 'slide_from_right' }} />
    </Stack>
  );
}

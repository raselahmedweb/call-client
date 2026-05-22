import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { Provider } from 'react-redux';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import FlashMessage from 'react-native-flash-message';
import { store } from '../store';
import { AppBootstrap } from '../components/AppBootstrap';
import { useColorScheme } from 'react-native';

export default function RootLayout() {
  return (
    <Provider store={store}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <AppBootstrap>
          <RootStack />
        </AppBootstrap>
        <FlashMessage position="top" />
        <StatusBar style="auto" />
      </GestureHandlerRootView>
    </Provider>
  );
}

function RootStack() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(app)" />
    </Stack>
  );
}

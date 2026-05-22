import { Tabs } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../../../hooks/useTheme';
import { Spacing } from '../../../constants/theme';

const TabIcon = ({ focused, color, name }: { focused: boolean; color: string; name: string }) => (
  <View style={[tabStyles.icon, focused && tabStyles.iconFocused]}>
    {/* Using emoji as lightweight icons for portfolio clarity */}
    <View style={{ opacity: focused ? 1 : 0.6 }}>
      {name === 'chats' && <View style={{ width: 22, height: 22, alignItems: 'center', justifyContent: 'center' }}>
        {/* Inline icon representation */}
      </View>}
    </View>
  </View>
);

export default function TabsLayout() {
  const { colors } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.icon,
        tabBarStyle: {
          backgroundColor: colors.tabBar,
          borderTopColor: colors.tabBarBorder,
          borderTopWidth: 1,
          height: 60,
          paddingBottom: Spacing.sm,
          paddingTop: Spacing.xs,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
      }}
    >
      <Tabs.Screen
        name="chats"
        options={{ title: 'Chats', tabBarIcon: ({ color }) => <TabIconEmoji emoji="💬" color={color} /> }}
      />
      <Tabs.Screen
        name="calls"
        options={{ title: 'Calls', tabBarIcon: ({ color }) => <TabIconEmoji emoji="📞" color={color} /> }}
      />
      <Tabs.Screen
        name="contacts"
        options={{ title: 'Contacts', tabBarIcon: ({ color }) => <TabIconEmoji emoji="👥" color={color} /> }}
      />
      <Tabs.Screen
        name="settings"
        options={{ title: 'Settings', tabBarIcon: ({ color }) => <TabIconEmoji emoji="⚙️" color={color} /> }}
      />
    </Tabs>
  );
}

function TabIconEmoji({ emoji, color }: { emoji: string; color: string }) {
  return (
    <View style={{ opacity: 1 }}>
      {/* In production, swap with lucide-react-native icons */}
    </View>
  );
}

const tabStyles = StyleSheet.create({
  icon: { padding: 4, borderRadius: 8 },
  iconFocused: {},
});

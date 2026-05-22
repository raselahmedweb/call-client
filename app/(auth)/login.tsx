import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '../../hooks/useTheme';
import { Spacing, Typography, Radius } from '../../constants/theme';
import { SafeAreaView } from 'react-native-safe-area-context';
import { showMessage } from 'react-native-flash-message';
import { api } from '../../services/api';
import { useAppDispatch } from '../../hooks/redux';
import { setPendingEmail } from '../../store/slices/authSlice';

export default function LoginScreen() {
  const { colors } = useTheme();
  const dispatch = useAppDispatch();
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const s = styles(colors);

  const handleSendOtp = async () => {
    if (!email.trim()) {
      showMessage({ message: 'Enter your email address', type: 'warning' });
      return;
    }

    setIsLoading(true);
    try {
      await api.post('/auth/resend-otp', { email: email.toLowerCase().trim() });
      dispatch(setPendingEmail(email.toLowerCase().trim()));
      router.push({ pathname: '/(auth)/verify-otp', params: { email, mode: 'login' } });
    } catch (err: any) {
      showMessage({ message: err.message ?? 'Something went wrong', type: 'danger' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          <View style={s.header}>
            <View style={[s.logoCircle, { backgroundColor: colors.primary }]}>
              <Text style={s.logoText}>💬</Text>
            </View>
            <Text style={[s.title, { color: colors.text }]}>Welcome back</Text>
            <Text style={[s.subtitle, { color: colors.textSecondary }]}>
              Enter your email to receive a sign-in code
            </Text>
          </View>

          <View style={s.form}>
            <Text style={[s.label, { color: colors.textSecondary }]}>Email address</Text>
            <TextInput
              style={[s.input, { backgroundColor: colors.inputBg, color: colors.text, borderColor: colors.border }]}
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={colors.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <TouchableOpacity
              style={[s.button, { backgroundColor: colors.primary }, isLoading && s.buttonDisabled]}
              onPress={handleSendOtp}
              disabled={isLoading}
              activeOpacity={0.85}
            >
              <Text style={s.buttonText}>{isLoading ? 'Sending…' : 'Send Code'}</Text>
            </TouchableOpacity>
          </View>

          <View style={s.footer}>
            <Text style={[s.footerText, { color: colors.textSecondary }]}>
              Don't have an account?{' '}
            </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
              <Text style={[s.footerLink, { color: colors.primary }]}>Create one</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = (colors: any) =>
  StyleSheet.create({
    container: { flex: 1 },
    scroll: { flexGrow: 1, paddingHorizontal: Spacing.xl, paddingTop: 60 },
    header: { alignItems: 'center', marginBottom: Spacing.xxxl },
    logoCircle: {
      width: 80, height: 80, borderRadius: 40,
      alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.lg,
    },
    logoText: { fontSize: 36 },
    title: { fontSize: Typography.sizes.xxl, fontWeight: Typography.weights.bold, marginBottom: Spacing.sm },
    subtitle: { fontSize: Typography.sizes.md, textAlign: 'center', lineHeight: 22 },
    form: { gap: Spacing.md },
    label: { fontSize: Typography.sizes.sm, fontWeight: Typography.weights.medium, marginBottom: 2 },
    input: {
      height: 52, borderRadius: Radius.md, paddingHorizontal: Spacing.lg,
      fontSize: Typography.sizes.md, borderWidth: 1,
    },
    button: {
      height: 52, borderRadius: Radius.md, alignItems: 'center',
      justifyContent: 'center', marginTop: Spacing.sm,
    },
    buttonDisabled: { opacity: 0.6 },
    buttonText: { color: '#fff', fontSize: Typography.sizes.md, fontWeight: Typography.weights.semibold },
    footer: { flexDirection: 'row', justifyContent: 'center', marginTop: Spacing.xxxl },
    footerText: { fontSize: Typography.sizes.sm },
    footerLink: { fontSize: Typography.sizes.sm, fontWeight: Typography.weights.semibold },
  });

import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { showMessage } from 'react-native-flash-message';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { register } from '../../store/slices/authSlice';
import { useTheme } from '../../hooks/useTheme';
import { Spacing, Typography, Radius } from '../../constants/theme';

export default function RegisterScreen() {
  const { colors } = useTheme();
  const dispatch = useAppDispatch();
  const { isLoading, error } = useAppSelector((s) => s.auth);

  const [form, setForm] = useState({ fullName: '', email: '', phoneNumber: '' });
  const s = styles(colors);

  const set = (key: keyof typeof form) => (val: string) => setForm((f) => ({ ...f, [key]: val }));

  const handleRegister = async () => {
    if (!form.fullName.trim() || !form.email.trim() || !form.phoneNumber.trim()) {
      showMessage({ message: 'All fields are required', type: 'warning' });
      return;
    }

    const result = await dispatch(register({
      fullName: form.fullName.trim(),
      email: form.email.toLowerCase().trim(),
      phoneNumber: form.phoneNumber.trim(),
    }));

    if (register.fulfilled.match(result)) {
      router.push({ pathname: '/(auth)/verify-otp', params: { email: form.email.trim(), mode: 'register' } });
    } else {
      showMessage({ message: result.payload as string ?? 'Registration failed', type: 'danger' });
    }
  };

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={() => router.back()} style={s.back}>
            <Text style={[s.backText, { color: colors.primary }]}>← Back</Text>
          </TouchableOpacity>

          <Text style={[s.title, { color: colors.text }]}>Create account</Text>
          <Text style={[s.subtitle, { color: colors.textSecondary }]}>
            Fill in your details to get started
          </Text>

          <View style={s.form}>
            {[
              { label: 'Full Name', key: 'fullName', placeholder: 'Jane Doe', keyboard: 'default' },
              { label: 'Email', key: 'email', placeholder: 'jane@example.com', keyboard: 'email-address' },
              { label: 'Phone Number', key: 'phoneNumber', placeholder: '+1234567890', keyboard: 'phone-pad' },
            ].map(({ label, key, placeholder, keyboard }) => (
              <View key={key}>
                <Text style={[s.label, { color: colors.textSecondary }]}>{label}</Text>
                <TextInput
                  style={[s.input, { backgroundColor: colors.inputBg, color: colors.text, borderColor: colors.border }]}
                  value={form[key as keyof typeof form]}
                  onChangeText={set(key as keyof typeof form)}
                  placeholder={placeholder}
                  placeholderTextColor={colors.textMuted}
                  keyboardType={keyboard as any}
                  autoCapitalize={key === 'fullName' ? 'words' : 'none'}
                  autoCorrect={false}
                />
              </View>
            ))}

            <TouchableOpacity
              style={[s.button, { backgroundColor: colors.primary }, isLoading && s.buttonDisabled]}
              onPress={handleRegister}
              disabled={isLoading}
              activeOpacity={0.85}
            >
              <Text style={s.buttonText}>{isLoading ? 'Creating account…' : 'Continue'}</Text>
            </TouchableOpacity>
          </View>

          <View style={s.footer}>
            <Text style={[s.footerText, { color: colors.textSecondary }]}>Already have an account? </Text>
            <TouchableOpacity onPress={() => router.replace('/(auth)/login')}>
              <Text style={[s.footerLink, { color: colors.primary }]}>Sign in</Text>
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
    scroll: { flexGrow: 1, paddingHorizontal: Spacing.xl, paddingTop: 20 },
    back: { marginBottom: Spacing.xl },
    backText: { fontSize: Typography.sizes.md },
    title: { fontSize: Typography.sizes.xxl, fontWeight: Typography.weights.bold, marginBottom: Spacing.sm },
    subtitle: { fontSize: Typography.sizes.md, marginBottom: Spacing.xxl, lineHeight: 22 },
    form: { gap: Spacing.md },
    label: { fontSize: Typography.sizes.sm, fontWeight: Typography.weights.medium, marginBottom: 4 },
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
    footer: { flexDirection: 'row', justifyContent: 'center', marginTop: Spacing.xxl },
    footerText: { fontSize: Typography.sizes.sm },
    footerLink: { fontSize: Typography.sizes.sm, fontWeight: Typography.weights.semibold },
  });

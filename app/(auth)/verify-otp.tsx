import { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { showMessage } from 'react-native-flash-message';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { verifyOtp } from '../../store/slices/authSlice';
import { useTheme } from '../../hooks/useTheme';
import { Spacing, Typography, Radius } from '../../constants/theme';
import { api } from '../../services/api';

const OTP_LENGTH = 6;

export default function VerifyOtpScreen() {
  const { email } = useLocalSearchParams<{ email: string }>();
  const { colors } = useTheme();
  const dispatch = useAppDispatch();
  const { isLoading } = useAppSelector((s) => s.auth);

  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [resendTimer, setResendTimer] = useState(60);
  const inputs = useRef<(TextInput | null)[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval>>();

  const s = styles(colors);

  useEffect(() => {
    startTimer();
    return () => clearInterval(timerRef.current);
  }, []);

  const startTimer = () => {
    setResendTimer(60);
    timerRef.current = setInterval(() => {
      setResendTimer((t) => {
        if (t <= 1) { clearInterval(timerRef.current); return 0; }
        return t - 1;
      });
    }, 1000);
  };

  const handleChange = (text: string, index: number) => {
    const digit = text.replace(/\D/g, '').slice(-1);
    const next = [...otp];
    next[index] = digit;
    setOtp(next);
    if (digit && index < OTP_LENGTH - 1) inputs.current[index + 1]?.focus();
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !otp[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const code = otp.join('');
    if (code.length < OTP_LENGTH) {
      showMessage({ message: 'Enter the full 6-digit code', type: 'warning' });
      return;
    }

    const result = await dispatch(verifyOtp({ email, otp: code }));
    if (verifyOtp.rejected.match(result)) {
      showMessage({ message: result.payload as string ?? 'Invalid OTP', type: 'danger' });
      setOtp(Array(OTP_LENGTH).fill(''));
      inputs.current[0]?.focus();
    }
  };

  const handleResend = async () => {
    try {
      await api.post('/auth/resend-otp', { email });
      showMessage({ message: 'New code sent to your email', type: 'success' });
      startTimer();
    } catch (err: any) {
      showMessage({ message: err.message, type: 'danger' });
    }
  };

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <View style={s.inner}>
          <TouchableOpacity onPress={() => router.back()} style={s.back}>
            <Text style={[s.backText, { color: colors.primary }]}>← Back</Text>
          </TouchableOpacity>

          <Text style={[s.title, { color: colors.text }]}>Verify your email</Text>
          <Text style={[s.subtitle, { color: colors.textSecondary }]}>
            We sent a 6-digit code to{'\n'}
            <Text style={{ color: colors.text, fontWeight: Typography.weights.semibold }}>{email}</Text>
          </Text>

          <View style={s.otpRow}>
            {Array.from({ length: OTP_LENGTH }).map((_, i) => (
              <TextInput
                key={i}
                ref={(ref) => { inputs.current[i] = ref; }}
                style={[
                  s.otpInput,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: otp[i] ? colors.primary : colors.border,
                    color: colors.text,
                  },
                ]}
                value={otp[i]}
                onChangeText={(t) => handleChange(t, i)}
                onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, i)}
                keyboardType="number-pad"
                maxLength={1}
                textAlign="center"
                selectTextOnFocus
              />
            ))}
          </View>

          <TouchableOpacity
            style={[s.button, { backgroundColor: colors.primary }, isLoading && s.buttonDisabled]}
            onPress={handleVerify}
            disabled={isLoading}
          >
            <Text style={s.buttonText}>{isLoading ? 'Verifying…' : 'Verify'}</Text>
          </TouchableOpacity>

          <View style={s.resendRow}>
            {resendTimer > 0 ? (
              <Text style={[s.resendText, { color: colors.textMuted }]}>
                Resend code in {resendTimer}s
              </Text>
            ) : (
              <TouchableOpacity onPress={handleResend}>
                <Text style={[s.resendLink, { color: colors.primary }]}>Resend code</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = (colors: any) =>
  StyleSheet.create({
    container: { flex: 1 },
    inner: { flex: 1, paddingHorizontal: Spacing.xl, paddingTop: 20 },
    back: { marginBottom: Spacing.xl },
    backText: { fontSize: Typography.sizes.md },
    title: { fontSize: Typography.sizes.xxl, fontWeight: Typography.weights.bold, marginBottom: Spacing.sm },
    subtitle: { fontSize: Typography.sizes.md, lineHeight: 24, marginBottom: Spacing.xxxl },
    otpRow: { flexDirection: 'row', gap: Spacing.sm, justifyContent: 'center', marginBottom: Spacing.xxl },
    otpInput: {
      width: 48, height: 56, borderRadius: Radius.md, borderWidth: 2,
      fontSize: Typography.sizes.xl, fontWeight: Typography.weights.bold,
    },
    button: {
      height: 52, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center',
    },
    buttonDisabled: { opacity: 0.6 },
    buttonText: { color: '#fff', fontSize: Typography.sizes.md, fontWeight: Typography.weights.semibold },
    resendRow: { alignItems: 'center', marginTop: Spacing.xl },
    resendText: { fontSize: Typography.sizes.sm },
    resendLink: { fontSize: Typography.sizes.sm, fontWeight: Typography.weights.semibold },
  });

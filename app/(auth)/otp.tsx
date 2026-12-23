import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import Toast from 'react-native-toast-message';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { useRequestOtp, useVerifyOtp } from '@/features/auth/api';
import { otpSchema, type OtpForm } from '@/features/auth/schemas';
import { registerForPushNotifications } from '@/features/notifications/notifications';
import { useAuth } from '@/store/auth';
import { useSettings } from '@/store/settings';
import { getErrorMessage } from '@/utils/errors';

const RESEND_AFTER = 30;

/** "/otp?phone=01…": verify code -> signIn(). The (auth) layout then redirects. */
export default function Otp() {
  const { phone } = useLocalSearchParams<{ phone: string }>();
  const { t } = useTranslation();
  const verify = useVerifyOtp();
  const resend = useRequestOtp();
  const signIn = useAuth((s) => s.signIn);
  const [seconds, setSeconds] = useState(RESEND_AFTER);

  // Countdown timer. Always clean up intervals when the screen closes.
  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setInterval(() => setSeconds((s) => s - 1), 1000);
    return () => clearInterval(timer);
  }, [seconds]);

  const { control, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<OtpForm>({
    resolver: zodResolver(otpSchema),
    defaultValues: { code: '' },
  });

  const onSubmit = async ({ code }: OtpForm) => {
    try {
      const { accessToken, refreshToken, user } = await verify.mutateAsync({ phone, code });
      await signIn({ accessToken, refreshToken }, user);
      if (useSettings.getState().notificationsEnabled) void registerForPushNotifications();
    } catch (e) {
      setError('code', { message: getErrorMessage(e) });
    }
  };

  const onResend = async () => {
    try {
      await resend.mutateAsync(phone);
      setSeconds(RESEND_AFTER);
      Toast.show({ type: 'success', text1: t('auth.codeSent') });
    } catch (e) {
      Toast.show({ type: 'error', text1: getErrorMessage(e) });
    }
  };

  return (
    <Screen keyboard scroll edges={['top', 'bottom']}>
      <View style={styles.gap}>
        <AppText variant="title">{t('auth.otpTitle')}</AppText>
        <AppText tone="muted">{t('auth.otpSubtitle', { phone })}</AppText>
      </View>
      <Controller
        control={control}
        name="code"
        render={({ field: { value, onChange } }) => (
          <TextField
            label={t('auth.codeLabel')}
            value={value}
            onChangeText={(v) => {
              onChange(v);
              if (v.length === 6) void handleSubmit(onSubmit)(); // auto-submit
            }}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="sms-otp"
            maxLength={6}
            autoFocus
            error={errors.code?.message}
            testID="otp-code"
          />
        )}
      />
      <Button title={t('auth.verify')} onPress={handleSubmit(onSubmit)} loading={isSubmitting} testID="otp-submit" />
      <Pressable onPress={onResend} disabled={seconds > 0 || resend.isPending} hitSlop={8} accessibilityRole="button">
        <AppText tone={seconds > 0 ? 'muted' : 'primary'} center variant="label">
          {seconds > 0 ? t('auth.resendIn', { seconds }) : t('auth.resend')}
        </AppText>
      </Pressable>
      <AppText variant="caption" tone="muted" center>
        {t('auth.demoHint')}
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({ gap: { gap: 6, marginTop: 24 } });

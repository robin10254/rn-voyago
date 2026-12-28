import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Keyboard, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Logo } from '@/components/Logo';
import { PhotoHero, heroText } from '@/components/PhotoHero';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { useRequestOtp } from '@/features/auth/api';
import { loginSchema, type LoginForm } from '@/features/auth/schemas';
import { getErrorMessage } from '@/utils/errors';

/** "/login": phone number -> request OTP -> /otp */
export default function Login() {
  const { t } = useTranslation();
  const requestOtp = useRequestOtp();
  const { control, handleSubmit, formState: { errors, isSubmitting }, setError } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { phone: '' },
  });

  const onSubmit = async ({ phone }: LoginForm) => {
    Keyboard.dismiss();
    try {
      await requestOtp.mutateAsync(phone);
      router.push({ pathname: '/otp', params: { phone } });
    } catch (e) {
      setError('phone', { message: getErrorMessage(e) });
    }
  };

  return (
    <Screen keyboard edges={['bottom']}>
      {/* Tap outside the input to close the keyboard (native only: on web, a click
          on the input bubbles up here and Keyboard.dismiss() blurs it right away) */}
      <Pressable style={styles.flex} onPress={Platform.OS === 'web' ? undefined : Keyboard.dismiss} accessible={false}>
        <PhotoHero photo="login" extraTop={52} contentStyle={styles.hero}>
          <Logo />
          <AppText variant="display" style={heroText.title}>
            Voyago
          </AppText>
          <AppText style={heroText.soft}>{t('auth.subtitle')}</AppText>
        </PhotoHero>

        <Animated.View entering={FadeInDown.duration(400)} style={styles.form}>
          <AppText variant="title">{t('auth.welcome')}</AppText>
          <Controller
            control={control}
            name="phone"
            render={({ field: { value, onChange, onBlur } }) => (
              <TextField
                label={t('auth.phoneLabel')}
                placeholder={t('auth.phonePlaceholder')}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                keyboardType="phone-pad"
                textContentType="telephoneNumber"
                autoComplete="tel"
                maxLength={11}
                returnKeyType="done"
                onSubmitEditing={() => void handleSubmit(onSubmit)()}
                error={errors.phone?.message}
                icon="call-outline"
                testID="login-phone"
              />
            )}
          />
          <Button
            title={t('auth.sendCode')}
            onPress={handleSubmit(onSubmit)}
            loading={isSubmitting}
            testID="login-submit"
          />
          <AppText variant="caption" tone="muted" center>
            {t('auth.demoHint')}
          </AppText>
        </Animated.View>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { paddingHorizontal: 28, paddingBottom: 36, gap: 6 },
  white: { color: '#fff' },
  form: { padding: 24, gap: 16 },
});

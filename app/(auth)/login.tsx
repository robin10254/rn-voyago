import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Keyboard, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Logo } from '@/components/Logo';
import { PhotoHero, heroText } from '@/components/PhotoHero';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { useRequestOtp } from '@/features/auth/api';
import { loginSchema, type LoginForm } from '@/features/auth/schemas';
import { useTheme } from '@/hooks/useTheme';
import { getErrorMessage } from '@/utils/errors';

type IconName = keyof typeof Ionicons.glyphMap;

/**
 * "/login": phone number -> request OTP -> /otp
 * Layout: photo hero, then a rounded sheet that overlaps it (form, demo hint,
 * what the app does, privacy note). Scrolls on small phones and with the keyboard open.
 */
export default function Login() {
  const { t } = useTranslation();
  const { c, radius } = useTheme();
  const requestOtp = useRequestOtp();
  // Short phones (iPhone SE): smaller photo so the form stays above the fold
  const compact = useWindowDimensions().height < 700;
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

  const features: { icon: IconName; label: string }[] = [
    { icon: 'airplane', label: t('home.flights') },
    { icon: 'bed', label: t('home.hotels') },
    { icon: 'wallet', label: t('tabs.wallet') },
  ];

  return (
    <Screen keyboard edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.grow}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Tap outside the input to close the keyboard (native only: on web, a click
            on the input bubbles up here and Keyboard.dismiss() blurs it right away) */}
        <Pressable style={styles.grow} onPress={Platform.OS === 'web' ? undefined : Keyboard.dismiss} accessible={false}>
          <PhotoHero
            photo="login"
            extraTop={compact ? 4 : 40}
            style={styles.heroBox}
            contentStyle={[styles.hero, compact && styles.heroCompact]}
          >
            <Logo />
            <AppText variant="display" style={heroText.title}>
              Voyago
            </AppText>
            <AppText style={heroText.soft}>{t('auth.subtitle')}</AppText>
          </PhotoHero>

          {/* Sheet: rises over the photo */}
          <Animated.View
            entering={FadeInDown.duration(450)}
            style={[styles.sheet, { backgroundColor: c.card, borderColor: c.border }]}
          >
            <View style={[styles.badge, { backgroundColor: c.primarySoft, borderRadius: radius.pill }]}>
              <Ionicons name="shield-checkmark" size={14} color={c.primary} />
              <AppText variant="caption" tone="primary">
                {t('auth.secureBadge')}
              </AppText>
            </View>

            <View style={styles.titleBlock}>
              <AppText variant="title">{t('auth.welcome')}</AppText>
              <AppText tone="muted">{t('auth.welcomeHint')}</AppText>
            </View>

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

            <Button title={t('auth.sendCode')} onPress={handleSubmit(onSubmit)} loading={isSubmitting} testID="login-submit" />

            <View style={[styles.demo, { borderColor: c.border, borderRadius: radius.md }]}>
              <Ionicons name="information-circle-outline" size={18} color={c.textMuted} />
              <AppText variant="caption" tone="muted">
                {t('auth.demoHint')}
              </AppText>
            </View>

            <View style={styles.spacer} />

            {/* What you get */}
            <Animated.View entering={FadeIn.delay(250).duration(400)} style={styles.features}>
              {features.map((f) => (
                <View key={f.icon} style={styles.feature}>
                  <View style={[styles.featureIcon, { backgroundColor: c.primarySoft, borderRadius: radius.md }]}>
                    <Ionicons name={f.icon} size={20} color={c.primary} />
                  </View>
                  <AppText variant="caption" tone="muted" center numberOfLines={1}>
                    {f.label}
                  </AppText>
                </View>
              ))}
            </Animated.View>

            <View style={styles.privacy}>
              <Ionicons name="lock-closed" size={12} color={c.textMuted} />
              <AppText variant="caption" tone="muted" center>
                {t('auth.privacy')}
              </AppText>
            </View>
          </Animated.View>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grow: { flexGrow: 1 },
  // The sheet covers the bottom corners, so the photo stays square there
  heroBox: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  hero: { paddingHorizontal: 28, paddingBottom: 64, gap: 6 },
  heroCompact: { paddingBottom: 48, gap: 2 },
  sheet: {
    flexGrow: 1,
    marginTop: -32,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 20,
    gap: 16,
  },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5 },
  titleBlock: { gap: 4 },
  demo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderStyle: 'dashed',
    paddingVertical: 10,
  },
  spacer: { flexGrow: 1, minHeight: 8 },
  features: { flexDirection: 'row', justifyContent: 'space-around' },
  feature: { alignItems: 'center', gap: 6, flex: 1 },
  featureIcon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  privacy: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
});

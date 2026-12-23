import * as ScreenCapture from 'expo-screen-capture';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Platform } from 'react-native';

/**
 * Block screenshots / screen recording while this screen is focused
 * (wallet balance, send money, receipts). Android shows a black image,
 * iOS hides the content in recordings.
 */
export function useSecureScreen(key: string) {
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS === 'web') return;
      void ScreenCapture.preventScreenCaptureAsync(key);
      return () => {
        void ScreenCapture.allowScreenCaptureAsync(key);
      };
    }, [key]),
  );
}

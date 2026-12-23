import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Alert, BackHandler } from 'react-native';

/**
 * Android hardware back button: ask before leaving (e.g. during payment).
 * iOS has no back button; we disable the swipe-back gesture on that screen instead.
 */
export function useConfirmLeave(enabled: boolean, title: string, message: string, onLeave: () => void) {
  useFocusEffect(
    useCallback(() => {
      if (!enabled) return;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        Alert.alert(title, message, [
          { text: 'Stay', style: 'cancel' },
          { text: 'Leave', style: 'destructive', onPress: onLeave },
        ]);
        return true; // we handled it, don't go back
      });
      return () => sub.remove();
    }, [enabled, title, message, onLeave]),
  );
}

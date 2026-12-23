import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type RefreshControlProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/useTheme';

type Props = {
  children: ReactNode;
  /** Wrap in a ScrollView (forms, details). Lists should NOT scroll: use FlatList instead. */
  scroll?: boolean;
  /** Push content up when the keyboard opens (forms). */
  keyboard?: boolean;
  /** Which sides need safe-area padding. Screens under a header usually skip 'top'. */
  edges?: Edge[];
  refreshControl?: React.ReactElement<RefreshControlProps>;
  contentStyle?: StyleProp<ViewStyle>;
  footer?: ReactNode;
};

/**
 * Standard screen wrapper:
 *  - SafeAreaView keeps content away from the notch / home indicator
 *  - KeyboardAvoidingView: iOS "padding", Android "height"
 *  - keyboardShouldPersistTaps="handled": tapping a button while the keyboard
 *    is open triggers the button (instead of only closing the keyboard)
 */
export function Screen({ children, scroll, keyboard, edges = ['bottom'], refreshControl, contentStyle, footer }: Props) {
  const { c, space } = useTheme();

  const body = scroll ? (
    <ScrollView
      contentContainerStyle={[{ padding: space.md, gap: space.md }, contentStyle]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flex, contentStyle]}>{children}</View>
  );

  const content = (
    <>
      {body}
      {footer && <View style={[styles.footer, { borderTopColor: c.border, backgroundColor: c.card }]}>{footer}</View>}
    </>
  );

  return (
    <SafeAreaView edges={edges} style={[styles.flex, { backgroundColor: c.bg }]}>
      {keyboard ? (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
        >
          {content}
        </KeyboardAvoidingView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  footer: { padding: 16, borderTopWidth: StyleSheet.hairlineWidth },
});

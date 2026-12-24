import { Ionicons } from '@expo/vector-icons';
import { forwardRef, useState } from 'react';
import { Platform, StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { MIN_TOUCH } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

import { AppText } from './AppText';

type Props = TextInputProps & {
  label: string;
  error?: string;
  icon?: keyof typeof Ionicons.glyphMap;
};

/**
 * Themed TextInput with label + error. forwardRef so a form can move focus:
 * returnKeyType="next" + onSubmitEditing={() => nextRef.current?.focus()}
 */
export const TextField = forwardRef<TextInputInstance, Props>(function TextField(
  { label, error, icon, style, onFocus, onBlur, ...rest },
  ref,
) {
  const { c, radius, fonts } = useTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? c.danger : focused ? c.primary : c.border;

  return (
    <View style={styles.wrap}>
      <AppText variant="label" tone={error ? 'danger' : focused ? 'primary' : 'muted'} nativeID={`${label}-label`}>
        {label}
      </AppText>
      <View
        style={[
          styles.box,
          { borderColor, borderRadius: radius.md, backgroundColor: c.card },
          // Web: soft focus ring around the whole box (replaces the browser's outline)
          focused && Platform.OS === 'web' && { boxShadow: `0 0 0 3px ${c.primarySoft}` },
        ]}
      >
        {icon && <Ionicons name={icon} size={18} color={focused ? c.primary : c.textMuted} />}
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          accessibilityLabelledBy={`${label}-label`}
          placeholderTextColor={c.textMuted}
          style={[styles.input, { color: c.text, fontFamily: fonts.regular }, style]}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...rest}
        />
      </View>
      {!!error && (
        <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  box: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, paddingHorizontal: 12, minHeight: MIN_TOUCH + 4 },
  input: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 10,
    // Web: the browser draws its own focus outline INSIDE our box (double border).
    // The box border + ring above already show focus, so turn the outline off.
    // outlineStyle 'none' is needed: Chrome's "outline-style: auto" ignores outline-width.
    ...Platform.select({ web: { outlineWidth: 0, outlineStyle: 'none' } as object }),
  },
});

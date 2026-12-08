import React from 'react';
import {
  Platform,
  Text as RNText,
  TextInput as RNTextInput,
  StyleSheet,
  type TextProps,
  type TextInputProps,
  type StyleProp,
  type TextStyle,
} from 'react-native';
import { cssInterop } from 'nativewind';

/**
 * Font family loaded in App.tsx.
 *  - Poppins → the single app typeface (headings, body and UI)
 */
export const FONTS = {
  headingRegular: 'Poppins_400Regular',
  headingSemiBold: 'Poppins_600SemiBold',
  headingBold: 'Poppins_700Bold',
  headingBlack: 'Poppins_800ExtraBold',

  bodyRegular: 'Poppins_400Regular',
  bodyMedium: 'Poppins_500Medium',
  bodySemiBold: 'Poppins_600SemiBold',
  bodyBold: 'Poppins_700Bold',

  uiRegular: 'Poppins_400Regular',
  uiMedium: 'Poppins_500Medium',
  uiSemiBold: 'Poppins_600SemiBold',
  uiBold: 'Poppins_700Bold',
  uiExtraBold: 'Poppins_800ExtraBold',
} as const;

function numericWeight(weight: TextStyle['fontWeight']): number {
  if (weight == null) return 400;
  if (typeof weight === 'number') return weight;
  if (weight === 'bold') return 700;
  if (weight === 'normal') return 400;
  const n = parseInt(weight, 10);
  return Number.isNaN(n) ? 400 : n;
}

/**
 * Pick the Poppins weight based on the text's fontWeight.
 * Returns null when the style already sets an explicit fontFamily,
 * so callers can always opt out.
 */
function resolveFont(
  flat: TextStyle,
): { fontFamily: string; fontWeight: 'normal' } | null {
  if (flat.fontFamily) return null;

  const weight = numericWeight(flat.fontWeight);

  let fontFamily: string;

  // Headings, body and UI all use Poppins; the weight picks the file.
  if (weight >= 800) {
    fontFamily = FONTS.uiExtraBold;
  } else if (weight >= 700) {
    fontFamily = FONTS.bodyBold;
  } else if (weight >= 600) {
    fontFamily = FONTS.bodySemiBold;
  } else if (weight >= 500) {
    fontFamily = FONTS.bodyMedium;
  } else {
    fontFamily = FONTS.bodyRegular;
  }

  // Static font files already encode the weight, so neutralise fontWeight
  // to avoid the platform synthesising an extra bold.
  return { fontFamily, fontWeight: 'normal' };
}

function flatten(style: StyleProp<TextStyle>): TextStyle {
  return (StyleSheet.flatten(style) || {}) as TextStyle;
}

type WithClassName<P> = P & { className?: string };

const BaseText = React.forwardRef<any, WithClassName<TextProps>>(
  ({ className: _className, ...props }, ref) => {
    const flat = flatten(props.style);
    const resolved = resolveFont(flat);
    const fixSpacing =
      resolved && flat.letterSpacing != null && flat.letterSpacing < 0
        ? { ...resolved, letterSpacing: 0 }
        : resolved;
    return (
      <RNText
        ref={ref}
        textBreakStrategy={Platform.OS === 'android' ? 'simple' : undefined}
        {...props}
        style={fixSpacing ? [props.style, fixSpacing] : props.style}
      />
    );
  },
);
BaseText.displayName = 'BaseText';

const BaseTextInput = React.forwardRef<any, WithClassName<TextInputProps>>(
  ({ className: _className, ...props }, ref) => {
    const flat = flatten(props.style);
    // Inputs use Poppins unless a font family is explicitly provided.
    const resolved = flat.fontFamily
      ? null
      : { fontFamily: FONTS.bodyMedium, fontWeight: 'normal' as const };
    return (
      <RNTextInput
        ref={ref}
        {...props}
        style={resolved ? [props.style, resolved] : props.style}
      />
    );
  },
);
BaseTextInput.displayName = 'BaseTextInput';

// Register className → style so NativeWind keeps working on these custom
// components exactly like it does on the built-in ones.
export const Text = cssInterop(BaseText, { className: 'style' }) as unknown as typeof RNText;
export const TextInput = cssInterop(BaseTextInput, {
  className: 'style',
}) as unknown as typeof RNTextInput;

export default Text;

import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './AppText';
import { palette, fontSize } from './tokens';

interface ScreenHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  /** Right side node — avatar, back button, action. */
  right?: React.ReactNode;
  /** Chip under the title. */
  badge?: React.ReactNode;
}

/** Standard light screen header: eyebrow, title, subtitle, right slot. */
export default function ScreenHeader({ eyebrow, title, subtitle, right, badge }: ScreenHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        paddingTop: Math.max(insets.top, 20),
        paddingHorizontal: 24,
        paddingBottom: 20,
      }}
    >
      <View className="flex-row items-center justify-between">
        <View className="flex-1 mr-4">
          {eyebrow ? (
            <Text
              style={{ fontSize: fontSize.small, color: palette.subtle }}
              className="font-bold uppercase tracking-[2px]"
            >
              {eyebrow}
            </Text>
          ) : null}

          <Text
            className="font-black tracking-tight mt-1"
            style={{ fontSize: fontSize.hero, color: palette.navy }}
            numberOfLines={1}
          >
            {title}
          </Text>

          {subtitle ? (
            <Text
              className="font-bold mt-1"
              style={{ fontSize: fontSize.small, color: palette.muted }}
            >
              {subtitle}
            </Text>
          ) : null}

          {badge ? <View className="self-start mt-3">{badge}</View> : null}
        </View>

        {right}
      </View>
    </View>
  );
}

/** Small pill used in headers (role chip, status). */
export function HeaderPill({
  label,
  icon,
  tint = '#EEF2FF',
  color = palette.navy,
}: {
  label: string;
  icon?: React.ReactNode;
  tint?: string;
  color?: string;
}) {
  return (
    <View
      className="flex-row items-center px-3 py-1.5 rounded-full"
      style={{ backgroundColor: tint }}
    >
      {icon}
      <Text
        className={`font-bold uppercase tracking-widest ${icon ? 'ml-1.5' : ''}`}
        style={{ fontSize: fontSize.tiny, color }}
      >
        {label}
      </Text>
    </View>
  );
}

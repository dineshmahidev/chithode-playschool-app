import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { Text } from './AppText';
import { palette, fontSize } from './tokens';

interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  trailing?: React.ReactNode;
}

/** Section title row used above every card group. */
export default function SectionHeader({ title, actionLabel, onAction, trailing }: SectionHeaderProps) {
  return (
    <View className="flex-row items-center justify-between mb-3">
      <Text
        className="font-black tracking-tight"
        style={{ fontSize: fontSize.section, color: palette.navy }}
      >
        {title}
      </Text>

      {trailing}

      {actionLabel ? (
        <TouchableOpacity onPress={onAction} disabled={!onAction}>
          <Text
            className="font-black uppercase tracking-widest"
            style={{ fontSize: fontSize.micro, color: palette.amber }}
          >
            {actionLabel}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

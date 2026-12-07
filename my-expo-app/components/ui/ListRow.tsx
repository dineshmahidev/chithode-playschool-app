import React from 'react';
import { ImageSourcePropType, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from './AppText';
import StickerIcon from './StickerIcon';
import { palette, fontSize } from './tokens';

interface ListRowProps {
  icon: ImageSourcePropType | 'chevron';
  title: string;
  subtitle?: string;
  tint?: string;
  onPress?: () => void;
  /** Hide the bottom divider (last row). */
  last?: boolean;
  right?: React.ReactNode;
}

/** Row with sticker icon, title/subtitle and chevron, separated by a divider. */
export default function ListRow({ icon, title, subtitle, tint, onPress, last, right }: ListRowProps) {
  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={onPress}
      className={`flex-row items-center py-3 ${last ? '' : 'border-b'}`}
      style={{ borderBottomColor: palette.divider }}
    >
      {icon === 'chevron' ? null : <StickerIcon source={icon} tint={tint} />}

      <View className={`flex-1 ${icon === 'chevron' ? '' : 'ml-3'}`}>
        <Text
          className="font-black tracking-tight"
          style={{ fontSize: fontSize.body, color: palette.navy }}
          numberOfLines={1}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            className="font-bold mt-0.5"
            style={{ fontSize: fontSize.micro, color: palette.muted }}
            numberOfLines={1}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>

      {right ?? <MaterialCommunityIcons name="chevron-right" size={20} color={palette.chevron} />}
    </TouchableOpacity>
  );
}

interface ActionTileProps {
  icon: ImageSourcePropType;
  label: string;
  caption?: string;
  tint?: string;
  onPress?: () => void;
  className?: string;
}

/** Square-ish tile with sticker icon + label, used in home/quick-action grids. */
export function ActionTile({ icon, label, caption, tint, onPress, className = '' }: ActionTileProps) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      className={`bg-white border rounded-[18px] p-3.5 ${className}`}
      style={{
        borderColor: palette.border,
        shadowColor: '#0F172A',
        shadowOpacity: 0.04,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 3 },
        elevation: 2,
      }}
    >
      <StickerIcon source={icon} tint={tint} box={40} size={26} />
      <Text
        className="font-black tracking-tight mt-2.5"
        style={{ fontSize: fontSize.small, color: palette.navy }}
        numberOfLines={2}
      >
        {label}
      </Text>
      {caption ? (
        <Text
          className="font-bold mt-0.5"
          style={{ fontSize: fontSize.micro, color: palette.subtle }}
          numberOfLines={1}
        >
          {caption}
        </Text>
      ) : null}
    </TouchableOpacity>
  );
}

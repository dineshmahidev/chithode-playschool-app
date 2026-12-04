import React from 'react';
import { Image, ImageSourcePropType, View } from 'react-native';
import { radius } from './tokens';

interface StickerIconProps {
  source: ImageSourcePropType;
  /** Rendered sticker size inside the tile. */
  size?: number;
  /** Tile size (the pastel rounded square behind the sticker). */
  box?: number;
  tint?: string;
}

/** Sticker image inside a pastel rounded tile — the app-wide icon style. */
export default function StickerIcon({
  source,
  size = 28,
  box = 44,
  tint = '#EEF2FF',
}: StickerIconProps) {
  return (
    <View
      style={{
        width: box,
        height: box,
        borderRadius: radius.icon,
        backgroundColor: tint,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Image source={source} style={{ width: size, height: size }} resizeMode="contain" />
    </View>
  );
}

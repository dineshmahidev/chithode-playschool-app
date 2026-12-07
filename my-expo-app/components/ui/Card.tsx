import React from 'react';
import { View, ViewProps } from 'react-native';
import { palette, radius, cardShadow } from './tokens';

interface CardProps extends ViewProps {
  className?: string;
  padded?: boolean;
}

/** White container card used for every grouped section in the app. */
export default function Card({ children, className = '', padded = true, style, ...rest }: CardProps) {
  return (
    <View
      {...rest}
      className={`bg-white border ${className}`}
      style={[
        {
          borderRadius: radius.card,
          borderColor: palette.border,
          padding: padded ? 16 : 0,
          overflow: 'hidden',
        },
        cardShadow,
        style,
      ]}
    >
      {children}
    </View>
  );
}

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../contexts/ThemeContext';

/**
 * Shared 2-bubble aurora glow background (indigo top-left + amber top-right).
 * Renders in light mode; returns null in dark mode.
 */
export default function AuroraBackground() {
  const { theme } = useTheme();
  if (theme === 'dark') return null;

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <LinearGradient
        colors={['#F4F7FF', '#FAFAF8', '#FAFAF8']}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={{
          position: 'absolute',
          top: -70,
          left: -90,
          width: 280,
          height: 280,
          borderRadius: 140,
          overflow: 'hidden',
          opacity: 0.85,
        }}
      >
        <LinearGradient
          colors={['rgba(129,140,248,0.55)', 'rgba(129,140,248,0)']}
          start={{ x: 0.2, y: 0.2 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </View>
      <View
        style={{
          position: 'absolute',
          top: 40,
          right: -110,
          width: 300,
          height: 300,
          borderRadius: 150,
          overflow: 'hidden',
          opacity: 0.8,
        }}
      >
        <LinearGradient
          colors={['rgba(251,191,36,0.35)', 'rgba(251,191,36,0)']}
          start={{ x: 0.8, y: 0.2 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </View>
      <LinearGradient
        colors={['rgba(250,250,248,0)', 'rgba(250,250,248,0.85)', '#FAFAF8']}
        style={{ position: 'absolute', top: 240, left: 0, right: 0, height: 320 }}
      />
    </View>
  );
}


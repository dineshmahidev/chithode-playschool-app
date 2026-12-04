import React from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

/**
 * Full aurora glow background from AdminAccountScreen —
 * layered fading gradient ribbons + glow blobs for Home, Quick Action, and Account screens.
 */
export default function RoleAuroraBackground() {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <LinearGradient
        colors={['#F4F7FF', '#FAFAF8', '#FAFAF8']}
        style={StyleSheet.absoluteFill}
      />

      {/* ── Soft glow blobs (depth) ── */}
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
          colors={['rgba(52,211,153,0.45)', 'rgba(52,211,153,0)']}
          start={{ x: 0.8, y: 0.2 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </View>
      <View
        style={{
          position: 'absolute',
          top: 170,
          left: 60,
          width: 240,
          height: 240,
          borderRadius: 120,
          overflow: 'hidden',
          opacity: 0.7,
        }}
      >
        <LinearGradient
          colors={['rgba(251,191,36,0.4)', 'rgba(251,191,36,0)']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </View>

      {/* ── Aurora ribbons ── */}
      <LinearGradient
        colors={['rgba(199,210,254,0)', 'rgba(199,210,254,0.85)', 'rgba(199,210,254,0)']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={{
          position: 'absolute',
          top: 30,
          left: -80,
          right: -80,
          height: 280,
          transform: [{ rotate: '-14deg' }],
        }}
      />

      <LinearGradient
        colors={['rgba(167,243,208,0)', 'rgba(167,243,208,0.8)', 'rgba(167,243,208,0)']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={{
          position: 'absolute',
          top: 180,
          left: -60,
          right: -100,
          height: 240,
          transform: [{ rotate: '10deg' }],
        }}
      />

      <LinearGradient
        colors={['rgba(253,230,138,0)', 'rgba(253,230,138,0.7)', 'rgba(253,230,138,0)']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={{
          position: 'absolute',
          top: -30,
          left: -40,
          right: -120,
          height: 220,
          transform: [{ rotate: '18deg' }],
        }}
      />

      <LinearGradient
        colors={['rgba(196,181,253,0)', 'rgba(196,181,253,0.65)', 'rgba(196,181,253,0)']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={{
          position: 'absolute',
          top: 110,
          left: -100,
          right: -60,
          height: 200,
          transform: [{ rotate: '-22deg' }],
        }}
      />

      <LinearGradient
        colors={['rgba(125,211,252,0)', 'rgba(125,211,252,0.6)', 'rgba(125,211,252,0)']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={{
          position: 'absolute',
          top: 240,
          left: -70,
          right: -70,
          height: 190,
          transform: [{ rotate: '6deg' }],
        }}
      />

      {/* Fade into the page background below the header */}
      <LinearGradient
        colors={['rgba(250,250,248,0)', 'rgba(250,250,248,0.7)', 'rgba(250,250,248,0.95)', '#FAFAF8']}
        style={{ position: 'absolute', top: 280, left: 0, right: 0, height: 420 }}
      />
    </View>
  );
}

import React from 'react';
import { StatusBar } from 'expo-status-bar';

/**
 * Transparent status bar (dark icons) used app-wide — no background colour.
 * Rendered once at the app root, and again inside fullscreen Modals
 * (each Modal is its own native window).
 */
export default function AppStatusBar() {
  return <StatusBar style="dark" backgroundColor="transparent" translucent />;
}

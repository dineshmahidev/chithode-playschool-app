import React from 'react';
import './global.css';
import { BackHandler, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';

// App font: Poppins (expo-google-fonts)
import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  Poppins_800ExtraBold,
} from '@expo-google-fonts/poppins';

import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import AppNavigator from './navigation/AppNavigator';
import AppStatusBar from './components/ui/AppStatusBar';

const AppContent = () => (
  <View style={{ flex: 1 }}>
    <AuthProvider>
      <AppNavigator />
    </AuthProvider>
    {/* Transparent status bar — every screen, every role */}
    <AppStatusBar />
  </View>
);

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
    Poppins_800ExtraBold,
  });

  // Hide the native splash screen once the fonts are ready.
  React.useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch((e) => console.warn(e));
    }
  }, [fontsLoaded, fontError]);

  // Handle hardware back button to prevent app from closing
  React.useEffect(() => {
    const backAction = () => {
      // Let the navigation handle the back action
      // This prevents the app from closing when back is pressed
      return false; // Return false to let the navigation handle it
    };

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction,
    );

    return () => backHandler.remove();
  }, []);

  // Keep the splash screen up until fonts are loaded (or failed).
  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppContent />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

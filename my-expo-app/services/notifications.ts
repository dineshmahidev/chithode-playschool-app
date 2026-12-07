import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import api from '../services/api';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export interface PushRegistrationResult {
  token?: string;
  error?: string;
}

async function ensureAndroidChannel() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }
}

/**
 * Full push-registration flow with a readable reason on failure.
 * Used by the "Send Test Notification" button so the user can see exactly
 * why a device is not receiving pushes (emulator, permission, FCM, etc.).
 */
export async function getPushRegistrationResult(): Promise<PushRegistrationResult> {
  try {
    await ensureAndroidChannel();
  } catch (e) {
    // Channel setup is best-effort; token registration can still proceed.
  }

  if (!Device.isDevice) {
    return {
      error: 'Push notifications require a physical device. Emulators cannot receive them.',
    };
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== 'granted') {
    return {
      error: 'Notification permission was not granted. Enable notifications for CHK in system settings.',
    };
  }

  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) {
    return { error: 'EAS projectId is missing. Add expo.extra.eas.projectId in app.json.' };
  }

  try {
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    console.log('Expo Push Token:', token);
    return { token };
  } catch (e: any) {
    console.error('Error getting push token', e);
    return {
      error: e?.message
        ? `Could not get push token: ${e.message}`
        : 'Could not get push token. Check Android FCM / google-services configuration.',
    };
  }
}

export async function registerForPushNotificationsAsync() {
  const { token, error } = await getPushRegistrationResult();
  if (error) {
    console.warn('[push]', error);
  }
  return token;
}

export async function savePushToken(token: string) {
  try {
    const response = await api.post('/update-push-token', {
      push_token: token,
    });
    console.log('Push token saved to backend:', response.data);
    return true;
  } catch (error) {
    console.error('Error saving push token:', error);
    return false;
  }
}

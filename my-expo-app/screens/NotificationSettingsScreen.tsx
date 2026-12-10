import React, { useState, useRef } from 'react';
import { View, TouchableOpacity, ScrollView, Animated, Switch, ActivityIndicator, Alert, Dimensions, Image } from 'react-native';
import { Text } from '../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import Card from '../components/ui/Card';
import ScreenHeader from '../components/ui/ScreenHeader';
import SectionHeader from '../components/ui/SectionHeader';
import StickerIcon from '../components/ui/StickerIcon';
import AuroraBackground from '../components/ui/AuroraBackground';
import { palette, fontSize } from '../components/ui/tokens';

const BELL = require('../assets/icons/bell (1).webp');
const WALLET = require('../assets/icons/wallet.webp');
const NOTE_BOOK = require('../assets/icons/note-book.webp');
const FAMILY = require('../assets/icons/family.webp');

const { width } = Dimensions.get('window');

interface NotificationSettings {
  enabled: boolean;
  payment: boolean;
  attendance: boolean;
  activity: boolean;
}

export default function NotificationSettingsScreen({ navigation }: any) {
  const { user, updateNotificationSettings } = useAuth();
  const { colors, theme } = useTheme();
  const btnScale = useRef(new Animated.Value(1)).current;
  
  const defaultSettings = { enabled: true, payment: true, attendance: true, activity: true };

  const [settings, setSettings] = useState<NotificationSettings>({ ...defaultSettings, ...user?.notification_settings });
  const [isSaving, setIsSaving] = useState(false);

  React.useEffect(() => {
    if (user?.notification_settings) setSettings(prev => ({ ...prev, ...user.notification_settings }));
  }, [user?.notification_settings]);

  const toggleSetting = (key: keyof NotificationSettings) => setSettings(prev => ({ ...prev, [key]: !prev[key] }));

  const handlePressIn = () => { Animated.spring(btnScale, { toValue: 0.95, useNativeDriver: true }).start(); };
  const handlePressOut = () => { Animated.spring(btnScale, { toValue: 1, useNativeDriver: true }).start(); };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const success = await updateNotificationSettings(settings);
      if (success) {
        Alert.alert('Success', 'Your notification preferences have been saved!');
      } else {
        Alert.alert('Error', "We couldn't save your settings. Please check your connection and try again.");
      }
    } catch (error) {
      Alert.alert('Error', "We couldn't save your settings. Please try again.");
    } finally { setIsSaving(false); }
  };

  const SettingItem = ({ sticker, title, subtitle, value, onToggle, disabled = false, tint }: any) => (
    <Card className="mb-3" style={{ opacity: disabled ? 0.4 : 1 }}>
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center flex-1 mr-3">
          <StickerIcon source={sticker} box={44} size={24} tint={tint || '#EEF2FF'} />
          <View className="flex-1 ml-3">
            <Text className={`font-black tracking-tight ${colors.text}`} style={{ fontSize: fontSize.body }} numberOfLines={1}>{title}</Text>
            <Text className={`font-bold ${colors.textSecondary}`} style={{ fontSize: fontSize.tiny }} numberOfLines={1}>{subtitle}</Text>
          </View>
        </View>
        <Switch value={value} onValueChange={onToggle} disabled={disabled} trackColor={{ false: '#CBD5E1', true: palette.navy }} thumbColor="#FFF" />
      </View>
    </Card>
  );

  return (
    <View className="flex-1" style={{ backgroundColor: theme === 'dark' ? colors.backgroundHex : '#FAFAF8' }}>
      <AuroraBackground />
      <SafeAreaView edges={['top']} className="flex-1">
        <ScreenHeader
          eyebrow="Alert Center"
          title="Notifications"
          subtitle="Preferences"
          right={
            <View className="flex-row items-center">
              <TouchableOpacity
                onPress={() => navigation.goBack()}
                className="w-14 h-14 rounded-[18px] items-center justify-center border mr-2"
                style={{
                  backgroundColor: theme === 'dark' ? '#1E293B' : palette.surface,
                  borderColor: theme === 'dark' ? '#334155' : palette.border,
                }}
              >
                <MaterialCommunityIcons name="arrow-left" size={24} color={theme === 'dark' ? '#FFFFFF' : palette.navy} />
              </TouchableOpacity>
              <StickerIcon source={BELL} box={48} size={30} tint="#EEF2FF" />
            </View>
          }
        />

        <ScrollView className="flex-1" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 8 }}>
          {/* Master Control Card */}
          <TouchableOpacity activeOpacity={0.95} onPress={() => toggleSetting('enabled')} className="mb-5">
            <Card>
              <View className="flex-row items-center justify-between">
                <View className="flex-1 mr-3">
                  <Text className={`font-black tracking-tight ${colors.text}`} style={{ fontSize: fontSize.title }}>All Signals</Text>
                  <Text className={`font-bold mt-1 ${colors.textSecondary}`} style={{ fontSize: fontSize.small }}>
                    {settings.enabled ? 'Push notifications active' : 'Quiet mode enabled'}
                  </Text>
                </View>
                <View className="mr-2"><StickerIcon source={BELL} box={44} size={26} tint="#FEF3C7" /></View>
                <Switch value={settings.enabled} onValueChange={() => toggleSetting('enabled')} trackColor={{ false: '#CBD5E1', true: palette.navy }} thumbColor="#FFF" />
              </View>
            </Card>
          </TouchableOpacity>

          <SectionHeader title="Custom Channels" />

          <SettingItem sticker={WALLET} tint="#DCFCE7" title="School Fees" subtitle="Receipts and payment reminders" value={settings.payment} onToggle={() => toggleSetting('payment')} disabled={!settings.enabled} />
          <SettingItem sticker={NOTE_BOOK} tint="#EEF2FF" title="Attendance" subtitle="Daily arrival and departure logs" value={settings.attendance} onToggle={() => toggleSetting('attendance')} disabled={!settings.enabled} />
          <SettingItem sticker={FAMILY} tint="#FEF3C7" title="Activity Feed" subtitle="New photos, likes and comments" value={settings.activity} onToggle={() => toggleSetting('activity')} disabled={!settings.enabled} />

          <Animated.View style={{ transform: [{ scale: btnScale }] }}>
            <TouchableOpacity className="mt-4 mb-10 rounded-[18px] py-4 items-center justify-center" activeOpacity={0.85} onPress={handleSave} onPressIn={handlePressIn} onPressOut={handlePressOut} disabled={isSaving} style={{ backgroundColor: palette.navy }}>
              {isSaving ? <ActivityIndicator color="white" /> : (
                <View className="flex-row items-center">
                  <MaterialCommunityIcons name="check-decagram" size={20} color="white" />
                  <Text className="text-white font-black text-[13px] ml-2 tracking-tight">Save Preferences</Text>
                </View>
              )}
            </TouchableOpacity>
          </Animated.View>
          <View className="h-28" />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

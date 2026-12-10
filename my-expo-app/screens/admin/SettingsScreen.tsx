import React, { useState } from 'react';
import { View, ScrollView, TouchableOpacity, Switch, Alert } from 'react-native';
import { Text } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import Card from '../../components/ui/Card';
import ScreenHeader from '../../components/ui/ScreenHeader';
import AuroraBackground from '../../components/ui/AuroraBackground';
import SectionHeader from '../../components/ui/SectionHeader';
import StickerIcon from '../../components/ui/StickerIcon';
import { palette, fontSize } from '../../components/ui/tokens';

interface NavigationProps {
  navigate: (screen: string) => void;
  goBack: () => void;
}

interface SettingsScreenProps {
  navigation: NavigationProps;
}

const BELL = require('../../assets/icons/bell (1).webp');
const DATABASE = require('../../assets/icons/database.webp');
const INFO = require('../../assets/icons/info.webp');
const DISCUSSION = require('../../assets/icons/discussion (1).webp');
const LOCK = require('../../assets/icons/lock.webp');

export default function SettingsScreen({ navigation }: SettingsScreenProps) {
  const { user, updateNotificationSettings } = useAuth() as any;
  const { colors, theme } = useTheme();
  
  const [emailAlerts, setEmailAlerts] = useState(false);
  const [autoBackup, setAutoBackup] = useState(true);

  const pushEnabled = user?.notification_settings?.enabled ?? true;

  const handlePushToggle = async () => {
    const newSettings = { ...user?.notification_settings, enabled: !pushEnabled };
    await updateNotificationSettings(newSettings);
  };

  const settingsSections = [
    {
      title: 'Notifications',
      items: [
        { id: 'pushNotifications', sticker: BELL, tint: '#FEF3C7', label: 'Push Notifications', value: pushEnabled, onToggle: handlePushToggle },
        { id: 'emailAlerts', sticker: DISCUSSION, tint: '#EEF2FF', label: 'Email Alerts', value: emailAlerts, onToggle: () => setEmailAlerts(!emailAlerts) },
      ],
    },
    {
      title: 'Data Management',
      items: [
        { id: 'autoBackup', sticker: DATABASE, tint: '#DCFCE7', label: 'Auto Backup', value: autoBackup, onToggle: () => setAutoBackup(!autoBackup) },
      ],
    },
  ];

  return (
    <View className="flex-1" style={{ backgroundColor: theme === 'dark' ? '#1E293B' : '#FAFAF8' }}>
      <AuroraBackground />
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <ScreenHeader
          eyebrow="Configurations"
          title="System Settings"
          right={
            <View className="flex-row items-center">
              <TouchableOpacity onPress={() => navigation.goBack()} className="w-14 h-14 rounded-[18px] items-center justify-center border mr-2" style={{ backgroundColor: palette.surface, borderColor: palette.border }} activeOpacity={0.7}>
                <MaterialCommunityIcons name="arrow-left" size={24} color={palette.navy} />
              </TouchableOpacity>
              <StickerIcon source={LOCK} box={48} size={30} tint="#EEF2FF" />
            </View>
          }
        />

        <View className="px-6">
          {settingsSections.map((section, sectionIndex) => (
            <View key={sectionIndex} className="mb-5">
              <SectionHeader title={section.title} />
              <Card padded={false}>
                {section.items.map((item, itemIndex) => (
                  <View key={item.id} className={`flex-row items-center justify-between p-4 ${itemIndex !== section.items.length - 1 ? 'border-b border-[#F1F5F9]' : ''}`}>
                    <View className="flex-row items-center flex-1 mr-3">
                      <StickerIcon source={item.sticker} box={40} size={22} tint={item.tint} />
                      <Text className={`font-bold ml-3 ${colors.text}`} style={{ fontSize: fontSize.body }} numberOfLines={1}>{item.label}</Text>
                    </View>
                    <Switch value={item.value} onValueChange={item.onToggle} trackColor={{ false: '#D1D5DB', true: palette.navy }} thumbColor={item.value ? '#FFFFFF' : '#F3F4F6'} />
                  </View>
                ))}
              </Card>
            </View>
          ))}

          {/* Additional Settings */}
          <View className="mb-5">
            <SectionHeader title="About" />
            <Card>
              <View className="flex-row items-center justify-between mb-2">
                <Text className={`${colors.textSecondary} font-bold`} style={{ fontSize: fontSize.small }}>Version</Text>
                <Text className={`${colors.text} font-black`} style={{ fontSize: fontSize.small }}>1.0.0</Text>
              </View>
              <View className="flex-row items-center justify-between mb-2">
                <Text className={`${colors.textSecondary} font-bold`} style={{ fontSize: fontSize.small }}>School Name</Text>
                <Text className={`${colors.text} font-black`} style={{ fontSize: fontSize.small }}>Chithode Happy Kids</Text>
              </View>
              <View className="flex-row items-center justify-between">
                <Text className={`${colors.textSecondary} font-bold`} style={{ fontSize: fontSize.small }}>License</Text>
                <Text className={`${colors.text} font-black`} style={{ fontSize: fontSize.small }}>Premium</Text>
              </View>
            </Card>
          </View>

          <TouchableOpacity onPress={() => Alert.alert('Help', 'Contact support at support@chithodehappykids.com')} activeOpacity={0.85}>
            <Card className="mb-6">
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center flex-1 mr-3">
                  <StickerIcon source={INFO} box={40} size={22} tint="#EEF2FF" />
                  <Text className={`font-bold ml-3 ${colors.text}`} style={{ fontSize: fontSize.body }}>Help & Support</Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={20} color={palette.chevron} />
              </View>
            </Card>
          </TouchableOpacity>
        </View>
        <View className="h-24" />
      </ScrollView>
    </View>
  );
}

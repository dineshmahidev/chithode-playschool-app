import React from 'react';
import { View, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Text } from '../../components/ui/AppText';
import { useAuth } from '../../contexts/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LogoutModal from '../../components/LogoutModal';
import Card from '../../components/ui/Card';
import ScreenHeader from '../../components/ui/ScreenHeader';
import SectionHeader from '../../components/ui/SectionHeader';
import ListRow from '../../components/ui/ListRow';
import StickerIcon from '../../components/ui/StickerIcon';
import AuroraBackground from '../../components/ui/AuroraBackground';
import { palette, fontSize } from '../../components/ui/tokens';

interface NavigationProps {
  navigate: (screen: string) => void;
  goBack: () => void;
}

interface StudentMenuScreenProps {
  navigation: NavigationProps;
}

export default function StudentMenuScreen({ navigation }: StudentMenuScreenProps) {
  const { user, logout } = useAuth();
  const [showLogoutModal, setShowLogoutModal] = React.useState(false);

  const menuItems = [
    { id: 'profile', title: 'My Profile', subtitle: 'View and update your profile', icon: require('../../assets/icons/customer.webp'), tint: '#EEF2FF' },
    { id: 'guardian', title: 'Guardian Contacts', subtitle: 'Emergency contact information', icon: require('../../assets/icons/family.webp'), tint: '#FCE7F3' },
    { id: 'notifications', title: 'Notifications', subtitle: 'Activity and announcement alerts', icon: require('../../assets/icons/bell (1).webp'), tint: '#FEF3C7' },
    { id: 'settings', title: 'Settings', subtitle: 'App preferences and privacy', icon: require('../../assets/icons/lock.webp'), tint: '#EDE9FE' },
    { id: 'help', title: 'Help & Support', subtitle: 'Get help and contact school', icon: require('../../assets/icons/discussion (1).webp'), tint: '#DCFCE7' },
  ];

  return (
    <View className="flex-1" style={{ backgroundColor: '#FAFAF8' }}>
      <AuroraBackground />
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <ScreenHeader
          eyebrow="Student Hub"
          title={user?.name || 'My Account'}
          subtitle={user?.email}
          right={
            <View
              className="w-12 h-12 rounded-[15px] items-center justify-center border"
              style={{ backgroundColor: '#EEF2FF', borderColor: palette.border }}
            >
              <StickerIcon source={require('../../assets/icons/student.webp')} size={24} box={48} tint="transparent" />
            </View>
          }
        />

        <View className="px-6">
          <Card>
            <View className="flex-row items-center">
              <StickerIcon source={require('../../assets/icons/student.webp')} box={52} size={34} tint="#EEF2FF" />
              <View className="flex-1 ml-4">
                <Text className="font-black tracking-tight" style={{ fontSize: fontSize.body, color: palette.navy }}>
                  {user?.name}
                </Text>
                <Text className="font-bold mt-0.5" style={{ fontSize: fontSize.small, color: palette.muted }}>
                  Student
                </Text>
                <View className="mt-2">
                  <View className="self-start px-3 py-1 rounded-full" style={{ backgroundColor: palette.amberSoft }}>
                    <Text className="font-black uppercase tracking-widest" style={{ fontSize: fontSize.micro, color: palette.amberInk }}>
                      ID {user?.studentId || '—'}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </Card>
        </View>

        <View className="px-6 mt-7 pb-12">
          <SectionHeader title="Settings" />

          <Card padded={false}>
            <View className="px-4">
              {menuItems.map((item, index) => (
                <ListRow
                  key={item.id}
                  icon={item.icon}
                  tint={item.tint}
                  title={item.title}
                  subtitle={item.subtitle}
                  last={index === menuItems.length - 1}
                  onPress={() => console.log(`Navigate to ${item.id}`)}
                />
              ))}
            </View>
          </Card>

          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => setShowLogoutModal(true)}
            className="mt-7 rounded-[20px] overflow-hidden"
            style={{ elevation: 4 }}
          >
            <View
              className="py-4 flex-row items-center justify-center border"
              style={{ backgroundColor: '#FEE2E2', borderColor: '#FCA5A5' }}
            >
              <StickerIcon source={require('../../assets/icons/error.webp')} size={18} box={28} tint="transparent" />
              <Text className="font-black ml-2 tracking-tight" style={{ fontSize: fontSize.body, color: palette.red }}>
                Sign Out
              </Text>
            </View>
          </TouchableOpacity>

          <Text className="text-center font-bold mt-4" style={{ fontSize: fontSize.micro, color: palette.subtle }}>
            Chithode Happy Kids · Student Access
          </Text>
        </View>

        <View className="h-28" />
      </ScrollView>

      <LogoutModal visible={showLogoutModal} onConfirm={logout} onCancel={() => setShowLogoutModal(false)} />
    </View>
  );
}

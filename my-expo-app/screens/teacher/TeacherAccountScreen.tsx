import React, { useState, useEffect, useCallback } from 'react';
import { View, ScrollView, TouchableOpacity, Alert, Linking, RefreshControl } from 'react-native';
import { Text } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';
import LogoutModal from '../../components/LogoutModal';
import Card from '../../components/ui/Card';
import ScreenHeader, { HeaderPill } from '../../components/ui/ScreenHeader';
import SectionHeader from '../../components/ui/SectionHeader';
import ListRow from '../../components/ui/ListRow';
import StickerIcon from '../../components/ui/StickerIcon';
import { palette, fontSize } from '../../components/ui/tokens';
import RoleAuroraBackground from '../../components/ui/RoleAuroraBackground';

interface NavigationProps {
  navigate: (screen: string) => void;
  goBack: () => void;
}

interface TeacherAccountScreenProps {
  navigation: NavigationProps;
}

export default function TeacherAccountScreen({ navigation }: TeacherAccountScreenProps) {
  const { user, logout, updateAvatar, fetchData: refreshAuth } = useAuth();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await refreshAuth();
    setIsRefreshing(false);
  }, [refreshAuth]);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const menuItems = [
    {
      id: 'profile',
      title: 'Profile Settings',
      subtitle: 'Update your profile information',
      icon: require('../../assets/icons/customer.webp'),
      tint: '#EEF2FF',
    },
    {
      id: 'notifications',
      title: 'Notifications',
      subtitle: 'Manage notification settings',
      icon: require('../../assets/icons/bell (1).webp'),
      tint: '#FEF3C7',
    },
    {
      id: 'settings',
      title: 'App Settings',
      subtitle: 'Configure app preferences',
      icon: require('../../assets/icons/lock.webp'),
      tint: '#EDE9FE',
    },
    {
      id: 'support',
      title: 'Support & Help',
      subtitle: 'Get help and contact support',
      icon: require('../../assets/icons/discussion (1).webp'),
      tint: '#DCFCE7',
    },
    {
      id: 'about',
      title: 'About',
      subtitle: 'App version and information',
      icon: require('../../assets/icons/info.webp'),
      tint: '#DBEAFE',
    },
  ];

  const onMenuPress = (item: (typeof menuItems)[number]) => {
    switch (item.id) {
      case 'profile':
        navigation.navigate('profile');
        break;
      case 'notifications':
        navigation.navigate('notificationSettings');
        break;
      case 'settings':
        navigation.navigate('settings');
        break;
      case 'about':
        Linking.openURL('https://chithodehappykids.com').catch(() =>
          Alert.alert('Error', 'Could not open website')
        );
        break;
      default:
        Alert.alert('Coming Soon', `${item.title} screen is coming soon!`);
    }
  };

  return (
    <View className="flex-1" style={{ backgroundColor: '#FAFAF8' }}>
      <RoleAuroraBackground />
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} colors={[palette.navy]} tintColor={palette.navy} />
        }
      >
        <ScreenHeader
          eyebrow="Faculty Hub"
          title={user?.name || 'My Profile'}
          subtitle="Senior Faculty"
          right={
            <TouchableOpacity
              className="w-16 h-16 rounded-[22px] items-center justify-center overflow-hidden border"
              style={{ backgroundColor: palette.surface, borderColor: palette.border }}
              onPress={updateAvatar}
            >
              {user?.avatar ? (
                <StickerIcon source={{ uri: user.avatar }} size={64} box={64} tint="transparent" />
              ) : (
                <StickerIcon source={require('../../assets/icons/teacher.webp')} size={44} box={64} tint="transparent" />
              )}
              <View
                className="absolute bottom-0 right-0 p-1 rounded-lg"
                style={{ backgroundColor: palette.amber }}
              >
                <MaterialCommunityIcons name="camera" size={10} color={palette.navy} />
              </View>
            </TouchableOpacity>
          }
        />

        {/* ── Identity card ── */}
        <View className="px-6">
          <TouchableOpacity activeOpacity={0.9} onPress={() => navigation.navigate('profile')}>
            <Card>
              <View className="flex-row items-center">
                <StickerIcon
                  source={require('../../assets/icons/teacher.webp')}
                  box={52}
                  size={34}
                  tint="#EEF2FF"
                />
                <View className="flex-1 ml-4">
                  <Text
                    className="font-black tracking-tight"
                    style={{ fontSize: fontSize.body, color: palette.navy }}
                    numberOfLines={1}
                  >
                    {user?.name || 'Faculty'}
                  </Text>
                  <Text
                    className="font-bold mt-0.5"
                    style={{ fontSize: fontSize.small, color: palette.muted }}
                    numberOfLines={1}
                  >
                    {user?.email || 'Not provided'}
                  </Text>
                  <View className="flex-row items-center mt-2">
                    <HeaderPill
                      label={`Employee ID ${user?.teacherId || '#T-001'}`}
                      tint={palette.amberSoft}
                      color={palette.amberInk}
                    />
                  </View>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={20} color={palette.chevron} />
              </View>
            </Card>
          </TouchableOpacity>
        </View>

        {/* ── Settings ── */}
        <View className="px-6 mt-7 pb-12">
          <SectionHeader title="Settings & Tools" actionLabel="Preferences" />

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
                  onPress={() => onMenuPress(item)}
                />
              ))}
            </View>
          </Card>

          {/* Sign out */}
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => setShowLogoutModal(true)}
            className="mt-7 rounded-[20px] overflow-hidden"
            style={{ elevation: 4 }}
          >
            <LinearGradient
              colors={['#EF4444', '#B91C1C']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              className="py-4 flex-row items-center justify-center"
            >
              <MaterialCommunityIcons name="power" size={20} color="#FFFFFF" />
              <Text className="text-white font-black ml-2 tracking-tight" style={{ fontSize: fontSize.body }}>
                Sign Out
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          <Text
            className="text-center font-bold mt-4"
            style={{ fontSize: fontSize.micro, color: palette.subtle }}
          >
            Chithode Happy Kids · Faculty Access
          </Text>
        </View>

        <View className="h-28" />
      </ScrollView>

      <LogoutModal
        visible={showLogoutModal}
        onConfirm={logout}
        onCancel={() => setShowLogoutModal(false)}
      />
    </View>
  );
}

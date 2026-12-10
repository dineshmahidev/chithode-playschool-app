import React from 'react';
import { View, ScrollView, TouchableOpacity, Alert, Image, Linking } from 'react-native';
import { Text } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import LogoutModal from '../../components/LogoutModal';
import RoleAuroraBackground from '../../components/ui/RoleAuroraBackground';

interface NavigationProps {
  navigate: (screen: string) => void;
  goBack: () => void;
}

interface AdminAccountScreenProps {
  navigation: NavigationProps;
}

const NAVY = '#1E3A8A';
const AMBER = '#FBBF24';

export default function AdminAccountScreen({ navigation }: AdminAccountScreenProps) {
  const { user, logout, updateAvatar } = useAuth();
  const [showLogoutModal, setShowLogoutModal] = React.useState(false);
  const insets = useSafeAreaInsets();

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

  const handleLogout = () => {
    setShowLogoutModal(true);
  };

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
      case 'backup':
        navigation.navigate('backup');
        break;
      case 'about':
        Linking.openURL('https://chithodehappykids.com').catch(() =>
          Alert.alert('Error', 'Could not open website')
        );
        break;
      default:
        console.log(`Navigate to ${item.id}`);
        Alert.alert('Coming Soon', `${item.title} screen is coming soon! ✨`);
    }
  };

  return (
    <View className="flex-1" style={{ backgroundColor: '#FAFAF8' }}>
      <RoleAuroraBackground />

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* ── Header ── */}
        <View
          style={{
            paddingTop: Math.max(insets.top, 20),
            paddingHorizontal: 24,
            paddingBottom: 20,
          }}
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-1 mr-4">
              <Text className="text-[11px] font-bold uppercase tracking-[2px]" style={{ color: '#9CA3AF' }}>
                Admin Hub
              </Text>
              <Text className="text-[26px] font-black tracking-tight mt-1" style={{ color: NAVY }} numberOfLines={1}>
                {user?.name || 'Administrator'}
              </Text>

              <View
                className="self-start flex-row items-center px-3 py-1.5 rounded-full mt-3"
                style={{ backgroundColor: '#EEF2FF' }}
              >
                <MaterialCommunityIcons name="shield-check" size={12} color={NAVY} />
                <Text className="text-[10px] font-bold uppercase tracking-widest ml-1.5" style={{ color: NAVY }}>
                  System Administrator
                </Text>
              </View>
            </View>

            <TouchableOpacity
              className="w-16 h-16 rounded-[22px] items-center justify-center overflow-hidden border border-[#E5E7EB]"
              style={{ backgroundColor: '#FFFFFF' }}
              onPress={updateAvatar}
            >
              {user?.avatar ? (
                <Image source={{ uri: user.avatar }} style={{ width: '100%', height: '100%' }} />
              ) : (
                <Image
                  source={require('../../assets/icons/customer.webp')}
                  style={{ width: 44, height: 44 }}
                  resizeMode="contain"
                />
              )}
              <View className="absolute bottom-0 right-0 p-1 rounded-lg" style={{ backgroundColor: AMBER }}>
                <MaterialCommunityIcons name="camera" size={10} color={NAVY} />
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Profile summary ── */}
        <View className="px-6">
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => navigation.navigate('profile')}
            className="bg-white rounded-[24px] border border-[#E5E7EB] p-4 flex-row items-center"
            style={{
              shadowColor: '#0F172A',
              shadowOpacity: 0.06,
              shadowRadius: 14,
              shadowOffset: { width: 0, height: 6 },
              elevation: 5,
            }}
          >
            <View
              className="w-12 h-12 rounded-[16px] items-center justify-center"
              style={{ backgroundColor: '#EEF2FF' }}
            >
              <MaterialCommunityIcons name="shield-account-outline" size={26} color={NAVY} />
            </View>

            <View className="flex-1 ml-3">
              <Text className="text-[14px] font-black tracking-tight" style={{ color: NAVY }} numberOfLines={1}>
                {user?.name || 'Administrator'}
              </Text>
              <Text className="text-[11px] font-bold mt-0.5" style={{ color: '#64748B' }} numberOfLines={1}>
                {user?.email || 'Not provided'}
              </Text>
            </View>

            <View className="px-2.5 py-1 rounded-full mr-2" style={{ backgroundColor: '#FEF3C7' }}>
              <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: '#92400E' }}>
                Verified
              </Text>
            </View>

            <MaterialCommunityIcons name="chevron-right" size={20} color="#CBD5E1" />
          </TouchableOpacity>
        </View>

        {/* ── Settings list ── */}
        <View className="px-6 mt-7 pb-12">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-[16px] font-black tracking-tight" style={{ color: NAVY }}>
              Settings & Controls
            </Text>
            <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
              Management
            </Text>
          </View>

          <View
            className="bg-white rounded-[24px] border border-[#E5E7EB] overflow-hidden"
            style={{
              shadowColor: '#0F172A',
              shadowOpacity: 0.05,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 4 },
              elevation: 3,
            }}
          >
            {menuItems.map((item, index) => (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.75}
                className={`p-4 flex-row items-center ${index !== menuItems.length - 1 ? 'border-b' : ''}`}
                style={{ borderBottomColor: '#F1F5F9' }}
                onPress={() => onMenuPress(item)}
              >
                <View
                  className="w-11 h-11 rounded-[15px] items-center justify-center"
                  style={{ backgroundColor: item.tint }}
                >
                  <Image source={item.icon} style={{ width: 28, height: 28 }} resizeMode="contain" />
                </View>

                <View className="flex-1 ml-3">
                  <Text className="text-[14px] font-black tracking-tight" style={{ color: NAVY }}>
                    {item.title}
                  </Text>
                  <Text className="text-[10px] font-bold mt-0.5" style={{ color: '#64748B' }} numberOfLines={1}>
                    {item.subtitle}
                  </Text>
                </View>

                <MaterialCommunityIcons name="chevron-right" size={20} color="#CBD5E1" />
              </TouchableOpacity>
            ))}
          </View>

          {/* Sign out */}
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={handleLogout}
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
              <Text className="text-white font-black text-[14px] ml-2 tracking-tight">
                Sign Out
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          <Text className="text-center text-[10px] font-bold mt-4" style={{ color: '#9CA3AF' }}>
            Chithode Happy Kids · Admin Access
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

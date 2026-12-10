import React, { useState, useEffect, useMemo } from 'react';
import { View, ScrollView, TouchableOpacity, RefreshControl, Image } from 'react-native';
import { Text, TextInput } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import RoleAuroraBackground from '../../components/ui/RoleAuroraBackground';

const NAVY = '#1E3A8A';
const YELLOW = '#FBBF24';

interface NavigationProps {
  navigate: (screen: string) => void;
  goBack: () => void;
}

interface AdminQuickActionScreenProps {
  navigation: NavigationProps;
}

interface QuickAction {
  id: string;
  title: string;
  subtitle: string;
  icon: any;
  tint: string;
  screen: string;
}

interface ActionSection {
  key: string;
  title: string;
  icon: any;
  actions: QuickAction[];
}

const SECTIONS: ActionSection[] = [
  {
    key: 'monitoring',
    title: 'Monitoring',
    icon: require('../../assets/icons/cctv-camera.webp'),
    actions: [
      { id: 'liveCamera', title: 'Live Monitoring', subtitle: 'Secure surveillance', icon: require('../../assets/icons/cctv-camera.webp'), tint: '#FEF3C7', screen: 'liveCamera' },
      { id: 'activityFeed', title: 'Daily Highlights', subtitle: 'Parent social feed', icon: require('../../assets/icons/family.webp'), tint: '#FEF3C7', screen: 'activityFeed' },
      { id: 'postActivity', title: 'Post Activity', subtitle: 'Share media', icon: require('../../assets/icons/painting.webp'), tint: '#FEF3C7', screen: 'postActivity' },
    ],
  },
  {
    key: 'people',
    title: 'People',
    icon: require('../../assets/icons/team.webp'),
    actions: [
      { id: 'studentList', title: 'Student List', subtitle: 'Global database', icon: require('../../assets/icons/student.webp'), tint: '#FEF3C7', screen: 'studentList' },
      { id: 'addUser', title: 'Add User', subtitle: 'Create account', icon: require('../../assets/icons/customer.webp'), tint: '#FEF3C7', screen: 'userManagement' },
      { id: 'staffLogs', title: 'Staff Logs', subtitle: 'Attendance stats', icon: require('../../assets/icons/teacher.webp'), tint: '#FEF3C7', screen: 'teacherAttendanceReport' },
      { id: 'announcements', title: 'Broadcast', subtitle: 'Push alerts', icon: require('../../assets/icons/megaphone.webp'), tint: '#FEF3C7', screen: 'announcements' },
    ],
  },
  {
    key: 'academics',
    title: 'Academics',
    icon: require('../../assets/icons/kindergarten.webp'),
    actions: [
      { id: 'takeAttendance', title: 'Attendance', subtitle: 'Record presence', icon: require('../../assets/icons/note-book.webp'), tint: '#FEF3C7', screen: 'takeAttendance' },
      { id: 'timetable', title: 'Timetable', subtitle: 'Daily plans', icon: require('../../assets/icons/calendar.webp'), tint: '#FEF3C7', screen: 'timetable' },
      { id: 'analytics', title: 'Analytics', subtitle: 'Monthly tracking', icon: require('../../assets/icons/exam-results.webp'), tint: '#FEF3C7', screen: 'studentAttendanceReport' },
    ],
  },
  {
    key: 'finance',
    title: 'Finance & Admin',
    icon: require('../../assets/icons/wallet.webp'),
    actions: [
      { id: 'addFee', title: 'Assign Fee', subtitle: 'Student records', icon: require('../../assets/icons/wallet.webp'), tint: '#FEF3C7', screen: 'feesManagement' },
      { id: 'incomeExpense', title: 'Finances', subtitle: 'Budget tracker', icon: require('../../assets/icons/maths.webp'), tint: '#FEF3C7', screen: 'incomeExpense' },
      { id: 'reports', title: 'Reports', subtitle: 'School stats', icon: require('../../assets/icons/education.webp'), tint: '#FEF3C7', screen: 'reports' },
      { id: 'backup', title: 'Backup', subtitle: 'System vault', icon: require('../../assets/icons/database.webp'), tint: '#FEF3C7', screen: 'backup' },
    ],
  },
  {
    key: 'website',
    title: 'Website',
    icon: require('../../assets/icons/education.webp'),
    actions: [
      { id: 'websiteCms', title: 'CMS', subtitle: 'Website content', icon: require('../../assets/icons/painting.webp'), tint: '#EEF2FF', screen: 'websiteCms' },
      { id: 'admissionsEnquiries', title: 'Admissions', subtitle: 'Enquiries & remarks', icon: require('../../assets/icons/discussion (1).webp'), tint: '#FEF3C7', screen: 'admissionsEnquiries' },
    ],
  },
];

export default function AdminQuickActionScreen({ navigation }: AdminQuickActionScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const onRefresh = React.useCallback(() => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 1200);
  }, []);

  useEffect(() => {
    onRefresh();
  }, [onRefresh]);

  const totalActions = useMemo(
    () => SECTIONS.reduce((sum, section) => sum + section.actions.length, 0),
    []
  );

  const filteredSections = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return SECTIONS;

    return SECTIONS.map((section) => ({
      ...section,
      actions: section.actions.filter(
        (action) =>
          action.title.toLowerCase().includes(query) ||
          action.subtitle.toLowerCase().includes(query)
      ),
    })).filter((section) => section.actions.length > 0);
  }, [searchQuery]);

  const visibleCount = filteredSections.reduce((sum, section) => sum + section.actions.length, 0);

  return (
    <View className="flex-1" style={{ backgroundColor: '#FAFAF8' }}>
      <RoleAuroraBackground />
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={['#1E3A8A']}
            tintColor="#1E3A8A"
          />
        }
      >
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
                Quick Actions
              </Text>
              <Text className="text-[26px] font-black tracking-tight mt-1" style={{ color: '#1E3A8A' }}>
                Admin Console
              </Text>
              <Text className="text-[11px] font-bold mt-1" style={{ color: '#64748B' }}>
                Every school operation, one tap away
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => navigation.goBack()}
              className="w-11 h-11 rounded-[15px] items-center justify-center bg-white border border-[#E5E7EB]"
            >
              <MaterialCommunityIcons name="arrow-left" size={20} color="#1E3A8A" />
            </TouchableOpacity>
          </View>

          {/* Search */}
          <View
            className="flex-row items-center px-4 rounded-[16px] mt-4 bg-white border border-[#E5E7EB]"
            style={{ height: 48, shadowColor: '#0F172A', shadowOpacity: 0.04, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2 }}
          >
            <MaterialCommunityIcons name="magnify" size={20} color="#1E3A8A" />
            <TextInput
              className="flex-1 ml-2.5 font-bold text-[13px]"
              style={{ color: '#1E3A8A' }}
              placeholder="Search operations..."
              placeholderTextColor="#9CA3AF"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <MaterialCommunityIcons name="close-circle" size={18} color="#9CA3AF" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* ── Grouped action grid ── */}
        <View className="px-6 pt-4">
          {filteredSections.length > 0 ? (
            filteredSections.map((section) => (
              <View key={section.key} className="mb-7">
                <View className="flex-row items-center mb-3">
                  <Image source={section.icon} style={{ width: 24, height: 24, marginRight: 8 }} resizeMode="contain" />
                  <Text className="text-[15px] font-black text-[#1E3A8A] tracking-tight flex-1">
                    {section.title}
                  </Text>
                  <Text className="text-[10px] font-black px-2 py-0.5 rounded-full" style={{ backgroundColor: '#FEF3C7', color: '#92400E' }}>
                    {section.actions.length}
                  </Text>
                </View>

                <View className="flex-row flex-wrap justify-between">
                  {section.actions.map((action) => (
                    <TouchableOpacity
                      key={action.id}
                      activeOpacity={0.8}
                      onPress={() => navigation.navigate(action.screen as any)}
                      className="bg-white rounded-[22px] border border-[#E5E7EB] p-4 mb-3"
                      style={{
                        width: '48.5%',
                        shadowColor: '#0F172A',
                        shadowOpacity: 0.05,
                        shadowRadius: 10,
                        shadowOffset: { width: 0, height: 4 },
                        elevation: 3,
                      }}
                    >
                      <View className="flex-row items-start justify-between">
                        <View
                          className="w-12 h-12 rounded-[18px] items-center justify-center"
                          style={{ backgroundColor: action.tint }}
                        >
                          <Image
                            source={action.icon}
                            style={{ width: 34, height: 34 }}
                            resizeMode="contain"
                          />
                        </View>
                        <MaterialCommunityIcons name="arrow-top-right" size={16} color={YELLOW} />
                      </View>
                      <Text className="text-[13px] font-black text-[#1E3A8A] tracking-tight mt-3" numberOfLines={1}>
                        {action.title}
                      </Text>
                      <Text className="text-[10px] font-bold text-[#475569] mt-0.5" numberOfLines={1}>
                        {action.subtitle}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ))
          ) : (
            <View className="items-center justify-center py-24">
              <View className="w-20 h-20 rounded-full items-center justify-center bg-[#F1F5F9]">
                <MaterialCommunityIcons name="magnify-close" size={34} color="#1E3A8A" />
              </View>
              <Text className="mt-5 text-[15px] font-black text-[#1E3A8A]">No operations found</Text>
              <Text className={`mt-1 text-[12px] font-semibold ${colors.textTertiary}`}>
                Try a different search term
              </Text>
            </View>
          )}
        </View>

        <View className="h-32" />
      </ScrollView>
    </View>
  );
}

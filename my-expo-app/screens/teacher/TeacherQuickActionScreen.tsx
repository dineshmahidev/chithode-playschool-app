import React, { useState, useMemo, useCallback } from 'react';
import { View, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { Text, TextInput } from '../../components/ui/AppText';
import { useAuth } from '../../contexts/AuthContext';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Card from '../../components/ui/Card';
import ScreenHeader from '../../components/ui/ScreenHeader';
import SectionHeader from '../../components/ui/SectionHeader';
import ListRow from '../../components/ui/ListRow';
import StickerIcon from '../../components/ui/StickerIcon';
import { palette, fontSize } from '../../components/ui/tokens';
import RoleAuroraBackground from '../../components/ui/RoleAuroraBackground';

interface NavigationProps {
  navigate: (screen: string) => void;
  goBack: () => void;
}

interface TeacherQuickActionScreenProps {
  navigation: NavigationProps;
}

export default function TeacherQuickActionScreen({ navigation }: TeacherQuickActionScreenProps) {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const insets = useSafeAreaInsets();

  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    setTimeout(() => setIsRefreshing(false), 1500);
  }, []);

  const quickActions = [
    {
      id: 'studentList',
      title: 'Student Info',
      subtitle: 'Global directory',
      icon: require('../../assets/icons/student.webp'),
      tint: '#EEF2FF',
      screen: 'studentList',
    },
    {
      id: 'myAttendance',
      title: 'Duty Log',
      subtitle: 'Work history',
      icon: require('../../assets/icons/note-book.webp'),
      tint: '#DCFCE7',
      screen: 'myAttendance',
    },
    {
      id: 'takeAttendance',
      title: 'Roll Call',
      subtitle: 'Mark presence',
      icon: require('../../assets/icons/note-book.webp'),
      tint: '#FEF3C7',
      screen: 'takeAttendance',
    },
    {
      id: 'studentAttendanceReport',
      title: 'Analytics',
      subtitle: 'Student stats',
      icon: require('../../assets/icons/exam-results.webp'),
      tint: '#DCFCE7',
      screen: 'studentAttendanceReport',
    },
    {
      id: 'admissionsEnquiries',
      title: 'Admissions',
      subtitle: 'Enquiries & remarks',
      icon: require('../../assets/icons/discussion (1).webp'),
      tint: '#FEF3C7',
      screen: 'admissionsEnquiries',
    },
    {
      id: 'postActivity',
      title: 'Social Feed',
      subtitle: 'Share moments',
      icon: require('../../assets/icons/family.webp'),
      tint: '#FCE7F3',
      screen: 'postActivity',
    },
    {
      id: 'timetable',
      title: 'Timetable',
      subtitle: 'Daily schedule',
      icon: require('../../assets/icons/calendar.webp'),
      tint: '#DBEAFE',
      screen: 'timetable',
    },
  ];

  const filteredActions = useMemo(() => {
    return quickActions.filter(
      (action) =>
        action.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        action.subtitle.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery]);

  return (
    <View className="flex-1" style={{ backgroundColor: '#FAFAF8' }}>
      <RoleAuroraBackground />
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              colors={[palette.navy]}
              tintColor={palette.navy}
            />
          }
        >
          <ScreenHeader
            eyebrow="Teacher Hub"
            title="Power Tools"
            subtitle="Faculty operations"
            right={
              <TouchableOpacity
                onPress={() => navigation.goBack()}
                className="w-11 h-11 rounded-[15px] items-center justify-center border"
                style={{ backgroundColor: palette.surface, borderColor: palette.border }}
              >
                <MaterialCommunityIcons name="arrow-left" size={20} color={palette.navy} />
              </TouchableOpacity>
            }
          />

          {/* Search */}
          <View className="px-6 mb-4">
            <View
              className="flex-row items-center px-4 rounded-[16px] border bg-white"
              style={{
                height: 48,
                borderColor: palette.border,
                shadowColor: '#0F172A',
                shadowOpacity: 0.04,
                shadowRadius: 10,
                shadowOffset: { width: 0, height: 4 },
                elevation: 2,
              }}
            >
              <MaterialCommunityIcons name="magnify" size={20} color={palette.navy} />
              <TextInput
                className="flex-1 ml-2.5 font-bold text-[13px]"
                style={{ color: palette.navy }}
                placeholder="Search tools..."
                placeholderTextColor={palette.subtle}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <MaterialCommunityIcons name="close-circle" size={18} color={palette.subtle} />
                </TouchableOpacity>
              )}
            </View>
          </View>

          <View className="px-6 pb-12">
            <SectionHeader
              title={searchQuery ? 'Filtered Tools' : 'Operations Toolkit'}
              actionLabel={`${filteredActions.length} tools`}
            />

            <Card padded={false}>
              <View className="px-4">
                {filteredActions.length > 0 ? (
                  filteredActions.map((action, index) => (
                    <ListRow
                      key={action.id}
                      icon={action.icon}
                      tint={action.tint}
                      title={action.title}
                      subtitle={action.subtitle}
                      last={index === filteredActions.length - 1}
                      onPress={() => navigation.navigate(action.screen as any)}
                    />
                  ))
                ) : (
                  <View className="items-center py-12">
                    <StickerIcon source={require('../../assets/icons/error.webp')} box={56} size={38} tint="#FEE2E2" />
                    <Text className="font-bold mt-3" style={{ fontSize: fontSize.body, color: palette.muted }}>
                      No tools found
                    </Text>
                  </View>
                )}
              </View>
            </Card>

            <Text
              className="text-center font-bold mt-4"
              style={{ fontSize: fontSize.micro, color: palette.subtle }}
            >
              Chithode Happy Kids · Faculty Access
            </Text>
          </View>

          <View className="h-28" />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

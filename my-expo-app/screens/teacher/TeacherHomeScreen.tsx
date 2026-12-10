import React, { useState, useEffect, useCallback } from 'react';
import { View, ScrollView, TouchableOpacity, Alert, Image, Dimensions, ActivityIndicator, RefreshControl } from 'react-native';
import { Text, TextInput } from '../../components/ui/AppText';
import PremiumPopup from '../../components/PremiumPopup';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../../services/api';
import Card from '../../components/ui/Card';
import ScreenHeader from '../../components/ui/ScreenHeader';
import SectionHeader from '../../components/ui/SectionHeader';
import { ActionTile } from '../../components/ui/ListRow';
import StickerIcon from '../../components/ui/StickerIcon';
import { palette, fontSize } from '../../components/ui/tokens';
import RoleAuroraBackground from '../../components/ui/RoleAuroraBackground';

const ICONS = {
  teacher: require('../../assets/icons/teacher.webp'),
  student: require('../../assets/icons/student.webp'),
  noteBook: require('../../assets/icons/note-book.webp'),
  calendar: require('../../assets/icons/calendar.webp'),
  painting: require('../../assets/icons/painting.webp'),
  family: require('../../assets/icons/family.webp'),
  megaphone: require('../../assets/icons/megaphone.webp'),
};

interface NavigationProps {
  navigate: (screen: string) => void;
  goBack: () => void;
}

interface TeacherHomeScreenProps {
  navigation: NavigationProps;
}

export default function TeacherHomeScreen({ navigation }: TeacherHomeScreenProps) {
  const { user, announcements, updateAvatar, users } = useAuth();
  const { colors, theme } = useTheme();
  
  // Filter announcements for teachers
  const teacherNotices = announcements.filter(a => a.target === 'all' || a.target === 'teacher');
  const latestNotice = teacherNotices.length > 0 ? teacherNotices[0] : null;

  const [isClockedIn, setIsClockedIn] = useState(false);
  const [clockInTime, setClockInTime] = useState<string | null>(null);
  const [clockOutTime, setClockOutTime] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [studentStats, setStudentStats] = useState({ total: 0, present: 0 });
  const [todaySchedule, setTodaySchedule] = useState<any>(null);
  const [selectedNotice, setSelectedNotice] = useState<any>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await fetchTodayAttendance();
    } catch (err) {
      console.error('Refresh Error:', err);
    } finally {
      setIsRefreshing(false);
    }
  }, [fetchTodayAttendance]);

  const fetchStudentStats = useCallback(async () => {
    try {
      const response = await api.get('/attendance');
      const today = new Date().toISOString().split('T')[0];
      const todayRecords = response.data.filter((r: any) => r.date === today && r.user_role === 'student');
      const presentCount = todayRecords.filter((r: any) => r.status === 'present').length;
      
      const totalStudents = users.filter(u => u.role === 'student').length;
      setStudentStats({ 
        total: totalStudents || 0,
        present: presentCount 
      });
    } catch (err) {
      console.error('Fetch Stats Error:', err);
    }
  }, [users]);

  const fetchTimetable = useCallback(async () => {
    try {
      const response = await api.get('/timetable');
      const todayNum = new Date().getDay();
      const dayIndex = todayNum === 0 ? 6 : todayNum - 1;
      const filtered = response.data.filter((s: any) => s.day === dayIndex);
      
      if (filtered.length > 0) {
        // Function to convert "HH:MM AM/PM" to total minutes for comparison
        const timeToMinutes = (timeStr: string) => {
          const [time, period] = timeStr.split(' ');
          let [hours, minutes] = time.split(':').map(Number);
          if (period === 'PM' && hours !== 12) hours += 12;
          if (period === 'AM' && hours === 12) hours = 0;
          return hours * 60 + minutes;
        };

        const now = new Date();
        const nowMinutes = now.getHours() * 60 + now.getMinutes();
        
        // Sort by time
        const sorted = filtered.sort((a: any, b: any) => timeToMinutes(a.time) - timeToMinutes(b.time));
        
        // Find first session that hasn't finished yet (assuming 1 hour duration or just start time)
        const currentOrNext = sorted.find((s: any) => timeToMinutes(s.time) >= nowMinutes - 30); // 30 min grace period
        
        setTodaySchedule(currentOrNext || null);
      } else {
        setTodaySchedule(null);
      }
    } catch (err) {
      console.error('Fetch Timetable Error:', err);
    }
  }, []);

  const fetchTodayAttendance = useCallback(async () => {
    if (!user) return;
    try {
      setIsLoading(true);
      const today = new Date().toISOString().split('T')[0];
      const response = await api.get(`/attendance?student_id=${user.id}&date=${today}`);
      if (response.data && response.data.length > 0) {
        const record = response.data.find((r: any) => r.user_role === 'teacher' || !r.user_role); // fallback
        if (record) {
          setClockInTime(record.in_time);
          setClockOutTime(record.out_time);
          // Only show as clocked in if there is an in_time but NO out_time
          setIsClockedIn(!!record.in_time && !record.out_time);
        } else {
          setClockInTime(null);
          setClockOutTime(null);
          setIsClockedIn(false);
        }
      }
      await Promise.all([
        fetchStudentStats(),
        fetchTimetable()
      ]);
    } catch (err) {
      console.error('Fetch Attendance Error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [user, fetchStudentStats]);

  useEffect(() => {
    fetchTodayAttendance();
  }, [fetchTodayAttendance]);

  const handleClockIn = async () => {
    if (!user) return;
    try {
      const now = new Date();
      const timeString = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
      const today = now.toISOString().split('T')[0];
      
      const payload = {
        student_id: user.id,
        date: today,
        status: 'present',
        in_time: timeString,
        user_role: 'teacher'
      };

      await api.post('/attendance', payload);
      setClockInTime(timeString);
      setIsClockedIn(true);
      Alert.alert('Success 🎉', `You clocked in at ${timeString}`);
    } catch (err) {
      Alert.alert('Error', 'Failed to clock in. Please try again.');
    }
  };

  const handleClockOut = async () => {
    if (!user) return;
    try {
      const now = new Date();
      const timeString = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
      const today = now.toISOString().split('T')[0];
      
      const payload = {
        student_id: user.id,
        date: today,
        status: 'present',
        in_time: clockInTime,
        out_time: timeString,
        user_role: 'teacher'
      };

      await api.post('/attendance', payload);
      setClockOutTime(timeString);
      setIsClockedIn(false);
      Alert.alert('Done! 👋', `You clocked out at ${timeString}. Great job today!`);
    } catch (err) {
      Alert.alert('Error', 'Failed to clock out.');
    }
  };

  const renderAnnouncements = (list: any[], sectionTitle: string, hint: string) => {
    const cardWidth = Dimensions.get('window').width - 48;

    return (
      <View className="mb-6">
        <View className="px-6">
          <SectionHeader
            title={sectionTitle}
            actionLabel="See All"
            onAction={() => navigation.navigate('announcements')}
          />
        </View>

        {list.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 24 }}
            snapToInterval={cardWidth + 12}
            snapToAlignment="center"
            decelerationRate="fast"
            disableIntervalMomentum={true}
          >
            {list.map((item) => (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.9}
                style={{ width: cardWidth, aspectRatio: 16 / 9, borderColor: palette.border }}
                className="mr-3 bg-white relative overflow-hidden rounded-[20px] border"
                onPress={() => setSelectedNotice(item)}
              >
                {item.image ? (
                  <Image
                    source={{ uri: item.image }}
                    style={{ width: '100%', height: '100%' }}
                    resizeMode="cover"
                  />
                ) : (
                  <View className="flex-1 items-center justify-center" style={{ backgroundColor: '#FEF9E7' }}>
                    <StickerIcon source={ICONS.megaphone} box={60} size={40} tint="#FEF3C7" />
                  </View>
                )}

                <View
                  className="absolute left-0 right-0 bottom-0 p-4"
                  style={{ backgroundColor: 'rgba(15,23,42,0.6)' }}
                >
                  <Text
                    className="text-white font-bold"
                    style={{ fontSize: fontSize.micro }}
                  >
                    {item.date}
                  </Text>
                  <Text
                    className="text-white font-black tracking-tight mt-0.5"
                    style={{ fontSize: fontSize.body }}
                    numberOfLines={1}
                  >
                    {item.title}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        ) : (
          <View className="px-6">
            <Card className="items-center py-8">
              <StickerIcon source={ICONS.megaphone} box={56} size={38} tint="#FEF3C7" />
              <Text
                className="font-black mt-3"
                style={{ fontSize: fontSize.body, color: palette.navy }}
              >
                All caught up
              </Text>
              <Text className="font-bold mt-1" style={{ fontSize: fontSize.micro, color: palette.subtle }}>
                No active {hint}
              </Text>
            </Card>
          </View>
        )}
      </View>
    );
  };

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
            colors={[palette.navy]}
            tintColor={palette.navy}
          />
        }
      >
        <ScreenHeader
          eyebrow="Educator Hub"
          title={user?.name || 'Teacher'}
          subtitle="Core Faculty"
          right={
            <TouchableOpacity
              className="w-16 h-16 rounded-[22px] items-center justify-center overflow-hidden border"
              style={{ backgroundColor: palette.surface, borderColor: palette.border }}
              onPress={updateAvatar}
            >
              {user?.avatar ? (
                <StickerIcon source={{ uri: user.avatar }} size={64} box={64} tint="transparent" />
              ) : (
                <StickerIcon source={ICONS.teacher} size={44} box={64} tint="transparent" />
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

        {renderAnnouncements(teacherNotices, 'Faculty Notices', 'notices')}

        {/* ── Class stats ── */}
        <View className="px-6 mb-6">
          <SectionHeader title="My Class" actionLabel="Roster" onAction={() => navigation.navigate('studentList')} />
          <View className="flex-row justify-between">
            <TouchableOpacity activeOpacity={0.9} className="w-[48.5%]" onPress={() => navigation.navigate('studentList')}>
              <Card>
                <StickerIcon source={ICONS.student} box={40} size={26} tint="#EEF2FF" />
                <Text className="font-black mt-2.5" style={{ fontSize: fontSize.hero, color: palette.navy }}>
                  {studentStats.total}
                </Text>
                <Text className="font-bold" style={{ fontSize: fontSize.micro, color: palette.muted }}>
                  Total Kids
                </Text>
              </Card>
            </TouchableOpacity>

            <TouchableOpacity activeOpacity={0.9} className="w-[48.5%]" onPress={() => navigation.navigate('takeAttendance')}>
              <Card>
                <StickerIcon source={ICONS.noteBook} box={40} size={26} tint="#DCFCE7" />
                <Text className="font-black mt-2.5" style={{ fontSize: fontSize.hero, color: palette.navy }}>
                  {studentStats.present}
                </Text>
                <Text className="font-bold" style={{ fontSize: fontSize.micro, color: palette.muted }}>
                  Present Now
                </Text>
              </Card>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Teaching pulse ── */}
        <View className="px-6 mb-6">
          <SectionHeader title="Teaching Pulse" actionLabel="Timetable" onAction={() => navigation.navigate('timetable')} />
          <TouchableOpacity activeOpacity={0.9} onPress={() => navigation.navigate('timetable')}>
            <Card>
              <View className="flex-row items-center">
                <StickerIcon source={ICONS.calendar} box={48} size={30} tint="#DBEAFE" />
                <View className="flex-1 ml-3">
                  <Text className="font-black tracking-tight" style={{ fontSize: fontSize.body, color: palette.navy }} numberOfLines={1}>
                    {todaySchedule ? todaySchedule.activity : 'No session scheduled'}
                  </Text>
                  <Text className="font-bold mt-1" style={{ fontSize: fontSize.micro, color: palette.muted }} numberOfLines={1}>
                    {todaySchedule ? `${todaySchedule.time} · ${todaySchedule.room || 'Classroom'}` : 'Standby'}
                  </Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={20} color={palette.chevron} />
              </View>
            </Card>
          </TouchableOpacity>
        </View>

        {/* ── Daily actions ── */}
        <View className="px-6 mb-6">
          <SectionHeader title="Daily Actions" />
          <View className="flex-row justify-between">
            <ActionTile
              className="w-[31.5%]"
              icon={ICONS.noteBook}
              tint="#EEF2FF"
              label="Attendance"
              onPress={() => navigation.navigate('takeAttendance')}
            />
            <ActionTile
              className="w-[31.5%]"
              icon={ICONS.painting}
              tint="#FEF3C7"
              label="Post Activity"
              onPress={() => navigation.navigate('postActivity')}
            />
            <ActionTile
              className="w-[31.5%]"
              icon={ICONS.family}
              tint="#DCFCE7"
              label="Highlights"
              onPress={() => navigation.navigate('activityFeed')}
            />
          </View>
        </View>

        {/* ── Duty log ── */}
        <View className="px-6 pb-12">
          <SectionHeader title="Duty Log" />

          {isLoading ? (
            <ActivityIndicator size="large" color={palette.navy} className="my-10" />
          ) : (
            <Card>
              <View className="flex-row justify-between">
                <View
                  className="flex-1 mr-1.5 items-center py-3 rounded-[16px] border"
                  style={{ backgroundColor: '#F8FAFF', borderColor: palette.border }}
                >
                  <Text className="font-black uppercase tracking-widest" style={{ fontSize: fontSize.micro, color: palette.muted }}>
                    Clock In
                  </Text>
                  <Text className="font-black mt-1" style={{ fontSize: fontSize.section, color: palette.navy }}>
                    {clockInTime || '--:--'}
                  </Text>
                </View>
                <View
                  className="flex-1 ml-1.5 items-center py-3 rounded-[16px] border"
                  style={{ backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }}
                >
                  <Text className="font-black uppercase tracking-widest" style={{ fontSize: fontSize.micro, color: palette.amberInk }}>
                    Clock Out
                  </Text>
                  <Text className="font-black mt-1" style={{ fontSize: fontSize.section, color: palette.navy }}>
                    {clockOutTime || '--:--'}
                  </Text>
                </View>
              </View>

              {!clockInTime ? (
                <TouchableOpacity onPress={handleClockIn} activeOpacity={0.9} className="mt-4 rounded-[16px] overflow-hidden">
                  <LinearGradient colors={[palette.navy, palette.navyDeep]} className="py-3.5 flex-row items-center justify-center">
                    <MaterialCommunityIcons name="login-variant" size={18} color="#FFFFFF" />
                    <Text className="text-white font-black ml-2" style={{ fontSize: fontSize.body }}>
                      Start Duty
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
              ) : !clockOutTime ? (
                <TouchableOpacity onPress={handleClockOut} activeOpacity={0.9} className="mt-4 rounded-[16px] overflow-hidden">
                  <LinearGradient colors={[palette.amber, '#D97706']} className="py-3.5 flex-row items-center justify-center">
                    <MaterialCommunityIcons name="logout-variant" size={18} color={palette.navy} />
                    <Text className="font-black ml-2" style={{ fontSize: fontSize.body, color: palette.navy }}>
                      End Duty
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
              ) : (
                <View
                  className="mt-4 py-3.5 rounded-[16px] flex-row items-center justify-center border"
                  style={{ backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' }}
                >
                  <MaterialCommunityIcons name="check-decagram-outline" size={18} color={palette.green} />
                  <Text className="font-black ml-2" style={{ fontSize: fontSize.body, color: palette.green }}>
                    Duty Logged
                  </Text>
                </View>
              )}
            </Card>
          )}
        </View>

        <View className="h-28" />
      </ScrollView>

      <PremiumPopup
        visible={!!selectedNotice}
        onClose={() => setSelectedNotice(null)}
        title={selectedNotice?.title || ''}
        message={selectedNotice?.content}
        type="info"
        icon="bullhorn"
      >
        {selectedNotice?.date && (
          <View
            className="self-center px-4 py-1.5 rounded-full border mb-4 flex-row items-center"
            style={{ backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }}
          >
            <MaterialCommunityIcons name="calendar-clock" size={12} color={palette.navy} />
            <Text
              className="font-black uppercase tracking-widest ml-2"
              style={{ fontSize: fontSize.tiny, color: palette.amberInk }}
            >
              {selectedNotice.date}
            </Text>
          </View>
        )}
        {selectedNotice?.image && (
          <Image
            source={{ uri: selectedNotice.image }}
            style={{ width: '100%', height: 200, borderRadius: 24, marginBottom: 16 }}
            resizeMode="cover"
          />
        )}
      </PremiumPopup>
    </View>
  );
}

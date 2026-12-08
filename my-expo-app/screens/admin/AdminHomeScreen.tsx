import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { View, ScrollView, TouchableOpacity, Alert, Image, Dimensions, RefreshControl } from 'react-native';
import { Text } from '../../components/ui/AppText';
import PremiumPopup from '../../components/PremiumPopup';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../../services/api';
import RoleAuroraBackground from '../../components/ui/RoleAuroraBackground';

interface NavigationProps {
  navigate: (screen: string) => void;
  goBack: () => void;
}

interface AdminHomeScreenProps {
  navigation: NavigationProps;
}

const NAVY = '#1E3A8A';
const AMBER = '#FBBF24';
const INK = '#1E293B';

export default function AdminHomeScreen({ navigation }: AdminHomeScreenProps) {
  const { user, users, fees, updateAvatar, announcements, fetchData } = useAuth();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);

  const getTodayDateString = useCallback(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, []);

  const studentCount = useMemo(() => users.filter(u => u.role === 'student' && u.status === 'active').length, [users]);
  const teacherCount = useMemo(() => users.filter(u => u.role === 'teacher' && u.status === 'active').length, [users]);

  // Use actual fee records for the status card (matches Fees Management "Monthly" view)
  const feeStats = useMemo(() => {
    const todayStr = getTodayDateString();
    const currentMonthPrefix = todayStr.substring(0, 8); // "YYYY-MM-"
    const activeStudents = users.filter(u => u.role === 'student' && u.status === 'active');

    const matchesStudent = (student: any, f: any) => {
      const fSid = f.student_id?.toString();
      if (!fSid) return false;
      const ids = [student.id, student.studentId, student.student_id]
        .filter((v) => v !== undefined && v !== null && v !== '')
        .map((v) => v.toString());
      return ids.includes(fSid);
    };

    const isCurrentMonthNonAdmission = (f: any) => {
      if ((f.type || '').toLowerCase().includes('admission')) return false;
      const targetDate = f.due_date ? String(f.due_date) : String(f.date || '');
      return targetDate.includes(currentMonthPrefix);
    };

    // Include active students who have a monthly fee assigned OR a monthly fee record this month
    const feeStudents = activeStudents.filter(
      (student) =>
        parseInt(student.fees || '0', 10) > 0 ||
        fees.some((f) => matchesStudent(student, f) && isCurrentMonthNonAdmission(f))
    );

    const paidStudentsCount = feeStudents.filter((student) =>
      fees.some(
        (f) =>
          matchesStudent(student, f) &&
          (f.status || '').toLowerCase() === 'paid' &&
          isCurrentMonthNonAdmission(f)
      )
    ).length;

    return {
      total: feeStudents.length,
      paid: paidStudentsCount,
    };
  }, [fees, users, getTodayDateString]);

  const totalFeeCount = feeStats.total;
  const paidFeeCount = feeStats.paid;

  const [presentToday, setPresentToday] = useState<number>(0);
  const [attendanceLoaded, setAttendanceLoaded] = useState(false);
  const [todaySchedule, setTodaySchedule] = useState<any>(null);
  const [selectedNotice, setSelectedNotice] = useState<any>(null);

  const todayStr = useMemo(() => getTodayDateString(), [getTodayDateString]);

  const fetchTodayAttendance = useCallback(async () => {
    try {
      const activeStudents = users.filter(u => u.role === 'student' && u.status === 'active');
      const studentIds = new Set(activeStudents.map(u => u.id.toString()));
      const res = await api.get(`/attendance?date=${todayStr}`);
      const data = res.data?.data || (Array.isArray(res.data) ? res.data : []);
      const presentIds = new Set<string>();
      data.forEach((r: any) => {
        const sid = r.student_id?.toString();
        const rDate = String(r.date || '').slice(0, 10);
        const st = (r.status || '').toLowerCase();
        if (
          sid &&
          studentIds.has(sid) &&
          rDate === todayStr &&
          (st === 'present' || st === 'late')
        ) {
          presentIds.add(sid);
        }
      });
      setPresentToday(presentIds.size);
    } catch {
      // silently fail
    } finally {
      setAttendanceLoaded(true);
    }
  }, [todayStr, users]);

  const fetchTimetable = useCallback(async () => {
    try {
      const response = await api.get('/timetable');
      const todayNum = new Date().getDay();
      const dayIndex = todayNum === 0 ? 6 : todayNum - 1;
      const data = response.data?.data || (Array.isArray(response.data) ? response.data : []);
      const filtered = data.filter((s: any) => s.day === dayIndex);

      if (filtered.length > 0) {
        const timeToMinutes = (timeStr: string) => {
          const [time, period] = timeStr.split(' ');
          let [hours, minutes] = time.split(':').map(Number);
          if (period === 'PM' && hours !== 12) hours += 12;
          if (period === 'AM' && hours === 12) hours = 0;
          return hours * 60 + minutes;
        };
        const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();
        const sorted = filtered.sort((a: any, b: any) => timeToMinutes(a.time) - timeToMinutes(b.time));
        const currentOrNext = sorted.find((s: any) => timeToMinutes(s.time) >= nowMinutes - 30);
        setTodaySchedule(currentOrNext || null);
      } else {
        setTodaySchedule(null);
      }
    } catch (err) {
      console.error('Fetch Timetable Error:', err);
    }
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchData();
      await Promise.all([fetchTodayAttendance(), fetchTimetable()]);
    } catch (error) {
      console.error('Refresh Error:', error);
    } finally {
      setRefreshing(false);
    }
  }, [fetchData, fetchTodayAttendance, fetchTimetable]);

  useEffect(() => {
    fetchTodayAttendance();
    fetchTimetable();
  }, [fetchTodayAttendance, fetchTimetable]);

  const handleQuickAction = (screen: string | null) => {
    if (screen) {
      navigation.navigate(screen as any);
    } else {
      Alert.alert('Coming Soon', 'This feature will be available in the next update! 🚀');
    }
  };

  const feePercent = Math.round(totalFeeCount > 0 ? (paidFeeCount / totalFeeCount) * 100 : 0);
  const attendancePercent = Math.round(studentCount > 0 ? (presentToday / studentCount) * 100 : 0);

  const renderAnnouncements = (list: any[], sectionTitle: string, hint: string) => {
    const screenWidth = Dimensions.get('window').width;
    const cardWidth = screenWidth - 48;

    return (
      <View className="mt-8">
        <View className="flex-row items-center justify-between mb-4 px-6">
          <View className="flex-row items-center flex-1">
            <Image
              source={require('../../assets/icons/megaphone.png')}
              style={{ width: 22, height: 22, marginRight: 8 }}
              resizeMode="contain"
            />
            <Text className="text-[16px] font-black tracking-tight" style={{ color: NAVY }}>
              {sectionTitle}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => navigation.navigate('announcements')}
            className="px-3 py-1.5 rounded-full"
            style={{ backgroundColor: 'rgba(30,58,138,0.08)' }}
          >
            <Text className="text-[10px] font-black tracking-widest" style={{ color: NAVY }}>
              SEE ALL
            </Text>
          </TouchableOpacity>
        </View>

        {list.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 8 }}
            snapToInterval={cardWidth + 12}
            snapToAlignment="center"
            decelerationRate="fast"
            disableIntervalMomentum={true}
          >
            {list.map((item) => (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.9}
                style={{ width: cardWidth, aspectRatio: 16 / 9 }}
                className="mr-3 relative overflow-hidden rounded-[24px] border border-[#E5E7EB] bg-white"
                onPress={() => setSelectedNotice(item)}
              >
                {item.image ? (
                  <Image
                    source={{ uri: item.image }}
                    style={{ width: '100%', height: '100%' }}
                    resizeMode="cover"
                  />
                ) : (
                  <View className="flex-1 items-center justify-center" style={{ backgroundColor: '#EEF2FF' }}>
                    <Image
                      source={require('../../assets/icons/megaphone.png')}
                      style={{ width: 84, height: 84 }}
                      resizeMode="contain"
                    />
                  </View>
                )}

                <LinearGradient
                  colors={['transparent', 'rgba(0,0,0,0.82)']}
                  style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 20, justifyContent: 'flex-end', height: 150 }}
                >
                  <View
                    className="self-start px-2.5 py-1 rounded-lg mb-2 flex-row items-center"
                    style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
                  >
                    <MaterialCommunityIcons name="calendar-clock" size={12} color="#FFFFFF" />
                    <Text className="text-white text-[10px] font-bold ml-1.5">{item.date}</Text>
                  </View>
                  <Text className="text-white text-[20px] font-black leading-6" numberOfLines={2}>
                    {item.title}
                  </Text>
                  <View className="flex-row items-center mt-1.5">
                    <MaterialCommunityIcons name="account-tie" size={12} color={AMBER} />
                    <Text className="text-white/75 text-[10px] font-bold uppercase tracking-widest ml-1.5">
                      {item.author || 'Admin Headquarters'}
                    </Text>
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            ))}
          </ScrollView>
        ) : (
          <View className="px-6">
            <View
              className="items-center justify-center rounded-[24px] border border-dashed"
              style={{ width: '100%', aspectRatio: 16 / 9, borderColor: '#E5E7EB', backgroundColor: '#FFFFFF' }}
            >
              <Image
                source={require('../../assets/icons/megaphone.png')}
                style={{ width: 64, height: 64, opacity: 0.5 }}
                resizeMode="contain"
              />
              <Text className="text-[14px] font-black mt-3" style={{ color: NAVY }}>
                No notices yet
              </Text>
              <Text className="mt-1 text-[10px] font-bold uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
                No active {hint}
              </Text>
            </View>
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
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={NAVY}
            colors={[NAVY]}
            progressBackgroundColor="#FFFFFF"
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
                Admin Console
              </Text>
              <Text className="text-[26px] font-black tracking-tight mt-1" style={{ color: NAVY }} numberOfLines={1}>
                {user?.name || 'Administrator'}
              </Text>

              <View
                className="self-start flex-row items-center px-3 py-1.5 rounded-full mt-3"
                style={{ backgroundColor: '#EEF2FF' }}
              >
                <MaterialCommunityIcons name="shield-crown-outline" size={12} color={NAVY} />
                <Text className="text-[10px] font-bold uppercase tracking-widest ml-1.5" style={{ color: NAVY }}>
                  Master Control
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
                  source={require('../../assets/icons/customer.png')}
                  style={{ width: 44, height: 44 }}
                  resizeMode="contain"
                />
              )}
              <View
                className="absolute bottom-0 right-0 p-1 rounded-lg"
                style={{ backgroundColor: AMBER }}
              >
                <MaterialCommunityIcons name="camera" size={10} color={NAVY} />
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Campus stats ── */}
        <View className="px-6">
          <View
            className="bg-white rounded-[24px] border border-[#E5E7EB] p-5"
            style={{
              shadowColor: '#0F172A',
              shadowOpacity: 0.06,
              shadowRadius: 14,
              shadowOffset: { width: 0, height: 6 },
              elevation: 5,
            }}
          >
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-[15px] font-black flex-1 mr-2" style={{ color: NAVY }}>
                Campus Hub
              </Text>
              <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: '#EEF2FF' }}>
                <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: NAVY }}>
                  Live
                </Text>
              </View>
            </View>

            <View className="flex-row justify-between">
              <TouchableOpacity
                onPress={() => handleQuickAction('userManagement')}
                activeOpacity={0.85}
                className="w-[48%] rounded-[18px] p-3"
                style={{ backgroundColor: '#EEF2FF' }}
              >
                <View className="flex-row items-center">
                  <Image
                    source={require('../../assets/icons/student.png')}
                    style={{ width: 34, height: 34 }}
                    resizeMode="contain"
                  />
                  <View className="ml-2 flex-1">
                    <Text className="text-[22px] font-black leading-6" style={{ color: NAVY }}>
                      {studentCount}
                    </Text>
                    <Text className="text-[10px] font-bold" style={{ color: '#475569' }} numberOfLines={1}>
                      Students
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleQuickAction('teacherAttendanceReport')}
                activeOpacity={0.85}
                className="w-[48%] rounded-[18px] p-3"
                style={{ backgroundColor: '#FEF3C7' }}
              >
                <View className="flex-row items-center">
                  <Image
                    source={require('../../assets/icons/teacher.png')}
                    style={{ width: 34, height: 34 }}
                    resizeMode="contain"
                  />
                  <View className="ml-2 flex-1">
                    <Text className="text-[22px] font-black leading-6" style={{ color: NAVY }}>
                      {teacherCount}
                    </Text>
                    <Text className="text-[10px] font-bold" style={{ color: '#475569' }} numberOfLines={1}>
                      Staff
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* ── School metrics ── */}
        <View className="px-6 mt-7">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-[16px] font-black flex-1 mr-2" style={{ color: NAVY }}>
              School Metrics
            </Text>
            <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
              Real-time
            </Text>
          </View>

          <View className="flex-row justify-between">
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={() => handleQuickAction('feesManagement')}
              className="w-[48%] bg-white rounded-[20px] border border-[#E5E7EB] p-4"
              style={{ elevation: 3 }}
            >
              <View className="flex-row items-center justify-between">
                <View className="w-11 h-11 rounded-[15px] items-center justify-center" style={{ backgroundColor: '#FEF3C7' }}>
                  <Image
                    source={require('../../assets/icons/wallet.png')}
                    style={{ width: 28, height: 28 }}
                    resizeMode="contain"
                  />
                </View>
                <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
                  Fees
                </Text>
              </View>

              <View className="flex-row items-end mt-3">
                <Text className="text-[24px] font-black leading-7" style={{ color: NAVY }}>
                  {paidFeeCount}
                </Text>
                <Text className="text-[12px] font-bold mx-0.5" style={{ color: '#CBD5E1' }}>
                  /
                </Text>
                <Text className="text-[12px] font-bold mb-1" style={{ color: '#94A3B8' }}>
                  {totalFeeCount}
                </Text>
              </View>
              <Text className="text-[10px] font-bold" style={{ color: '#64748B' }}>
                Collected
              </Text>

              <View className="mt-3 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: '#F1F5F9' }}>
                <View style={{ width: `${feePercent}%`, height: '100%', backgroundColor: NAVY, borderRadius: 99 }} />
              </View>
              <Text className="text-[9px] font-black mt-1.5 self-end" style={{ color: NAVY }}>
                {feePercent}% clear
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.88}
              onPress={() => handleQuickAction('takeAttendance')}
              className="w-[48%] bg-white rounded-[20px] border border-[#E5E7EB] p-4"
              style={{ elevation: 3 }}
            >
              <View className="flex-row items-center justify-between">
                <View className="w-11 h-11 rounded-[15px] items-center justify-center" style={{ backgroundColor: '#DCFCE7' }}>
                  <Image
                    source={require('../../assets/icons/note-book.png')}
                    style={{ width: 28, height: 28 }}
                    resizeMode="contain"
                  />
                </View>
                <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
                  Present
                </Text>
              </View>

              <View className="flex-row items-end mt-3">
                <Text className="text-[24px] font-black leading-7" style={{ color: NAVY }}>
                  {attendanceLoaded ? presentToday : '–'}
                </Text>
                <Text className="text-[12px] font-bold mx-0.5" style={{ color: '#CBD5E1' }}>
                  /
                </Text>
                <Text className="text-[12px] font-bold mb-1" style={{ color: '#94A3B8' }}>
                  {studentCount}
                </Text>
              </View>
              <Text className="text-[10px] font-bold" style={{ color: '#64748B' }}>
                Today
              </Text>

              <View className="mt-3 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: '#F1F5F9' }}>
                <View style={{ width: `${attendancePercent}%`, height: '100%', backgroundColor: '#059669', borderRadius: 99 }} />
              </View>
              <Text className="text-[9px] font-black mt-1.5 self-end" style={{ color: '#059669' }}>
                {attendancePercent}% present
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {announcements.length > 0 && renderAnnouncements(announcements, 'Central Notices', 'announcements')}

        {/* ── Main operations ── */}
        <View className="px-6 mt-8">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-[16px] font-black flex-1 mr-2" style={{ color: NAVY }}>
              Main Operations
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('quickAction')}>
              <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: NAVY }}>
                View all
              </Text>
            </TouchableOpacity>
          </View>

          <View className="flex-row justify-between flex-wrap">
            {[
              { id: 'incomeExpense', label: 'Finance Hub', sub: 'Accounts & budget', icon: require('../../assets/icons/maths.png'), tint: '#DCFCE7' },
              { id: 'feesManagement', label: 'Fee Portal', sub: 'Collections info', icon: require('../../assets/icons/wallet.png'), tint: '#FEF3C7' },
              { id: 'postActivity', label: 'Post Activity', sub: 'Share moments', icon: require('../../assets/icons/painting.png'), tint: '#DBEAFE' },
              { id: 'reports', label: 'Analytics', sub: 'School insights', icon: require('../../assets/icons/exam-results.png'), tint: '#EDE9FE' },
            ].map((op) => (
              <TouchableOpacity
                key={op.id}
                activeOpacity={0.85}
                onPress={() => handleQuickAction(op.id)}
                className="bg-white rounded-[20px] border border-[#E5E7EB] p-4 mb-3"
                style={{ width: '48.5%', elevation: 3 }}
              >
                <View className="w-11 h-11 rounded-[15px] items-center justify-center" style={{ backgroundColor: op.tint }}>
                  <Image source={op.icon} style={{ width: 28, height: 28 }} resizeMode="contain" />
                </View>
                <Text className="text-[13px] font-black tracking-tight mt-3" style={{ color: NAVY }} numberOfLines={1}>
                  {op.label}
                </Text>
                <Text className="text-[10px] font-bold mt-0.5" style={{ color: '#64748B' }} numberOfLines={1}>
                  {op.sub}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ── Daily pulse ── */}
        <View className="px-6 pt-4 pb-12">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-[16px] font-black flex-1 mr-2" style={{ color: NAVY }}>
              Daily Pulse
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('timetable')}>
              <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: NAVY }}>
                Full view
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => navigation.navigate('timetable')}
            className="rounded-[24px] overflow-hidden border border-[#E0E7FF]"
            style={{ elevation: 3, borderRadius: 24, backgroundColor: '#FFFFFF' }}
          >
            <LinearGradient
              colors={['#EEF2FF', '#DBEAFE']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              className="rounded-[24px] p-5 flex-row items-center"
              style={{ borderRadius: 24 }}
            >
              <View className="flex-1 mr-3" style={{ flexShrink: 1 }}>
                <View className="flex-row items-center">
                  <MaterialCommunityIcons name="timeline-clock-outline" size={12} color={NAVY} />
                  <Text className="text-[10px] font-bold uppercase tracking-widest ml-1.5" style={{ color: NAVY }} numberOfLines={1}>
                    {todaySchedule ? 'Ongoing Activity' : 'Operations Ready'}
                  </Text>
                </View>
                <Text className="text-[20px] font-black tracking-tight mt-1.5" style={{ color: NAVY }} numberOfLines={1}>
                  {todaySchedule ? todaySchedule.activity : 'No Scheduled Events'}
                </Text>

                <View className="flex-row items-center mt-3" style={{ flexWrap: 'wrap' }}>
                  <View
                    className="px-2.5 py-1.5 rounded-xl flex-row items-center mr-2 bg-white"
                    style={{ flexShrink: 1 }}
                  >
                    <MaterialCommunityIcons name="clock-fast" size={13} color={NAVY} />
                    <Text className="text-[11px] font-bold ml-1.5" style={{ color: NAVY }} numberOfLines={1}>
                      {todaySchedule ? todaySchedule.time : 'Standby'}
                    </Text>
                  </View>
                  <View
                    className="px-2.5 py-1.5 rounded-xl flex-row items-center bg-white"
                    style={{ flexShrink: 1 }}
                  >
                    <MaterialCommunityIcons name="map-marker-outline" size={13} color={NAVY} />
                    <Text className="text-[11px] font-bold ml-1.5" style={{ color: NAVY }} numberOfLines={1}>
                      {todaySchedule ? (todaySchedule.room || 'All Class') : 'Main Site'}
                    </Text>
                  </View>
                </View>
              </View>

              <View
                className="w-16 h-16 rounded-[22px] items-center justify-center bg-white"
              >
                <Image
                  source={require('../../assets/icons/calendar.png')}
                  style={{ width: 38, height: 38 }}
                  resizeMode="contain"
                />
              </View>
            </LinearGradient>
          </TouchableOpacity>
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
            className="self-center px-4 py-1.5 rounded-full mb-4 flex-row items-center"
            style={{ backgroundColor: '#EEF2FF', borderWidth: 1, borderColor: '#E0E7FF' }}
          >
            <MaterialCommunityIcons name="calendar-clock" size={12} color={NAVY} />
            <Text className="text-[10px] font-bold ml-2" style={{ color: NAVY }}>
              {selectedNotice.date}
            </Text>
          </View>
        )}
        {selectedNotice?.image && (
          <Image
            source={{ uri: selectedNotice.image }}
            style={{ width: '100%', height: 200, borderRadius: 24 }}
            resizeMode="cover"
          />
        )}
      </PremiumPopup>
    </View>
  );
}

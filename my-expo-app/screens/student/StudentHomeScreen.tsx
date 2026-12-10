import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { View, ScrollView, TouchableOpacity, Alert, Image, Dimensions, RefreshControl } from 'react-native';
import { Text } from '../../components/ui/AppText';
import PremiumPopup from '../../components/PremiumPopup';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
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
  student: require('../../assets/icons/student.webp'),
  calendar: require('../../assets/icons/calendar.webp'),
  family: require('../../assets/icons/family.webp'),
  cctvCamera: require('../../assets/icons/cctv-camera.webp'),
  wallet: require('../../assets/icons/wallet.webp'),
  megaphone: require('../../assets/icons/megaphone.webp'),
  noteBook: require('../../assets/icons/note-book.webp'),
};

interface NavigationProps {
  navigate: (screen: string) => void;
  goBack: () => void;
}

interface StudentHomeScreenProps {
  navigation: NavigationProps;
}

export default function StudentHomeScreen({ navigation }: StudentHomeScreenProps) {
  const { user, announcements, updateAvatar, fees: allFees, feeStructures, refreshFees } = useAuth();
  const { colors, theme } = useTheme();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [timetableLoading, setTimetableLoading] = useState(false);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [todayAttendance, setTodayAttendance] = useState<any>(null);
  const [selectedNotice, setSelectedNotice] = useState<any>(null);
  const [todaySchedule, setTodaySchedule] = useState<any>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        fetchTodayAttendance(),
        fetchTimetable(),
        refreshFees()
      ]);
    } catch (err) {
      console.error('Refresh Error:', err);
    } finally {
      setIsRefreshing(false);
    }
  }, [fetchTodayAttendance, fetchTimetable, refreshFees]);
  const myFees = useMemo(() => {
    if (!user || user.role !== 'student') return [];
    const dbId = user.id?.toString();
    const schoolId = user.studentId?.toString();
    
    return allFees.filter(f => 
      (f.student_id?.toString() === dbId || f.student_id?.toString() === schoolId)
    );
  }, [allFees, user]);

  const { currentMonthStr, currentMonthYearCode, academicYear } = useMemo(() => {
    const d = new Date();
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const monthStr = months[d.getMonth()];
    const year = d.getFullYear();
    
    // Academic year usually starts in June
    const acadYearStart = d.getMonth() >= 5 ? year : year - 1;
    const acadYearEnd = acadYearStart + 1;
    
    return {
      currentMonthStr: `${monthStr} ${year}`,
      currentMonthYearCode: `${year}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      academicYear: `${acadYearStart}-${acadYearEnd.toString().slice(-2)}`
    };
  }, []);

  const financialStatus = useMemo(() => {
    if (!user || user.role !== 'student') return null;
    
    const dbId = user.id?.toString();
    const schoolId = user.studentId?.toString();
    const todayStr = new Date().toISOString().split('T')[0];

    // Find ALL fees for this student
    const studentFees = allFees.filter(f => 
      (f.student_id?.toString() === dbId || f.student_id?.toString() === schoolId)
    );

    const unpaidFees = studentFees.filter(f => f.status === 'unpaid');
    
    // Check if current month is already paid
    const currentMonthPaid = studentFees.find(f => 
       f.date?.includes(currentMonthYearCode) && f.status === 'paid'
    );

    // Cumulative logic:
    // If ANY unpaid fee exists and is past its due date, the status is Overdue (Red)
    let hasAnyOverdue = unpaidFees.some(f => f.due_date && f.due_date < todayStr);
    
    // Check if current month has a virtual overdue
    if (!hasAnyOverdue && !currentMonthPaid && !studentFees.some(f => f.date?.includes(currentMonthYearCode))) {
       const dueDayNum = parseInt(user.fee_due_day || '5');
       if (new Date().getDate() > dueDayNum) {
          hasAnyOverdue = true;
       }
    }

    const isPending = unpaidFees.length > 0 || (!currentMonthPaid && (user.fees && parseInt(user.fees) > 0));
    const isPaid = !isPending && currentMonthPaid;
    
    // Sort unpaid by date for naming context
    const sortedUnpaid = [...unpaidFees].sort((a,b) => (a.due_date || a.date).localeCompare(b.due_date || b.date));
    const oldestFee = sortedUnpaid[0];

    return {
      isPaid,
      paidAt: currentMonthPaid?.paid_at,
      isOverdue: hasAnyOverdue,
      isPending,
      dueDay: oldestFee?.due_date ? parseInt(oldestFee.due_date.split('-')[2]) : parseInt(user.fee_due_day || '5'),
      exists: isPending || isPaid,
      title: hasAnyOverdue ? 'Overdue Balance' : (isPending ? 'Monthly Fee' : 'Current Month')
    };
  }, [allFees, user, currentMonthYearCode]);

  const feeBreakdown = useMemo(() => {
    if (!user) return { total: 0, overdue: 0, current: 0 };
    
    const todayStr = new Date().toISOString().split('T')[0];
    
    // 1. Calculate Overdue from DB
    const overdueAmount = myFees
      .filter(f => f.status === 'unpaid' && f.due_date && f.due_date < todayStr)
      .reduce((sum, f) => sum + (f.amount || 0), 0);
    
    // 2. Calculate Current/Upcoming from DB
    const currentAmountDb = myFees
      .filter(f => f.status === 'unpaid' && (!f.due_date || f.due_date >= todayStr))
      .reduce((sum, f) => sum + (f.amount || 0), 0);
    
    // 3. Current month virtual fee
    const currentMonthPaid = myFees.find(f => f.date?.includes(currentMonthYearCode) && f.status === 'paid');
    const currentMonthInDb = myFees.find(f => f.date?.includes(currentMonthYearCode));
    
    let extra = 0;
    if (!currentMonthInDb && !currentMonthPaid && user.fees && parseInt(user.fees) > 0) {
       extra = parseInt(user.fees);
    }

    const totalCurrent = currentAmountDb + extra;

    return {
      total: overdueAmount + totalCurrent,
      overdue: overdueAmount,
      current: totalCurrent
    };
  }, [myFees, user, currentMonthYearCode]);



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

  const fetchTodayAttendance = useCallback(async () => {
    if (!user) return;
    setAttendanceLoading(true);
    try {
      // Use local date string instead of UTC ISO to avoid timezone shifts
      const d = new Date();
      const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      
      // Use user.id as it's the primary key used in the attendance table
      const studentUid = user.id.toString();
      
      const response = await api.get(`/attendance?date=${today}`);
      if (response.data && response.data.length > 0) {
        // Find the specific record for THIS student among today's records
        const myRecord = response.data.find((r: any) => 
          r.student_id?.toString() === studentUid && 
          r.date === today
        );
        setTodayAttendance(myRecord || null);
      } else {
        setTodayAttendance(null);
      }
    } catch (err) {
      console.error('Fetch Attendance Error:', err);
    } finally {
      setAttendanceLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchTodayAttendance();
    fetchTimetable();
    refreshFees();
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000); // Only need to update every min now
    return () => clearInterval(timer);
  }, [fetchTodayAttendance, fetchTimetable, refreshFees]);

  // Filter announcements for students
  const studentNotices = announcements.filter(a => a.target === 'all' || a.target === 'student');
  const latestNotice = studentNotices.length > 0 ? studentNotices[0] : null;

  const handleQuickAction = (screen: string | null) => {
    if (screen) {
      navigation.navigate(screen as any);
    } else {
      Alert.alert('Coming Soon', 'This feature will be available shortly! 🎨');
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
                  <Text className="text-white font-bold" style={{ fontSize: fontSize.micro }}>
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
              <Text className="font-black mt-3" style={{ fontSize: fontSize.body, color: palette.navy }}>
                All caught up
              </Text>
              <Text className="font-bold mt-1" style={{ fontSize: fontSize.micro, color: palette.subtle }}>
                No new {hint}
              </Text>
            </Card>
          </View>
        )}
      </View>
    );
  };

  const attendanceLabel = todayAttendance?.in_time
    ? todayAttendance?.out_time
      ? 'Journey Complete'
      : 'Safely In'
    : 'Expecting Arrival';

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
          eyebrow="Student Hub"
          title={user?.name || 'Explorer'}
          subtitle="Explorer"
          right={
            <TouchableOpacity
              className="w-16 h-16 rounded-[22px] items-center justify-center overflow-hidden border"
              style={{ backgroundColor: palette.surface, borderColor: palette.border }}
              onPress={updateAvatar}
            >
              {user?.avatar ? (
                <StickerIcon source={{ uri: user.avatar }} size={64} box={64} tint="transparent" />
              ) : (
                <StickerIcon source={ICONS.student} size={44} box={64} tint="transparent" />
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

        {/* ── Attendance ── */}
        <View className="px-6 mb-6">
          <SectionHeader title="Daily Journey" actionLabel="Details" onAction={() => navigation.navigate('attendance')} />
          <TouchableOpacity activeOpacity={0.9} onPress={() => navigation.navigate('attendance')}>
            <Card>
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center flex-1 mr-2">
                  <StickerIcon source={ICONS.noteBook} box={44} size={28} tint="#EEF2FF" />
                  <Text
                    className="font-black tracking-tight ml-3"
                    style={{ fontSize: fontSize.body, color: palette.navy }}
                    numberOfLines={1}
                  >
                    Attendance
                  </Text>
                </View>
                <View
                  className="px-2.5 py-1 rounded-full"
                  style={{ backgroundColor: todayAttendance?.in_time ? '#DCFCE7' : '#FEF3C7' }}
                >
                  <Text
                    className="font-black uppercase tracking-widest"
                    style={{
                      fontSize: fontSize.micro,
                      color: todayAttendance?.in_time ? '#047857' : palette.amberInk,
                    }}
                  >
                    {attendanceLabel}
                  </Text>
                </View>
              </View>

              <View className="flex-row justify-between mt-4">
                <View
                  className="flex-1 mr-1.5 items-center py-3 rounded-[16px] border"
                  style={{ backgroundColor: '#F8FAFF', borderColor: palette.border }}
                >
                  <Text className="font-black uppercase tracking-widest" style={{ fontSize: fontSize.micro, color: palette.muted }}>
                    Arrival
                  </Text>
                  <Text className="font-black mt-1" style={{ fontSize: fontSize.section, color: palette.navy }}>
                    {todayAttendance?.in_time || '--:--'}
                  </Text>
                </View>
                <View
                  className="flex-1 ml-1.5 items-center py-3 rounded-[16px] border"
                  style={{ backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }}
                >
                  <Text className="font-black uppercase tracking-widest" style={{ fontSize: fontSize.micro, color: palette.amberInk }}>
                    Departure
                  </Text>
                  <Text className="font-black mt-1" style={{ fontSize: fontSize.section, color: palette.navy }}>
                    {todayAttendance?.out_time || '--:--'}
                  </Text>
                </View>
              </View>
            </Card>
          </TouchableOpacity>
        </View>

        {/* ── Today's class ── */}
        <View className="px-6 mb-6">
          <SectionHeader title="School Pulse" actionLabel="Timetable" onAction={() => navigation.navigate('timetable')} />
          <TouchableOpacity activeOpacity={0.9} onPress={() => navigation.navigate('timetable')}>
            <Card>
              <View className="flex-row items-center">
                <StickerIcon source={ICONS.calendar} box={48} size={30} tint="#DBEAFE" />
                <View className="flex-1 ml-3">
                  <Text
                    className="font-black tracking-tight"
                    style={{ fontSize: fontSize.body, color: palette.navy }}
                    numberOfLines={1}
                  >
                    {todaySchedule ? todaySchedule.activity : 'No scheduled activity'}
                  </Text>
                  <Text
                    className="font-bold mt-1"
                    style={{ fontSize: fontSize.micro, color: palette.muted }}
                    numberOfLines={1}
                  >
                    {todaySchedule ? `${todaySchedule.time} · ${todaySchedule.room || 'Main Hall'}` : 'Standby'}
                  </Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={20} color={palette.chevron} />
              </View>
            </Card>
          </TouchableOpacity>
        </View>

        {/* ── Feeds ── */}
        <View className="px-6 mb-6">
          <SectionHeader title="Stay Connected" />
          <View className="flex-row justify-between">
            <ActionTile
              className="w-[48.5%]"
              icon={ICONS.family}
              tint="#FEF3C7"
              label="Activity Feed"
              caption="Class highlights"
              onPress={() => navigation.navigate('activityFeed')}
            />
            <ActionTile
              className="w-[48.5%]"
              icon={ICONS.cctvCamera}
              tint="#EEF2FF"
              label="Live Feed"
              caption="Secure stream"
              onPress={() => navigation.navigate('liveCamera')}
            />
          </View>
        </View>

        {/* ── Fees ── */}
        <View className="px-6 pb-12">
          <SectionHeader title="Fee Vault" actionLabel="Payments" onAction={() => navigation.navigate('myFees')} />
          <TouchableOpacity activeOpacity={0.9} onPress={() => navigation.navigate('myFees')}>
            <Card>
              <View className="flex-row items-center">
                <StickerIcon source={ICONS.wallet} box={48} size={30} tint="#DCFCE7" />
                <View className="flex-1 ml-3">
                  <Text
                    className="font-black tracking-tight"
                    style={{ fontSize: fontSize.body, color: palette.navy }}
                    numberOfLines={1}
                  >
                    {financialStatus?.isOverdue
                      ? 'Payment overdue'
                      : financialStatus?.isPending
                        ? 'Fee pending'
                        : 'No pending dues'}
                  </Text>
                  <Text
                    className="font-bold mt-1"
                    style={{ fontSize: fontSize.micro, color: palette.muted }}
                    numberOfLines={1}
                  >
                    {feeBreakdown.total > 0
                      ? `₹${feeBreakdown.total.toLocaleString()} total due`
                      : financialStatus?.isPaid
                        ? 'Paid for this month'
                        : `Academic year ${academicYear}`}
                  </Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={20} color={palette.chevron} />
              </View>
            </Card>
          </TouchableOpacity>
        </View>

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

        {/* ── Notices ── */}
        {studentNotices.length > 0 && renderAnnouncements(studentNotices, 'Notice Board', 'notices')}

        <View className="h-28" />
      </ScrollView>
    </View>
  );
}

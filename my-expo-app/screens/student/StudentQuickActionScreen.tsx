import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { View, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { Text, TextInput } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Card from '../../components/ui/Card';
import ScreenHeader from '../../components/ui/ScreenHeader';
import SectionHeader from '../../components/ui/SectionHeader';
import ListRow from '../../components/ui/ListRow';
import StickerIcon from '../../components/ui/StickerIcon';
import { palette, fontSize } from '../../components/ui/tokens';
import RoleAuroraBackground from '../../components/ui/RoleAuroraBackground';

const ICONS = {
  student: require('../../assets/icons/student.webp'),
  family: require('../../assets/icons/family.webp'),
  calendar: require('../../assets/icons/calendar.webp'),
  cctvCamera: require('../../assets/icons/cctv-camera.webp'),
  doctor: require('../../assets/icons/doctor.webp'),
  wallet: require('../../assets/icons/wallet.webp'),
  noteBook: require('../../assets/icons/note-book.webp'),
  megaphone: require('../../assets/icons/megaphone.webp'),
};


interface NavigationProps {
  navigate: (screen: string) => void;
  goBack: () => void;
}

interface StudentQuickActionScreenProps {
  navigation: NavigationProps;
}

export default function StudentQuickActionScreen({ navigation }: StudentQuickActionScreenProps) {
  const { user, fees: allFees, transactions } = useAuth();
  const { colors, theme } = useTheme();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    // Simulate data fetch or re-trigger auth context updates if available
    setTimeout(() => {
        setIsRefreshing(false);
    }, 1500);
  }, []);

  useEffect(() => {
     // Refresh logic when screen comes into focus
  }, []);

  const { currentMonthStr, currentMonthYearCode } = useMemo(() => {
    const d = new Date();
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return {
      currentMonthStr: `${months[d.getMonth()]} ${d.getFullYear()}`,
      currentMonthYearCode: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    };
  }, []);

  const myFees = useMemo(() => {
    if (!user) return [];
    const dbId = user.id?.toString();
    const schoolId = user.studentId?.toString();
    
    return allFees.filter(f => 
      (f.student_id?.toString() === dbId || f.student_id?.toString() === schoolId)
    );
  }, [allFees, user]);

  const studentTransactions = useMemo(() => {
    if (!user) return [];
    const dbId = user.id?.toString();
    const schoolId = user.studentId?.toString();

    return transactions
      .filter(t => 
        (t.student_id?.toString() === dbId || t.name.includes(user.name)) && 
        t.category === 'Fees' &&
        t.type === 'income'
      );
  }, [transactions, user]);

  const financialStatus = useMemo(() => {
    if (!user) return null;
    
    const dbId = user.id?.toString();
    const schoolId = user.studentId?.toString();
    const todayStr = new Date().toISOString().split('T')[0];

    const studentFees = allFees.filter(f => 
      (f.student_id?.toString() === dbId || f.student_id?.toString() === schoolId)
    );

    const unpaidFees = studentFees.filter(f => f.status === 'unpaid');
    const currentMonthPaid = studentFees.find(f => 
       f.date?.includes(currentMonthYearCode) && f.status === 'paid'
    );

    let isOverdue = false;
    let isPending = false;
    let title = 'Monthly Fee';

    if (unpaidFees.length > 0) {
      const sortedUnpaid = [...unpaidFees].sort((a, b) => (a.due_date || a.date).localeCompare(b.due_date || b.date));
      const activeFee = sortedUnpaid[0];
      isOverdue = activeFee.due_date ? activeFee.due_date < todayStr : false;
      isPending = true;
      title = activeFee.type || 'Monthly Fee';
    } else if (!currentMonthPaid && (user.fees && parseInt(user.fees) > 0)) {
       isPending = true;
       const dueDayNum = parseInt(user.fee_due_day || '5');
       isOverdue = new Date().getDate() > dueDayNum;
       title = 'Current Month Fee';
    }

    return { isPaid: !!currentMonthPaid, isOverdue, isPending, title };
  }, [allFees, user, currentMonthYearCode]);

  const totalSummary = useMemo(() => {
    if (!user) return { paid: 0, pending: 0, overdue: 0, current: 0 };
    
    const todayStr = new Date().toISOString().split('T')[0];

    // Source of Truth for "Paid": Sum of all fee transactions
    const paidSum = studentTransactions.reduce((sum, t) => sum + (t.amount || 0), 0);

    const overdueDb = myFees
      .filter(f => f.status === 'unpaid' && f.due_date && f.due_date < todayStr)
      .reduce((sum, f) => sum + (f.amount || 0), 0);
    
    const currentDb = myFees
      .filter(f => f.status === 'unpaid' && (!f.due_date || f.due_date >= todayStr))
      .reduce((sum, f) => sum + (f.amount || 0), 0);
    
    const currentMonthInDb = myFees.find(f => f.date?.includes(currentMonthYearCode));
    const currentMonthPaid = myFees.find(f => f.date?.includes(currentMonthYearCode) && f.status === 'paid');
    
    let virtualExtra = 0;
    if (!currentMonthInDb && !currentMonthPaid && user.fees && parseInt(user.fees) > 0) {
       virtualExtra = parseInt(user.fees);
    }

    const totalCurrent = currentDb + virtualExtra;

    return { 
      paid: paidSum, 
      pending: overdueDb + totalCurrent,
      overdue: overdueDb,
      current: totalCurrent
    };
  }, [myFees, studentTransactions, user, currentMonthYearCode]);

  // Update clock every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatTime = (date: Date) => {
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const seconds = date.getSeconds();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    
    return {
      time: `${displayHours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`,
      ampm,
      date: date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
    };
  };

  const { time, ampm, date } = formatTime(currentTime);

  const quickActions = [
    {
      id: 'kidsFeed',
      title: 'Kids Activity',
      subtitle: 'View school activities',
      icon: 'image-multiple',
      iconColor: '#1E3A8A',
      bgColor: 'rgba(244, 114, 182, 0.15)',
      sticker: ICONS.family,
      tint: '#FCE7F3',
      screen: 'activityFeed'
    },
    {
      id: 'timetable',
      title: 'Timetable',
      subtitle: 'Daily school schedule',
      icon: 'calendar-clock',
      iconColor: '#1E3A8A',
      bgColor: 'rgba(99, 102, 241, 0.15)',
      sticker: ICONS.calendar,
      tint: '#DBEAFE',
      screen: 'timetable'
    },
    {
      id: 'liveCamera',
      title: 'Live Camera',
      subtitle: 'View classroom live feed',
      icon: 'broadcast',
      iconColor: '#F59E0B',
      bgColor: 'rgba(245, 158, 11, 0.15)',
      sticker: ICONS.cctvCamera,
      tint: '#FEF3C7',
      screen: 'liveCamera'
    },
    {
      id: 'emergency',
      title: 'Emergency Contact',
      subtitle: 'Call guardians quickly',
      icon: 'phone-alert',
      iconColor: '#EF4444',
      bgColor: 'rgba(239, 68, 68, 0.15)',
      sticker: ICONS.doctor,
      tint: '#FEE2E2',
      screen: 'emergencyContact'
    }
  ];

  const filteredActions = useMemo(() => {
    return quickActions.filter(action => 
        action.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        action.subtitle.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery]);

  const insets = useSafeAreaInsets();

  return (
    <View 
        className={`flex-1 ${theme === 'dark' ? 'bg-[#1E293B]' : 'bg-[#FAFAF8]'}`}
        style={{ backgroundColor: theme === 'dark' ? '#1E293B' : '#FAFAF8' }}
    >
      <RoleAuroraBackground />
      <ScrollView 
          className="flex-1" 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 150 }}
          refreshControl={
              <RefreshControl 
                  refreshing={isRefreshing} 
                  onRefresh={onRefresh}
                  colors={['#1E3A8A']}
                  tintColor={theme === 'dark' ? '#FFF' : '#1E3A8A'}
              />
          }
      >

      <ScreenHeader
        eyebrow="Explorer Mode"
        title="Quick Actions"
        subtitle="Daily playground"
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
            placeholder="Search for an action..."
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

      {/* ── Premium Info Section ── */}
      <View className="px-6 py-4">
        <View className="flex-row items-center justify-between mb-4 px-1">
          <Text className="text-[16px] font-black tracking-tight" style={{ color: colors.text }}>My Academic Info</Text>
          <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: '#EEF2FF' }}>
            <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: palette.navy }}>Live Updates</Text>
          </View>
        </View>
        
        {/* ── Same row: small cards ── */}
        <View className="flex-row justify-between">
          {/* Modern My Fees Card */}
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => navigation.navigate('myFees')}
            className="w-[48.5%] rounded-[20px] border p-4 mb-3"
            style={{
              elevation: 3,
              borderColor: financialStatus?.isOverdue ? '#FECACA' : (financialStatus?.isPending ? '#FDE68A' : '#BBF7D0'),
              backgroundColor: financialStatus?.isOverdue ? '#FEF2F2' : (financialStatus?.isPending ? '#FFFBEB' : '#F0FDF4'),
            }}
          >
            <View className="flex-row items-center justify-between mb-2">
              <View
                className="px-2 py-0.5 rounded-full"
                style={{ backgroundColor: financialStatus?.isOverdue ? '#FEE2E2' : (financialStatus?.isPending ? '#FEF3C7' : '#DCFCE7') }}
              >
                <Text className="text-[8px] font-black uppercase tracking-widest" style={{ color: financialStatus?.isOverdue ? '#991B1B' : (financialStatus?.isPending ? '#92400E' : '#166534') }} numberOfLines={1}>
                  {financialStatus?.isOverdue ? "Overdue" : (financialStatus?.isPending ? "Pending" : "Paid")}
                </Text>
              </View>
              <StickerIcon source={ICONS.wallet} size={18} box={30} tint="#FFFFFF" />
            </View>
            <Text className="font-black tracking-tight" style={{ color: financialStatus?.isOverdue ? '#991B1B' : (financialStatus?.isPending ? '#92400E' : '#166534'), fontSize: 15 }} numberOfLines={1}>My Fees</Text>
            <Text className="font-black mt-1" style={{ color: financialStatus?.isOverdue ? '#991B1B' : (financialStatus?.isPending ? '#92400E' : '#166534'), fontSize: 11 }} numberOfLines={1}>
              {totalSummary.pending > 0 
                ? `₹${totalSummary.pending.toLocaleString()} Due` 
                : `₹${totalSummary.paid.toLocaleString()} Paid`}
            </Text>
            {financialStatus?.isOverdue && totalSummary.overdue > 0 && totalSummary.current > 0 && (
               <Text className="font-black uppercase mt-0.5" style={{ color: '#991B1B', fontSize: 8 }} numberOfLines={1}>
                  (₹{totalSummary.overdue.toLocaleString()} + ₹{totalSummary.current.toLocaleString()})
               </Text>
            )}
            <View className="flex-row items-center justify-between mt-2">
              <Text className="font-bold" style={{ color: '#64748B', fontSize: 9 }} numberOfLines={1}>View history</Text>
              <MaterialCommunityIcons name="chevron-right" size={14} color={palette.navy} />
            </View>
          </TouchableOpacity>

          {/* Modern My Attendance Card */}
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => navigation.navigate('attendance')}
            className="w-[48.5%] rounded-[20px] border p-4 mb-3 bg-white"
            style={{ elevation: 3, borderColor: '#E0E7FF' }}
          >
            <View className="flex-row items-center justify-between mb-2">
              <View className="px-2 py-0.5 rounded-full" style={{ backgroundColor: '#EEF2FF' }}>
                <Text className="text-[8px] font-black uppercase tracking-widest" style={{ color: palette.navy }} numberOfLines={1}>Attendance</Text>
              </View>
              <StickerIcon source={ICONS.noteBook} size={18} box={30} tint="#FFFFFF" />
            </View>
            <Text className="font-black tracking-tight" style={{ color: palette.navy, fontSize: 15 }} numberOfLines={1}>Attendance</Text>
            <View className="flex-row items-center mt-1">
              <MaterialCommunityIcons name="trending-up" size={12} color={palette.green} />
              <Text className="font-black ml-1" style={{ color: palette.green, fontSize: 11 }} numberOfLines={1}>94% Regularity</Text>
            </View>
            <View className="flex-row items-center justify-between mt-2">
              <Text className="font-bold" style={{ color: '#64748B', fontSize: 9 }} numberOfLines={1}>Daily logbook</Text>
              <MaterialCommunityIcons name="chevron-right" size={14} color={palette.navy} />
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Daily Actions ── */}
      <View className="px-6 pb-12">
        <SectionHeader
          title="Daily Playground"
          actionLabel={`${filteredActions.length} actions`}
        />

        <Card padded={false}>
          <View className="px-4">
            {filteredActions.length > 0 ? (
              filteredActions.map((action, index) => (
                <ListRow
                  key={action.id}
                  icon={action.sticker}
                  tint={action.tint}
                  title={action.title}
                  subtitle={action.subtitle}
                  last={index === filteredActions.length - 1}
                  onPress={() => navigation.navigate(action.screen)}
                />
              ))
            ) : (
              <View className="items-center py-10">
                <StickerIcon source={ICONS.megaphone} box={56} size={38} tint="#FEF3C7" />
                <Text className="font-bold mt-3" style={{ fontSize: fontSize.body, color: palette.muted }}>
                  No actions found
                </Text>
              </View>
            )}
          </View>
        </Card>
      </View>
      </ScrollView>
    </View>
  );
}

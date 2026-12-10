import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, TouchableOpacity, ScrollView, ActivityIndicator, FlatList, Modal, RefreshControl } from 'react-native';
import { Text } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '../../services/api';
import Card from '../../components/ui/Card';
import ScreenHeader from '../../components/ui/ScreenHeader';
import SectionHeader from '../../components/ui/SectionHeader';
import StickerIcon from '../../components/ui/StickerIcon';
import AuroraBackground from '../../components/ui/AuroraBackground';
import { palette, fontSize } from '../../components/ui/tokens';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const YEARS = [2023, 2024, 2025, 2026];

interface BackendRecord {
  id: number;
  student_id: number;
  date: string;
  status: 'present' | 'absent' | 'late' | 'holiday';
  in_time: string | null;
  out_time: string | null;
  dropped_by_type: string | null;
  picked_by_type: string | null;
  dropped_by_name: string | null;
  picked_by_name: string | null;
}

export default function AttendanceScreen({ navigation }: any) {
  const { user } = useAuth();
  const { colors, theme: appTheme } = useTheme();
  const insets = useSafeAreaInsets();
  const isDark = appTheme === 'dark';

  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [records, setRecords] = useState<BackendRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showMonthSelector, setShowMonthSelector] = useState(false);
  const [showYearSelector, setShowYearSelector] = useState(false);

  const fetchAttendance = useCallback(async (showIndicator = true) => {
    if (!user?.id) return;
    try {
      if (showIndicator) setLoading(true);
      const res = await api.get(`/attendance?student_id=${user.id}&user_role=${user.role}`);
      setRecords(res.data);
    } catch (error) {
      console.error('Fetch attendance error:', error);
    } finally {
      if (showIndicator) setLoading(false);
      setIsRefreshing(false);
    }
  }, [user?.id, user?.role]);

  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchAttendance(false);
  }, [fetchAttendance]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);



  const attendanceData = useMemo(() => {
    const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    const result = [];
    const today = new Date();
    today.setHours(0,0,0,0);
    
    const recordMap: Record<string, BackendRecord> = {};
    records.forEach(r => {
      recordMap[r.date] = r;
    });

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dateObj = new Date(selectedYear, selectedMonth, day);
      dateObj.setHours(0,0,0,0);
      const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
      const record = recordMap[dateStr];

      result.push({
        day,
        dayName,
        date: dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        fullDate: dateStr,
        status: record?.status || 'not_marked',
        clockIn: record?.in_time,
        clockOut: record?.out_time,
        clockInBy: record?.dropped_by_name || record?.dropped_by_type,
        clockOutBy: record?.picked_by_name || record?.picked_by_type,
      });
    }

    return result.reverse();
  }, [records, selectedMonth, selectedYear]);

  const stats = useMemo(() => {
    const relevant = attendanceData.filter(d => 
        (d.status === 'present' || d.status === 'absent' || d.status === 'late')
    );
    const present = relevant.filter(d => d.status === 'present' || d.status === 'late').length;
    const total = relevant.length;
    return {
      present,
      absent: relevant.filter(d => d.status === 'absent').length,
      holiday: attendanceData.filter(d => d.status === 'holiday').length,
      percentage: total > 0 ? Math.round((present / total) * 100) : 0,
    };
  }, [attendanceData]);

  const renderItem = ({ item }: { item: any }) => (
    <Card className="mb-3">
      <View className="flex-row items-center justify-between">
      <View className="flex-row items-center flex-1 mr-2">
        <View className={`${item.status === 'present' ? '' : (item.status === 'absent' ? 'bg-[#FEE2E2]' : 'bg-[#F1F5F9]')} w-11 h-11 rounded-[15px] items-center justify-center mr-3`} style={item.status === 'present' ? { backgroundColor: palette.navy } : {}}>
          <Text className="font-black" style={{ color: item.status === 'present' || item.status === 'absent' ? '#FFFFFF' : palette.ink, fontSize: fontSize.small }}>{item.day}</Text>
        </View>
        <View style={{ flexShrink: 1 }}>
          <Text className="font-black tracking-tight" style={{ color: palette.ink, fontSize: fontSize.small }} numberOfLines={1}>{item.dayName}, {item.date}</Text>
          <Text className={`font-black uppercase tracking-widest mt-0.5 ${item.status === 'present' ? 'text-[#166534]' : (item.status === 'absent' ? 'text-[#991B1B]' : 'text-gray-400')}`} style={{ fontSize: fontSize.micro }}>
            {item.status.replace('_', ' ')}
          </Text>
        </View>
      </View>
      
      {item.status === 'present' && (
        <View className="items-end px-2.5 py-1.5 rounded-xl" style={{ backgroundColor: '#EEF2FF' }}>
          <View className="flex-row items-center">
            <MaterialCommunityIcons name="clock-check-outline" size={12} color={palette.navy} />
            <Text className="font-black ml-1.5" style={{ color: palette.navy, fontSize: fontSize.tiny }}>{item.clockIn || '--:--'}</Text>
          </View>
        </View>
      )}
      </View>
    </Card>
  );

  return (
    <View className="flex-1" style={{ backgroundColor: isDark ? colors.backgroundHex : '#FAFAF8' }}>
      <AuroraBackground />
      <View className="flex-1">
        {/* Header */}
        <ScreenHeader
          eyebrow="My Attendance"
          title="Attendance"
          subtitle={`${MONTHS[selectedMonth].substring(0,3)} ${selectedYear}`}
          right={
            <View className="flex-row items-center">
              <TouchableOpacity 
                onPress={() => navigation.goBack()}
                className={`w-14 h-14 rounded-[18px] items-center justify-center border mr-2 ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-[#E5E7EB]'}`}
              >
                <MaterialCommunityIcons name="arrow-left" size={24} color={isDark ? '#FFF' : palette.navy} />
              </TouchableOpacity>
              <StickerIcon source={require('../../assets/icons/note-book.webp')} box={48} size={30} tint="#EEF2FF" />
            </View>
          }
        />

        {/* Stats Section */}
        <View className="px-6 mb-5 flex-row" style={{ columnGap: 10 }}>
          <Card className="flex-1 p-4 items-center">
            <Text className="font-black" style={{ color: palette.navy, fontSize: fontSize.title }}>{stats.present}</Text>
            <Text className={`font-black uppercase tracking-widest mt-1 ${colors.textTertiary}`} style={{ fontSize: 8 }}>Days In</Text>
          </Card>
          <Card className="flex-1 p-4 items-center">
            <Text className="font-black" style={{ color: palette.red, fontSize: fontSize.title }}>{stats.absent}</Text>
            <Text className={`font-black uppercase tracking-widest mt-1 ${colors.textTertiary}`} style={{ fontSize: 8 }}>Absent</Text>
          </Card>
          <TouchableOpacity 
            onPress={() => setShowMonthSelector(true)}
            className="flex-[1.4] p-4 rounded-[20px] items-center border"
            style={{ backgroundColor: '#EEF2FF', borderColor: '#E0E7FF' }}
          >
            <Text className={`font-black tracking-tight ${colors.text}`} style={{ fontSize: fontSize.small }} numberOfLines={1}>{MONTHS[selectedMonth].substring(0,3)} {selectedYear}</Text>
            <View className="flex-row items-center mt-1">
               <Text className="font-black uppercase tracking-widest" style={{ color: palette.navy, fontSize: 8 }}>Pick Period</Text>
               <MaterialCommunityIcons name="chevron-down" size={12} color={palette.navy} style={{ marginLeft: 4 }} />
            </View>
          </TouchableOpacity>
        </View>

        {/* List Header */}
        <View className="px-6 mb-3 flex-row items-center justify-between">
          <SectionHeader title="Registry" />
          {loading && <ActivityIndicator color={palette.navy} size="small" />}
        </View>

        <FlatList
          data={attendanceData}
          keyExtractor={(item) => item.day.toString()}
          renderItem={renderItem}
          className="px-6"
          showsVerticalScrollIndicator={false}
          refreshControl={
              <RefreshControl 
                  refreshing={isRefreshing} 
                  onRefresh={onRefresh}
                  colors={['#1E3A8A']}
                  tintColor={isDark ? '#FFF' : '#1E3A8A'}
              />
          }
          contentContainerStyle={{ paddingBottom: 100 }}
          ListEmptyComponent={
            <View className="items-center py-20 opacity-20">
               <MaterialCommunityIcons name="calendar-blank-outline" size={80} color={colors.text} />
               <Text className={`font-black uppercase tracking-[5px] ${colors.text} mt-4 text-[11px]`}>No Records</Text>
            </View>
          }
        />
      </View>

      {/* Select Month Modal */}
      {showMonthSelector && (
        <View className="absolute inset-0 z-50 justify-center items-center bg-black/80 px-6">
          <View className={`${isDark ? 'bg-[#1c1c1a]' : 'bg-white'} w-full rounded-[24px] p-6 border border-[#E5E7EB] dark:border-white/10`}>
            <Text className={`text-[16px] font-black ${colors.text} mb-4 text-center tracking-tight`}>Select Month</Text>
            <View className="flex-row flex-wrap justify-between">
              {MONTHS.map((m, i) => (
                <TouchableOpacity 
                   key={m}
                   onPress={() => { setSelectedMonth(i); setShowMonthSelector(false); }}
                   className={`w-[48%] py-3 rounded-[16px] mb-3 items-center border ${selectedMonth === i ? 'border-[#1E3A8A] bg-[#1E3A8A]' : (isDark ? 'border-white/5 bg-white/5' : 'border-gray-100 bg-gray-50')}`}
                >
                  <Text className={`font-black text-[11px] uppercase tracking-widest ${selectedMonth === i ? 'text-white' : colors.text}`}>{m}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity 
               onPress={() => { setShowMonthSelector(false); setShowYearSelector(true); }}
               className="mt-4 p-4 items-center"
            >
               <Text className="text-[#1E3A8A] font-black uppercase tracking-widest text-[10px]">Change Academic Year Instead</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={() => setShowMonthSelector(false)}
              className="mt-4 bg-gray-100 dark:bg-white/10 py-3 rounded-[16px] items-center"
            >
              <Text className="font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest text-[10px]">Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Select Year Modal */}
      {showYearSelector && (
        <View className="absolute inset-0 z-50 justify-center items-center bg-black/80 px-6">
          <View className={`${isDark ? 'bg-[#1c1c1a]' : 'bg-white'} w-full rounded-[24px] p-6 border border-[#E5E7EB] dark:border-white/10`}>
            <Text className={`text-[16px] font-black ${colors.text} mb-4 text-center tracking-tight`}>Select Year</Text>
            <View className="flex-row flex-wrap justify-between">
              {YEARS.map((y) => (
                <TouchableOpacity 
                   key={y}
                   onPress={() => { setSelectedYear(y); setShowYearSelector(false); }}
                   className={`w-[48%] py-3 rounded-[16px] mb-3 items-center border ${selectedYear === y ? 'border-[#1E3A8A] bg-[#1E3A8A]' : (isDark ? 'border-white/5 bg-white/5' : 'border-gray-100 bg-gray-50')}`}
                >
                  <Text className={`font-black text-[12px] ${selectedYear === y ? 'text-white' : colors.text}`}>{y}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity 
              onPress={() => setShowYearSelector(false)}
              className="mt-6 bg-gray-100 dark:bg-white/10 py-3 rounded-[16px] items-center"
            >
              <Text className="font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest text-[10px]">Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, TouchableOpacity, ScrollView, ActivityIndicator, Dimensions, Modal, Animated, Easing, RefreshControl } from 'react-native';
import { Text } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import Card from '../../components/ui/Card';
import ScreenHeader from '../../components/ui/ScreenHeader';
import StickerIcon from '../../components/ui/StickerIcon';
import AuroraBackground from '../../components/ui/AuroraBackground';
import { palette, fontSize } from '../../components/ui/tokens';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export default function MyAttendanceScreen({ navigation }: any) {
  const { user } = useAuth();
  const { colors, theme: appTheme } = useTheme();
  const insets = useSafeAreaInsets();
  const isDark = appTheme === 'dark';
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [records, setRecords] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showMonthDropdown, setShowMonthDropdown] = useState(false);

  const fetchAttendance = useCallback(async (showIndicator = true) => {
    if (!user) return;
    try {
      if (showIndicator) setIsLoading(true);
      const response = await api.get(`/attendance?student_id=${user.id}&user_role=teacher`);
      setRecords(response.data);
    } catch (error) {
      console.error('Error fetching attendance:', error);
    } finally {
      if (showIndicator) setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [user]);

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
    
    const recordMap: Record<string, any> = {};
    records.forEach(r => { recordMap[r.date] = r; });

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dateObj = new Date(selectedYear, selectedMonth, day);
      dateObj.setHours(0,0,0,0);
      const record = recordMap[dateStr];

      let derivedStatus = 'not_marked';
      if (record) derivedStatus = record.status;
      else if (dateObj.getTime() > today.getTime()) derivedStatus = 'upcoming';
      else if (dateObj.getTime() < today.getTime()) derivedStatus = 'absent';
      else derivedStatus = 'pending';

      result.push({
        day,
        dayName: dateObj.toLocaleDateString('en-US', { weekday: 'short' }),
        date: dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        fullDate: dateStr,
        status: derivedStatus,
        inTime: record?.in_time,
        outTime: record?.out_time
      });
    }
    return result;
  }, [selectedMonth, selectedYear, records]);

  const stats = useMemo(() => {
    const monthRecords = records.filter(r => {
      const [y, m] = r.date.split('-');
      return parseInt(y) === selectedYear && parseInt(m) === (selectedMonth + 1);
    });
    return {
      present: monthRecords.filter(r => r.status === 'present').length,
      late: monthRecords.filter(r => r.status === 'late').length,
      total: monthRecords.length
    };
  }, [selectedMonth, selectedYear, records]);

  return (
    <View className="flex-1" style={{ backgroundColor: isDark ? colors.backgroundHex : '#FAFAF8' }}>
      <AuroraBackground />
      <View className="flex-1">
        {/* Header */}
        <ScreenHeader
          eyebrow="Duty Log"
          title="My Duty"
          subtitle="Attendance"
          right={
            <View className="flex-row items-center">
              <TouchableOpacity 
                onPress={() => navigation.goBack()}
                className={`w-14 h-14 rounded-[18px] items-center justify-center border mr-2 ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-[#E5E7EB]'}`}
              >
                <MaterialCommunityIcons name="arrow-left" size={24} color={isDark ? '#FFF' : palette.navy} />
              </TouchableOpacity>
              <TouchableOpacity 
                onPress={() => setShowMonthDropdown(true)}
                className={`w-16 h-16 rounded-[22px] items-center justify-center border ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-[#E5E7EB]'}`}
              >
                 <StickerIcon source={require('../../assets/icons/note-book.webp')} size={30} box={52} tint="transparent" />
              </TouchableOpacity>
            </View>
          }
        />

        {/* Stats Bar */}
        <View className="flex-row px-6 mb-4" style={{ columnGap: 10 }}>
           <Card className="flex-1 p-4 items-center">
              <Text className="font-black" style={{ color: palette.green, fontSize: fontSize.title }}>{stats.present}</Text>
              <Text className="font-black uppercase tracking-widest mt-1" style={{ color: '#9CA3AF', fontSize: 8 }}>Present</Text>
           </Card>
           <Card className="flex-1 p-4 items-center">
              <Text className="font-black" style={{ color: '#92400E', fontSize: fontSize.title }}>{stats.late}</Text>
              <Text className="font-black uppercase tracking-widest mt-1" style={{ color: '#9CA3AF', fontSize: 8 }}>Late</Text>
           </Card>
           <Card className="flex-1 p-4 items-center">
              <Text className={`font-black ${colors.text}`} style={{ fontSize: fontSize.title }}>{stats.total}</Text>
              <Text className="font-black uppercase tracking-widest mt-1" style={{ color: '#9CA3AF', fontSize: 8 }}>Logged</Text>
           </Card>
        </View>

        <View className="flex-row items-center justify-between px-6 mb-4">
            <Text className={`font-black ${colors.text} text-[13px]`}>{MONTHS[selectedMonth]} {selectedYear}</Text>
            <View className="bg-amber-100 dark:bg-amber-500/10 px-3 py-1 rounded-full border border-amber-200 dark:border-amber-500/20">
               <Text className="text-[#1E3A8A] text-[9px] font-black uppercase tracking-widest">Monthly Pulse</Text>
            </View>
        </View>

        <ScrollView 
            className="flex-1 px-6" 
            showsVerticalScrollIndicator={false}
            refreshControl={
                <RefreshControl 
                    refreshing={isRefreshing} 
                    onRefresh={onRefresh}
                    colors={['#1E3A8A']}
                    tintColor={isDark ? '#FFF' : '#1E3A8A'}
                />
            }
        >
          {isLoading ? (
            <ActivityIndicator size="large" color="#1E3A8A" style={{ marginTop: 50 }} />
          ) : (
            attendanceData.map((item, index) => (
              <View 
                key={index}
                className={`mb-5 p-5 rounded-[20px] border flex-row items-center justify-between ${isDark ? 'bg-white/5 border-white/5' : 'bg-white border-gray-50 shadow-sm'}`}
              >
                <View className="flex-row items-center">
                  <View className={`w-11 h-11 rounded-[15px] items-center justify-center mr-3 ${
                    item.status === 'present' ? 'bg-green-500/10' : 
                    item.status === 'absent' ? 'bg-red-500/10' : 
                    item.status === 'late' ? 'bg-orange-500/10' : (isDark ? 'bg-white/5' : 'bg-gray-100')
                  }`}>
                    <Text className={`font-black text-[14px] ${
                      item.status === 'present' ? 'text-green-600' : 
                      item.status === 'absent' ? 'text-red-600' : 
                      item.status === 'late' ? 'text-orange-600' : (isDark ? 'text-gray-600' : 'text-gray-300')
                    }`}>{item.day}</Text>
                    <Text className={`text-[8px] font-black ${colors.textTertiary} uppercase`}>{item.dayName}</Text>
                  </View>
                  <View>
                    <Text className={`font-black ${colors.text} text-[12px]`}>{item.date}</Text>
                    <View className="flex-row items-center mt-1.5 gap-3">
                      {item.inTime && (
                        <View className="flex-row items-center">
                          <MaterialCommunityIcons name="clock-in" size={12} color="#10B981" />
                          <Text className="text-green-600 text-[10px] font-black ml-1">{item.inTime}</Text>
                        </View>
                      )}
                      {item.outTime && (
                        <View className="flex-row items-center">
                          <MaterialCommunityIcons name="clock-out" size={12} color="#EF4444" />
                          <Text className="text-red-600 text-[10px] font-black ml-1">{item.outTime}</Text>
                        </View>
                      )}
                      {!item.inTime && !item.outTime && (
                         <Text className="text-gray-400 text-[9px] font-bold italic">No records found</Text>
                      )}
                    </View>
                  </View>
                </View>

                <View className={`px-3 py-1.5 rounded-full ${
                  item.status === 'present' ? 'bg-green-500' : 
                  item.status === 'absent' ? 'bg-red-500' : 
                  item.status === 'late' ? 'bg-orange-500' : (isDark ? 'bg-white/10' : 'bg-gray-100')
                }`}>
                  <Text className={`text-white text-[9px] font-black uppercase tracking-widest ${item.status === 'not_marked' ? 'text-gray-400' : ''}`}>
                    {item.status === 'not_marked' ? 'N/A' : item.status}
                  </Text>
                </View>
              </View>
            ))
          )}
          <View className="h-32" />
        </ScrollView>
      </View>

      {/* Month Dropdown Overlay */}
      <Modal visible={showMonthDropdown} transparent animationType="fade">
        <View className="flex-1 bg-black/80 items-center justify-center px-6">
          <View className={`${isDark ? 'bg-[#1E293B]' : 'bg-white'} w-full rounded-[24px] p-6 shadow-2xl border border-white/10`}>
            <Text className={`text-[16px] font-black ${colors.text} mb-4 text-center tracking-tight`}>Select Period</Text>
            <View className="flex-row flex-wrap justify-between">
              {MONTHS.map((m, i) => (
                <TouchableOpacity 
                   key={m}
                   onPress={() => { setSelectedMonth(i); setShowMonthDropdown(false); }}
                   className={`w-[48%] py-3 rounded-[16px] mb-3 items-center border ${selectedMonth === i ? 'bg-[#1E3A8A] border-[#1E3A8A]' : (isDark ? 'border-white/5 bg-white/5' : 'border-gray-50 bg-gray-50')}`}
                >
                  <Text className={`font-black uppercase tracking-widest text-[10px] ${selectedMonth === i ? 'text-white' : colors.textSecondary}`}>{m}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity 
              onPress={() => setShowMonthDropdown(false)}
              className="mt-6 bg-gray-100 dark:bg-white/10 py-3 rounded-[16px] items-center"
            >
              <Text className="font-black text-gray-400 uppercase tracking-widest text-[11px]">Close Panel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

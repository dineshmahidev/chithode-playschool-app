import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { View, TouchableOpacity, Image, ActivityIndicator, FlatList, Modal } from 'react-native';
import { Text, TextInput } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import api from '../../services/api';
import AuroraBackground from '../../components/ui/AuroraBackground';
import { SortPillsBar, PaginationBar, SortOption, CommonSortKey, paginateItems, sortUserRecords } from '../../components/ui/ListControls';

const NAVY = '#1E3A8A';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const STUDENT_FALLBACK = require('../../assets/icons/student.webp');
const ANALYTICS_ICON = require('../../assets/icons/exam-results.webp');
const CALENDAR_ICON = require('../../assets/icons/calendar.webp');
const INFO_ICON = require('../../assets/icons/info.webp');

export default function StudentAttendanceReportScreen({ navigation }: any) {
  const { colors, theme: appTheme } = useTheme();
  const { users } = useAuth();
  const insets = useSafeAreaInsets();
  const isDark = appTheme === 'dark';

  const [selectedStudent, setSelectedStudent] = useState<any | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [monthlyRecords, setMonthlyRecords] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showMonthSelector, setShowMonthSelector] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<CommonSortKey>('name_asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [showAll, setShowAll] = useState(false);
  const PAGE_SIZE = 10;

  const sortOptions: SortOption<CommonSortKey>[] = useMemo(() => [
    { key: 'name_asc', label: 'A–Z' },
    { key: 'name_desc', label: 'Z–A' },
    { key: 'id_asc', label: 'ID' },
  ], []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, sortBy]);

  const students = useMemo(() => {
    const list = users.filter(u => u.role === 'student');
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? list.filter(s =>
          s.name.toLowerCase().includes(q) ||
          (s.studentId && s.studentId.toString().toLowerCase().includes(q)) ||
          (s.category && s.category.toLowerCase().includes(q))
        )
      : list;
    return sortUserRecords(filtered, sortBy);
  }, [users, searchQuery, sortBy]);

  const { pagedItems: pagedStudents, totalPages, safePage } = useMemo(
    () => paginateItems(students, currentPage, PAGE_SIZE, showAll),
    [students, currentPage, showAll]
  );

  const fetchMonthlyRecords = useCallback(async (studentId: string) => {
    try {
      setIsLoading(true);
      const response = await api.get(`/attendance?student_id=${studentId}&user_role=student`);
      const data = Array.isArray(response.data) ? response.data : [];

      const attendanceMap: Record<string, any> = {};
      data.forEach((r: any) => {
        if (r?.date) attendanceMap[String(r.date).slice(0, 10)] = r;
      });

      const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
      const records = [];

      for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const dayRecord = attendanceMap[dateStr];
        if (!dayRecord || !dayRecord.status || dayRecord.status === 'not_marked') continue;
        const dateObj = new Date(selectedYear, selectedMonth, day);

        records.push({
          day,
          dayName: dateObj.toLocaleDateString('en-US', { weekday: 'short' }),
          date: dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          status: dayRecord.status,
          clockIn: dayRecord.in_time,
          clockOut: dayRecord.out_time,
          clockInBy: dayRecord.dropped_by_type,
          clockOutBy: dayRecord.picked_by_type,
        });
      }
      setMonthlyRecords(records);
    } catch (error) {
      console.error('Error fetching monthly records:', error);
    } finally {
      setIsLoading(false);
    }
  }, [selectedMonth, selectedYear]);

  useEffect(() => {
    if (selectedStudent) fetchMonthlyRecords(selectedStudent.id);
  }, [selectedStudent, selectedMonth, selectedYear, fetchMonthlyRecords]);

  const stats = useMemo(() => {
    const valid = monthlyRecords.filter(r => r.status !== 'not_marked');
    const present = valid.filter(r => r.status === 'present').length;
    const absent = valid.filter(r => r.status === 'absent').length;
    const late = valid.filter(r => r.status === 'late').length;
    const total = valid.length;
    const rate = total > 0 ? Math.round((present / total) * 100) : 0;
    return { present, absent, late, total, rate };
  }, [monthlyRecords]);

  const getStudentPhoto = (student: any) => student?.avatar || student?.studentPhoto || null;

  return (
    <View
      className={`flex-1 ${isDark ? 'bg-[#1E293B]' : ''}`}
      style={{ backgroundColor: isDark ? '#1E293B' : '#FAFAF8' }}
    >
      <AuroraBackground />

      <View className="flex-1">
        {/* Header */}
        <View style={{ paddingTop: Math.max(insets.top, 20) }} className="px-6 pb-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-1 mr-4">
              <TouchableOpacity
                onPress={() => (selectedStudent ? setSelectedStudent(null) : navigation.goBack())}
                activeOpacity={0.8}
                className={`w-12 h-12 rounded-[16px] items-center justify-center border mb-3 ${
                  isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'
                }`}
              >
                <MaterialCommunityIcons name="arrow-left" size={22} color={isDark ? '#FFF' : NAVY} />
              </TouchableOpacity>
              <Text className="text-[10px] font-bold uppercase tracking-[2px]" style={{ color: '#9CA3AF' }}>
                {selectedStudent ? 'Student Analytics' : 'Roster'}
              </Text>
              <Text
                className="text-[24px] font-black tracking-tight mt-0.5"
                style={{ color: isDark ? '#FFFFFF' : NAVY }}
                numberOfLines={1}
              >
                {selectedStudent ? selectedStudent.name : 'Analytics'}
              </Text>
              <View
                className="self-start flex-row items-center px-2.5 py-1 rounded-full mt-2"
                style={{ backgroundColor: isDark ? 'rgba(30,58,138,0.35)' : '#EEF2FF' }}
              >
                <Image source={ANALYTICS_ICON} style={{ width: 11, height: 11 }} resizeMode="contain" />
                <Text
                  className="text-[9px] font-bold uppercase tracking-widest ml-1.5"
                  style={{ color: isDark ? '#93C5FD' : NAVY }}
                >
                  {selectedStudent ? `${MONTHS[selectedMonth]} ${selectedYear}` : 'Monthly Tracking'}
                </Text>
              </View>
            </View>

            <View
              className={`w-14 h-14 rounded-[20px] items-center justify-center border ${
                isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'
              }`}
            >
              <Image source={ANALYTICS_ICON} style={{ width: 30, height: 30 }} resizeMode="contain" />
            </View>
          </View>
        </View>

        {!selectedStudent ? (
          /* ── Student Roster List ── */
          <View className="flex-1 px-6">
            <View
              className={`${
                isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'
              } px-4 py-3 rounded-[18px] border mb-5 flex-row items-center`}
              style={{ elevation: 2 }}
            >
              <MaterialCommunityIcons name="magnify" size={20} color="#9CA3AF" />
              <TextInput
                className={`ml-3 flex-1 font-bold ${colors.text} text-[13px] p-0`}
                placeholder="Search student name or ID..."
                placeholderTextColor={isDark ? '#64748B' : '#9CA3AF'}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <MaterialCommunityIcons name="close-circle" size={18} color="#9CA3AF" />
                </TouchableOpacity>
              )}
            </View>

            <View className="mb-4 -mt-2">
              <SortPillsBar options={sortOptions} selected={sortBy} onSelect={setSortBy} />
            </View>

            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-[15px] font-black tracking-tight" style={{ color: isDark ? '#FFF' : NAVY }}>
                Students
              </Text>
              <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
                {students.length} Total
              </Text>
            </View>

            <FlatList
              data={pagedStudents}
              keyExtractor={(item) => item.id.toString()}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 100 }}
              renderItem={({ item }) => {
                const photo = getStudentPhoto(item);
                return (
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => setSelectedStudent(item)}
                    className={`p-4 rounded-[20px] mb-3 flex-row items-center border ${
                      isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'
                    }`}
                    style={{ elevation: 2 }}
                  >
                    <View
                      className="w-12 h-12 rounded-[15px] items-center justify-center mr-3.5 overflow-hidden"
                      style={{ backgroundColor: isDark ? 'rgba(30,58,138,0.3)' : '#EEF2FF' }}
                    >
                      {photo ? (
                        <Image source={{ uri: photo }} style={{ width: 48, height: 48 }} resizeMode="cover" />
                      ) : (
                        <Image source={STUDENT_FALLBACK} style={{ width: 30, height: 30 }} resizeMode="contain" />
                      )}
                    </View>
                    <View className="flex-1 mr-2">
                      <Text className={`text-[14px] font-black ${colors.text} tracking-tight`} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <View className="flex-row items-center mt-1 gap-2">
                        <Text className="text-[10px] font-bold uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
                          ID: {item.studentId || item.id}
                        </Text>
                        {item.category ? (
                          <View className="px-2 py-0.5 rounded-full" style={{ backgroundColor: '#FEF3C7' }}>
                            <Text className="text-[8px] font-black uppercase tracking-widest" style={{ color: '#92400E' }}>
                              {item.category}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    </View>
                    <MaterialCommunityIcons name="chevron-right" size={20} color="#CBD5E1" />
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <View className="items-center justify-center py-16">
                  <Image source={INFO_ICON} style={{ width: 48, height: 48, opacity: 0.6 }} resizeMode="contain" />
                  <Text className="font-black uppercase tracking-widest mt-4 text-[11px]" style={{ color: '#9CA3AF' }}>
                    No Students Found
                  </Text>
                </View>
              }
              ListFooterComponent={
                <PaginationBar
                  currentPage={safePage}
                  totalPages={totalPages}
                  totalItems={students.length}
                  pageSize={PAGE_SIZE}
                  showAll={showAll}
                  onPageChange={setCurrentPage}
                  onToggleShowAll={() => setShowAll((prev) => !prev)}
                />
              }
            />
          </View>
        ) : (
          /* ── Per-Student Detail Analytics ── */
          <View className="flex-1 px-6">
            {/* Student Analytics Summary Card */}
            <View
              className={`rounded-[24px] border p-5 mb-5 ${
                isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'
              }`}
              style={{
                shadowColor: '#0F172A',
                shadowOpacity: 0.06,
                shadowRadius: 14,
                shadowOffset: { width: 0, height: 6 },
                elevation: 4,
              }}
            >
              <View className="flex-row items-center justify-between mb-4">
                <View className="flex-row items-center flex-1 mr-3">
                  <View
                    className="w-12 h-12 rounded-[16px] items-center justify-center mr-3 overflow-hidden"
                    style={{ backgroundColor: isDark ? 'rgba(30,58,138,0.35)' : '#EEF2FF' }}
                  >
                    {getStudentPhoto(selectedStudent) ? (
                      <Image
                        source={{ uri: getStudentPhoto(selectedStudent) }}
                        style={{ width: 48, height: 48 }}
                        resizeMode="cover"
                      />
                    ) : (
                      <Image source={STUDENT_FALLBACK} style={{ width: 30, height: 30 }} resizeMode="contain" />
                    )}
                  </View>
                  <View className="flex-1">
                    <Text className="text-[15px] font-black tracking-tight" style={{ color: isDark ? '#FFF' : NAVY }} numberOfLines={1}>
                      {selectedStudent.name}
                    </Text>
                    <Text className="text-[10px] font-bold uppercase tracking-widest mt-0.5" style={{ color: '#9CA3AF' }}>
                      ID: {selectedStudent.studentId || selectedStudent.id} · {stats.rate}% Attendance
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={() => setShowMonthSelector(true)}
                  activeOpacity={0.85}
                  className="flex-row items-center px-3 py-2 rounded-full"
                  style={{ backgroundColor: isDark ? 'rgba(30,58,138,0.35)' : '#EEF2FF' }}
                >
                  <Image source={CALENDAR_ICON} style={{ width: 14, height: 14 }} resizeMode="contain" />
                  <Text
                    className="text-[10px] font-black uppercase tracking-widest ml-1.5"
                    style={{ color: isDark ? '#93C5FD' : NAVY }}
                  >
                    {SHORT_MONTHS[selectedMonth]}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Progress bar */}
              <View className="h-1.5 rounded-full overflow-hidden mb-4" style={{ backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9' }}>
                <View style={{ width: `${stats.rate}%`, height: '100%', backgroundColor: NAVY, borderRadius: 99 }} />
              </View>

              {/* 3 Stat Tiles */}
              <View className="flex-row gap-2.5">
                <View
                  className="flex-1 rounded-[16px] p-3 items-center"
                  style={{ backgroundColor: isDark ? 'rgba(16,185,129,0.14)' : '#DCFCE7' }}
                >
                  <Text className="text-[18px] font-black" style={{ color: isDark ? '#34D399' : '#15803D' }}>
                    {stats.present}
                  </Text>
                  <Text className="text-[9px] font-black uppercase tracking-widest mt-0.5" style={{ color: isDark ? '#34D399' : '#15803D' }}>
                    Present
                  </Text>
                </View>

                <View
                  className="flex-1 rounded-[16px] p-3 items-center"
                  style={{ backgroundColor: isDark ? 'rgba(239,68,68,0.14)' : '#FEE2E2' }}
                >
                  <Text className="text-[18px] font-black" style={{ color: isDark ? '#F87171' : '#B91C1C' }}>
                    {stats.absent}
                  </Text>
                  <Text className="text-[9px] font-black uppercase tracking-widest mt-0.5" style={{ color: isDark ? '#F87171' : '#B91C1C' }}>
                    Absent
                  </Text>
                </View>

                <View
                  className="flex-1 rounded-[16px] p-3 items-center"
                  style={{ backgroundColor: isDark ? 'rgba(251,191,36,0.16)' : '#FEF3C7' }}
                >
                  <Text className="text-[18px] font-black" style={{ color: isDark ? '#FCD34D' : '#B45309' }}>
                    {stats.late}
                  </Text>
                  <Text className="text-[9px] font-black uppercase tracking-widest mt-0.5" style={{ color: isDark ? '#FCD34D' : '#B45309' }}>
                    Late
                  </Text>
                </View>
              </View>
            </View>

            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-[15px] font-black tracking-tight" style={{ color: isDark ? '#FFF' : NAVY }}>
                Daily Logs
              </Text>
              <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
                {stats.total} Marked
              </Text>
            </View>

            {isLoading ? (
              <View className="flex-1 items-center justify-center py-12">
                <ActivityIndicator size="large" color={NAVY} />
                <Text className="mt-3 text-[10px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
                  Loading Records...
                </Text>
              </View>
            ) : (
              <FlatList
                data={monthlyRecords}
                keyExtractor={(item) => item.day.toString()}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 100 }}
                ListEmptyComponent={
                  <View className="items-center justify-center py-12">
                    <Image source={INFO_ICON} style={{ width: 42, height: 42, opacity: 0.6 }} resizeMode="contain" />
                    <Text className="font-black uppercase tracking-widest mt-3 text-[11px]" style={{ color: '#9CA3AF' }}>
                      No attendance marked for {MONTHS[selectedMonth]} {selectedYear}
                    </Text>
                  </View>
                }
                renderItem={({ item }) => {
                  const isPresent = item.status === 'present';
                  const isAbsent = item.status === 'absent';
                  const isLate = item.status === 'late';
                  const badgeBg = isPresent
                    ? '#DCFCE7'
                    : isAbsent
                      ? '#FEE2E2'
                      : isLate
                        ? '#FEF3C7'
                        : isDark
                          ? 'rgba(255,255,255,0.06)'
                          : '#F1F5F9';
                  const badgeColor = isPresent
                    ? '#15803D'
                    : isAbsent
                      ? '#B91C1C'
                      : isLate
                        ? '#B45309'
                        : '#94A3B8';

                  return (
                    <View
                      className={`p-3.5 rounded-[18px] mb-2.5 flex-row items-center border ${
                        isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'
                      }`}
                      style={{ elevation: 1 }}
                    >
                      <View
                        className="w-11 h-11 rounded-[14px] items-center justify-center mr-3.5"
                        style={{ backgroundColor: badgeBg }}
                      >
                        <Text className="font-black text-[14px]" style={{ color: badgeColor }}>
                          {item.day}
                        </Text>
                      </View>
                      <View className="flex-1">
                        <Text className={`font-black ${colors.text} text-[13px] tracking-tight`}>
                          {item.dayName}, {item.date}
                        </Text>
                        <View className="flex-row items-center mt-1">
                          <View className="w-1.5 h-1.5 rounded-full mr-1.5" style={{ backgroundColor: badgeColor }} />
                          <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: badgeColor }}>
                            {item.status.replace('_', ' ')}
                          </Text>
                        </View>
                      </View>

                      {isPresent && (item.clockIn || item.clockOut) && (
                        <View
                          className="items-end rounded-[12px] py-1.5 px-2.5"
                          style={{ backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#F8FAFC' }}
                        >
                          {item.clockIn ? (
                            <Text className="text-[10px] font-black" style={{ color: '#15803D' }}>
                              IN {item.clockIn}
                            </Text>
                          ) : null}
                          {item.clockOut ? (
                            <Text className="text-[10px] font-black mt-0.5" style={{ color: isDark ? '#93C5FD' : NAVY }}>
                              OUT {item.clockOut}
                            </Text>
                          ) : null}
                        </View>
                      )}
                    </View>
                  );
                }}
              />
            )}
          </View>
        )}
      </View>

      {/* Month & Year Selector Modal */}
      <Modal visible={showMonthSelector} transparent animationType="fade" onRequestClose={() => setShowMonthSelector(false)}>
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setShowMonthSelector(false)}
          className="flex-1 bg-black/50 items-center justify-center px-6"
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={() => {}}
            className={`${isDark ? 'bg-[#1E293B]' : 'bg-white'} w-full rounded-[28px] p-5`}
            style={{ elevation: 20 }}
          >
            <View className="flex-row items-center justify-between mb-4">
              <View className="flex-row items-center">
                <View className="w-10 h-10 rounded-[13px] items-center justify-center mr-3" style={{ backgroundColor: '#EEF2FF' }}>
                  <Image source={CALENDAR_ICON} style={{ width: 20, height: 20 }} resizeMode="contain" />
                </View>
                <View>
                  <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
                    Reporting Window
                  </Text>
                  <Text className="text-[16px] font-black tracking-tight" style={{ color: isDark ? '#FFF' : NAVY }}>
                    Select Month
                  </Text>
                </View>
              </View>
              <View className="flex-row items-center gap-2">
                <TouchableOpacity
                  onPress={() => setSelectedYear(y => y - 1)}
                  className={`px-2.5 py-1.5 rounded-[10px] ${isDark ? 'bg-white/10' : 'bg-gray-100'}`}
                >
                  <Text className={`font-black text-[12px] ${colors.text}`}>‹</Text>
                </TouchableOpacity>
                <Text className="font-black text-[14px]" style={{ color: isDark ? '#FFF' : NAVY }}>
                  {selectedYear}
                </Text>
                <TouchableOpacity
                  onPress={() => setSelectedYear(y => y + 1)}
                  className={`px-2.5 py-1.5 rounded-[10px] ${isDark ? 'bg-white/10' : 'bg-gray-100'}`}
                >
                  <Text className={`font-black text-[12px] ${colors.text}`}>›</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View className="flex-row flex-wrap justify-between gap-y-2 mb-4">
              {SHORT_MONTHS.map((m, i) => {
                const active = selectedMonth === i;
                return (
                  <TouchableOpacity
                    key={m}
                    onPress={() => {
                      setSelectedMonth(i);
                      setShowMonthSelector(false);
                    }}
                    className={`w-[23%] py-3 rounded-[14px] items-center ${isDark && !active ? 'bg-white/5' : !active ? 'bg-gray-50' : ''}`}
                    style={active ? { backgroundColor: NAVY } : undefined}
                  >
                    <Text className="text-[12px] font-black" style={{ color: active ? '#FFFFFF' : (isDark ? '#E2E8F0' : '#334155') }}>
                      {m}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              onPress={() => setShowMonthSelector(false)}
              className={`py-3 rounded-[16px] items-center ${isDark ? 'bg-white/10' : 'bg-gray-100'}`}
            >
              <Text className={`text-[11px] font-black uppercase tracking-widest ${colors.textTertiary}`}>Close</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

import React, { useState } from 'react';
import { View, ScrollView, TouchableOpacity, Image, Dimensions, RefreshControl } from 'react-native';
import { Text, TextInput } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth, User } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import AuroraBackground from '../../components/ui/AuroraBackground';
import { SortPillsBar, PaginationBar, SortOption, paginateItems } from '../../components/ui/ListControls';
import api from '../../services/api';

const NAVY = '#1E3A8A';

interface NavigationProps {
  navigate: (screen: string, params?: any) => void;
  goBack: () => void;
}

interface StudentListScreenProps {
  navigation: NavigationProps;
}

export default function StudentListScreen({ navigation }: StudentListScreenProps) {
  const { users, fees: allFees, fetchData } = useAuth();
  const { colors, theme } = useTheme();
  const insets = useSafeAreaInsets();
  const isDark = theme === 'dark';
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<'name-asc' | 'name-desc' | 'id' | 'category'>('name-asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [showAll, setShowAll] = useState(false);
  const PAGE_SIZE = 10;
  const [attendanceToday, setAttendanceToday] = useState<Record<string, any>>({});
  const [loadingAttendance, setLoadingAttendance] = useState(false);

  const fetchTodayAttendance = React.useCallback(async () => {
    try {
      setLoadingAttendance(true);
      const today = new Date().toISOString().split('T')[0];
      const response = await api.get(`/attendance?date=${today}`);
      const data = response.data;
      const map: Record<string, any> = {};
      data.forEach((r: any) => {
        map[r.student_id] = r;
      });
      setAttendanceToday(map);
    } catch (error) {
      console.error('Error fetching today attendance:', error);
    } finally {
      setLoadingAttendance(false);
    }
  }, []);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchData();
      await fetchTodayAttendance();
    } catch (error) {
      console.error('Refresh Error:', error);
    } finally {
      setRefreshing(false);
    }
  }, [fetchData, fetchTodayAttendance]);

  React.useEffect(() => {
    fetchTodayAttendance();
  }, [fetchTodayAttendance]);

  // ── Financial Status Memo ──
  const studentFinancials = React.useMemo(() => {
    const map: Record<string, { status: 'overdue' | 'pending' | 'paid', title: string }> = {};
    const todayStr = new Date().toISOString().split('T')[0];
    const monthYearCode = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;

    users.forEach(student => {
      if (student.role !== 'student') return;
      const dbId = student.id?.toString();
      const schoolId = student.studentId?.toString();

      const myFees = allFees.filter(f => (f.student_id?.toString() === dbId || f.student_id?.toString() === schoolId));
      const unpaidFees = myFees.filter(f => f.status === 'unpaid');
      const currentMonthPaid = myFees.find(f => f.date?.includes(monthYearCode) && f.status === 'paid');
      const currentMonthBilled = myFees.find(f => f.date?.includes(monthYearCode));

      let isOverdue = unpaidFees.some(f => f.due_date && f.due_date < todayStr);
      if (!isOverdue && !currentMonthPaid && !currentMonthBilled) {
        const dueDayNum = parseInt(student.fee_due_day || '5');
        if (new Date().getDate() > dueDayNum) isOverdue = true;
      }

      const isPending = unpaidFees.length > 0 || (!currentMonthPaid && (student.fees && parseInt(student.fees) > 0));
      
      map[student.id] = {
        status: (isPending && isOverdue) ? 'overdue' : (isPending ? 'pending' : 'paid'),
        title: (isPending && isOverdue) ? 'OVERDUE' : (isPending ? 'PENDING' : 'PAID')
      };
    });
    return map;
  }, [users, allFees]);

  const students = users.filter(u => u.role === 'student' && u.status === 'active');
  const filteredStudents = students.filter(student => 
    student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    student.studentId?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // ── Kids Sorting ──
  const SORT_MODES: Array<'name-asc' | 'name-desc' | 'id' | 'category'> = ['name-asc', 'name-desc', 'id', 'category'];
  const sortedStudents = [...filteredStudents].sort((a, b) => {
    switch (sortMode) {
      case 'name-asc':
        return (a.name || '').localeCompare(b.name || '');
      case 'name-desc':
        return (b.name || '').localeCompare(a.name || '');
      case 'id':
        return (a.studentId || '').toString().localeCompare((b.studentId || '').toString(), undefined, { numeric: true });
      case 'category':
        return (a.category || '').localeCompare(b.category || '') || (a.name || '').localeCompare(b.name || '');
      default:
        return 0;
    }
  });
  const sortOptions: SortOption<'name-asc' | 'name-desc' | 'id' | 'category'>[] = React.useMemo(() => [
    { key: 'name-asc', label: 'A–Z' },
    { key: 'name-desc', label: 'Z–A' },
    { key: 'id', label: 'ID' },
    { key: 'category', label: 'Class' },
  ], []);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, sortMode]);

  const { pagedItems: pagedStudents, totalPages, safePage } = React.useMemo(
    () => paginateItems(sortedStudents, currentPage, PAGE_SIZE, showAll),
    [sortedStudents, currentPage, showAll]
  );

  const getCategoryTheme = (category?: string) => {
    switch (category) {
      case 'Playschool': return { color: '#1E3A8A', bg: isDark ? 'rgba(244, 114, 182, 0.1)' : '#FAFAF8', icon: 'face-man-profile' };
      case 'PreKG': return { color: '#1E3A8A', bg: isDark ? 'rgba(30, 58, 138, 0.1)' : '#EEF2FF', icon: 'baby-face-outline' };
      case 'Daycare': return { color: '#3B82F6', bg: isDark ? 'rgba(59, 130, 246, 0.1)' : '#EFF6FF', icon: 'home-heart' };
      default: return { color: '#6B7280', bg: isDark ? 'rgba(107, 114, 128, 0.1)' : '#F9FAFB', icon: 'school' };
    }
  };

  return (
    <View className={`flex-1 ${colors.background}`}>
      <AuroraBackground />

      <View className="flex-1">
        {/* ── Header ── */}
        <View style={{ paddingTop: Math.max(insets.top, 20), paddingHorizontal: 24, paddingBottom: 20 }}>
          <View className="flex-row items-center justify-between">
            <View className="flex-1 mr-4">
              {navigation.goBack ? (
                <TouchableOpacity
                  onPress={() => navigation.goBack()}
                  className={`w-14 h-14 rounded-[18px] items-center justify-center mb-4 border ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-[#E5E7EB]'}`}
                >
                  <MaterialCommunityIcons name="arrow-left" size={24} color={isDark ? '#FFF' : NAVY} />
                </TouchableOpacity>
              ) : null}
              <Text className="text-[11px] font-bold uppercase tracking-[2px]" style={{ color: '#9CA3AF' }}>Directory</Text>
              <Text className="text-[26px] font-black tracking-tight mt-1" style={{ color: colors.text }} numberOfLines={1}>Students</Text>
            </View>
            <View className={`w-16 h-16 rounded-[22px] items-center justify-center overflow-hidden border ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-[#E5E7EB]'}`}>
              <Image source={require('../../assets/icons/student.webp')} style={{ width: 34, height: 34 }} resizeMode="contain" />
            </View>
          </View>

          {/* Premium Search Bar */}
          <View className={`mt-4 px-4 py-3.5 rounded-[18px] border flex-row items-center ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-[#E5E7EB]'}`}>
            <MaterialCommunityIcons name="magnify" size={22} color={NAVY} />
            <TextInput
              placeholder="Search by name or ID..."
              placeholderTextColor={isDark ? '#4B5563' : '#9CA3AF'}
              className="flex-1 ml-3 font-bold text-[13px]"
              style={{ color: isDark ? 'white' : NAVY }}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <MaterialCommunityIcons name="close-circle" size={18} color="#9CA3AF" />
              </TouchableOpacity>
            )}
          </View>
          <View className="mt-2.5">
            <SortPillsBar options={sortOptions} selected={sortMode} onSelect={setSortMode} />
          </View>
        </View>

        <View className="flex-row items-center justify-between px-6 mb-4 mt-1">
           <Text className={`text-[16px] font-black flex-1 mr-2 ${colors.text}`}>Records Found</Text>
           <View className="px-3 py-1.5 rounded-full" style={{ backgroundColor: '#EEF2FF' }}>
             <Text className="font-black text-[10px] uppercase tracking-widest" style={{ color: NAVY }}>{sortedStudents.length}</Text>
           </View>
        </View>

        <ScrollView 
          className="flex-1" 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 100 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#1E3A8A" />
          }
        >
          {pagedStudents.length > 0 ? (
            <>
            {pagedStudents.map((student) => {
              const catTheme = getCategoryTheme(student.category);
              const finStatus = studentFinancials[student.id];
              return (
                <TouchableOpacity
                  key={student.id}
                  activeOpacity={0.9}
                  onPress={() => navigation.navigate('studentDetail', { studentId: student.id })}
                  className={`mb-4 rounded-[20px] overflow-hidden border ${isDark ? 'bg-[#1E293B] border-white/5' : 'bg-white border-[#E5E7EB]'}`}
                  style={{ elevation: 3 }}
                >
                  <View className="p-4 flex-row items-center">
                    {/* Student Avatar */}
                    <View className={`w-16 h-16 rounded-[20px] overflow-hidden border-2 ${isDark ? 'bg-white/5 border-white/5' : 'bg-gray-50 border-white shadow-inner'} items-center justify-center`}>
                      {student.avatar ? (
                        <Image source={{ uri: student.avatar }} className="w-full h-full" resizeMode="cover" />
                      ) : (
                        <MaterialCommunityIcons name="account-child" size={30} color={isDark ? '#444' : '#E5E7EB'} />
                      )}
                    </View>

                    <View className="flex-1 ml-4">
                      <View className="flex-row items-center justify-between">
                         <Text className="text-[14px] font-black tracking-tight flex-1 mr-2" style={{ color: isDark ? '#FFFFFF' : '#111827' }} numberOfLines={1}>
                           {student.name}
                         </Text>
                         <View className={`px-2.5 py-1 rounded-full ${finStatus.status === 'overdue' ? 'bg-[#FEE2E2]' : finStatus.status === 'pending' ? 'bg-[#FEF3C7]' : 'bg-[#DCFCE7]'}`}>
                           <Text className={`text-[9px] font-black uppercase tracking-widest ${finStatus.status === 'overdue' ? 'text-[#991B1B]' : finStatus.status === 'pending' ? 'text-[#92400E]' : 'text-[#166534]'}`}>{finStatus.title}</Text>
                         </View>
                      </View>

                      <View className="flex-row items-center mt-1">
                        <Text className={`text-[10px] font-bold ${colors.textTertiary} uppercase tracking-widest`}>ID: </Text>
                        <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: NAVY }}>{student.studentId || 'PENDING'}</Text>
                      </View>

                      <View className="flex-row items-center mt-3">
                        <View className="px-2.5 py-1.5 rounded-full flex-row items-center mr-2" style={{ backgroundColor: catTheme.bg }}>
                          <MaterialCommunityIcons name={catTheme.icon as any} size={12} color={catTheme.color} />
                          <Text className="text-[9px] font-black ml-1.5 uppercase tracking-widest" style={{ color: catTheme.color }}>{student.category || 'Playschool'}</Text>
                        </View>
                        <View className={`px-2.5 py-1.5 rounded-full border ${isDark ? 'bg-white/5 border-white/5' : 'bg-[#F8FAFC] border-[#E5E7EB]'} flex-row items-center`}>
                           <MaterialCommunityIcons name={student.gender === 'Female' ? 'gender-female' : 'gender-male'} size={12} color={isDark ? '#6B7280' : '#4B5563'} />
                           <Text className={`text-[9px] font-black ml-1.5 uppercase tracking-widest ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{student.gender}</Text>
                        </View>
                      </View>
                    </View>

                    <View className={`w-11 h-11 rounded-[15px] items-center justify-center ${isDark ? 'bg-white/5' : 'bg-[#EEF2FF]'}`}>
                       <MaterialCommunityIcons name="chevron-right" size={20} color={isDark ? '#FFF' : NAVY} />
                    </View>
                  </View>

                  {/* Attendance Strip */}
                  {attendanceToday[student.id] && (
                    <View className={`px-4 py-3 flex-row items-center border-t ${isDark ? 'bg-white/5 border-white/5' : 'bg-[#F8FAFC] border-[#F1F5F9]'}`}>
                      <MaterialCommunityIcons 
                        name={attendanceToday[student.id].status === 'absent' ? 'close-circle' : 'check-circle'} 
                        size={14} 
                        color={attendanceToday[student.id].status === 'absent' ? '#EF4444' : '#10B981'} 
                      />
                      <Text className={`text-[10px] font-black ml-2 uppercase tracking-widest ${attendanceToday[student.id].status === 'absent' ? 'text-[#991B1B]' : 'text-[#166534]'}`}>
                        Today: {attendanceToday[student.id].status === 'absent' ? 'Absent' : `Present (${attendanceToday[student.id].in_time || 'In'})`}
                      </Text>
                      {attendanceToday[student.id].out_time && (
                        <Text className="text-[10px] font-bold ml-4 text-[#92400E]">
                          Picked at {attendanceToday[student.id].out_time}
                        </Text>
                      )}
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
            <PaginationBar
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={sortedStudents.length}
              pageSize={PAGE_SIZE}
              showAll={showAll}
              onPageChange={setCurrentPage}
              onToggleShowAll={() => setShowAll((prev) => !prev)}
            />
            </>
          ) : (
            <View className="items-center justify-center py-16">
              <View className="w-16 h-16 rounded-[22px] items-center justify-center mb-3" style={{ backgroundColor: '#EEF2FF' }}>
                <MaterialCommunityIcons name="account-search-outline" size={30} color={NAVY} />
              </View>
              <Text className={`text-[14px] font-black mt-1 ${colors.text}`}>No Students Found</Text>
              <Text className={`text-center px-10 mt-1 text-[11px] font-bold ${colors.textTertiary}`}>Try searching for a different name or checking the student ID.</Text>
            </View>
          )}
        </ScrollView>
      </View>
    </View>
  );
}



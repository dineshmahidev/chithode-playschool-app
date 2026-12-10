import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { View, TouchableOpacity, Alert, Image, Dimensions, Modal, ActivityIndicator, FlatList, ScrollView, RefreshControl } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Text } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import api from '../../services/api';
import StatusModal from '../../components/StatusModal';
import ChoiceModal from '../../components/ChoiceModal';
import PremiumPopup from '../../components/PremiumPopup';
import AppStatusBar from '../../components/ui/AppStatusBar';
import AuroraBackground from '../../components/ui/AuroraBackground';
import { SearchInputBar, SortPillsBar, PaginationBar, SortOption, paginateItems, sortUserRecords } from '../../components/ui/ListControls';

interface NavigationProps {
  navigate: (screen: string) => void;
  goBack: () => void;
}

interface TakeAttendanceScreenProps {
  navigation: any;
}

interface StudentAttendance {
  id: string;
  status: 'present' | 'absent' | 'late' | 'not_marked';
  inTime: string | null;
  outTime: string | null;
  droppedBy?: string;
  droppedByType?: 'Mother' | 'Father' | 'Guardian';
  pickedBy?: string;
  pickedByType?: 'Mother' | 'Father' | 'Guardian';
}

const StudentCard = React.memo(({ 
  student, 
  record, 
  colors, 
  onTap, 
  onLongPress 
}: { 
  student: any, 
  record: StudentAttendance | undefined, 
  colors: any,
  onTap: (id: string) => void,
  onLongPress?: (id: string) => void
}) => {
  const { theme: appTheme } = useTheme();
  const isAbsent = record?.status === 'absent';
  const isIn = !!record?.inTime;
  const isOut = !!record?.outTime;

  const borderColor = useMemo(() => {
    if (isAbsent) return '#EF4444';
    if (isOut) return '#10B981';
    if (isIn) return '#10B981';
    return '#1E3A8A';
  }, [isAbsent, isIn, isOut]);

  return (
    <TouchableOpacity 
      onPress={() => onTap(student.id)}
      onLongPress={onLongPress ? () => onLongPress(student.id) : undefined}
      delayLongPress={500}
      activeOpacity={0.9}
      className={`${colors.surface} rounded-[20px] p-4 mb-3 border ${isAbsent ? 'border-[#EF4444] bg-[#FEE2E2]' : 'border-[#E5E7EB]'}`}
      style={{ elevation: 3 }}
    >
      <View className="flex-row items-center">
        <View className="relative">
          {student.avatar ? (
            <Image 
              source={{ uri: student.avatar }} 
              className="w-16 h-16 rounded-[15px] border-4"
              style={{ borderColor }}
            />
          ) : (
            <View 
              className={`w-16 h-16 rounded-[15px] items-center justify-center border-4 ${isAbsent ? (appTheme === 'dark' ? 'bg-red-900/20' : 'bg-red-50') : (appTheme === 'dark' ? 'bg-gray-800' : 'bg-[#EEF2FF]')}`}
              style={{ borderColor }}
            >
              <Image source={require('../../assets/icons/student.webp')} style={{ width: 28, height: 28 }} resizeMode="contain" />
            </View>
          )}
          {isAbsent && (
            <View className="absolute inset-0 bg-red-500/20 rounded-[15px] items-center justify-center">
              <MaterialCommunityIcons name="close-thick" size={24} color="#EF4444" />
            </View>
          )}
          {isIn && !isAbsent && (
            <View className="absolute -top-1 -right-1 bg-green-500 rounded-full w-5 h-5 items-center justify-center border-2 border-white dark:border-gray-900">
              <MaterialCommunityIcons name="check" size={12} color="white" />
            </View>
          )}
        </View>

        <View className="flex-1 ml-4 justify-center">
          <Text className={`font-black text-[13px] ${isAbsent ? 'text-red-500 line-through opacity-70' : colors.text}`} numberOfLines={1}>
            {student.name}
          </Text>
          <View className="flex-row items-center mt-2">
            <View className={`${isAbsent ? (appTheme === 'dark' ? 'bg-red-900/30' : 'bg-red-100') : (isIn ? (appTheme === 'dark' ? 'bg-green-900/30' : 'bg-green-100') : 'bg-[#EEF2FF]')} px-2 py-0.5 rounded-lg mr-2`}>
              <Text className={`text-[9px] font-black ${isAbsent ? 'text-red-400' : (isIn ? 'text-green-500' : 'text-[#1E3A8A]')}`}>
                ID: {student.studentId || student.student_id || 'N/A'}
              </Text>
            </View>
          </View>

          {(isIn || isOut) && !isAbsent && (
            <View className="flex-row flex-wrap mt-3 gap-2">
              {isIn && (
                <View className={`${appTheme === 'dark' ? 'bg-gray-800' : 'bg-gray-100/50'} px-3 py-1.5 rounded-[12px] flex-row items-center border ${appTheme === 'dark' ? 'border-gray-700' : 'border-gray-100'}`}>
                  <MaterialCommunityIcons name="login" size={12} color="#10B981" />
                  <Text className={`text-[10px] font-black ${colors.textSecondary} ml-1`}>
                    {record?.droppedByType}: {record?.inTime}
                  </Text>
                </View>
              )}
              {isOut && (
                <View className={`${appTheme === 'dark' ? 'bg-gray-800' : 'bg-gray-100/50'} px-3 py-1.5 rounded-[12px] flex-row items-center border ${appTheme === 'dark' ? 'border-gray-700' : 'border-gray-100'}`}>
                  <MaterialCommunityIcons name="logout" size={12} color="#F59E0B" />
                  <Text className={`text-[10px] font-black ${colors.textSecondary} ml-1`}>
                    {record?.pickedByType}: {record?.outTime}
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>

        <View className="items-end">
          {isAbsent && (
            <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: '#EF4444' }}>
              <Text className="text-white text-[9px] font-black uppercase">Absent</Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}, (prev, next) => {
  return prev.student.id === next.student.id && 
         prev.record?.status === next.record?.status &&
         prev.record?.inTime === next.record?.inTime &&
         prev.record?.outTime === next.record?.outTime &&
         prev.record?.droppedByType === next.record?.droppedByType &&
         prev.record?.pickedByType === next.record?.pickedByType &&
         prev.colors.surface === next.colors.surface;
});

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const getCurrentTime = () => {
  const now = new Date();
  return now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
};

// DD MM YYYY (numbers) for date display
const formatDateDMY = (dateStr: string) => {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd} ${mm} ${yyyy}`;
  } catch {
    return dateStr;
  }
};

const getTodayDateString = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const EmptyList = React.memo(({ colors }: { colors: any }) => (
  <View className="items-center justify-center py-20">
    <MaterialCommunityIcons name="account-search-outline" size={60} color="#1E3A8A" style={{ opacity: 0.5 }} />
    <Text className={`mt-4 ${colors.textTertiary} font-black text-[13px] uppercase tracking-widest`}>No students found</Text>
  </View>
));

const MonthlyRecordCard = React.memo(({ record, colors }: { record: any, colors: any }) => {
  const { theme: appTheme } = useTheme();
  return (
  <View className={`${appTheme === 'dark' ? 'bg-[#1e1e1e]' : colors.surface} rounded-[20px] p-5 mb-3 border ${appTheme === 'dark' ? 'border-gray-800' : colors.border}`}>
    <View className="flex-row items-center justify-between">
      <View className="flex-row items-center">
        <View className={`${record.status === 'present' ? 'bg-green-500 shadow-sm' : (record.status === 'absent' ? 'bg-red-500 shadow-sm' : (appTheme === 'dark' ? 'bg-gray-800' : 'bg-gray-200'))} w-10 h-10 rounded-[12px] items-center justify-center mr-4`}>
          <Text className="text-white font-black">{record.day}</Text>
        </View>
        <View>
          <Text className={`font-black ${colors.text} text-sm mb-1`}>{record.dayName}, {record.date}</Text>
          <View className={`self-start px-2 py-0.5 rounded-lg ${record.status === 'present' ? 'bg-green-500/10' : (record.status === 'absent' ? 'bg-red-500/10' : (appTheme === 'dark' ? 'bg-gray-800' : 'bg-gray-500/10'))}`}>
            <Text className={`text-[8px] font-black uppercase ${record.status === 'present' ? 'text-green-500' : (record.status === 'absent' ? 'text-red-500' : colors.textTertiary)}`}>
                {record.status.toUpperCase()}
            </Text>
          </View>
        </View>
      </View>
      {record.status === 'present' && (
        <View className="items-end">
          <View className="flex-row items-center mb-1">
             <MaterialCommunityIcons name="login-variant" size={10} color="#10B981" />
             <Text className={`text-[9px] font-black text-green-500 ml-1`}>
                {record.clockInBy || 'In'}: {record.clockIn}
             </Text>
          </View>
          {record.clockOut && (
            <View className="flex-row items-center">
                <MaterialCommunityIcons name="logout-variant" size={10} color="#1E3A8A" />
                <Text className={`text-[9px] font-black text-[#1E3A8A] ml-1`}>
                {record.clockOutBy || 'Out'}: {record.clockOut}
                </Text>
            </View>
          )}
        </View>
      )}
    </View>
  </View>
  );
});

const ViewDropdown = React.memo(({ 
  activeTab, 
  onTabChange, 
  colors, 
  isOpen, 
  setIsOpen 
}: { 
  activeTab: 'day' | 'month', 
  onTabChange: (tab: 'day' | 'month') => void, 
  colors: any,
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}) => {
  const { theme: appTheme } = useTheme();
  const NAVY = '#1E3A8A';

  // ordered Daily first, then Monthly
  const options = [
    { key: 'day' as const, label: 'Daily Attendance', sticker: require('../../assets/icons/note-book.webp') },
    { key: 'month' as const, label: 'Monthly', sticker: require('../../assets/icons/exam-results.webp') },
  ];

  return (
  <View className="mb-4" style={{ flex: 1 }}>
    <TouchableOpacity 
      onPress={() => setIsOpen(true)}
      activeOpacity={0.8}
      className={`${appTheme === 'dark' ? 'bg-[#1e1e1e]' : colors.surface} rounded-[20px] p-4 flex-row items-center justify-between border ${appTheme === 'dark' ? 'border-gray-800' : colors.border}`}
      style={{ elevation: 3, flex: 1 }}
    >
      <View className="flex-row items-center flex-1 mr-2">
        <View className="w-11 h-11 rounded-[15px] items-center justify-center mr-3" style={{ backgroundColor: '#EEF2FF' }}>
          <Image
            source={activeTab === 'day' ? require('../../assets/icons/note-book.webp') : require('../../assets/icons/exam-results.webp')}
            style={{ width: 22, height: 22 }}
            resizeMode="contain"
          />
        </View>
        <View style={{ flexShrink: 1 }}>
          <Text className={`text-[9px] font-black uppercase tracking-widest ${colors.textTertiary}`}>Current View</Text>
          <Text className={`text-[13px] font-black ${colors.text}`} numberOfLines={1}>
            {activeTab === 'day' ? 'Daily Attendance' : 'Monthly'}
          </Text>
        </View>
      </View>
      <MaterialCommunityIcons name="unfold-more-horizontal" size={18} color={colors.textTertiary} />
    </TouchableOpacity>

    <Modal
      visible={isOpen}
      transparent
      animationType="fade"
      onRequestClose={() => setIsOpen(false)}
    >
      <View className="flex-1 bg-black/70 justify-center items-center px-6">
        <TouchableOpacity 
          activeOpacity={1} 
          onPress={() => setIsOpen(false)}
          className="absolute inset-0"
        />
        <View 
            style={{ backgroundColor: appTheme === 'dark' ? '#1E293B' : '#FFFFFF' }}
            className="w-full rounded-[24px] p-6 border border-[#E5E7EB]"
        >
          <Text className={`text-[16px] font-black ${colors.text} text-center mb-4 tracking-tight`}>Select View Mode</Text>

          {options.map((opt) => {
            const active = activeTab === opt.key;
            return (
              <TouchableOpacity 
                key={opt.key}
                onPress={() => { onTabChange(opt.key); setIsOpen(false); }}
                activeOpacity={0.85}
                className={`flex-row items-center p-4 mb-3 rounded-[18px] border ${active ? 'border-[#1E3A8A]' : (appTheme === 'dark' ? 'border-gray-800' : 'border-[#E5E7EB]')}`}
                style={{ backgroundColor: active ? NAVY : (appTheme === 'dark' ? '#111' : '#F8FAFC') }}
              >
                <View className="w-12 h-12 rounded-[15px] items-center justify-center mr-3" style={{ backgroundColor: active ? 'rgba(255,255,255,0.2)' : '#EEF2FF' }}>
                  <Image source={opt.sticker} style={{ width: 24, height: 24 }} resizeMode="contain" />
                </View>
                <View className="flex-1">
                  <Text className={`text-[14px] font-black ${active ? 'text-white' : colors.text}`}>{opt.label}</Text>
                </View>
                {active && <MaterialCommunityIcons name="check-circle" size={20} color="white" />}
              </TouchableOpacity>
            );
          })}

          <TouchableOpacity 
            onPress={() => setIsOpen(false)}
            activeOpacity={0.85}
            className="mt-3 py-3 rounded-[16px] items-center"
            style={{ backgroundColor: '#EEF2FF' }}
          >
            <Text className="font-black uppercase tracking-widest text-[9px]" style={{ color: NAVY }}>Cancel Selection</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  </View>
  );
});
export default function TakeAttendanceScreen({ navigation }: TakeAttendanceScreenProps) {
  const { colors, theme: appTheme } = useTheme();
  const { users, fetchData: refreshUsers } = useAuth();
  const [activeTab, setActiveTab] = useState<'day' | 'month'>('day');
  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedStudentForMonthly, setSelectedStudentForMonthly] = useState<any | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const [attendanceRecords, setAttendanceRecords] = useState<Record<string, StudentAttendance>>({});
  const [monthlyRecords, setMonthlyRecords] = useState<any[]>([]);
  const [markingStudentId, setMarkingStudentId] = useState<string | null>(null);
  const [markingType, setMarkingType] = useState<'IN' | 'OUT'>('IN');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [initialLoading, setInitialLoading] = useState(false);
  const [isMonthlyLoading, setIsMonthlyLoading] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'name_asc' | 'name_desc' | 'id_asc' | 'status'>('name_asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [showAll, setShowAll] = useState(false);
  const PAGE_SIZE = 10;
  const [statusModal, setStatusModal] = useState({ visible: false, title: '', message: '', type: 'error' as any });
  const [choiceModal, setChoiceModal] = useState({ visible: false, title: '', message: '', options: [] as any[], iconName: '', accentColor: '' });
  const insets = useSafeAreaInsets();

  const [refreshing, setRefreshing] = useState(false);
  const dateCacheRef = useRef<Record<string, Record<string, StudentAttendance>>>({});
  const hasLoadedOnceRef = useRef(false);

  const fetchData = useCallback(async (forceRefreshUsers = false) => {
    const cached = dateCacheRef.current[selectedDate];
    if (cached && !forceRefreshUsers) {
      setAttendanceRecords(cached);
    } else if (!hasLoadedOnceRef.current) {
      setInitialLoading(true);
    }

    try {
      const attendancePromise = api.get(`/attendance?date=${selectedDate}`);
      const usersPromise = (forceRefreshUsers || stateRef.current.users.length === 0)
        ? refreshUsers()
        : Promise.resolve();

      const [response] = await Promise.all([attendancePromise, usersPromise]);
      const data = Array.isArray(response.data) ? response.data : [];
      const records: Record<string, StudentAttendance> = {};
      data.forEach((item: any) => {
        records[item.student_id] = {
          id: item.student_id.toString(),
          status: item.status,
          inTime: item.in_time,
          outTime: item.out_time,
          droppedBy: item.dropped_by_name,
          droppedByType: item.dropped_by_type,
          pickedBy: item.picked_by_name,
          pickedByType: item.picked_by_type,
        };
      });
      dateCacheRef.current[selectedDate] = records;
      hasLoadedOnceRef.current = true;
      setAttendanceRecords(records);
    } catch (error) {
      console.error('Error fetching attendance:', error);
    } finally {
      setInitialLoading(false);
      setRefreshing(false);
    }
  }, [selectedDate, refreshUsers]);

  const fetchMonthlyData = useCallback(async () => {
    if (!selectedStudentForMonthly) return;
    try {
      setIsMonthlyLoading(true);
      const response = await api.get(`/attendance?student_id=${selectedStudentForMonthly.id}&user_role=student`);
      
      const data = Array.isArray(response.data) ? response.data : [];
      const attendanceMap: Record<string, any> = {};
      data.forEach((r: any) => {
        if (r?.date) {
          attendanceMap[String(r.date).slice(0, 10)] = r;
        }
      });

      const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
      const records = [];

      for (let day = 1; day <= daysInMonth; day++) {
        const dayStr = day.toString().padStart(2, '0');
        const monthStr = (selectedMonth + 1).toString().padStart(2, '0');
        const dateStr = `${selectedYear}-${monthStr}-${dayStr}`;
        const dayRecord = attendanceMap[dateStr];
        if (!dayRecord || !dayRecord.status || dayRecord.status === 'not_marked') {
          continue;
        }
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
          isWeekend: dateObj.getDay() === 0 || dateObj.getDay() === 6
        });
      }
      setMonthlyRecords(records);
    } catch (error) {
      console.error('Error fetching monthly records:', error);
      setMonthlyRecords([]);
    } finally {
      setIsMonthlyLoading(false);
    }
  }, [selectedStudentForMonthly?.id, selectedMonth, selectedYear]);

  useEffect(() => {
    if (activeTab === 'day') {
      fetchData();
    } else if (activeTab === 'month' && selectedStudentForMonthly) {
      fetchMonthlyData();
    }
  }, [fetchData, fetchMonthlyData, activeTab, selectedStudentForMonthly]);

  const monthlyStats = useMemo(() => {
    const present = monthlyRecords.filter((r) => r.status === 'present').length;
    const absent = monthlyRecords.filter((r) => r.status === 'absent').length;
    const late = monthlyRecords.filter((r) => r.status === 'late').length;
    const total = monthlyRecords.length;
    const rate = total > 0 ? Math.round(((present + late) / total) * 100) : 0;
    return { total, present, absent, late, rate };
  }, [monthlyRecords]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      if (activeTab === 'day') {
        await fetchData();
      } else {
        await refreshUsers();
        await fetchMonthlyData();
      }
    } catch (error) {
      console.error('Refresh Error:', error);
    } finally {
      setRefreshing(false);
    }
  }, [fetchData, fetchMonthlyData, activeTab, refreshUsers]);

  // Synchronous ref for all state-dependent callbacks to keep them stable
  const stateRef = useRef({ attendanceRecords, users, colors });
  stateRef.current = { attendanceRecords, users, colors };

  // Stabilize students list
  const students = useMemo(() => {
    return users.filter(u => u.role === 'student' && u.status === 'active');
  }, [users]);

  const dailySortOptions: SortOption<'name_asc' | 'name_desc' | 'id_asc' | 'status'>[] = useMemo(() => [
    { key: 'name_asc', label: 'A–Z' },
    { key: 'name_desc', label: 'Z–A' },
    { key: 'id_asc', label: 'ID' },
    { key: 'status', label: 'Status' },
  ], []);

  const monthlySortOptions: SortOption<'name_asc' | 'name_desc' | 'id_asc' | 'status'>[] = useMemo(() => [
    { key: 'name_asc', label: 'A–Z' },
    { key: 'name_desc', label: 'Z–A' },
    { key: 'id_asc', label: 'ID' },
  ], []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, sortBy, activeTab, selectedDate]);

  const filteredSortedStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? students.filter((s) =>
          (s.name || '').toLowerCase().includes(q) ||
          String(s.studentId || s.student_id || s.id || '').toLowerCase().includes(q) ||
          (s.category || '').toLowerCase().includes(q)
        )
      : students;

    if (sortBy === 'status' && activeTab === 'day') {
      const rank = (s: any) => {
        const rec = attendanceRecords[s.id];
        if (!rec || rec.status === 'not_marked') return 0;
        if (rec.status === 'present') return 1;
        return 2;
      };
      return [...filtered].sort((a, b) => {
        const diff = rank(a) - rank(b);
        if (diff !== 0) return diff;
        return (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' });
      });
    }

    return sortUserRecords(filtered, sortBy === 'status' ? 'name_asc' : sortBy);
  }, [students, searchQuery, sortBy, activeTab, attendanceRecords]);

  const { pagedItems: pagedStudents, totalPages, safePage } = useMemo(
    () => paginateItems(filteredSortedStudents, currentPage, PAGE_SIZE, showAll),
    [filteredSortedStudents, currentPage, showAll]
  );

  const markingStudent = useMemo(() => {
    return students.find(s => s.id === markingStudentId);
  }, [markingStudentId, students]);

  // Attendance summary calculated only when records change
  const attendanceSummary = useMemo(() => {
    const rawRecords = attendanceRecords || {};
    const studentIds = students.map(s => s.id.toString());
    
    // Only count records for students currently in our list
    const activeRecords = Object.entries(rawRecords)
      .filter(([id]) => studentIds.includes(id))
      .map(([_, r]) => r);

    const totalCount = students?.length || 0;
    return {
      total: totalCount,
      in: activeRecords.filter(r => !!r.inTime).length,
      out: activeRecords.filter(r => !!r.outTime).length,
      absent: activeRecords.filter(r => r.status === 'absent').length
    };
  }, [attendanceRecords, students]);



  const markPresent = useCallback(async (studentId: string, guardianType: 'Mother' | 'Father' | 'Guardian') => {
    if (selectedDate !== getTodayDateString()) {
      setStatusModal({ visible: true, title: 'Action Restricted', message: 'Attendance can only be marked for the current date!', type: 'warning' });
      return;
    }
    const time = getCurrentTime();
    const { users: currentUsers } = stateRef.current;
    const student = currentUsers.find(u => u.id === studentId);
    let guardianName = 'Guardian';
    
    if (guardianType === 'Father') {
      guardianName = (student as any)?.fatherName || (student as any)?.parentName || 'Father';
    } else if (guardianType === 'Mother') {
      guardianName = (student as any)?.motherName || 'Mother';
    } else {
      guardianName = (student as any)?.guardianName || (student as any)?.parentName || 'Guardian';
    }
    
    const current = attendanceRecords[studentId];
    const newRecord: StudentAttendance = markingType === 'IN' ? {
      id: studentId,
      status: 'present',
      inTime: time,
      outTime: current?.outTime || null,
      droppedBy: guardianName,
      droppedByType: guardianType
    } : {
      ...current,
      outTime: time,
      pickedBy: guardianName,
      pickedByType: guardianType,
      status: 'present'
    };

    setAttendanceRecords(prev => ({
      ...prev,
      [studentId]: newRecord
    }));

    setMarkingStudentId(null);

    // Auto-submit change
    try {
      await api.post('/attendance', {
        student_id: studentId,
        date: selectedDate,
        status: newRecord.status,
        in_time: newRecord.inTime,
        out_time: newRecord.outTime,
        dropped_by_type: newRecord.droppedByType,
        picked_by_type: newRecord.pickedByType,
        dropped_by_name: newRecord.droppedBy,
        picked_by_name: newRecord.pickedBy
      });

      // Show 1-second auto-hiding success popup on Mark IN (do not open Attendance Options)
      if (markingType === 'IN') {
        setStatusModal({
          visible: true,
          title: 'Marked IN',
          message: `${student?.name || 'Student'} checked in at ${time}.`,
          type: 'success',
        });
      }
    } catch (error) {
      console.error('Error auto-submitting attendance present:', error);
      setStatusModal({ visible: true, title: 'Error', message: 'Failed to save attendance change.', type: 'error' });
    }
  }, [markingType, attendanceRecords, selectedDate]); 

  const handleSubmit = useCallback(async () => {
    if (selectedDate !== getTodayDateString()) {
      setStatusModal({ visible: true, title: 'Action Restricted', message: 'Attendance can only be marked for the current date!', type: 'warning' });
      return;
    }
    const rawRecords = attendanceRecords || {};
    const records = Object.values(rawRecords);
    if (records.length === 0) {
      setStatusModal({ visible: true, title: 'No Changes', message: 'No attendance records to submit.', type: 'warning' });
      return;
    }

    setIsSubmitting(true);
    try {
      const promises = records.map(record => {
        const payload = {
          student_id: record.id,
          date: selectedDate,
          status: record.status,
          in_time: record.inTime,
          out_time: record.outTime,
          dropped_by_type: record.droppedByType,
          picked_by_type: record.pickedByType,
          dropped_by_name: record.droppedBy,
          picked_by_name: record.pickedBy
        };
        return api.post('/attendance', payload);
      });
      await Promise.all(promises);
      setStatusModal({ 
        visible: true, 
        title: 'Success!', 
        message: 'Attendance stored safely in the vault! ', 
        type: 'success' 
      });
      setTimeout(() => {
        setStatusModal(prev => ({ ...prev, visible: false }));
        navigation.goBack();
      }, 1500);
    } catch (error) {
       setStatusModal({ visible: true, title: 'Error', message: 'Failed to store attendance.', type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  }, [attendanceRecords, navigation]);



  const handleGoBack = useCallback(() => navigation.goBack(), [navigation]);

  const handleTabChange = useCallback((tab: 'day' | 'month') => {
    setActiveTab(tab);
    if (tab === 'day') setSelectedStudentForMonthly(null);
  }, []);

  const changeMonth = useCallback((offset: number) => {
    setSelectedMonth(prev => {
      let nextMonth = prev + offset;
      if (nextMonth > 11) {
        setSelectedYear(y => y + 1);
        return 0;
      }
      if (nextMonth < 0) {
        setSelectedYear(y => y - 1);
        return 11;
      }
      return nextMonth;
    });
  }, []);

  // Persist an undo to the backend, then mirror it locally
  const undoAttendance = useCallback(async (studentId: string, action: 'in' | 'out' | 'all') => {
    const previous = stateRef.current.attendanceRecords[studentId];

    // Optimistic local update
    setAttendanceRecords(prev => {
      const next = { ...prev };
      if (action === 'out' && next[studentId]) {
        next[studentId] = {
          ...next[studentId],
          outTime: null,
          pickedBy: undefined,
          pickedByType: undefined,
        };
      } else {
        delete next[studentId];
      }
      return next;
    });

    try {
      await api.post('/attendance/undo', {
        student_id: studentId,
        date: selectedDate,
        action,
      });
    } catch (error) {
      console.error('Error undoing attendance:', error);
      // Roll back so the roster never shows something the server rejected
      if (previous) {
        setAttendanceRecords(prev => ({ ...prev, [studentId]: previous }));
      }
      setStatusModal({
        visible: true,
        title: 'Undo Failed',
        message: 'Could not undo this attendance. Please try again.',
        type: 'error',
      });
    }
  }, [selectedDate]);

  // Popup shown after a check-in (client feedback III)
  const openAttendanceOptions = useCallback((studentId: string) => {
    setChoiceModal({
      visible: true,
      title: 'Attendance Options',
      message: 'Student marked IN. What would you like to do next?',
      iconName: 'account-clock',
      accentColor: '#10B981',
      options: [
        {
          label: 'Mark OUT',
          icon: 'logout',
          type: 'destructive',
          onPress: () => {
            setMarkingStudentId(studentId);
            setMarkingType('OUT');
          },
        },
        {
          label: 'Undo-IN',
          icon: 'undo',
          type: 'secondary',
          onPress: () => undoAttendance(studentId, 'in'),
        },
      ],
    });
  }, [undoAttendance]);

  // Auto-hide success popup after 1 second
  useEffect(() => {
    if (!statusModal.visible || statusModal.type !== 'success') return;
    const timer = setTimeout(() => {
      setStatusModal(prev => (prev.visible ? { ...prev, visible: false } : prev));
    }, 1000);
    return () => clearTimeout(timer);
  }, [statusModal.visible, statusModal.type]);

  const markAbsent = useCallback((studentId: string) => {
    if (selectedDate !== getTodayDateString()) {
      setStatusModal({ visible: true, title: 'Action Restricted', message: 'Attendance can only be marked for the current date!', type: 'warning' });
      return;
    }
    const record = stateRef.current.attendanceRecords[studentId];
    if (record?.status === 'present') {
      setStatusModal({ visible: true, title: 'Action Denied', message: 'Student is already marked Present. Please undo the Present marking first.', type: 'warning' });
      return;
    }

    setChoiceModal({
      visible: true,
      title: 'Mark Absent',
      message: 'Mark this student as Absent for today?',
      iconName: 'account-remove-outline',
      accentColor: '#EF4444',
      options: [
        { 
          label: 'Confirm Absent', 
          type: 'destructive',
          onPress: async () => {
            const newRecord: StudentAttendance = {
              id: studentId,
              status: 'absent',
              inTime: null,
              outTime: null
            };
            
            setAttendanceRecords(prev => ({
              ...prev,
              [studentId]: newRecord
            }));

            // Auto-submit change
            try {
              await api.post('/attendance', {
                student_id: studentId,
                date: selectedDate,
                status: 'absent',
                in_time: null,
                out_time: null
              });
            } catch (error) {
              console.error('Error auto-submitting attendance absent:', error);
              setStatusModal({ visible: true, title: 'Error', message: 'Failed to save attendance change.', type: 'error' });
            }
          }
        }
      ]
    });
  }, []);

  const onDayStudentTap = useCallback((studentId: string) => {
    if (selectedDate !== getTodayDateString()) {
      setStatusModal({ visible: true, title: 'Action Restricted', message: 'Attendance can only be marked for the current date!', type: 'warning' });
      return;
    }
    const record = stateRef.current.attendanceRecords[studentId];
    
    // Case 1: Already marked Absent
    if (record?.status === 'absent') {
      setChoiceModal({
        visible: true,
        title: 'Student Absent',
        message: 'Would you like to undo the Absent marking?',
        iconName: 'account-question',
        accentColor: '#EF4444',
        options: [
          { label: 'Yes, Undo', icon: 'undo', type: 'destructive', onPress: () => undoAttendance(studentId, 'all') }
        ]
      });
      return;
    }

    if (!record?.inTime) {
      // Mark IN
      setMarkingStudentId(studentId);
      setMarkingType('IN');
    } else if (!record?.outTime) {
      // Popup 1 — marked IN: Mark OUT (red) / Undo-IN / Cancel
      setChoiceModal({
        visible: true,
        title: 'Attendance Options',
        message: 'Student is marked IN. What would you like to do next?',
        iconName: 'account-clock',
        accentColor: '#10B981',
        options: [
          {
            label: 'Mark OUT',
            icon: 'logout',
            type: 'destructive',
            onPress: () => {
              setMarkingStudentId(studentId);
              setMarkingType('OUT');
            }
          },
          { label: 'Undo-IN', icon: 'undo', type: 'secondary', onPress: () => undoAttendance(studentId, 'in') },
        ]
      });
    } else {
      // Popup 2 — attendance complete: Undo-OUT / Undo-ALL / Cancel
      setChoiceModal({
        visible: true,
        title: 'Attendance Complete',
        message: 'This attendance cycle is finished. What would you like to undo?',
        iconName: 'check-all',
        accentColor: '#1E3A8A',
        options: [
          { label: 'Undo-OUT', icon: 'logout', type: 'secondary', onPress: () => undoAttendance(studentId, 'out') },
          { label: 'Undo-ALL', icon: 'undo', type: 'destructive', onPress: () => undoAttendance(studentId, 'all') },
        ]
      });
    }
  }, [undoAttendance]); 

  const onMonthlyStudentSelect = useCallback((student: any) => {
    setSelectedStudentForMonthly(student);
  }, []);

  const renderItem = useCallback(({ item }: { item: any }) => (
    <View className="px-6 py-1">
      <StudentCard 
        student={item}
        record={stateRef.current.attendanceRecords[item.id]} 
        colors={stateRef.current.colors}
        onTap={onDayStudentTap}
        onLongPress={markAbsent}
      />
    </View>
  ), [onDayStudentTap, markAbsent]); 

  const renderMonthlyStudentItem = useCallback(({ item }: { item: any }) => (
    <View className="px-6 py-1">
      <StudentCard 
        student={item}
        record={undefined}
        colors={stateRef.current.colors}
        onTap={() => onMonthlyStudentSelect(item)}
      />
    </View>
  ), [onMonthlyStudentSelect]);

  const renderMonthlyRecord = useCallback(({ item }: { item: any }) => (
    <View className="px-6">
      <MonthlyRecordCard record={item} colors={colors} />
    </View>
  ), [colors]);

  const SummaryHeader = useMemo(() => {
    const { total, in: checkedIn, out: checkedOut, absent } = attendanceSummary;
    return (
      <View className="px-6 mb-5">
        <View className={`${appTheme === 'dark' ? 'bg-[#1e1e1e]' : colors.surface} rounded-[20px] p-4 flex-row justify-between border ${appTheme === 'dark' ? 'border-gray-800' : 'border-[#E5E7EB]'}`} style={{ elevation: 3 }}>
          <View className={`items-center flex-1 border-r ${appTheme === 'dark' ? 'border-gray-800' : 'border-[#F1F5F9]'}`}>
            <Text className="text-[20px] font-black" style={{ color: '#1E3A8A' }}>{total}</Text>
            <Text className={`text-[8px] font-black uppercase tracking-widest ${colors.textTertiary} mt-0.5`}>Total</Text>
          </View>
          <View className={`items-center flex-1 border-r ${appTheme === 'dark' ? 'border-gray-800' : 'border-[#F1F5F9]'}`}>
            <Text className="text-[20px] font-black" style={{ color: '#166534' }}>{checkedIn}</Text>
            <Text className={`text-[8px] font-black uppercase tracking-widest ${colors.textTertiary} mt-0.5`}>Present</Text>
          </View>
          <View className="items-center flex-1">
            <Text className="text-[20px] font-black" style={{ color: '#991B1B' }}>{absent}</Text>
            <Text className={`text-[8px] font-black uppercase tracking-widest ${colors.textTertiary} mt-0.5`}>Absent</Text>
          </View>
        </View>
      </View>
    );
  }, [attendanceSummary, colors, appTheme]);

  const markAttendanceSync = useCallback((guardianLabel: string) => {
    let guardianType: 'Mother' | 'Father' | 'Guardian';
    if (guardianLabel === 'Father') {
      guardianType = 'Father';
    } else if (guardianLabel === 'Mother') {
      guardianType = 'Mother';
    } else {
      guardianType = 'Guardian';
    }
    if (markingStudentId) {
      markPresent(markingStudentId, guardianType);
    }
  }, [markingStudentId, markPresent]);

  return (
    <View 
        className={`flex-1 ${colors.background}`}
        style={{ backgroundColor: appTheme === 'dark' ? '#121212' : '#FAFAF8' }}
    >
      <AuroraBackground />
      {/* Header */}
      <View style={{ paddingTop: Math.max(insets.top, 20) }} className="px-6 pb-2">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center flex-1 mr-4">
            <TouchableOpacity 
              onPress={handleGoBack} 
              className={`mb-4 ${appTheme === 'dark' ? 'bg-[#1e1e1e]' : colors.surface} w-14 h-14 rounded-[18px] items-center justify-center border ${appTheme === 'dark' ? 'border-gray-800' : colors.border}`}
            >
              <MaterialCommunityIcons name="arrow-left" size={24} color={appTheme === 'dark' ? '#FFF' : '#1E3A8A'} />
            </TouchableOpacity>
            {/* note-book icon (left side) — toggles month/day; day default */}
            <TouchableOpacity
              onPress={() => handleTabChange(activeTab === 'day' ? 'month' : 'day')}
              activeOpacity={0.85}
              className="w-11 h-11 rounded-[15px] items-center justify-center mb-4 ml-2"
              style={{ backgroundColor: '#EEF2FF' }}
            >
              <Image source={require('../../assets/icons/note-book.webp')} style={{ width: 24, height: 24 }} resizeMode="contain" />
            </TouchableOpacity>
            <View className="flex-1 ml-2 mb-4">
              <Text className={`text-[26px] font-black ${colors.text} tracking-tight`} numberOfLines={1}>{activeTab === 'day' ? 'Daily' : 'Monthly'}</Text>
              <View className="flex-row items-center mt-0.5">
                <Text className="text-[10px] font-black uppercase tracking-widest text-[#1E3A8A]">Attendance</Text>
                <MaterialCommunityIcons name="chevron-down" size={14} color="#1E3A8A" style={{ marginLeft: 2 }} />
                {activeTab === 'month' && (
                  <Text className="text-[10px] font-black uppercase tracking-widest text-[#1E3A8A] ml-1.5" numberOfLines={1}>· {MONTHS[selectedMonth].substring(0,3)} {selectedYear}</Text>
                )}
              </View>
            </View>
          </View>
          {/* date (day month year numbers) — click → calendar picker; daily mode */}
          {activeTab === 'day' && (
            <TouchableOpacity
              onPress={() => setShowDatePicker(true)}
              activeOpacity={0.85}
              className="rounded-[15px] px-3 py-2 mb-4"
              style={{ backgroundColor: '#1E3A8A' }}
            >
              <Text className="text-white font-black text-[12px] tracking-wide">{formatDateDMY(selectedDate)}</Text>
            </TouchableOpacity>
          )}
          {/* note-book icon on left; nothing extra right */}
        </View>
      </View>

      {/* Calendar picker for selected date */}
      {showDatePicker && (
        <DateTimePicker
          value={(() => { const d = new Date(selectedDate); return isNaN(d.getTime()) ? new Date() : d; })()}
          mode="date"
          display="default"
          onChange={(event: any, d?: Date) => {
            setShowDatePicker(false);
            if (event?.type === 'dismissed') return;
            if (d) {
              const y = d.getFullYear();
              const m = String(d.getMonth() + 1).padStart(2, '0');
              const day = String(d.getDate()).padStart(2, '0');
              setSelectedDate(`${y}-${m}-${day}`);
            }
          }}
        />
      )}

      {/* Main Content Area */}
      <View className="flex-1">
          {activeTab === 'day' ? (
                <View className="flex-1">
                  {SummaryHeader}

                  <View className="px-6 mb-3">
                    <SearchInputBar
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                      placeholder="Search student name, ID or class..."
                    />
                    <View className="mt-2.5">
                      <SortPillsBar
                        options={dailySortOptions}
                        selected={sortBy}
                        onSelect={setSortBy}
                      />
                    </View>
                  </View>

                  <View className="px-6 flex-row items-center justify-between mb-3 mt-1">
                    <Text className={`text-[12px] font-black ${colors.text} uppercase tracking-widest`}>
                      Students ({filteredSortedStudents.length})
                    </Text>
                    <Text className="text-[9px] text-[#1E3A8A] font-black uppercase">Long Press to Mark Absent</Text>
                  </View>

                  <FlatList
                    data={pagedStudents}
                    keyExtractor={(item) => String(item.id)}
                    initialNumToRender={8}
                    maxToRenderPerBatch={5}
                    windowSize={5}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    ListEmptyComponent={<EmptyList colors={colors} />}
                    renderItem={renderItem}
                    extraData={attendanceRecords}
                    ListFooterComponent={
                      <View className="px-6">
                        <PaginationBar
                          currentPage={safePage}
                          totalPages={totalPages}
                          totalItems={filteredSortedStudents.length}
                          pageSize={PAGE_SIZE}
                          showAll={showAll}
                          onPageChange={setCurrentPage}
                          onToggleShowAll={() => setShowAll((prev) => !prev)}
                        />
                        <View className="h-32" />
                      </View>
                    }
                  />
                </View>
          ) : (
                <View className="flex-1">
                {selectedStudentForMonthly ? (
                    <FlatList
                    data={isMonthlyLoading ? [] : monthlyRecords}
                    keyExtractor={(item) => item.day.toString()}
                    renderItem={renderMonthlyRecord}
                    initialNumToRender={15}
                    showsVerticalScrollIndicator={false}
                    ListEmptyComponent={
                      isMonthlyLoading ? (
                        <View className="items-center justify-center py-12">
                          <ActivityIndicator size="large" color="#1E3A8A" />
                          <Text className="mt-3 text-[10px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
                            Loading Records...
                          </Text>
                        </View>
                      ) : (
                        <View className="items-center justify-center py-14 px-6">
                          <MaterialCommunityIcons name="calendar-blank-outline" size={48} color="#9CA3AF" />
                          <Text className="font-black uppercase tracking-widest mt-3 text-[11px] text-center" style={{ color: '#9CA3AF' }}>
                            No attendance marked for {MONTHS[selectedMonth]} {selectedYear}
                          </Text>
                        </View>
                      )
                    }
                    ListHeaderComponent={
                        <View className="mb-3">
                        <View className="px-6 flex-row items-center justify-between mb-5">
                            <View className="flex-row items-center flex-1">
                            {selectedStudentForMonthly.avatar ? (
                                <Image 
                                source={{ uri: selectedStudentForMonthly.avatar }} 
                                style={{ width: 64, height: 64, borderRadius: 24 }}
                                className="border-4 border-white dark:border-gray-800 shadow-sm"
                                />
                            ) : (
        <View className="w-16 h-16 rounded-[20px] items-center justify-center border-4 border-white dark:border-gray-800 bg-[#EEF2FF] shadow-sm">
                                    <Image source={require('../../assets/icons/student.webp')} style={{ width: 30, height: 30 }} resizeMode="contain" />
                                </View>
                            )}
                            <View className="ml-4 flex-1">
                                <Text className={`text-[14px] font-black ${colors.text} tracking-tight`} numberOfLines={1}>{selectedStudentForMonthly.name}</Text>
                                <View className="flex-row items-center mt-1">
                                <View className="bg-[#EEF2FF] px-2 py-0.5 rounded-lg mr-2 border border-[#E0E7FF]">
                                    <Text className="text-[10px] font-black text-[#1E3A8A] uppercase tracking-widest">ID: {selectedStudentForMonthly.studentId || selectedStudentForMonthly.student_id || 'N/A'}</Text>
                                </View>
                                </View>
                            </View>
                            </View>
                            <TouchableOpacity 
                            onPress={() => setSelectedStudentForMonthly(null)}
                            className="bg-[#1E3A8A] w-11 h-11 rounded-[15px] items-center justify-center shadow-sm"
                            >
                            <MaterialCommunityIcons name="format-list-bulleted" size={24} color="white" />
                            </TouchableOpacity>
                        </View>
    
                        <View className="px-6 mb-4">
                            <View className="flex-row items-center justify-between mb-3">
                                <Text className={`text-[13px] font-black ${colors.text}`}>{MONTHS[selectedMonth]} {selectedYear}</Text>
                                <View className="flex-row items-center gap-1.5">
                                  <TouchableOpacity
                                    onPress={() => setSelectedYear((y) => y - 1)}
                                    activeOpacity={0.8}
                                    className="w-7 h-7 rounded-full items-center justify-center border border-[#E5E7EB] bg-white"
                                  >
                                    <MaterialCommunityIcons name="chevron-left" size={16} color="#1E3A8A" />
                                  </TouchableOpacity>
                                  <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: '#EEF2FF' }}>
                                    <Text className="text-[10px] font-black" style={{ color: '#1E3A8A' }}>{selectedYear}</Text>
                                  </View>
                                  <TouchableOpacity
                                    onPress={() => setSelectedYear((y) => y + 1)}
                                    activeOpacity={0.8}
                                    className="w-7 h-7 rounded-full items-center justify-center border border-[#E5E7EB] bg-white"
                                  >
                                    <MaterialCommunityIcons name="chevron-right" size={16} color="#1E3A8A" />
                                  </TouchableOpacity>
                                </View>
                            </View>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                            {MONTHS.map((month, index) => (
                                <TouchableOpacity
                                key={index}
                                onPress={() => setSelectedMonth(index)}
                                className="px-4 py-2.5 rounded-[14px] mr-2 border"
                                style={selectedMonth === index ? { backgroundColor: '#1E3A8A', borderColor: '#1E3A8A' } : { backgroundColor: colors.surface, borderColor: colors.border || '#E5E7EB' }}
                                >
                                <Text className={`font-black uppercase text-[10px] tracking-widest ${selectedMonth === index ? 'text-white' : colors.textSecondary}`}>{month.substring(0,3)}</Text>
                                </TouchableOpacity>
                            ))}
                            </ScrollView>
                        </View>

                        {/* Monthly Stats Card */}
                        <View className="px-6 mb-4">
                          <View
                            className={`rounded-[22px] border p-4 ${
                              appTheme === 'dark' ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'
                            }`}
                            style={{ elevation: 3 }}
                          >
                            <View className="flex-row items-center justify-between mb-3">
                              <View>
                                <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
                                  {MONTHS[selectedMonth]} {selectedYear} Summary
                                </Text>
                                <Text className={`text-[16px] font-black ${colors.text} mt-0.5`}>
                                  {monthlyStats.rate}% Attendance
                                </Text>
                              </View>
                              <View className="px-3 py-1 rounded-full" style={{ backgroundColor: '#EEF2FF' }}>
                                <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: '#1E3A8A' }}>
                                  {monthlyStats.total} Marked
                                </Text>
                              </View>
                            </View>

                            <View className="h-1.5 rounded-full overflow-hidden mb-3.5" style={{ backgroundColor: appTheme === 'dark' ? 'rgba(255,255,255,0.08)' : '#F1F5F9' }}>
                              <View style={{ width: `${monthlyStats.rate}%`, height: '100%', backgroundColor: '#1E3A8A', borderRadius: 99 }} />
                            </View>

                            <View className="flex-row gap-2">
                              <View className="flex-1 rounded-[14px] p-2.5 items-center" style={{ backgroundColor: '#DCFCE7' }}>
                                <Text className="text-[17px] font-black" style={{ color: '#15803D' }}>{monthlyStats.present}</Text>
                                <Text className="text-[8px] font-black uppercase tracking-widest mt-0.5" style={{ color: '#15803D' }}>Present</Text>
                              </View>
                              <View className="flex-1 rounded-[14px] p-2.5 items-center" style={{ backgroundColor: '#FEE2E2' }}>
                                <Text className="text-[17px] font-black" style={{ color: '#B91C1C' }}>{monthlyStats.absent}</Text>
                                <Text className="text-[8px] font-black uppercase tracking-widest mt-0.5" style={{ color: '#B91C1C' }}>Absent</Text>
                              </View>
                              <View className="flex-1 rounded-[14px] p-2.5 items-center" style={{ backgroundColor: '#FEF3C7' }}>
                                <Text className="text-[17px] font-black" style={{ color: '#B45309' }}>{monthlyStats.late}</Text>
                                <Text className="text-[8px] font-black uppercase tracking-widest mt-0.5" style={{ color: '#B45309' }}>Late</Text>
                              </View>
                            </View>
                          </View>
                        </View>

                        <View className="px-6 flex-row items-center justify-between mb-1">
                          <Text className={`text-[13px] font-black ${colors.text} tracking-tight`}>
                            Active Logs
                          </Text>
                          <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
                            {monthlyRecords.length} Days
                          </Text>
                        </View>
                        </View>
                    }
                    ListFooterComponent={<View className="h-32" />}
                    />
                ) : (
                    <View className="flex-1">
                      <View className="px-6 mb-3 mt-2">
                        <Text className={`text-[10px] font-black uppercase tracking-[3px] mb-2.5 ${colors.textTertiary}`}>
                          Select Student for Report ({filteredSortedStudents.length})
                        </Text>
                        <SearchInputBar
                          value={searchQuery}
                          onChangeText={setSearchQuery}
                          placeholder="Search student name, ID or class..."
                        />
                        <View className="mt-2.5">
                          <SortPillsBar
                            options={monthlySortOptions}
                            selected={sortBy === 'status' ? 'name_asc' : sortBy}
                            onSelect={setSortBy}
                          />
                        </View>
                      </View>
                      <FlatList
                        data={pagedStudents}
                        keyExtractor={(item) => `monthly-select-${item.id}`}
                        initialNumToRender={10}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        ListEmptyComponent={<EmptyList colors={colors} />}
                        renderItem={renderMonthlyStudentItem}
                        ListFooterComponent={
                          <View className="px-6">
                            <PaginationBar
                              currentPage={safePage}
                              totalPages={totalPages}
                              totalItems={filteredSortedStudents.length}
                              pageSize={PAGE_SIZE}
                              showAll={showAll}
                              onPageChange={setCurrentPage}
                              onToggleShowAll={() => setShowAll((prev) => !prev)}
                            />
                            <View className="h-32" />
                          </View>
                        }
                      />
                    </View>
                )}
                </View>
          )}
      </View>

      {/* Full Screen Marking Dashboard */}
      <Modal 
        visible={!!markingStudentId} 
        animationType="slide" 
        transparent={false}
        onRequestClose={() => setMarkingStudentId(null)}
      >
        <View className={`flex-1 ${colors.background}`}>
          <AppStatusBar />
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Immersive Header Background */}
            <View className="h-64 absolute top-0 left-0 right-0 overflow-hidden">
                <LinearGradient
                  colors={markingType === 'IN' ? ['#10B98120', 'transparent'] : ['#1E3A8A20', 'transparent']}
                  className="flex-1"
                />
            </View>

            {/* Top Bar */}
            <View style={{ paddingTop: Math.max(insets.top, 20) }} className="px-6 flex-row items-center justify-between z-10">
               <View>
                  <Text className={`text-[10px] font-black uppercase tracking-widest ${colors.textTertiary}`}>Attendance Mode</Text>
                  <Text className={`text-[18px] font-black ${colors.text}`}>Report Entry</Text>
               </View>
               <TouchableOpacity 
                 onPress={() => setMarkingStudentId(null)}
                 className={`${appTheme === 'dark' ? 'bg-[#1E293B]' : 'bg-gray-100'} w-11 h-11 rounded-[15px] items-center justify-center border ${appTheme === 'dark' ? 'border-white/10' : 'border-gray-200'} shadow-sm`}
               >
                 <MaterialCommunityIcons name="close" size={20} color={colors.text} />
               </TouchableOpacity>
            </View>

            {/* Primary Content Container */}
            <View className="flex-1 px-6 mt-10">
                {/* Cyber-Premium ID Badge Redesign - Compact Version */}
                {markingStudent && (
                <View className="items-center mb-6 w-full">
                    <View 
                        style={{ elevation: 8 }}
                        className={`${appTheme === 'dark' ? 'bg-[#111111] border-white/10' : 'bg-white border-gray-100'} w-full rounded-[20px] border-b border-gray-200/50 dark:border-white/5 shadow-2xl overflow-hidden`}
                    >
                    {/* Immersive Header Strip - Compact */}
                    <View className={`h-16 w-full flex-row items-center px-6 ${markingType === 'IN' ? 'bg-green-500' : 'bg-[#1E3A8A]'} relative`}>
                        <View className="absolute top-[-10] right-[-10] opacity-20">
                            <MaterialCommunityIcons name="face-recognition" size={100} color="white" />
                        </View>
                        <MaterialCommunityIcons name="shield-check-outline" size={20} color="white" />
                        <Text className="text-white font-black text-[9px] uppercase tracking-[3px] ml-2">Verified Profile</Text>
                    </View>

                    {/* Main Content Area - Compact */}
                    <View className="p-6 items-center bg-transparent mt-[-40]">
                        {/* Halo Portrait Frame - Compact */}
                        <View className="relative mb-4">
                            <View className={`w-24 h-24 rounded-full p-1.5 bg-white dark:bg-[#111111] shadow-xl border-[3px] ${markingType === 'IN' ? 'border-green-500' : 'border-[#1E3A8A]'}`}>
                                <View className="w-full h-full rounded-full overflow-hidden border-2 border-gray-50 dark:border-white/5">
                                    {markingStudent.avatar ? (
                                        <Image source={{ uri: markingStudent.avatar }} className="w-full h-full" resizeMode="cover" />
                                    ) : (
                                        <View className="w-full h-full items-center justify-center bg-gray-100 dark:bg-gray-800">
                                            <Image source={require('../../assets/icons/student.webp')} style={{ width: 44, height: 44 }} resizeMode="contain" />
                                        </View>
                                    )}
                                </View>
                            </View>
                            {/* Technical Badge Overlay - Compact */}
                            <View className={`absolute bottom-0 right-0 w-10 h-10 rounded-[12px] ${markingType === 'IN' ? 'bg-green-500' : 'bg-[#1E3A8A]'} items-center justify-center border-4 ${appTheme === 'dark' ? 'border-[#111111]' : 'border-white'} shadow-lg`}>
                                <MaterialCommunityIcons name={markingType === 'IN' ? "login" : "logout"} size={18} color="white" />
                            </View>
                        </View>

                        <View className="items-center">
                            <Text className={`text-[20px] font-black ${colors.text} tracking-tight text-center`}>{markingStudent.name}</Text>
                            
                            <View className="flex-row items-center mt-2.5 bg-gray-50 dark:bg-white/5 px-4 py-1.5 rounded-[12px] border border-gray-100 dark:border-white/10">
                                <MaterialCommunityIcons name="fingerprint" size={12} color="#1E3A8A" />
                                <Text className="text-[#1E3A8A] text-[10px] font-black uppercase tracking-[2px] ml-2">
                                    ID • {markingStudent.studentId || 'N/A'}
                                </Text>
                            </View>

                            {/* SCAN-READY Status Indicator - Compact */}
                            <View className="flex-row items-center mt-6 gap-3">
                                <View className="items-center px-3">
                                    <Text className={`text-[8px] font-black uppercase tracking-widest ${colors.textTertiary}`}>Status</Text>
                                    <Text className={`text-[10px] font-black ${markingType === 'IN' ? 'text-green-500' : 'text-[#1E3A8A]'} mt-0.5`}>ACTIVE</Text>
                                </View>
                                <View className="w-[1px] h-8 bg-gray-100 dark:bg-white/10" />
                                <View className="items-center px-3">
                                    <Text className={`text-[8px] font-black uppercase tracking-widest ${colors.textTertiary}`}>Mode</Text>
                                    <Text className="text-[10px] font-black text-[#1E3A8A] mt-0.5 uppercase">{markingType}</Text>
                                </View>
                            </View>
                        </View>
                    </View>
                    </View>
                </View>
                )}

                {/* Question Prompt */}
                <View className="mb-5 px-2">
                    <Text className={`text-[15px] font-black ${colors.text} tracking-tight`}>Who is reporting?</Text>
                    <Text className={`text-[10px] font-black uppercase tracking-widest ${colors.textTertiary} mt-1`}>Select the guardian present</Text>
                </View>

                {/* Guardian Options Grid */}
                <View className="px-1">
                    {/* Father + Mother same row */}
                    <View className="flex-row mb-3" style={{ columnGap: 10 }}>
                        {[
                            { label: 'Father', sticker: require('../../assets/icons/customer.webp'), tint: '#DBEAFE', color: '#1E3A8A', desc: 'Primary Guardian' },
                            { label: 'Mother', sticker: require('../../assets/icons/family.webp'), tint: '#FEF3C7', color: '#1E3A8A', desc: 'Primary Guardian' },
                        ].map((item, idx) => (
                            <TouchableOpacity
                            key={idx}
                            activeOpacity={0.85}
                            onPress={() => markAttendanceSync(item.label)}
                            className="w-[48.5%]"
                            >
                            <View className={`${appTheme === 'dark' ? 'bg-[#1E293B] border-white/5' : 'bg-white border-[#E5E7EB]'} p-4 rounded-[20px] items-center border`} style={{ elevation: 3 }}>
                                <View 
                                    style={{ backgroundColor: item.tint }}
                                    className="w-12 h-12 rounded-[15px] items-center justify-center mb-2"
                                >
                                    <Image source={item.sticker} style={{ width: 26, height: 26 }} resizeMode="contain" />
                                </View>
                                <Text className={`text-[14px] font-black ${colors.text}`}>{item.label}</Text>
                                <Text className={`text-[9px] font-bold uppercase tracking-widest ${colors.textTertiary} mt-0.5`}>{item.desc}</Text>
                            </View>
                            </TouchableOpacity>
                        ))}
                    </View>
                    {/* Guardian */}
                    <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => markAttendanceSync('Guardian')}
                        className="w-full"
                    >
                        <View className={`${appTheme === 'dark' ? 'bg-[#1E293B] border-white/5' : 'bg-white border-[#E5E7EB]'} p-4 rounded-[20px] flex-row items-center border`} style={{ elevation: 3 }}>
                            <View style={{ backgroundColor: '#DCFCE7' }} className="w-12 h-12 rounded-[15px] items-center justify-center mr-3">
                                <Image source={require('../../assets/icons/team.webp')} style={{ width: 26, height: 26 }} resizeMode="contain" />
                            </View>
                            <View className="flex-1">
                                <Text className={`text-[14px] font-black ${colors.text}`}>Guardian</Text>
                                <Text className={`text-[9px] font-bold uppercase tracking-widest ${colors.textTertiary} mt-0.5`}>Relative / Other</Text>
                            </View>
                            <View className={`${appTheme === 'dark' ? 'bg-white/5' : 'bg-[#EEF2FF]'} w-11 h-11 rounded-[15px] items-center justify-center`}>
                                <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textTertiary} />
                            </View>
                        </View>
                    </TouchableOpacity>
                </View>
                <View className="h-32" />
            </View>
          </ScrollView>
        </View>
      </Modal>

      <StatusModal
        visible={statusModal.visible}
        title={statusModal.title}
        message={statusModal.message}
        type={statusModal.type}
        onClose={() => setStatusModal({ ...statusModal, visible: false })}
      />

      <ChoiceModal
        visible={choiceModal.visible}
        title={choiceModal.title}
        message={choiceModal.message}
        options={choiceModal.options}
        iconName={choiceModal.iconName}
        accentColor={choiceModal.accentColor}
        onClose={() => setChoiceModal({ ...choiceModal, visible: false })}
      />
    </View>
  );
}

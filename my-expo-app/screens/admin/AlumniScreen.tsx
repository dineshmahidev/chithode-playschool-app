import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, ScrollView, TouchableOpacity, Image, RefreshControl, Modal } from 'react-native';
import { Text, TextInput } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AuroraBackground from '../../components/ui/AuroraBackground';
import { SortPillsBar, PaginationBar, SortOption, paginateItems, sortUserRecords } from '../../components/ui/ListControls';

const NAVY = '#1E3A8A';
const AMBER = '#B45309';
const STUDENT_FALLBACK = require('../../assets/icons/student.webp');

type DurationFilter = 'all' | 'lt1' | '1to2' | '2to3' | '3plus';

const DURATION_OPTIONS: { key: DurationFilter; label: string; caption: string }[] = [
  { key: 'all', label: 'All Time', caption: 'Every alumni record' },
  { key: 'lt1', label: 'Less than 1 Year', caption: 'Admitted within last year' },
  { key: '1to2', label: '1 – 2 Years', caption: 'Admitted 1 to 2 years ago' },
  { key: '2to3', label: '2 – 3 Years', caption: 'Admitted 2 to 3 years ago' },
  { key: '3plus', label: '3+ Years', caption: 'Admitted over 3 years ago' },
];

const yearsSince = (dateStr?: string): number | null => {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  return (Date.now() - d.getTime()) / (365.25 * 24 * 3600 * 1000);
};

const matchesDuration = (years: number | null, filter: DurationFilter) => {
  if (filter === 'all') return true;
  if (years === null) return false;
  if (filter === 'lt1') return years < 1;
  if (filter === '1to2') return years >= 1 && years < 2;
  if (filter === '2to3') return years >= 2 && years < 3;
  return years >= 3;
};

interface NavigationProps {
  navigate: (screen: string, params?: any) => void;
  goBack: () => void;
}

interface AlumniScreenProps {
  navigation: NavigationProps;
}

export default function AlumniScreen({ navigation }: AlumniScreenProps) {
  const { users, fetchData } = useAuth();
  const { colors, theme } = useTheme();
  const insets = useSafeAreaInsets();
  const isDark = theme === 'dark';

  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [duration, setDuration] = useState<DurationFilter>('all');
  const [showDurationPicker, setShowDurationPicker] = useState(false);
  const [sortBy, setSortBy] = useState<'name_asc' | 'name_desc' | 'id_asc' | 'newest'>('name_asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [showAll, setShowAll] = useState(false);
  const PAGE_SIZE = 10;

  const sortOptions: SortOption<'name_asc' | 'name_desc' | 'id_asc' | 'newest'>[] = useMemo(() => [
    { key: 'name_asc', label: 'A–Z' },
    { key: 'name_desc', label: 'Z–A' },
    { key: 'id_asc', label: 'ID' },
    { key: 'newest', label: 'Newest' },
  ], []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, duration, sortBy]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchData();
    } catch (error) {
      console.error('Alumni refresh error:', error);
    } finally {
      setRefreshing(false);
    }
  }, [fetchData]);

  const alumni = useMemo(
    () => users.filter((u) => u.role === 'student' && u.status === 'inactive'),
    [users]
  );

  const filteredAlumni = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = alumni.filter((s) => {
      const matchesSearch =
        !query ||
        (s.name || '').toLowerCase().includes(query) ||
        (s.studentId || '').toLowerCase().includes(query) ||
        (s.parentName || '').toLowerCase().includes(query);
      const years = yearsSince(s.admissionDate);
      return matchesSearch && matchesDuration(years, duration);
    });
    if (sortBy === 'newest') {
      return [...list].sort((a, b) => (b.admissionDate || '').localeCompare(a.admissionDate || ''));
    }
    return sortUserRecords(list, sortBy);
  }, [alumni, searchQuery, duration, sortBy]);

  const { pagedItems: pagedAlumni, totalPages, safePage } = useMemo(
    () => paginateItems(filteredAlumni, currentPage, PAGE_SIZE, showAll),
    [filteredAlumni, currentPage, showAll]
  );

  const activeDuration = DURATION_OPTIONS.find((o) => o.key === duration) || DURATION_OPTIONS[0];

  return (
    <View className={`flex-1 ${colors.background}`}>
      <AuroraBackground />

      <View className="flex-1">
        <View style={{ paddingTop: Math.max(insets.top, 20), paddingHorizontal: 24, paddingBottom: 14 }}>
          <View className="flex-row items-center justify-between">
            <View className="flex-1 mr-4">
              <TouchableOpacity
                onPress={() => navigation.goBack()}
                className={`w-14 h-14 rounded-[18px] items-center justify-center mb-4 border ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-[#E5E7EB]'}`}
              >
                <MaterialCommunityIcons name="arrow-left" size={24} color={isDark ? '#FFF' : NAVY} />
              </TouchableOpacity>
              <Text className="text-[11px] font-bold uppercase tracking-[2px]" style={{ color: '#9CA3AF' }}>
                Directory
              </Text>
              <Text className="text-[26px] font-black tracking-tight mt-1" style={{ color: colors.text }}>
                Alumni
              </Text>
            </View>
            <View className={`w-16 h-16 rounded-[22px] items-center justify-center overflow-hidden border ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-[#E5E7EB]'}`}>
              <Image source={STUDENT_FALLBACK} style={{ width: 34, height: 34 }} resizeMode="contain" />
            </View>
          </View>
        </View>

        {/* Summary banner */}
        <View className="px-6 mb-4">
          <LinearGradient
            colors={['#78350F', '#B45309']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ borderRadius: 24, padding: 18, overflow: 'hidden' }}
          >
            <View style={{ position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(255,255,255,0.08)', top: -60, right: -30 }} />
            <View style={{ position: 'absolute', width: 90, height: 90, borderRadius: 45, backgroundColor: 'rgba(255,255,255,0.07)', bottom: -40, left: 10 }} />
            <View className="flex-row items-center justify-between">
              <View className="flex-1 mr-3">
                <Text className="text-[10px] font-black uppercase tracking-[2px]" style={{ color: 'rgba(255,255,255,0.7)' }}>
                  Alumni Records
                </Text>
                <Text className="text-[32px] font-black text-white mt-1 leading-9">
                  {alumni.length}
                </Text>
                <Text className="text-[11px] font-bold" style={{ color: 'rgba(255,255,255,0.8)' }}>
                  Students who are no longer active
                </Text>
              </View>
              <View className="w-16 h-16 rounded-[22px] items-center justify-center" style={{ backgroundColor: 'rgba(255,255,255,0.18)' }}>
                <MaterialCommunityIcons name="school-outline" size={32} color="#FFFFFF" />
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Search + duration picker */}
        <View className="px-6 mb-3 flex-row items-center">
          <View className={`flex-1 mr-2 px-4 py-3.5 rounded-[16px] border flex-row items-center ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-[#E5E7EB]'}`}>
            <MaterialCommunityIcons name="magnify" size={21} color={NAVY} />
            <TextInput
              placeholder="Search alumni by name or ID..."
              placeholderTextColor={isDark ? '#4B5563' : '#9CA3AF'}
              className="flex-1 ml-2.5 font-bold text-[13px]"
              style={{ color: isDark ? 'white' : NAVY }}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
          <TouchableOpacity
            onPress={() => setShowDurationPicker(true)}
            activeOpacity={0.85}
            className={`h-[50px] px-3.5 rounded-[16px] border flex-row items-center ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-[#E5E7EB]'}`}
          >
            <MaterialCommunityIcons name="calendar-range" size={20} color={NAVY} />
            <Text className="text-[11px] font-black ml-1.5 uppercase tracking-wider" style={{ color: NAVY }} numberOfLines={1}>
              {duration === 'all' ? 'All' : activeDuration.label.split(' ')[0]}
            </Text>
            <MaterialCommunityIcons name="chevron-down" size={16} color="#9CA3AF" />
          </TouchableOpacity>
        </View>

        <View className="px-6 mb-3">
          <SortPillsBar options={sortOptions} selected={sortBy} onSelect={setSortBy} />
        </View>

        {/* Active filter line */}
        <View className="px-6 mb-3 flex-row items-center justify-between">
          <View className="flex-row items-center flex-1">
            <Text className={`text-[16px] font-black tracking-tight ${colors.text}`}>Records</Text>
            <Text className="text-[11px] ml-1.5 font-black" style={{ color: NAVY }}>({filteredAlumni.length})</Text>
          </View>
          {duration !== 'all' && (
            <TouchableOpacity
              onPress={() => setDuration('all')}
              className="flex-row items-center px-3 py-1.5 rounded-full"
              style={{ backgroundColor: '#FEF3C7' }}
            >
              <MaterialCommunityIcons name="filter-variant" size={13} color={AMBER} />
              <Text className="text-[9px] font-black uppercase tracking-widest ml-1" style={{ color: AMBER }}>
                {activeDuration.label}
              </Text>
              <MaterialCommunityIcons name="close" size={13} color={AMBER} style={{ marginLeft: 4 }} />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 100 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={NAVY} />}
        >
          {pagedAlumni.length > 0 ? (
            <>
            {pagedAlumni.map((student) => {
              const years = yearsSince(student.admissionDate);
              return (
                <TouchableOpacity
                  key={student.id}
                  activeOpacity={0.9}
                  onPress={() => navigation.navigate('studentDetail', { studentId: student.id })}
                  className={`mb-4 rounded-[22px] overflow-hidden border ${isDark ? 'bg-[#1E293B] border-white/5' : 'bg-white border-[#E5E7EB]'}`}
                  style={{ elevation: 3 }}
                >
                  <View className="p-4 flex-row items-center">
                    <View className={`w-16 h-16 rounded-[20px] overflow-hidden border-2 ${isDark ? 'bg-white/5 border-white/5' : 'bg-[#FEF3C7] border-white shadow-inner'} items-center justify-center`}>
                      {student.avatar ? (
                        <Image source={{ uri: student.avatar }} className="w-full h-full" resizeMode="cover" />
                      ) : (
                        <Image source={STUDENT_FALLBACK} style={{ width: 36, height: 36 }} resizeMode="contain" />
                      )}
                    </View>

                    <View className="flex-1 ml-4">
                      <View className="flex-row items-center justify-between">
                        <Text className="text-[14px] font-black tracking-tight flex-1 mr-2" style={{ color: isDark ? '#FFFFFF' : '#111827' }} numberOfLines={1}>
                          {student.name}
                        </Text>
                        <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: '#FEF3C7' }}>
                          <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: AMBER }}>Alumni</Text>
                        </View>
                      </View>

                      <View className="flex-row items-center mt-1">
                        <MaterialCommunityIcons name="card-account-details-outline" size={12} color={NAVY} />
                        <Text className="text-[10px] font-black uppercase tracking-widest ml-1" style={{ color: NAVY }}>
                          {student.studentId || 'PENDING'}
                        </Text>
                      </View>

                      <View className="flex-row items-center mt-3 flex-wrap">
                        <View className="px-2.5 py-1.5 rounded-full flex-row items-center mr-2 mb-1" style={{ backgroundColor: '#EEF2FF' }}>
                          <MaterialCommunityIcons name="school" size={12} color={NAVY} />
                          <Text className="text-[9px] font-black ml-1.5 uppercase tracking-widest" style={{ color: NAVY }}>
                            {student.category || 'Playschool'}
                          </Text>
                        </View>
                        {(student.admissionDate || years !== null) && (
                          <View className={`px-2.5 py-1.5 rounded-full border flex-row items-center mb-1 ${isDark ? 'bg-white/5 border-white/5' : 'bg-[#F8FAFC] border-[#E5E7EB]'}`}>
                            <MaterialCommunityIcons name="calendar-clock" size={12} color={isDark ? '#9CA3AF' : '#475569'} />
                            <Text className={`text-[9px] font-black ml-1.5 uppercase tracking-widest ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                              {student.admissionDate || (years !== null ? `${Math.floor(years)} yr` : '—')}
                            </Text>
                          </View>
                        )}
                      </View>

                      {(student.parentName || student.guardianPhone || student.phone) && (
                        <View className="flex-row items-center mt-1.5">
                          <MaterialCommunityIcons name="account-group-outline" size={12} color="#94A3B8" />
                          <Text className="text-[10px] font-bold ml-1 text-[#94A3B8]" numberOfLines={1}>
                            {student.parentName || student.guardianPhone || student.phone}
                          </Text>
                        </View>
                      )}
                    </View>

                    <View className={`w-11 h-11 rounded-[15px] items-center justify-center ml-1 ${isDark ? 'bg-white/5' : 'bg-[#EEF2FF]'}`}>
                      <MaterialCommunityIcons name="chevron-right" size={20} color={isDark ? '#FFF' : NAVY} />
                    </View>
                  </View>

                  <View className={`px-4 py-2.5 flex-row items-center border-t ${isDark ? 'bg-white/5 border-white/5' : 'bg-[#FFFBF2] border-[#FEF3C7]'}`}>
                    <MaterialCommunityIcons name="archive-outline" size={13} color={AMBER} />
                    <Text className="text-[10px] font-bold ml-2" style={{ color: AMBER }}>
                      Inactive student — tap to view full details
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
            <PaginationBar
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={filteredAlumni.length}
              pageSize={PAGE_SIZE}
              showAll={showAll}
              onPageChange={setCurrentPage}
              onToggleShowAll={() => setShowAll((prev) => !prev)}
            />
            </>
          ) : (
            <View className="items-center justify-center py-16">
              <View className="w-16 h-16 rounded-[22px] items-center justify-center mb-3" style={{ backgroundColor: '#FEF3C7' }}>
                <MaterialCommunityIcons name="account-clock-outline" size={30} color={AMBER} />
              </View>
              <Text className={`text-[14px] font-black mt-1 ${colors.text}`}>
                {alumni.length === 0 ? 'No Alumni Found' : 'No Records Match'}
              </Text>
              <Text className={`text-center px-10 mt-1 text-[11px] font-bold ${colors.textTertiary}`}>
                {alumni.length === 0
                  ? 'Students marked inactive will appear here. Mark a student inactive from Members to add them to Alumni.'
                  : 'Try a different name, ID or admission duration filter.'}
              </Text>
            </View>
          )}
        </ScrollView>
      </View>

      {/* Duration picker modal */}
      <Modal visible={showDurationPicker} transparent animationType="fade" onRequestClose={() => setShowDurationPicker(false)}>
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setShowDurationPicker(false)}
          className="flex-1 bg-black/50 justify-end"
        >
          <TouchableOpacity activeOpacity={1} onPress={() => {}} className={`rounded-t-[28px] pt-3 pb-8 px-6 ${isDark ? 'bg-[#1E293B]' : 'bg-white'}`}>
            <View className={`w-12 h-1.5 rounded-full self-center mb-4 ${isDark ? 'bg-white/20' : 'bg-[#E5E7EB]'}`} />
            <View className="flex-row items-center justify-between mb-4">
              <View>
                <Text className="text-[11px] font-bold uppercase tracking-[2px]" style={{ color: '#9CA3AF' }}>Filter</Text>
                <Text className="text-[20px] font-black tracking-tight" style={{ color: colors.text }}>Admission Duration</Text>
              </View>
              <TouchableOpacity onPress={() => setShowDurationPicker(false)} className={`w-10 h-10 rounded-[14px] items-center justify-center ${isDark ? 'bg-white/5' : 'bg-[#F1F5F9]'}`}>
                <MaterialCommunityIcons name="close" size={20} color={isDark ? '#FFF' : NAVY} />
              </TouchableOpacity>
            </View>

            {DURATION_OPTIONS.map((option) => {
              const selected = option.key === duration;
              return (
                <TouchableOpacity
                  key={option.key}
                  activeOpacity={0.85}
                  onPress={() => {
                    setDuration(option.key);
                    setShowDurationPicker(false);
                  }}
                  className={`flex-row items-center p-3.5 rounded-[18px] border mb-2 ${selected ? 'border-[#1E3A8A]' : (isDark ? 'border-white/10' : 'border-[#E5E7EB]')}`}
                  style={{ backgroundColor: selected ? '#EEF2FF' : (isDark ? 'rgba(255,255,255,0.03)' : '#FFFFFF') }}
                >
                  <View className={`w-11 h-11 rounded-[14px] items-center justify-center mr-3 ${selected ? 'bg-[#1E3A8A]' : (isDark ? 'bg-white/5' : 'bg-[#F1F5F9]')}`}>
                    <MaterialCommunityIcons name="calendar-range" size={20} color={selected ? '#FFFFFF' : '#64748B'} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-[14px] font-black tracking-tight" style={{ color: selected ? NAVY : colors.text }}>
                      {option.label}
                    </Text>
                    <Text className="text-[10px] font-bold mt-0.5" style={{ color: colors.textTertiary }}>
                      {option.caption}
                    </Text>
                  </View>
                  {selected && <MaterialCommunityIcons name="check-circle" size={22} color={NAVY} />}
                </TouchableOpacity>
              );
            })}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

import React, { useState, useEffect, useCallback } from 'react';
import { View, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl, Image, Modal, Platform } from 'react-native';
import { Text } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTheme } from '../../contexts/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AuroraBackground from '../../components/ui/AuroraBackground';
import api from '../../services/api';

const NAVY = '#1E3A8A';

const ICON_ASSETS = {
  education: require('../../assets/icons/education.webp'),
  student: require('../../assets/icons/student.webp'),
  wallet: require('../../assets/icons/wallet.webp'),
  maths: require('../../assets/icons/maths.webp'),
  teacher: require('../../assets/icons/teacher.webp'),
  calendar: require('../../assets/icons/calendar.webp'),
  family: require('../../assets/icons/family.webp'),
  info: require('../../assets/icons/info.webp'),
  bell: require('../../assets/icons/bell (1).webp'),
};

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const getOverviewImage = (title?: string) => {
  const t = (title || '').toLowerCase();
  if (t.includes('attendance')) return { src: ICON_ASSETS.calendar, tint: '#EEF2FF' };
  if (t.includes('enrollment') || t.includes('student')) return { src: ICON_ASSETS.student, tint: '#EEF2FF' };
  if (t.includes('revenue')) return { src: ICON_ASSETS.wallet, tint: '#DCFCE7' };
  if (t.includes('pending') || t.includes('fee')) return { src: ICON_ASSETS.maths, tint: '#FEF3C7' };
  if (t.includes('teacher')) return { src: ICON_ASSETS.teacher, tint: '#EDE9FE' };
  if (t.includes('admission')) return { src: ICON_ASSETS.family, tint: '#FCE7F3' };
  return { src: ICON_ASSETS.education, tint: '#EEF2FF' };
};

const getActivityImage = (type?: string) => {
  if (type === 'payment') return { src: ICON_ASSETS.wallet, tint: '#DCFCE7' };
  if (type === 'enrollment') return { src: ICON_ASSETS.student, tint: '#EEF2FF' };
  return { src: ICON_ASSETS.bell, tint: '#FEF3C7' };
};

interface NavigationProps {
  navigate: (screen: string) => void;
  goBack: () => void;
}

interface ReportsScreenProps {
  navigation: NavigationProps;
}

export default function ReportsScreen({ navigation }: ReportsScreenProps) {
  const { colors, theme } = useTheme();
  const isDark = theme === 'dark';
  const insets = useSafeAreaInsets();

  const [activeTab, setActiveTab] = useState<'overview' | 'activity'>('overview');
  const [loading, setLoading] = useState(true);
  const [activityLoading, setActivityLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [reportData, setReportData] = useState<any[]>([]);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);

  // Activity History filters: Month OR Duration (fromDate - toDate)
  const [filterMode, setFilterMode] = useState<'all' | 'month' | 'duration'>('all');
  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonthIdx, setSelectedMonthIdx] = useState(now.getMonth()); // 0-11
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [showMonthModal, setShowMonthModal] = useState(false);
  const [showDurationModal, setShowDurationModal] = useState(false);
  const [activeDateField, setActiveDateField] = useState<'from' | 'to' | null>(null);

  const buildParams = useCallback(() => {
    if (filterMode === 'month') {
      const mm = String(selectedMonthIdx + 1).padStart(2, '0');
      return { month: `${selectedYear}-${mm}` };
    }
    if (filterMode === 'duration' && (fromDate || toDate)) {
      const p: Record<string, string> = {};
      if (fromDate) p.from_date = fromDate;
      if (toDate) p.to_date = toDate;
      return p;
    }
    return {};
  }, [filterMode, selectedYear, selectedMonthIdx, fromDate, toDate]);

  const fetchReports = useCallback(async (isFilterChange = false) => {
    if (isFilterChange) setActivityLoading(true);
    try {
      const response = await api.get('/reports', { params: buildParams() });
      setReportData(response.data.overview || []);
      setRecentActivity(response.data.recentActivity || []);
    } catch (error) {
      console.error('Failed to fetch reports:', error);
    } finally {
      setLoading(false);
      setActivityLoading(false);
      setRefreshing(false);
    }
  }, [buildParams]);

  useEffect(() => {
    fetchReports(false);
  }, [fetchReports]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchReports(false);
  };

  const formatShortDate = (d: string) => {
    const parts = d.split('-');
    return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0].slice(-2)}` : d;
  };

  const monthLabel = `${MONTHS[selectedMonthIdx]} ${selectedYear}`;
  const durationLabel = (fromDate || toDate)
    ? `${fromDate ? formatShortDate(fromDate) : '...'} - ${toDate ? formatShortDate(toDate) : '...'}`
    : 'Duration';

  return (
    <View
      className={`flex-1 ${isDark ? 'bg-[#1E293B]' : ''}`}
      style={{ backgroundColor: isDark ? '#1E293B' : '#FAFAF8' }}
    >
      <AuroraBackground />

      <View className="flex-1">
        {/* ── Header ── */}
        <View style={{ paddingTop: Math.max(insets.top, 20) }} className="px-6 pb-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-1 mr-4">
              <TouchableOpacity
                onPress={() => navigation.goBack()}
                className={`${isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'} w-14 h-14 rounded-[18px] items-center justify-center border mb-4`}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons name="arrow-left" size={24} color={isDark ? '#FFF' : NAVY} />
              </TouchableOpacity>
              <Text className="text-[11px] font-bold uppercase tracking-[2px]" style={{ color: '#9CA3AF' }}>
                Reports Console
              </Text>
              <Text className={`text-[26px] font-black ${colors.text} tracking-tight mt-1`} numberOfLines={1}>
                School Insights
              </Text>
              <View
                className="self-start flex-row items-center px-3 py-1.5 rounded-full mt-3"
                style={{ backgroundColor: '#EEF2FF' }}
              >
                <Image
                  source={ICON_ASSETS.education}
                  style={{ width: 12, height: 12 }}
                  resizeMode="contain"
                />
                <Text className="text-[10px] font-bold uppercase tracking-widest ml-1.5" style={{ color: NAVY }}>
                  Live Pulse
                </Text>
              </View>
            </View>
            <View
              className="w-16 h-16 rounded-[22px] items-center justify-center border border-[#E5E7EB]"
              style={{ backgroundColor: '#FFFFFF' }}
            >
              <Image
                source={ICON_ASSETS.education}
                style={{ width: 34, height: 34 }}
                resizeMode="contain"
              />
            </View>
          </View>

          {/* ── 2-Tab Switcher: Overview | Activity History ── */}
          <View className="flex-row items-center justify-between mt-5">
            <View
              className={`flex-row p-1 rounded-full border ${isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'}`}
              style={{ elevation: 2 }}
            >
              {([
                { key: 'overview' as const, label: 'Overview' },
                { key: 'activity' as const, label: 'Activity History' },
              ]).map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <TouchableOpacity
                    key={tab.key}
                    onPress={() => setActiveTab(tab.key)}
                    activeOpacity={0.85}
                    className="px-4 py-2 rounded-full"
                    style={active ? { backgroundColor: NAVY } : undefined}
                  >
                    <Text
                      className="text-[10px] font-black uppercase tracking-widest"
                      style={{ color: active ? '#FFFFFF' : '#94A3B8' }}
                    >
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>

        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color={NAVY} />
            <Text className="mt-4 font-black uppercase text-[10px] tracking-widest" style={{ color: '#9CA3AF' }}>
              Analyzing Campus...
            </Text>
          </View>
        ) : (
          <ScrollView
            className="flex-1"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 100 }}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={NAVY} />
            }
          >
            {activeTab === 'overview' ? (
              /* ── Overview Tab ── */
              <View className="px-6 mb-7 mt-2">
                <View className="flex-row items-center justify-between mb-3">
                  <Text className="text-[16px] font-black tracking-tight" style={{ color: isDark ? '#FFF' : NAVY }}>
                    Overview
                  </Text>
                  <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
                    Real-time
                  </Text>
                </View>

                <View className="flex-row flex-wrap justify-between">
                  {reportData.map((report) => {
                    const isAttendance = report.title?.toLowerCase().includes('attendance');
                    const img = getOverviewImage(report.title);

                    if (isAttendance) {
                      return (
                        <View
                          key={report.id}
                          style={{ elevation: 3 }}
                          className={`w-full rounded-[24px] overflow-hidden mb-4 border ${isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'}`}
                        >
                          <View className="p-5">
                            <View className="flex-row items-center justify-between mb-4">
                              <View className="w-11 h-11 rounded-[15px] items-center justify-center" style={{ backgroundColor: img.tint }}>
                                <Image source={img.src} style={{ width: 24, height: 24 }} resizeMode="contain" />
                              </View>
                              <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: '#EEF2FF' }}>
                                <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: NAVY }}>
                                  Target 95%
                                </Text>
                              </View>
                            </View>

                            <View className="flex-row items-end justify-between mb-4">
                              <View>
                                <Text className="text-[10px] font-black uppercase tracking-widest mb-1" style={{ color: '#9CA3AF' }}>
                                  {report.title}
                                </Text>
                                <View className="flex-row items-baseline">
                                  <Text style={{ color: isDark ? '#FFF' : NAVY }} className="text-[32px] font-black tracking-tight leading-9">{report.value}</Text>
                                  <Text className="font-black text-[12px] ml-2 mb-0.5" style={{ color: '#059669' }}>↑ 2.4%</Text>
                                </View>
                              </View>
                              <View className="items-end">
                                <Text className="text-[10px] font-bold uppercase tracking-widest" style={{ color: '#9CA3AF' }}>Daily Pulse</Text>
                              </View>
                            </View>

                            <View className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: '#F1F5F9' }}>
                              <View style={{ width: report.value || '85%', height: '100%', backgroundColor: NAVY, borderRadius: 99 }} />
                            </View>
                            <Text className="text-[9px] font-black uppercase tracking-widest mt-2 self-end" style={{ color: isDark ? '#93C5FD' : NAVY }}>
                              Updated just now
                            </Text>
                          </View>
                        </View>
                      );
                    }

                    return (
                      <View
                        key={report.id}
                        style={{ elevation: 3 }}
                        className={`w-[48.5%] rounded-[20px] overflow-hidden mb-3 border ${isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'}`}
                      >
                        <View className="p-4 h-[140px] justify-between">
                          <View className="w-11 h-11 rounded-[15px] items-center justify-center" style={{ backgroundColor: img.tint }}>
                            <Image source={img.src} style={{ width: 24, height: 24 }} resizeMode="contain" />
                          </View>
                          <View>
                            <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>{report.title}</Text>
                            <Text className="text-[24px] font-black tracking-tight mt-0.5" style={{ color: isDark ? '#FFF' : NAVY }}>{report.value}</Text>
                          </View>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            ) : (
              /* ── Activity History Tab ── */
              <View className="px-6 mt-2">
                {/* Filter Bar: All | Month | Duration */}
                <View className="flex-row items-center justify-between mb-4 gap-2">
                  <View className="flex-row items-center gap-2 flex-wrap">
                    <TouchableOpacity
                      onPress={() => {
                        setFilterMode('all');
                        setFromDate('');
                        setToDate('');
                      }}
                      activeOpacity={0.85}
                      className={`px-3.5 py-2 rounded-full border ${
                        filterMode === 'all'
                          ? 'border-[#1E3A8A]'
                          : isDark
                            ? 'bg-[#1E293B] border-gray-800'
                            : 'bg-white border-[#E5E7EB]'
                      }`}
                      style={filterMode === 'all' ? { backgroundColor: NAVY } : undefined}
                    >
                      <Text
                        className="text-[10px] font-black uppercase tracking-widest"
                        style={{ color: filterMode === 'all' ? '#FFFFFF' : '#94A3B8' }}
                      >
                        Recent
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => setShowMonthModal(true)}
                      activeOpacity={0.85}
                      className={`flex-row items-center px-3.5 py-2 rounded-full border ${
                        filterMode === 'month'
                          ? 'border-[#1E3A8A]'
                          : isDark
                            ? 'bg-[#1E293B] border-gray-800'
                            : 'bg-white border-[#E5E7EB]'
                      }`}
                      style={filterMode === 'month' ? { backgroundColor: isDark ? 'rgba(30,58,138,0.35)' : '#EEF2FF' } : undefined}
                    >
                      <Image source={ICON_ASSETS.calendar} style={{ width: 14, height: 14 }} resizeMode="contain" />
                      <Text
                        className="text-[10px] font-black uppercase tracking-widest ml-1.5"
                        style={{ color: filterMode === 'month' ? (isDark ? '#93C5FD' : NAVY) : '#64748B' }}
                      >
                        {filterMode === 'month' ? monthLabel : 'Month'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => setShowDurationModal(true)}
                      activeOpacity={0.85}
                      className={`flex-row items-center px-3.5 py-2 rounded-full border ${
                        filterMode === 'duration'
                          ? 'border-[#1E3A8A]'
                          : isDark
                            ? 'bg-[#1E293B] border-gray-800'
                            : 'bg-white border-[#E5E7EB]'
                      }`}
                      style={filterMode === 'duration' ? { backgroundColor: isDark ? 'rgba(30,58,138,0.35)' : '#EEF2FF' } : undefined}
                    >
                      <Image source={ICON_ASSETS.calendar} style={{ width: 14, height: 14 }} resizeMode="contain" />
                      <Text
                        className="text-[10px] font-black uppercase tracking-widest ml-1.5"
                        style={{ color: filterMode === 'duration' ? (isDark ? '#93C5FD' : NAVY) : '#64748B' }}
                      >
                        {filterMode === 'duration' ? durationLabel : 'Duration'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View className="flex-row items-center justify-between mb-3">
                  <Text className="text-[16px] font-black tracking-tight" style={{ color: isDark ? '#FFF' : NAVY }}>
                    Recent Activity
                  </Text>
                  <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
                    {recentActivity.length} {recentActivity.length === 1 ? 'Event' : 'Events'}
                  </Text>
                </View>

                <View
                  className={`${isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'} rounded-[24px] p-5 border`}
                  style={{ elevation: 3 }}
                >
                  {activityLoading ? (
                    <View className="items-center py-8">
                      <ActivityIndicator size="small" color={NAVY} />
                      <Text className="mt-3 font-black uppercase tracking-widest text-[10px]" style={{ color: '#9CA3AF' }}>
                        Loading Activity...
                      </Text>
                    </View>
                  ) : recentActivity.length > 0 ? (
                    recentActivity.map((activity, index) => {
                      const img = getActivityImage(activity.type);
                      return (
                        <View key={activity.id || index} className={`flex-row ${index !== recentActivity.length - 1 ? 'mb-6' : ''}`}>
                          <View className="items-center mr-4">
                            <View style={{ backgroundColor: img.tint }} className="w-11 h-11 rounded-[15px] items-center justify-center z-10">
                              <Image source={img.src} style={{ width: 22, height: 22 }} resizeMode="contain" />
                            </View>
                            {index !== recentActivity.length - 1 && (
                              <View className={`w-1 flex-1 mt-2 rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-100'}`} />
                            )}
                          </View>
                          <View className="flex-1 pt-0.5">
                            <Text style={{ color: colors.text }} className="text-[14px] font-black tracking-tight">{activity.title}</Text>
                            <Text style={{ color: colors.textSecondary }} className="text-[11px] font-bold mt-0.5 leading-4">{activity.description}</Text>
                            <View className="flex-row items-center gap-2 mt-2">
                              {activity.time ? (
                                <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: '#EEF2FF' }}>
                                  <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: NAVY }}>{activity.time}</Text>
                                </View>
                              ) : null}
                              {activity.date ? (
                                <Text className="text-[10px] font-bold" style={{ color: '#9CA3AF' }}>{activity.date}</Text>
                              ) : null}
                            </View>
                          </View>
                        </View>
                      );
                    })
                  ) : (
                    <View className="items-center py-8">
                      <Image source={ICON_ASSETS.info} style={{ width: 42, height: 42, opacity: 0.65 }} resizeMode="contain" />
                      <Text className="mt-3 font-black uppercase tracking-widest text-[10px]" style={{ color: '#9CA3AF' }}>
                        No Activity Found
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            )}
          </ScrollView>
        )}
      </View>

      {/* ── Month Picker Modal ── */}
      <Modal visible={showMonthModal} transparent animationType="fade" onRequestClose={() => setShowMonthModal(false)}>
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setShowMonthModal(false)}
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
                  <Image source={ICON_ASSETS.calendar} style={{ width: 20, height: 20 }} resizeMode="contain" />
                </View>
                <View>
                  <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>Activity Filter</Text>
                  <Text className="text-[16px] font-black tracking-tight" style={{ color: isDark ? '#FFF' : NAVY }}>Select Month</Text>
                </View>
              </View>
              <View className="flex-row items-center gap-2">
                <TouchableOpacity
                  onPress={() => setSelectedYear(y => y - 1)}
                  className={`px-2.5 py-1.5 rounded-[10px] ${isDark ? 'bg-white/10' : 'bg-gray-100'}`}
                >
                  <Text className={`font-black text-[12px] ${colors.text}`}>‹</Text>
                </TouchableOpacity>
                <Text className="font-black text-[14px]" style={{ color: isDark ? '#FFF' : NAVY }}>{selectedYear}</Text>
                <TouchableOpacity
                  onPress={() => setSelectedYear(y => y + 1)}
                  className={`px-2.5 py-1.5 rounded-[10px] ${isDark ? 'bg-white/10' : 'bg-gray-100'}`}
                >
                  <Text className={`font-black text-[12px] ${colors.text}`}>›</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View className="flex-row flex-wrap justify-between gap-y-2 mb-4">
              {MONTHS.map((m, idx) => {
                const active = filterMode === 'month' && selectedMonthIdx === idx;
                return (
                  <TouchableOpacity
                    key={m}
                    onPress={() => {
                      setSelectedMonthIdx(idx);
                      setFilterMode('month');
                      setShowMonthModal(false);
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
              onPress={() => setShowMonthModal(false)}
              className={`py-3 rounded-[16px] items-center ${isDark ? 'bg-white/10' : 'bg-gray-100'}`}
            >
              <Text className={`text-[11px] font-black uppercase tracking-widest ${colors.textTertiary}`}>Close</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* ── Duration Date Picker Modal ── */}
      <Modal visible={showDurationModal} transparent animationType="fade" onRequestClose={() => setShowDurationModal(false)}>
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setShowDurationModal(false)}
          className="flex-1 bg-black/50 items-center justify-center px-6"
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={() => {}}
            className={`${isDark ? 'bg-[#1E293B]' : 'bg-white'} w-full rounded-[28px] p-5`}
            style={{ elevation: 20 }}
          >
            <View className="flex-row items-center mb-4">
              <View className="w-10 h-10 rounded-[13px] items-center justify-center mr-3" style={{ backgroundColor: '#EEF2FF' }}>
                <Image source={ICON_ASSETS.calendar} style={{ width: 20, height: 20 }} resizeMode="contain" />
              </View>
              <View>
                <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>Activity Filter</Text>
                <Text className="text-[16px] font-black tracking-tight" style={{ color: isDark ? '#FFF' : NAVY }}>Duration Range</Text>
              </View>
            </View>

            <View className="flex-row gap-3 mb-5">
              <TouchableOpacity
                onPress={() => setActiveDateField('from')}
                className={`flex-1 p-3.5 rounded-[16px] ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}
              >
                <Text className="text-[9px] font-black uppercase tracking-widest mb-1" style={{ color: '#9CA3AF' }}>From</Text>
                <Text className={`text-[13px] font-black ${fromDate ? colors.text : colors.textTertiary}`}>
                  {fromDate || 'Select Date'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setActiveDateField('to')}
                className={`flex-1 p-3.5 rounded-[16px] ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}
              >
                <Text className="text-[9px] font-black uppercase tracking-widest mb-1" style={{ color: '#9CA3AF' }}>To</Text>
                <Text className={`text-[13px] font-black ${toDate ? colors.text : colors.textTertiary}`}>
                  {toDate || 'Select Date'}
                </Text>
              </TouchableOpacity>
            </View>

            {activeDateField && (
              <DateTimePicker
                value={
                  activeDateField === 'from' && fromDate
                    ? new Date(fromDate)
                    : activeDateField === 'to' && toDate
                      ? new Date(toDate)
                      : new Date()
                }
                mode="date"
                display="default"
                onChange={(_, d) => {
                  const field = activeDateField;
                  if (Platform.OS !== 'ios') setActiveDateField(null);
                  if (d) {
                    const y = d.getFullYear();
                    const m = String(d.getMonth() + 1).padStart(2, '0');
                    const day = String(d.getDate()).padStart(2, '0');
                    const formatted = `${y}-${m}-${day}`;
                    if (field === 'from') setFromDate(formatted);
                    if (field === 'to') setToDate(formatted);
                  }
                }}
              />
            )}

            <View className="flex-row gap-3">
              {(fromDate || toDate) && (
                <TouchableOpacity
                  onPress={() => {
                    setFromDate('');
                    setToDate('');
                    setFilterMode('all');
                    setShowDurationModal(false);
                  }}
                  className="flex-1 py-3.5 rounded-[16px] bg-red-500/10 items-center"
                >
                  <Text className="text-[11px] font-black uppercase tracking-widest" style={{ color: '#EF4444' }}>Clear</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={() => {
                  if (fromDate || toDate) setFilterMode('duration');
                  setActiveDateField(null);
                  setShowDurationModal(false);
                }}
                className="flex-1 py-3.5 rounded-[16px] items-center"
                style={{ backgroundColor: NAVY }}
              >
                <Text className="text-white text-[11px] font-black uppercase tracking-widest">Apply</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

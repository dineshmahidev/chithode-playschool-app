import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  Modal,
  Linking,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { Text, TextInput } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import AuroraBackground from '../../components/ui/AuroraBackground';
import { SortPillsBar, PaginationBar, SortOption, paginateItems } from '../../components/ui/ListControls';
import api from '../../services/api';

const NAVY = '#1E3A8A';
const STATUS_OPTIONS = ['New', 'In Progress', 'Enrolled', 'Closed'] as const;

interface Submission {
  id: string | number;
  type?: 'admission' | 'enquiry';
  name: string;
  studentName?: string;
  phone: string;
  email?: string;
  program?: string;
  subject?: string;
  message?: string;
  date?: string;
  status: string;
  remarks?: string;
  updated_by?: string;
  updated_at?: string;
}

export default function AdmissionsEnquiriesScreen({ navigation }: { navigation: any }) {
  const { user } = useAuth();
  const { colors, theme } = useTheme();
  const isDark = theme === 'dark';
  const insets = useSafeAreaInsets();
  const isAdmin = user?.role === 'admin';

  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [typeTab, setTypeTab] = useState<'all' | 'admission' | 'enquiry'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'name_asc' | 'name_desc'>('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const [showAll, setShowAll] = useState(false);
  const PAGE_SIZE = 10;

  const sortOptions: SortOption<'newest' | 'oldest' | 'name_asc' | 'name_desc'>[] = useMemo(() => [
    { key: 'newest', label: 'Newest' },
    { key: 'oldest', label: 'Oldest' },
    { key: 'name_asc', label: 'A–Z' },
    { key: 'name_desc', label: 'Z–A' },
  ], []);

  useEffect(() => {
    setCurrentPage(1);
  }, [typeTab, searchQuery, sortBy]);

  const [selected, setSelected] = useState<Submission | null>(null);
  const [editStatus, setEditStatus] = useState('New');
  const [editRemarks, setEditRemarks] = useState('');

  const fetchSubmissions = useCallback(async () => {
    try {
      const response = await api.get('/web/enquiries');
      setSubmissions(Array.isArray(response.data?.submissions) ? response.data.submissions : []);
    } catch (error) {
      console.error('Failed to fetch website enquiries:', error);
      Alert.alert('Error', 'Could not load admissions & enquiries.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchSubmissions();
  }, [fetchSubmissions]);

  const filtered = useMemo(() => {
    const list = submissions.filter((item) => {
      const itemType =
        item.type === 'admission' ||
        (item.subject || '').toLowerCase().includes('admission') ||
        Boolean(item.studentName) ||
        Boolean(item.program)
          ? 'admission'
          : 'enquiry';

      if (typeTab !== 'all' && itemType !== typeTab) return false;
      if (!searchQuery.trim()) return true;

      const q = searchQuery.toLowerCase();
      return (
        (item.name || '').toLowerCase().includes(q) ||
        (item.studentName || '').toLowerCase().includes(q) ||
        (item.phone || '').toLowerCase().includes(q) ||
        (item.program || '').toLowerCase().includes(q) ||
        (item.subject || '').toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name_asc') {
        return (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' });
      }
      if (sortBy === 'name_desc') {
        return (b.name || '').localeCompare(a.name || '', undefined, { sensitivity: 'base' });
      }
      const da = a.date || a.updated_at || '';
      const db = b.date || b.updated_at || '';
      if (sortBy === 'oldest') return da.localeCompare(db);
      return db.localeCompare(da);
    });
  }, [submissions, typeTab, searchQuery, sortBy]);

  const { pagedItems: pagedSubmissions, totalPages, safePage } = useMemo(
    () => paginateItems(filtered, currentPage, PAGE_SIZE, showAll),
    [filtered, currentPage, showAll]
  );

  const counts = useMemo(() => {
    const newCount = submissions.filter(s => (s.status || 'New') === 'New').length;
    const progressCount = submissions.filter(s => s.status === 'In Progress').length;
    const enrolledCount = submissions.filter(s => s.status === 'Enrolled').length;
    return { total: submissions.length, newCount, progressCount, enrolledCount };
  }, [submissions]);

  const openDetail = (item: Submission) => {
    setSelected(item);
    setEditStatus(item.status || 'New');
    setEditRemarks(item.remarks || '');
  };

  const handleSaveUpdate = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await api.put(`/web/enquiries/${selected.id}`, {
        status: editStatus,
        remarks: editRemarks,
      });
      const updated = res.data?.submission || { ...selected, status: editStatus, remarks: editRemarks };
      setSubmissions(prev => prev.map(s => (String(s.id) === String(selected.id) ? updated : s)));
      setSelected(null);
      Alert.alert('Saved', 'Status and remarks updated!');
    } catch (error) {
      console.error('Update enquiry failed:', error);
      Alert.alert('Error', 'Failed to save remarks. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (item: Submission) => {
    Alert.alert('Delete Submission?', `Remove ${item.studentName || item.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/web/enquiries/${item.id}`);
            setSubmissions(prev => prev.filter(s => String(s.id) !== String(item.id)));
            setSelected(null);
          } catch {
            Alert.alert('Error', 'Could not delete submission.');
          }
        },
      },
    ]);
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'Enrolled':
        return { bg: '#DCFCE7', text: '#15803D' };
      case 'In Progress':
        return { bg: '#FEF3C7', text: '#B45309' };
      case 'Closed':
        return { bg: '#F1F5F9', text: '#64748B' };
      default:
        return { bg: '#EEF2FF', text: NAVY };
    }
  };

  const cardSurface = isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]';

  return (
    <View className="flex-1" style={{ backgroundColor: isDark ? '#1E293B' : '#FAFAF8' }}>
      <AuroraBackground />

      <View className="flex-1">
        {/* Header */}
        <View style={{ paddingTop: Math.max(insets.top, 20) }} className="px-6 pb-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-1 mr-4">
              <TouchableOpacity
                onPress={() => navigation.goBack()}
                activeOpacity={0.8}
                className={`w-12 h-12 rounded-[16px] items-center justify-center border mb-3 ${cardSurface}`}
              >
                <MaterialCommunityIcons name="arrow-left" size={22} color={isDark ? '#FFF' : NAVY} />
              </TouchableOpacity>
              <Text className="text-[10px] font-bold uppercase tracking-[2px]" style={{ color: '#9CA3AF' }}>
                Website Leads
              </Text>
              <Text className="text-[24px] font-black tracking-tight mt-0.5" style={{ color: isDark ? '#FFF' : NAVY }} numberOfLines={1}>
                Admissions & Enquiries
              </Text>
              <View className="self-start flex-row items-center px-2.5 py-1 rounded-full mt-2" style={{ backgroundColor: '#FEF3C7' }}>
                <Image source={require('../../assets/icons/discussion (1).webp')} style={{ width: 11, height: 11 }} resizeMode="contain" />
                <Text className="text-[9px] font-bold uppercase tracking-widest ml-1.5" style={{ color: '#92400E' }}>
                  {counts.newCount} New · {counts.total} Total
                </Text>
              </View>
            </View>

            <View className={`w-14 h-14 rounded-[20px] items-center justify-center border ${cardSurface}`}>
              <Image source={require('../../assets/icons/student.webp')} style={{ width: 30, height: 30 }} resizeMode="contain" />
            </View>
          </View>

          {/* Filter Pills */}
          <View className="flex-row items-center justify-between mt-4 gap-2">
            <View className={`flex-row p-1 rounded-full border ${cardSurface}`} style={{ elevation: 2 }}>
              {([
                { key: 'all' as const, label: 'All' },
                { key: 'admission' as const, label: 'Admissions' },
                { key: 'enquiry' as const, label: 'Enquiries' },
              ]).map((t) => {
                const active = typeTab === t.key;
                return (
                  <TouchableOpacity
                    key={t.key}
                    onPress={() => setTypeTab(t.key)}
                    activeOpacity={0.85}
                    className="px-3.5 py-1.5 rounded-full"
                    style={active ? { backgroundColor: NAVY } : undefined}
                  >
                    <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: active ? '#FFF' : '#94A3B8' }}>
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Search */}
          <View className={`${cardSurface} px-4 py-2.5 rounded-[16px] border mt-3 flex-row items-center`} style={{ elevation: 1 }}>
            <MaterialCommunityIcons name="magnify" size={18} color="#9CA3AF" />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search name, phone, program..."
              placeholderTextColor="#9CA3AF"
              className={`ml-2.5 flex-1 font-bold text-[12px] p-0 ${colors.text}`}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <MaterialCommunityIcons name="close-circle" size={16} color="#9CA3AF" />
              </TouchableOpacity>
            )}
          </View>
          <View className="mt-2.5">
            <SortPillsBar options={sortOptions} selected={sortBy} onSelect={setSortBy} />
          </View>
        </View>

        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color={NAVY} />
            <Text className="mt-3 text-[10px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
              Loading Submissions...
            </Text>
          </View>
        ) : (
          <FlatList
            data={pagedSubmissions}
            keyExtractor={(item, idx) => `${item.id}-${idx}`}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 100 }}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchSubmissions(); }} tintColor={NAVY} />}
            renderItem={({ item }) => {
              const isAdmission =
                item.type === 'admission' ||
                (item.subject || '').toLowerCase().includes('admission') ||
                Boolean(item.studentName) ||
                Boolean(item.program);
              const statusStyle = getStatusStyle(item.status || 'New');

              return (
                <TouchableOpacity
                  activeOpacity={0.88}
                  onPress={() => openDetail(item)}
                  className={`rounded-[22px] border p-4 mb-3 ${cardSurface}`}
                  style={{ elevation: 2 }}
                >
                  <View className="flex-row items-center justify-between mb-2">
                    <View className="flex-row items-center gap-2">
                      <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: isAdmission ? '#FEF3C7' : '#EEF2FF' }}>
                        <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: isAdmission ? '#92400E' : NAVY }}>
                          {isAdmission ? 'Admission' : 'Enquiry'}
                        </Text>
                      </View>
                      <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: statusStyle.bg }}>
                        <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: statusStyle.text }}>
                          {item.status || 'New'}
                        </Text>
                      </View>
                    </View>
                    <Text className="text-[10px] font-bold" style={{ color: '#9CA3AF' }}>{item.date || ''}</Text>
                  </View>

                  <Text className={`text-[15px] font-black tracking-tight ${colors.text}`} numberOfLines={1}>
                    {item.studentName ? `${item.studentName} (Parent: ${item.name})` : item.name}
                  </Text>

                  <View className="flex-row items-center mt-1.5 gap-3">
                    <Text className="text-[11px] font-bold" style={{ color: '#64748B' }}>
                      {item.phone}
                    </Text>
                    {item.program ? (
                      <Text className="text-[11px] font-black" style={{ color: NAVY }}>
                        · {item.program}
                      </Text>
                    ) : null}
                  </View>

                  {item.remarks ? (
                    <View className="mt-2.5 px-3 py-2 rounded-[12px]" style={{ backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#F8FAFC' }}>
                      <Text className="text-[11px] font-bold" style={{ color: isDark ? '#CBD5E1' : '#475569' }} numberOfLines={2}>
                        Remark: {item.remarks}
                      </Text>
                    </View>
                  ) : (
                    <Text className="text-[10px] font-bold mt-2" style={{ color: '#9CA3AF' }}>
                      Tap to add remark & update status
                    </Text>
                  )}
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={
              <View className="items-center justify-center py-16">
                <Image source={require('../../assets/icons/info.webp')} style={{ width: 48, height: 48, opacity: 0.6 }} resizeMode="contain" />
                <Text className="font-black uppercase tracking-widest mt-4 text-[11px]" style={{ color: '#9CA3AF' }}>
                  No Website Submissions Found
                </Text>
              </View>
            }
            ListFooterComponent={
              <PaginationBar
                currentPage={safePage}
                totalPages={totalPages}
                totalItems={filtered.length}
                pageSize={PAGE_SIZE}
                showAll={showAll}
                onPageChange={setCurrentPage}
                onToggleShowAll={() => setShowAll((prev) => !prev)}
              />
            }
          />
        )}
      </View>

      {/* Review & Remarks Modal */}
      <Modal visible={Boolean(selected)} transparent animationType="fade" onRequestClose={() => setSelected(null)}>
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setSelected(null)}
          className="flex-1 bg-black/50 items-center justify-center px-5"
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={() => {}}
            className={`${isDark ? 'bg-[#1E293B]' : 'bg-white'} w-full rounded-[28px] p-5`}
            style={{ maxHeight: '86%', elevation: 20 }}
          >
            <ScrollView showsVerticalScrollIndicator={false}>
              <View className="flex-row items-center justify-between mb-4">
                <View className="flex-1 mr-3">
                  <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
                    {selected?.program ? `Admission · ${selected.program}` : 'Website Enquiry'}
                  </Text>
                  <Text className="text-[18px] font-black tracking-tight mt-0.5" style={{ color: isDark ? '#FFF' : NAVY }}>
                    {selected?.studentName || selected?.name}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setSelected(null)}
                  className={`w-9 h-9 rounded-[12px] items-center justify-center ${isDark ? 'bg-white/10' : 'bg-gray-100'}`}
                >
                  <MaterialCommunityIcons name="close" size={18} color={isDark ? '#FFF' : '#475569'} />
                </TouchableOpacity>
              </View>

              {/* Contact Info */}
              <View className={`rounded-[18px] p-4 mb-4 ${isDark ? 'bg-white/5' : 'bg-[#F8FAFC]'}`}>
                {selected?.studentName ? (
                  <Text className={`text-[12px] font-bold mb-1 ${colors.text}`}>Parent: {selected.name}</Text>
                ) : null}
                <View className="flex-row items-center justify-between mb-1">
                  <Text className={`text-[12px] font-bold ${colors.text}`}>Phone: {selected?.phone}</Text>
                  {selected?.phone ? (
                    <TouchableOpacity
                      onPress={() => Linking.openURL(`tel:${selected.phone}`)}
                      className="px-3 py-1 rounded-full"
                      style={{ backgroundColor: '#DCFCE7' }}
                    >
                      <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: '#15803D' }}>
                        Call
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
                {selected?.email ? (
                  <Text className="text-[11px] font-bold mb-1" style={{ color: '#64748B' }}>Email: {selected.email}</Text>
                ) : null}
                {selected?.message ? (
                  <Text className="text-[12px] font-bold mt-2 leading-5" style={{ color: isDark ? '#CBD5E1' : '#334155' }}>
                    "{selected.message}"
                  </Text>
                ) : null}
              </View>

              {/* Status */}
              <Text className="text-[10px] font-black uppercase tracking-widest mb-2 ml-1" style={{ color: '#9CA3AF' }}>
                Status
              </Text>
              <View className="flex-row flex-wrap gap-2 mb-4">
                {STATUS_OPTIONS.map((st) => {
                  const active = editStatus === st;
                  return (
                    <TouchableOpacity
                      key={st}
                      onPress={() => setEditStatus(st)}
                      className={`px-3.5 py-2 rounded-full ${isDark && !active ? 'bg-white/10' : !active ? 'bg-gray-100' : ''}`}
                      style={active ? { backgroundColor: NAVY } : undefined}
                    >
                      <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: active ? '#FFF' : '#64748B' }}>
                        {st}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Remarks */}
              <Text className="text-[10px] font-black uppercase tracking-widest mb-2 ml-1" style={{ color: '#9CA3AF' }}>
                Staff / Admin Remarks
              </Text>
              <TextInput
                value={editRemarks}
                onChangeText={setEditRemarks}
                placeholder="Write follow-up notes or remarks..."
                placeholderTextColor="#9CA3AF"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                className={`p-3.5 rounded-[16px] min-h-[100px] font-bold text-[13px] mb-5 ${colors.text} ${
                  isDark ? 'bg-white/5' : 'bg-[#F8FAFC]'
                }`}
              />

              <View className="flex-row gap-3">
                {isAdmin && selected && (
                  <TouchableOpacity
                    onPress={() => handleDelete(selected)}
                    className="px-4 py-3.5 rounded-[16px] bg-red-500/10 items-center justify-center"
                  >
                    <MaterialCommunityIcons name="trash-can-outline" size={18} color="#EF4444" />
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  onPress={handleSaveUpdate}
                  disabled={saving}
                  className="flex-1 py-3.5 rounded-[16px] items-center justify-center"
                  style={{ backgroundColor: NAVY }}
                >
                  {saving ? (
                    <ActivityIndicator color="#FFF" />
                  ) : (
                    <Text className="text-white text-[11px] font-black uppercase tracking-widest">
                      Save Remarks & Status
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

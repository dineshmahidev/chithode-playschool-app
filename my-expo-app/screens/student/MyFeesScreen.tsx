import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { Text } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { buildFeeReceiptHtml, getChkLogoBase64, A4_PRINT_OPTIONS } from '../../utils/feeReceiptHtml';
import AuroraBackground from '../../components/ui/AuroraBackground';
import ReceiptPreviewModal from '../../components/ReceiptPreviewModal';
import { SortPillsBar, PaginationBar, SortOption, paginateItems } from '../../components/ui/ListControls';

const NAVY = '#1E3A8A';
const WALLET_ICON = require('../../assets/icons/wallet.webp');

export default function MyFeesScreen({ navigation }: any) {
  const { user, transactions, fees, feeStructures, fetchData } = useAuth();
  const { colors, theme: appTheme } = useTheme();
  const insets = useSafeAreaInsets();
  const isDark = appTheme === 'dark';

  const [activeTab, setActiveTab] = useState<'dashboard' | 'history'>('dashboard');
  const [refreshing, setRefreshing] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [receiptVisible, setReceiptVisible] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<any>(null);

  const [historySort, setHistorySort] = useState<'newest' | 'oldest' | 'amount'>('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const [showAll, setShowAll] = useState(false);
  const PAGE_SIZE = 10;

  const historySortOptions: SortOption<'newest' | 'oldest' | 'amount'>[] = useMemo(
    () => [
      { key: 'newest', label: 'Newest' },
      { key: 'oldest', label: 'Oldest' },
      { key: 'amount', label: 'Amount' },
    ],
    []
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchData();
    } catch (e) {
      console.error('MyFees refresh error:', e);
    } finally {
      setRefreshing(false);
    }
  }, [fetchData]);

  const studentTransactions = useMemo(() => {
    if (!user) return [];
    const dbId = user.id?.toString();

    const list = transactions.filter(
      (t) =>
        (t.student_id?.toString() === dbId || t.name.includes(user.name)) &&
        t.category === 'Fees' &&
        t.type === 'income'
    );

    return [...list].sort((a, b) => {
      if (historySort === 'amount') return (b.amount || 0) - (a.amount || 0);
      if (historySort === 'oldest') return (a.date || '').localeCompare(b.date || '');
      return (b.date || '').localeCompare(a.date || '');
    });
  }, [transactions, user, historySort]);

  const { pagedItems: pagedTransactions, totalPages, safePage } = useMemo(
    () => paginateItems(studentTransactions, currentPage, PAGE_SIZE, showAll),
    [studentTransactions, currentPage, showAll]
  );

  const studentFinancials = useMemo(() => {
    if (!user) return { paid: 0, pending: 0 };

    const dbId = user.id?.toString();
    const schoolId = user.studentId?.toString();

    const myFeesList = fees.filter(
      (f) => f.student_id?.toString() === dbId || f.student_id?.toString() === schoolId
    );

    const paidSum = studentTransactions.reduce((sum, t) => sum + (t.amount || 0), 0);
    const pendingSum = myFeesList
      .filter((f) => f.status === 'unpaid')
      .reduce((sum, f) => sum + (f.amount || 0), 0);

    return { paid: paidSum, pending: pendingSum };
  }, [user, fees, studentTransactions]);

  const pendingFees = useMemo(() => {
    if (!user) return [];
    const dbId = user.id?.toString();
    const schoolId = user.studentId?.toString();
    return fees
      .filter(
        (f) =>
          (f.student_id?.toString() === dbId || f.student_id?.toString() === schoolId) &&
          f.status === 'unpaid'
      )
      .sort((a, b) => (a.due_date || a.date || '').localeCompare(b.due_date || b.date || ''));
  }, [fees, user]);

  const isOverdueFee = (fee: any) => {
    if (!fee?.due_date) return false;
    const due = new Date(fee.due_date);
    if (isNaN(due.getTime())) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    due.setHours(0, 0, 0, 0);
    return due < today;
  };

  const buildReceiptPayment = (item: any) => ({
    ...item,
    student_name: item.student_name || user?.name || 'Student',
    student_id: item.student_id || user?.studentId || user?.id,
    payer_name: item.payer_name || user?.parentName || user?.fatherName || 'Parent',
    phone: item.phone || user?.phone || user?.fatherPhone || user?.motherPhone || '',
    grade: item.grade || user?.category || 'Playschool / Pre-KG',
  });

  const openReceipt = (item: any) => {
    setSelectedReceipt(buildReceiptPayment(item));
    setReceiptVisible(true);
  };

  const handleReceiptAction = async (payment: any, mode: 'view' | 'download') => {
    try {
      setPdfLoading(true);
      const logoBase64 = await getChkLogoBase64();
      const html = buildFeeReceiptHtml(payment, { logoBase64 });
      if (mode === 'view') {
        await Print.printAsync({ html, ...A4_PRINT_OPTIONS });
      } else {
        const { uri } = await Print.printToFileAsync({ html, ...A4_PRINT_OPTIONS });
        await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
      }
    } catch {
      Alert.alert('Error', 'Failed to generate invoice.');
    } finally {
      setPdfLoading(false);
    }
  };

  const cardSurface = isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]';

  const renderDashboard = () => (
    <View className="px-6">
      {/* Summary Card */}
      <View
        className={`rounded-[24px] border p-5 mb-6 ${cardSurface}`}
        style={{
          shadowColor: '#0F172A',
          shadowOpacity: 0.06,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 6 },
          elevation: 4,
        }}
      >
        <View className="flex-row items-center justify-between mb-5">
          <View className="flex-1 mr-3">
            <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
              Pending Balance
            </Text>
            <Text className="w-full text-[28px] font-black mt-1" style={{ color: isDark ? '#FFF' : NAVY }} numberOfLines={1}>
              ₹{studentFinancials.pending.toLocaleString()}
            </Text>
          </View>
          <View
            className="w-14 h-14 rounded-[18px] items-center justify-center"
            style={{ backgroundColor: '#FEF3C7' }}
          >
            <Image source={WALLET_ICON} style={{ width: 30, height: 30 }} resizeMode="contain" />
          </View>
        </View>

        <View className="flex-row gap-3 pt-4 border-t border-[#F1F5F9]">
          <View
            className="flex-1 rounded-[16px] p-3.5 items-center"
            style={{ backgroundColor: isDark ? 'rgba(16,185,129,0.14)' : '#DCFCE7' }}
          >
            <MaterialCommunityIcons name="check-decagram" size={20} color="#15803D" />
            <Text className="text-[17px] font-black mt-1" style={{ color: isDark ? '#34D399' : '#15803D' }}>
              ₹{studentFinancials.paid.toLocaleString()}
            </Text>
            <Text className="text-[9px] font-black uppercase tracking-widest mt-0.5" style={{ color: isDark ? '#34D399' : '#15803D' }}>
              Total Paid
            </Text>
          </View>

          <View
            className="flex-1 rounded-[16px] p-3.5 items-center"
            style={{ backgroundColor: isDark ? 'rgba(251,191,36,0.16)' : '#FEF3C7' }}
          >
            <MaterialCommunityIcons name="calendar-clock" size={20} color="#B45309" />
            <Text className="text-[17px] font-black mt-1" style={{ color: isDark ? '#FCD34D' : '#B45309' }}>
              Day {user?.fee_due_day || '5'}
            </Text>
            <Text className="text-[9px] font-black uppercase tracking-widest mt-0.5" style={{ color: isDark ? '#FCD34D' : '#B45309' }}>
              Due Date
            </Text>
          </View>
        </View>
      </View>

      {/* Pending & Overdue Fees */}
      {pendingFees.length > 0 && (
        <View className="mb-6">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-[15px] font-black flex-1 mr-2" style={{ color: isDark ? '#FFF' : NAVY }}>
              Pending &amp; Overdue
            </Text>
            <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: '#FEE2E2' }}>
              <Text className="text-[9px] font-black uppercase tracking-wider" style={{ color: '#B91C1C' }}>
                {pendingFees.length} {pendingFees.length === 1 ? 'Fee' : 'Fees'}
              </Text>
            </View>
          </View>

          {pendingFees.map((fee, idx) => {
            const overdue = isOverdueFee(fee);
            return (
              <TouchableOpacity
                key={fee.id || idx}
                activeOpacity={0.88}
                onPress={() => openReceipt({ ...fee, status: 'unpaid' })}
                className={`${cardSurface} p-4 mb-3 border rounded-[20px]`}
                style={{ elevation: 2 }}
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center flex-1 mr-3">
                    <View
                      className="w-12 h-12 rounded-[15px] items-center justify-center mr-3"
                      style={{ backgroundColor: overdue ? '#FEE2E2' : '#EEF2FF' }}
                    >
                      <MaterialCommunityIcons
                        name={overdue ? 'alert-circle-outline' : 'calendar-clock'}
                        size={22}
                        color={overdue ? '#B91C1C' : NAVY}
                      />
                    </View>
                    <View className="flex-1">
                      <Text className={`font-black ${colors.text} text-[14px]`} numberOfLines={1}>
                        {fee.type}
                      </Text>
                      <Text className="text-[10px] font-bold uppercase tracking-widest mt-0.5" style={{ color: '#9CA3AF' }}>
                        Due {fee.due_date || fee.date || '—'}
                      </Text>
                    </View>
                  </View>
                  <View className="items-end">
                    <Text className={`font-black text-[15px] ${colors.text}`}>
                      ₹{(fee.amount || 0).toLocaleString()}
                    </Text>
                    <View
                      className="mt-1.5 rounded-full py-1 px-2.5"
                      style={{ backgroundColor: overdue ? '#FEE2E2' : '#FEF3C7' }}
                    >
                      <Text
                        className="font-black uppercase tracking-widest text-[8px]"
                        style={{ color: overdue ? '#B91C1C' : '#B45309' }}
                      >
                        {overdue ? 'Overdue' : 'Due'}
                      </Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Fee Structure */}
      <View className="mb-6">
        <Text className="text-[15px] font-black mb-3" style={{ color: isDark ? '#FFF' : NAVY }}>
          Fee Structure
        </Text>
        {feeStructures.filter((fs) => fs.category === user?.category).length === 0 ? (
          <View className={`${cardSurface} p-5 rounded-[20px] border items-center`}>
            <Text className="text-[11px] font-bold uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
              No fee structure assigned
            </Text>
          </View>
        ) : (
          feeStructures
            .filter((fs) => fs.category === user?.category)
            .map((fs, idx) => (
              <View
                key={idx}
                className={`${cardSurface} p-4 rounded-[20px] mb-3 border flex-row items-center justify-between`}
                style={{ elevation: 2 }}
              >
                <View className="flex-row items-center flex-1 mr-3">
                  <View
                    className="w-11 h-11 rounded-[14px] items-center justify-center mr-3"
                    style={{ backgroundColor: '#EEF2FF' }}
                  >
                    <MaterialCommunityIcons name="layers-triple-outline" size={22} color={NAVY} />
                  </View>
                  <View className="flex-1">
                    <Text className={`font-black ${colors.text} text-[14px]`} numberOfLines={1}>
                      {fs.name}
                    </Text>
                    <Text className="text-[9px] font-black uppercase tracking-widest mt-0.5" style={{ color: '#64748B' }}>
                      {fs.frequency}
                    </Text>
                  </View>
                </View>
                <Text className="font-black text-[16px]" style={{ color: isDark ? '#FFF' : NAVY }}>
                  ₹{fs.amount.toLocaleString()}
                </Text>
              </View>
            ))
        )}
      </View>
    </View>
  );

  const renderHistory = () => (
    <View className="px-6">
      {studentTransactions.length > 0 && (
        <View className="mb-4">
          <SortPillsBar
            options={historySortOptions}
            selected={historySort}
            onSelect={(k) => {
              setHistorySort(k);
              setCurrentPage(1);
            }}
          />
        </View>
      )}

      {pagedTransactions.length === 0 ? (
        <View className={`${cardSurface} rounded-[22px] border p-10 items-center justify-center`}>
          <MaterialCommunityIcons name="history" size={44} color="#CBD5E1" />
          <Text className="font-black uppercase tracking-widest mt-3 text-[11px]" style={{ color: '#9CA3AF' }}>
            No Payment History Yet
          </Text>
        </View>
      ) : (
        <>
          {pagedTransactions.map((tx, idx) => (
            <TouchableOpacity
              key={tx.id || idx}
              activeOpacity={0.88}
              onPress={() => openReceipt({ ...tx, type: tx.name, status: 'paid', paid_at: tx.date })}
              className={`${cardSurface} p-4 mb-3 border rounded-[20px]`}
              style={{ elevation: 2 }}
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center flex-1 mr-3">
                  <View
                    className="w-12 h-12 rounded-[15px] items-center justify-center mr-3"
                    style={{ backgroundColor: '#DCFCE7' }}
                  >
                    <MaterialCommunityIcons name="check-decagram" size={22} color="#15803D" />
                  </View>
                  <View className="flex-1">
                    <Text className={`font-black ${colors.text} text-[14px]`} numberOfLines={1}>
                      {tx.name}
                    </Text>
                    <Text className="text-[10px] font-bold uppercase tracking-widest mt-0.5" style={{ color: '#9CA3AF' }}>
                      {tx.date}
                    </Text>
                  </View>
                </View>
                <View className="items-end">
                  <Text className="font-black text-[15px]" style={{ color: '#15803D' }}>
                    + ₹{tx.amount.toLocaleString()}
                  </Text>
                  <View className="mt-1.5 rounded-full py-1 px-2.5 flex-row items-center" style={{ backgroundColor: NAVY }}>
                    <MaterialCommunityIcons name="eye-outline" size={11} color="#FFFFFF" />
                    <Text className="text-white font-black uppercase tracking-widest ml-1 text-[8px]">
                      Receipt
                    </Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          ))}

          <PaginationBar
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={studentTransactions.length}
            pageSize={PAGE_SIZE}
            showAll={showAll}
            onPageChange={setCurrentPage}
            onToggleShowAll={() => setShowAll((prev) => !prev)}
          />
        </>
      )}
    </View>
  );

  return (
    <View className="flex-1" style={{ backgroundColor: colors.backgroundHex || '#FAFAF8' }}>
      <AuroraBackground />

      {/* Header */}
      <View style={{ paddingTop: Math.max(insets.top, 20), paddingHorizontal: 24, paddingBottom: 16 }}>
        <View className="flex-row items-center justify-between">
          <View className="flex-1 mr-4">
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              className={`w-14 h-14 rounded-[18px] items-center justify-center mb-4 border ${
                isDark ? 'bg-white/5 border-white/10' : 'bg-white border-[#E5E7EB]'
              }`}
            >
              <MaterialCommunityIcons name="arrow-left" size={24} color={isDark ? '#FFF' : NAVY} />
            </TouchableOpacity>
            <Text className="text-[11px] font-bold uppercase tracking-[2px]" style={{ color: '#9CA3AF' }}>
              Finance
            </Text>
            <Text className="text-[26px] font-black mt-1" style={{ color: isDark ? '#FFF' : NAVY }}>
              My Fees
            </Text>
          </View>
          <View
            className={`w-16 h-16 rounded-[22px] items-center justify-center border ${
              isDark ? 'bg-white/5 border-white/10' : 'bg-white border-[#E5E7EB]'
            }`}
          >
            <Image source={WALLET_ICON} style={{ width: 34, height: 34 }} resizeMode="contain" />
          </View>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={NAVY} colors={[NAVY]} />
        }
      >
        {/* Segmented Tab Bar */}
        <View className="px-6 mb-5">
          <View className={`${cardSurface} rounded-[18px] p-1.5 border flex-row`}>
            {[
              { id: 'dashboard', label: 'Overview', icon: 'wallet-outline' },
              { id: 'history', label: 'History', icon: 'history' },
            ].map((tab) => {
              const active = activeTab === tab.id;
              return (
                <TouchableOpacity
                  key={tab.id}
                  activeOpacity={0.85}
                  onPress={() => setActiveTab(tab.id as any)}
                  className="flex-1 py-2.5 rounded-[14px] flex-row items-center justify-center"
                  style={active ? { backgroundColor: NAVY } : undefined}
                >
                  <MaterialCommunityIcons
                    name={tab.icon as any}
                    size={16}
                    color={active ? '#FFFFFF' : '#64748B'}
                  />
                  <Text
                    className="ml-2 text-[11px] font-black uppercase tracking-widest"
                    style={{ color: active ? '#FFFFFF' : '#64748B' }}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {activeTab === 'dashboard' ? renderDashboard() : renderHistory()}
        <View className="h-32" />
      </ScrollView>

      {pdfLoading && (
        <View className="absolute inset-0 bg-black/50 items-center justify-center z-50">
          <View className="bg-white dark:bg-[#1E293B] p-8 rounded-[28px] items-center shadow-2xl">
            <ActivityIndicator color={NAVY} size="large" />
            <Text className="text-gray-900 dark:text-white font-black mt-4 uppercase tracking-widest text-[10px]">
              Generating Receipt...
            </Text>
          </View>
        </View>
      )}

      <ReceiptPreviewModal
        visible={receiptVisible}
        onClose={() => setReceiptVisible(false)}
        payment={selectedReceipt}
        student={user}
        theme={appTheme}
        onDownload={handleReceiptAction}
      />
    </View>
  );
}

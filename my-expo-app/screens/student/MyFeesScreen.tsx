import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, Image,
  ActivityIndicator, Alert, Modal, Platform
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { buildFeeReceiptHtml, getChkLogoBase64, A4_PRINT_OPTIONS } from '../../utils/feeReceiptHtml';
import Card from '../../components/ui/Card';
import ScreenHeader from '../../components/ui/ScreenHeader';
import StickerIcon from '../../components/ui/StickerIcon';
import AuroraBackground from '../../components/ui/AuroraBackground';
import ReceiptPreviewModal from '../../components/ReceiptPreviewModal';
import { palette, fontSize } from '../../components/ui/tokens';

export default function MyFeesScreen({ navigation }: any) {
  const { user, transactions, fees, feeStructures } = useAuth();
  const { colors, theme: appTheme } = useTheme();
  const insets = useSafeAreaInsets();
  const isDark = appTheme === 'dark';

  const [activeTab, setActiveTab] = useState<'dashboard' | 'history'>('dashboard');
  const [pdfLoading, setPdfLoading] = useState(false);
  const [receiptVisible, setReceiptVisible] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<any>(null);

  const studentTransactions = useMemo(() => {
    if (!user) return [];
    const dbId = user.id?.toString();
    const schoolId = user.studentId?.toString();

    return transactions
      .filter(t => 
        (t.student_id?.toString() === dbId || t.name.includes(user.name)) && 
        t.category === 'Fees' &&
        t.type === 'income'
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, user]);

  const studentFinancials = useMemo(() => {
    if (!user) return { paid: 0, pending: 0 };
    
    const dbId = user.id?.toString();
    const schoolId = user.studentId?.toString();
    
    // Aggregate all fee records from DB
    const myFeesList = fees.filter(f => 
      (f.student_id?.toString() === dbId || f.student_id?.toString() === schoolId)
    );
    
    // Source of Truth for "Paid": Sum of all fee transactions
    const paidSum = studentTransactions.reduce((sum, t) => sum + (t.amount || 0), 0);
      
    // Source of Truth for "Pending": Sum of all unpaid fee records
    const pendingSum = myFeesList
      .filter(f => f.status === 'unpaid')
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
      .sort((a, b) =>
        (a.due_date || a.date || '').localeCompare(b.due_date || b.date || '')
      );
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
    } catch (e) {
      Alert.alert('Error', 'Failed to generate invoice.');
    } finally {
      setPdfLoading(false);
    }
  };

  const renderDashboard = () => (
    <View className="px-6">
      {/* Overview Card */}
      <View
        style={{ elevation: 15 }}
        className={`mb-10 rounded-[48px] overflow-hidden border-2 shadow-2xl ${isDark ? 'bg-[#1a1a18] border-gray-800' : 'bg-white border-white'}`}
      >
        <LinearGradient
          colors={isDark ? ['#25251d', '#1c1c14'] : ['#FFFFFF', '#F9FAFB']}
          className="p-8"
        >
          <View className="flex-row items-center justify-between mb-8">
            <View>
              <Text className={`text-[10px] font-black uppercase tracking-[4px] ${colors.textTertiary} mb-2 opacity-70`}>GLOBAL BALANCE</Text>
              <Text className={`text-5xl font-black ${colors.text} tracking-tighter`}>₹{studentFinancials.pending.toLocaleString()}</Text>
            </View>
            <View className="w-16 h-16 rounded-[22px] bg-brand-pink items-center justify-center shadow-xl shadow-brand-pink/30">
              <MaterialCommunityIcons name="wallet-outline" size={32} color="white" />
            </View>
          </View>

          <View className="flex-row gap-4 pt-8 border-t border-gray-100 dark:border-white/5">
            <View className="flex-1 bg-green-500/5 dark:bg-green-500/10 p-5 rounded-[28px] border border-green-500/10 items-center">
              <MaterialCommunityIcons name="check-decagram" size={22} color="#10B981" />
              <Text className="text-green-500 font-black text-lg mt-1 tracking-tight">₹{studentFinancials.paid.toLocaleString()}</Text>
              <Text className="text-[8px] font-black text-green-600/60 uppercase tracking-widest mt-1">TOTAL PAID</Text>
            </View>
            <View className="flex-1 bg-brand-pink/5 dark:bg-brand-pink/10 p-5 rounded-[28px] border border-brand-pink/10 items-center">
              <MaterialCommunityIcons name="calendar-clock" size={22} color="#F472B6" />
              <Text className="text-brand-pink font-black text-lg mt-1 tracking-tight">Day {user?.fee_due_day || '5'}</Text>
              <Text className="text-[8px] font-black text-brand-pink/60 uppercase tracking-widest mt-1">DUE DATE</Text>
            </View>
          </View>
        </LinearGradient>
      </View>

      {/* Pending / Overdue Fees */}
      {pendingFees.length > 0 && (
        <View className="mb-6">
          <View className="flex-row items-center justify-between mb-4">
            <Text className={`text-[10px] font-black uppercase tracking-[4px] ${colors.textTertiary} opacity-60`}>
              Pending &amp; Overdue
            </Text>
            <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: '#FEF2F2' }}>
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
                activeOpacity={0.9}
                onPress={() => openReceipt({ ...fee, status: 'unpaid' })}
                className={`${isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'} p-4 mb-3 border rounded-[20px]`}
                style={{ elevation: 2 }}
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center flex-1 mr-3">
                    <View
                      className="w-12 h-12 rounded-[16px] items-center justify-center mr-3"
                      style={{ backgroundColor: overdue ? '#FEF2F2' : '#EEF2FF' }}
                    >
                      <MaterialCommunityIcons
                        name={overdue ? 'alert-circle-outline' : 'calendar-clock'}
                        size={24}
                        color={overdue ? '#EF4444' : '#1E3A8A'}
                      />
                    </View>
                    <View className="flex-1">
                      <Text className={`font-black ${colors.text} text-[13px] tracking-tight`} numberOfLines={1}>
                        {fee.type}
                      </Text>
                      <Text className={`text-[10px] font-black uppercase tracking-widest mt-0.5 ${colors.textTertiary} opacity-70`}>
                        Due {fee.due_date || fee.date || '—'}
                      </Text>
                    </View>
                  </View>
                  <View className="items-end">
                    <Text className={`font-black text-[15px] tracking-tight ${colors.text}`}>
                      ₹{(fee.amount || 0).toLocaleString()}
                    </Text>
                    <View
                      className="mt-1.5 rounded-[10px] py-1 px-2.5"
                      style={{ backgroundColor: overdue ? '#FEE2E2' : '#FEF3C7' }}
                    >
                      <Text
                        className="font-black uppercase tracking-widest"
                        style={{ fontSize: 8, color: overdue ? '#B91C1C' : '#B45309' }}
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

      {/* Structure Section */}
      <View className="mb-6">
        <Text className={`text-[10px] font-black uppercase tracking-[4px] ${colors.textTertiary} mb-6 opacity-60`}>Fee Architecture</Text>
        {feeStructures
          .filter(fs => fs.category === user?.category)
          .map((fs, idx) => (
            <View 
              key={idx}
              className={`${isDark ? 'bg-white/5 border-white/5' : 'bg-white border-gray-50 shadow-sm'} p-6 rounded-[32px] mb-4 border flex-row items-center justify-between`}
            >
              <View className="flex-row items-center">
                <View className="bg-indigo-500/10 w-12 h-12 rounded-[18px] items-center justify-center mr-4">
                  <MaterialCommunityIcons name="layers-triple-outline" size={24} color="#6366F1" />
                </View>
                <View>
                  <Text className={`font-black ${colors.text} text-sm tracking-tight`}>{fs.name}</Text>
                  <Text className={`text-[9px] font-black text-indigo-500 uppercase tracking-widest mt-0.5`}>{fs.frequency}</Text>
                </View>
              </View>
              <Text className={`font-black ${colors.text} text-lg tracking-tighter`}>₹{fs.amount.toLocaleString()}</Text>
            </View>
          ))}
      </View>
    </View>
  );

  const renderHistory = () => (
    <View className="px-6">
      {studentTransactions.length === 0 ? (
        <View className="items-center py-24 opacity-30">
          <MaterialCommunityIcons name="history" size={80} color={colors.textTertiary} />
          <Text className={`font-black uppercase tracking-[5px] ${colors.textTertiary} mt-4 text-xs text-center`}>No Transaction Logs</Text>
        </View>
      ) : (
        studentTransactions.map((tx, idx) => (
          <TouchableOpacity 
            key={idx}
            activeOpacity={0.95}
            onPress={() => openReceipt({ ...tx, type: tx.name, status: 'paid', paid_at: tx.date })}
            className={`${isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'} p-4 mb-3 border rounded-[20px] relative overflow-hidden`}
          >
            <View className="absolute top-0 right-0 opacity-10">
                <MaterialCommunityIcons name="finance" size={120} color="#10B981" />
            </View>
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center flex-1">
                <View className="bg-green-500 w-16 h-16 rounded-[24px] items-center justify-center mr-5 shadow-lg">
                  <MaterialCommunityIcons name="hand-coin-outline" size={32} color="white" />
                </View>
                <View className="flex-1">
                  <Text className={`font-black ${colors.text} text-xl tracking-tighter mb-0.5`} numberOfLines={1}>{tx.name}</Text>
                  <Text className={`text-[10px] font-black uppercase tracking-widest ${colors.textTertiary} opacity-60`}>{tx.date}</Text>
                </View>
              </View>
              <View className="items-end">
                <Text className="font-black text-[16px] tracking-tight" style={{ color: '#166534' }}>+ ₹{tx.amount.toLocaleString()}</Text>
                <View className="mt-1.5 rounded-[12px] py-1 px-2.5 flex-row items-center" style={{ backgroundColor: '#1E3A8A' }}>
                  <MaterialCommunityIcons name="eye-outline" size={12} color="white" />
                  <Text className="text-white font-black uppercase tracking-widest ml-1" style={{ fontSize: 8 }}>View Receipt</Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        ))
      )}
    </View>
  );

  return (
    <View className="flex-1" style={{ backgroundColor: colors.background }}>
      {/* ── Background Header Illustration ── */}
      <View className="absolute top-0 left-0 right-0 h-[450px] overflow-hidden">
        <LinearGradient
          colors={[appTheme === 'dark' ? '#4c1d95' : '#FEF2F2', colors.backgroundHex]}
          className="absolute inset-0"
        />
        <Image 
          source={require('../../assets/images/playschool_actions.png')} 
          style={{ width: '100%', height: '100%', opacity: appTheme === 'dark' ? 0.08 : 0.12, transform: [{ scale: 1.7 }, { translateY: -20 }] }}
          resizeMode="cover"
        />
        {/* Fading Edge Mask */}
        <LinearGradient
          colors={['transparent', colors.backgroundHex]}
          style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 150 }}
        />
      </View>

      <View className="flex-1">
        {/* Header */}
        <View style={{ paddingTop: Math.max(insets.top, 20) }} className="px-6 pb-6">
          <View className="flex-row items-center justify-between">
            <View>
              <TouchableOpacity 
                onPress={() => navigation.goBack()}
                className={`w-12 h-12 rounded-2xl items-center justify-center border mb-6 ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-brand-pink/10 shadow-sm'}`}
              >
                <MaterialCommunityIcons name="arrow-left" size={24} color={isDark ? '#FFF' : '#F472B6'} />
              </TouchableOpacity>
              <Text className={`text-4xl font-black tracking-tighter ${colors.text}`}>Finance</Text>
              <Text className="text-2xl font-bold text-brand-pink mt-[-4px]">Dashboard 💎</Text>
            </View>
            <View className="bg-brand-pink w-20 h-20 rounded-[28px] items-center justify-center border-4 border-white shadow-2xl rotate-3 overflow-hidden">
               <MaterialCommunityIcons name="bank" size={40} color="white" />
            </View>
          </View>
        </View>

        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          {/* Tab Selection */}
          <View className="flex-row gap-5 mb-10 px-6">
            <TouchableOpacity 
              activeOpacity={0.9}
              onPress={() => setActiveTab('dashboard')}
              className={`flex-1 py-5 rounded-[28px] items-center justify-center border-2 shadow-2xl relative overflow-hidden ${activeTab === 'dashboard' ? 'bg-brand-pink border-brand-pink' : (isDark ? 'bg-white/5 border-white/5' : 'bg-white border-brand-pink/5')}`}
            >
              <Text className={`font-black text-[10px] uppercase tracking-[4px] leading-tight ${activeTab === 'dashboard' ? 'text-white' : colors.textSecondary}`}>WALLETS</Text>
              {activeTab === 'dashboard' && (
                  <View className="absolute top-[-10] right-[-10] opacity-20 rotate-12">
                      <MaterialCommunityIcons name="wallet-membership" size={60} color="white" />
                  </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity 
              activeOpacity={0.9}
              onPress={() => setActiveTab('history')}
              className={`flex-1 py-5 rounded-[28px] items-center justify-center border-2 shadow-2xl relative overflow-hidden ${activeTab === 'history' ? 'bg-brand-pink border-brand-pink' : (isDark ? 'bg-white/5 border-white/5' : 'bg-white border-brand-pink/5')}`}
            >
              <Text className={`font-black text-[10px] uppercase tracking-[4px] leading-tight ${activeTab === 'history' ? 'text-white' : colors.textSecondary}`}>HISTORY</Text>
              {activeTab === 'history' && (
                  <View className="absolute top-[-10] right-[-10] opacity-20 rotate-12">
                      <MaterialCommunityIcons name="clock-check" size={60} color="white" />
                  </View>
              )}
            </TouchableOpacity>
          </View>

          {activeTab === 'dashboard' ? renderDashboard() : renderHistory()}
          <View className="h-32" />
        </ScrollView>
      </View>

      {pdfLoading && (
        <View className="absolute inset-0 bg-black/60 items-center justify-center z-50">
           <View className="bg-white dark:bg-[#1a1a18] p-10 rounded-[40px] items-center shadow-2xl">
              <ActivityIndicator color="#F472B6" size="large" />
              <Text className="text-gray-900 dark:text-white font-black mt-6 uppercase tracking-[4px] text-[10px]">Encrypting Invoice...</Text>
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

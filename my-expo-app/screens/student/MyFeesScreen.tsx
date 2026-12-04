import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { View, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Modal, Platform, Image } from 'react-native';
import { Text } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import Card from '../../components/ui/Card';
import ScreenHeader from '../../components/ui/ScreenHeader';
import StickerIcon from '../../components/ui/StickerIcon';
import AuroraBackground from '../../components/ui/AuroraBackground';
import { palette, fontSize } from '../../components/ui/tokens';

export default function MyFeesScreen({ navigation }: any) {
  const { user, transactions, fees, feeStructures } = useAuth();
  const { colors, theme: appTheme } = useTheme();
  const insets = useSafeAreaInsets();
  const isDark = appTheme === 'dark';

  const [activeTab, setActiveTab] = useState<'dashboard' | 'history'>('dashboard');
  const [pdfLoading, setPdfLoading] = useState(false);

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

  const generateInvoiceHtml = (tx: any) => `
    <html>
      <head>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&display=swap');
          body { font-family: 'Inter', sans-serif; padding: 40px; color: #1F2937; line-height: 1.5; }
          .header { text-align: center; margin-bottom: 50px; }
          .logo { background: #1E3A8A; color: white; width: 60px; height: 60px; border-radius: 15px; display: inline-flex; align-items: center; justify-content: center; font-weight: 900; font-size: 24px; margin-bottom: 10px; }
          .title { font-size: 28px; font-weight: 900; color: #111827; letter-spacing: -1px; }
          .subtitle { color: #1E3A8A; font-weight: 700; text-transform: uppercase; font-size: 12px; letter-spacing: 2px; }
          .receipt-box { border: 2px solid #F3F4F6; border-radius: 24px; padding: 30px; margin-top: 30px; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1); }
          .row { display: flex; justify-content: space-between; margin-bottom: 15px; border-bottom: 1px dashed #E5E7EB; padding-bottom: 10px; }
          .label { font-size: 10px; font-weight: 900; color: #9CA3AF; text-transform: uppercase; letter-spacing: 1px; }
          .value { font-size: 14px; font-weight: 700; color: #1F2937; }
          .amount-box { background: #FAFAF8; border: 1px solid #FEF3C7; padding: 20px; border-radius: 20px; text-align: center; margin-top: 40px; }
          .paid-stamp { border: 3px solid #10B981; color: #10B981; display: inline-block; padding: 5px 20px; border-radius: 10px; font-weight: 900; transform: rotate(-10deg); position: absolute; top: 100px; right: 80px; font-size: 24px; opacity: 0.5; }
          .footer { margin-top: 80px; text-align: center; font-size: 10px; color: #9CA3AF; border-top: 1px solid #F3F4F6; padding-top: 20px; }
        </style>
      </head>
      <body>
        <div class="paid-stamp">PAID</div>
        <div class="header">
          <div class="logo">H</div>
          <div class="title">CHITHODE HAPPYKIDS</div>
          <div class="subtitle">Official Fee Receipt</div>
        </div>
        <div class="receipt-box">
          <div class="row"><span class="label">Date</span><span class="value">${tx.date}</span></div>
          <div class="row"><span class="label">Student</span><span class="value">${user?.name}</span></div>
          <div class="row"><span class="label">Payment For</span><span class="value">${tx.name}</span></div>
        </div>
        <div class="amount-box">
            <div class="amount-value" style="font-size: 32px; font-weight: 900; color: #1E3A8A;">₹${tx.amount.toLocaleString()}</div>
        </div>
        <div class="footer">Issued on ${new Date().toLocaleDateString()}</div>
      </body>
    </html>
  `;

  const handleDownload = async (tx: any) => {
    try {
      setPdfLoading(true);
      const html = generateInvoiceHtml(tx);
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri);
    } catch (e) {
      Alert.alert('Error', 'Failed to generate invoice.');
    } finally {
      setPdfLoading(false);
    }
  };

  const renderDashboard = () => (
    <View className="px-6">
      {/* Overview Card — smaller height */}
      <View
        style={{ elevation: 3 }}
        className={`mb-5 rounded-[20px] overflow-hidden border ${isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'}`}
      >
        <LinearGradient
          colors={isDark ? ['#1E293B', '#1E293B'] : ['#FFFFFF', '#FFFFFF']}
          className="p-4"
        >
          <View className="flex-row items-center justify-between mb-3">
            <View>
              <Text className={`text-[9px] font-black uppercase tracking-widest ${colors.textTertiary} mb-1`}>GLOBAL BALANCE</Text>
              <Text className={`text-[24px] font-black ${colors.text} tracking-tight`}>₹{studentFinancials.pending.toLocaleString()}</Text>
            </View>
            <StickerIcon source={require('../../assets/icons/wallet.png')} box={44} size={26} tint="#EEF2FF" />
          </View>

          <View className="flex-row pt-3 border-t border-gray-100 dark:border-white/5" style={{ columnGap: 10 }}>
            <View className="flex-1 bg-[#DCFCE7] p-3 rounded-[16px] items-center">
              <MaterialCommunityIcons name="check-decagram" size={18} color="#10B981" />
              <Text className="font-black text-[12px] mt-1 tracking-tight" style={{ color: '#166534' }}>₹{studentFinancials.paid.toLocaleString()}</Text>
              <Text className="text-[8px] font-black uppercase tracking-widest mt-0.5" style={{ color: '#166534' }}>TOTAL PAID</Text>
            </View>
            <View className="flex-1 p-3 rounded-[16px] border items-center" style={{ backgroundColor: '#EEF2FF', borderColor: '#E0E7FF' }}>
              <MaterialCommunityIcons name="calendar-clock" size={18} color="#1E3A8A" />
              <Text className="font-black text-[12px] mt-1 tracking-tight" style={{ color: '#1E3A8A' }}>Day {user?.fee_due_day || '5'}</Text>
              <Text className="text-[8px] font-black uppercase tracking-widest mt-0.5" style={{ color: '#1E3A8A' }}>DUE DATE</Text>
            </View>
          </View>
        </LinearGradient>
      </View>

      {/* Structure Section */}
      <View className="mb-6">
        <Text className={`text-[10px] font-black uppercase tracking-[4px] ${colors.textTertiary} mb-6 opacity-60`}>Fee Architecture</Text>
        {feeStructures
          .filter(fs => fs.category === user?.category)
          .map((fs, idx) => (
            <View 
              key={idx}
              className={`${isDark ? 'bg-white/5 border-white/5' : 'bg-white border-gray-50 shadow-sm'} p-6 rounded-[20px] mb-4 border flex-row items-center justify-between`}
            >
              <View className="flex-row items-center">
                <View className="bg-indigo-500/10 w-12 h-12 rounded-[18px] items-center justify-center mr-4">
                  <MaterialCommunityIcons name="layers-triple-outline" size={24} color="#1E3A8A" />
                </View>
                <View>
                  <Text className={`font-black ${colors.text} text-[12px] tracking-tight`}>{fs.name}</Text>
                  <Text className={`text-[9px] font-black text-indigo-500 uppercase tracking-widest mt-0.5`}>{fs.frequency}</Text>
                </View>
              </View>
              <Text className={`font-black ${colors.text} text-[13px] tracking-tight`}>₹{fs.amount.toLocaleString()}</Text>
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
            onPress={() => handleDownload(tx)}
            className={`${isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'} p-4 mb-3 border rounded-[20px] relative overflow-hidden`}
          >
            <View className="absolute top-0 right-0 opacity-10">
                <MaterialCommunityIcons name="finance" size={120} color="#10B981" />
            </View>
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center flex-1">
                <View className="bg-green-500 w-16 h-16 rounded-[24px] items-center justify-center mr-3 shadow-lg">
                  <MaterialCommunityIcons name="hand-coin-outline" size={32} color="white" />
                </View>
                <View className="flex-1">
                  <Text className={`font-black ${colors.text} text-[14px] tracking-tight mb-0.5`} numberOfLines={1}>{tx.name}</Text>
                  <Text className={`text-[10px] font-black uppercase tracking-widest ${colors.textTertiary} opacity-60`}>{tx.date}</Text>
                </View>
              </View>
              <View className="items-end">
                <Text className="font-black text-[16px] tracking-tight" style={{ color: '#166534' }}>+ ₹{tx.amount.toLocaleString()}</Text>
                <View className="mt-1.5 rounded-[12px] py-1 px-2.5 flex-row items-center" style={{ backgroundColor: '#1E3A8A' }}>
                  <MaterialCommunityIcons name="file-pdf-box" size={12} color="white" />
                  <Text className="text-white font-black uppercase tracking-widest ml-1" style={{ fontSize: 8 }}>Download PDF</Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        ))
      )}
    </View>
  );

  return (
    <View className="flex-1" style={{ backgroundColor: appTheme === 'dark' ? '#1E293B' : '#FAFAF8' }}>
      <AuroraBackground />
      <View className="flex-1">
        {/* Header */}
        <ScreenHeader
          eyebrow="Finance"
          title="My Fees"
          subtitle="Dashboard"
          right={
            <View className="flex-row items-center">
              <TouchableOpacity onPress={() => navigation.goBack()} className={`w-14 h-14 rounded-[18px] items-center justify-center border mr-2 ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-[#E5E7EB]'}`}>
                <MaterialCommunityIcons name="arrow-left" size={24} color={isDark ? '#FFF' : palette.navy} />
              </TouchableOpacity>
              <StickerIcon source={require('../../assets/icons/wallet.png')} box={48} size={30} tint="#EEF2FF" />
            </View>
          }
        />

        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          {/* Tab Selection */}
          <View className="flex-row gap-5 mb-10 px-6">
            <TouchableOpacity 
              activeOpacity={0.9}
              onPress={() => setActiveTab('dashboard')}
              className={`flex-1 py-5 rounded-[20px] items-center justify-center border-2 shadow-2xl relative overflow-hidden ${activeTab === 'dashboard' ? 'bg-[#1E3A8A] border-[#1E3A8A]' : (isDark ? 'bg-white/5 border-white/5' : 'bg-white border-[#1E3A8A]/5')}`}
            >
              <Text className={`font-black text-[9px] uppercase tracking-widest leading-tight ${activeTab === 'dashboard' ? 'text-white' : colors.textSecondary}`}>WALLETS</Text>
              {activeTab === 'dashboard' && (
                  <View className="absolute top-[-10] right-[-10] opacity-20 rotate-12">
                      <MaterialCommunityIcons name="wallet-membership" size={60} color="white" />
                  </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity 
              activeOpacity={0.9}
              onPress={() => setActiveTab('history')}
              className={`flex-1 py-5 rounded-[20px] items-center justify-center border-2 shadow-2xl relative overflow-hidden ${activeTab === 'history' ? 'bg-[#1E3A8A] border-[#1E3A8A]' : (isDark ? 'bg-white/5 border-white/5' : 'bg-white border-[#1E3A8A]/5')}`}
            >
              <Text className={`font-black text-[9px] uppercase tracking-widest leading-tight ${activeTab === 'history' ? 'text-white' : colors.textSecondary}`}>HISTORY</Text>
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
           <View className="bg-white dark:bg-[#1E293B] p-10 rounded-[24px] items-center shadow-2xl">
              <ActivityIndicator color="#1E3A8A" size="large" />
              <Text className="text-gray-900 dark:text-white font-black mt-6 uppercase tracking-[4px] text-[10px]">Encrypting Invoice...</Text>
           </View>
        </View>
      )}
    </View>
  );
}

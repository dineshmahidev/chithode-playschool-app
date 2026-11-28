import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, Linking, Alert, RefreshControl, Modal, ActivityIndicator, Platform } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { captureRef } from 'react-native-view-shot';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { SafeAreaView } from 'react-native-safe-area-context';

// ID card is printed at the standard CR80 card size (85.6mm x 54mm).
const ID_CARD_WIDTH = 330;
const ID_CARD_HEIGHT = Math.round(ID_CARD_WIDTH / (85.6 / 54));

const idCardField = (label: string, value?: string) => (
  <View style={{ marginTop: 6 }}>
    <Text style={{ fontSize: 6.5, letterSpacing: 1.2, fontWeight: '900', color: '#9CA3AF' }}>{label}</Text>
    <Text numberOfLines={1} style={{ fontSize: 11, fontWeight: '800', color: '#111827', marginTop: 1 }}>
      {value && value.trim() ? value : '—'}
    </Text>
  </View>
);

interface NavigationProps {
  navigate: (screen: string, params?: any) => void;
  goBack: () => void;
}

interface StudentDetailScreenProps {
  navigation: NavigationProps;
  route: { params: { studentId: string } };
}

export default function StudentDetailScreen({ navigation, route }: StudentDetailScreenProps) {
  const { users, user, fees: allFees, fetchData } = useAuth();
  const { colors, theme } = useTheme();
  const { studentId } = route.params;
  const [refreshing, setRefreshing] = React.useState(false);
  const [showIdCard, setShowIdCard] = React.useState(false);
  const [isGeneratingCard, setIsGeneratingCard] = React.useState(false);
  const idCardRef = React.useRef<View>(null);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchData();
    } catch (error) {
      console.error('Refresh Error:', error);
    } finally {
      setRefreshing(false);
    }
  }, [fetchData]);

  const student = users.find(u => u.id === studentId);

  // ── Smart Financial Logic (Synced with Student Home) ──
  const { financialStatus, totalPending } = React.useMemo(() => {
    if (!student) return { financialStatus: null, totalPending: 0 };
    
    const dbId = student.id?.toString();
    const schoolId = student.studentId?.toString();
    const todayStr = new Date().toISOString().split('T')[0];
    
    // Academic Year Logic
    const d = new Date();
    const monthYearCode = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

    const studentFees = allFees.filter(f => 
      (f.student_id?.toString() === dbId || f.student_id?.toString() === schoolId)
    );

    const unpaidFees = studentFees.filter(f => f.status === 'unpaid');
    const currentMonthPaid = studentFees.find(f => 
       f.date?.includes(monthYearCode) && f.status === 'paid'
    );
    const currentMonthBilled = studentFees.find(f => f.date?.includes(monthYearCode));

    // Cumulative Overdue
    let hasAnyOverdue = unpaidFees.some(f => f.due_date && f.due_date < todayStr);
    
    // Virtual Overdue
    if (!hasAnyOverdue && !currentMonthPaid && !currentMonthBilled) {
       const dueDayNum = parseInt(student.fee_due_day || '5');
       if (new Date().getDate() > dueDayNum) {
          hasAnyOverdue = true;
       }
    }

    const isPending = unpaidFees.length > 0 || (!currentMonthPaid && (student.fees && parseInt(student.fees) > 0));
    
    // Calculate total
    const dbUnpaidAmount = unpaidFees.reduce((sum, f) => sum + (f.amount || 0), 0);
    let extra = 0;
    if (!currentMonthBilled && student.fees && parseInt(student.fees) > 0) {
       extra = parseInt(student.fees);
    }
    const total = dbUnpaidAmount + extra;

    return {
      financialStatus: {
        isOverdue: hasAnyOverdue,
        isPending,
        isPaid: !isPending && currentMonthPaid,
        title: hasAnyOverdue ? 'Overdue Balance' : (isPending ? 'Pending Dues' : 'Account Clear')
      },
      totalPending: total
    };
  }, [student, allFees]);

  if (!student) {
    return (
      <SafeAreaView className={`flex-1 ${colors.background} items-center justify-center`}>
        <View className="items-center px-10">
          <MaterialCommunityIcons name="account-search-outline" size={80} color={colors.textTertiary} />
          <Text className={`text-xl font-bold ${colors.text} mt-4 text-center`}>Student not found</Text>
          <TouchableOpacity 
            onPress={() => navigation.goBack()} 
            className="mt-8 bg-brand-pink px-8 py-4 rounded-3xl shadow-lg"
          >
            <Text className="text-white font-black">BACK TO LIST</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const renderInfoRow = (label: string, value: string | undefined, icon: string, color: string = colors.textTertiary, isPhone: boolean = false, photo?: string) => (
    <View className="mb-8 w-full">
      <View className="flex-row items-start">
        <View className={`${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-100'} w-12 h-12 rounded-2xl items-center justify-center mr-4 shadow-sm overflow-hidden`}>
          {photo ? (
            <Image source={{ uri: photo }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
          ) : (
            <MaterialCommunityIcons name={icon as any} size={24} color={color} />
          )}
        </View>
        <View className="flex-1">
          <Text className={`text-[10px] font-black uppercase tracking-[2px] ${colors.textTertiary} mb-1`}>{label}</Text>
          <View className="flex-row items-center justify-between">
            <Text className={`text-lg font-bold ${colors.text} flex-1 mr-2`} style={{ lineHeight: 24 }}>
              {value || 'Not provided'}
            </Text>
            {isPhone && value && (
              <TouchableOpacity 
                onPress={() => Linking.openURL(`tel:${value}`)}
                className="bg-green-500 w-10 h-10 rounded-full items-center justify-center shadow-md shadow-green-200"
              >
                <MaterialCommunityIcons name="phone" size={18} color="white" />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </View>
  );

  const emergencyContact = student.guardianPhone || student.fatherPhone || student.motherPhone || student.phone;

  const handleDownloadIdCard = async () => {
    if (isGeneratingCard) return;
    try {
      setIsGeneratingCard(true);

      // Capture the rendered card so the logo and photo are printed exactly as shown,
      // instead of depending on remote images loading inside a print WebView.
      const base64 = await captureRef(idCardRef, { format: 'png', quality: 1, result: 'base64' });

      const html = `
        <html>
          <head>
            <meta name="viewport" content="width=device-width, initial-scale=1.0" />
            <style>
              @page { size: 85.6mm 54mm; margin: 0; }
              html, body { margin: 0; padding: 0; }
              img { width: 85.6mm; height: 54mm; display: block; }
            </style>
          </head>
          <body><img src="data:image/png;base64,${base64}" /></body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html });

      const safeName = (student.name || 'Student').replace(/[^a-z0-9]/gi, '_').replace(/_+/g, '_');
      const finalUri = `${FileSystem.cacheDirectory}ID_Card_${safeName}.pdf`;

      try {
        await FileSystem.deleteAsync(finalUri, { idempotent: true });
        await FileSystem.moveAsync({ from: uri, to: finalUri });
      } catch (fileErr) {
        console.error('ID card file operation error:', fileErr);
        await Sharing.shareAsync(uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf' });
        return;
      }

      await Sharing.shareAsync(finalUri, {
        UTI: 'com.adobe.pdf',
        mimeType: 'application/pdf',
        dialogTitle: `Save ID Card: ${student.name}`,
      });
    } catch (err: any) {
      console.error('ID Card Error:', err);
      Alert.alert('ID Card Error', `Could not create the ID card: ${err?.message || 'Unknown error'}`);
    } finally {
      setIsGeneratingCard(false);
    }
  };

  return (
    <SafeAreaView className={`flex-1 ${colors.background}`}>
      <ScrollView 
        className="flex-1" 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#F472B6"
            colors={["#F472B6"]}
            progressBackgroundColor={theme === 'dark' ? '#1c1c14' : '#FFFFFF'}
          />
        }
      >
        {/* Profile Header */}
        <View className="px-6 pt-4 pb-12 w-full">
          {/* Navigation Bar */}
          <View className="flex-row items-center justify-between mb-8 w-full">
            <TouchableOpacity 
              onPress={() => navigation.goBack()} 
              className={`${colors.surface} w-12 h-12 rounded-2xl items-center justify-center border ${colors.border} shadow-sm`}
            >
              <MaterialCommunityIcons name="arrow-left" size={28} color={colors.text} />
            </TouchableOpacity>
            {user?.role !== 'teacher' && (
              <TouchableOpacity 
                onPress={() => navigation.navigate('profile', { studentId: student.id })}
                className={`bg-brand-yellow px-6 h-12 rounded-2xl items-center justify-center shadow-lg border-2 ${theme === 'dark' ? 'border-gray-800' : 'border-white'}`}
              >
                <View className="flex-row items-center">
                  <MaterialCommunityIcons name="pencil" size={18} color="#92400E" />
                  <Text className="text-amber-900 font-black ml-2 uppercase text-xs tracking-widest">Edit</Text>
                </View>
              </TouchableOpacity>
            )}
          </View>

          {/* Profile Card - Fixed Image Container and Tag Position */}
          <View className="items-center justify-center w-full">
            <View style={{ width: 200, height: 200, alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
              {/* Main Photo Circle */}
              <View 
                className={`bg-brand-pink border-4 ${theme === 'dark' ? 'border-gray-800' : 'border-white'} shadow-2xl overflow-hidden`} 
                style={{ width: 192, height: 192, borderRadius: 96, alignItems: 'center', justifyContent: 'center' }}
              >
                {student.avatar ? (
                  <Image source={{ uri: student.avatar }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                ) : (
                  <MaterialCommunityIcons name="account" size={100} color="white" />
                )}
              </View>
              
              {/* Verified Badge - Positioned perfectly at bottom right of the circle */}
              <View 
                className={`absolute bg-green-500 items-center justify-center border-4 ${theme === 'dark' ? 'border-gray-800' : 'border-white'} shadow-lg z-20`}
                style={{ 
                  width: 52, 
                  height: 52, 
                  borderRadius: 26, 
                  bottom: 8, 
                  right: 8 
                }}
              >
                <MaterialCommunityIcons name="check-decagram" size={26} color="white" />
              </View>
            </View>

            <Text className="text-4xl font-black mt-8 tracking-tighter text-center" style={{ color: theme === 'dark' ? '#FFFFFF' : '#111827' }}>{student.name}</Text>
            
            <View className="flex-row items-center mt-3 gap-2">
              <View className="bg-brand-pink/10 px-6 py-2 rounded-full border border-brand-pink/20 flex-row items-center">
                <MaterialCommunityIcons name="tag-outline" size={16} color="#F472B6" />
                <Text className="text-brand-pink font-black text-xs ml-2 uppercase tracking-[3px]">{student.studentId}</Text>
              </View>
              
              {/* Live Status Chip */}
              <View className={`${financialStatus?.isOverdue ? 'bg-red-500' : (financialStatus?.isPending ? 'bg-amber-500' : 'bg-green-500')} px-6 py-2 rounded-full shadow-md`}>
                <Text className="text-white font-black text-[10px] uppercase tracking-widest">
                  {financialStatus?.isOverdue ? 'CRITICAL: OVERDUE' : (financialStatus?.isPending ? 'FEE PENDING' : 'SECURE: PAID')}
                </Text>
              </View>
            </View>

            {/* Financial Summary Card (Cumulative) */}
            <View 
               className={`mt-10 w-full overflow-hidden rounded-[40px] border-2 ${financialStatus?.isOverdue ? 'border-red-500/20 bg-red-500/5' : (financialStatus?.isPending ? 'border-amber-500/20 bg-amber-500/5' : 'border-green-500/20 bg-green-500/5')}`}
            >
              <View className="p-6 flex-row items-center justify-between">
                 <View>
                    <Text className={`text-[9px] font-black uppercase tracking-widest ${financialStatus?.isOverdue ? 'text-red-600' : (financialStatus?.isPending ? 'text-amber-600' : 'text-green-600')}`}>
                      {financialStatus?.title}
                    </Text>
                    <Text className={`text-2xl font-black ${colors.text} tracking-tighter mt-1`}>
                      ₹{totalPending.toLocaleString()}
                    </Text>
                 </View>
                 <View className={`w-14 h-14 rounded-2xl items-center justify-center ${financialStatus?.isOverdue ? 'bg-red-500' : (financialStatus?.isPending ? 'bg-amber-500' : 'bg-green-500')}`}>
                    <MaterialCommunityIcons 
                      name={financialStatus?.isOverdue ? 'cash-remove' : (financialStatus?.isPending ? 'cash-clock' : 'cash-check')} 
                      size={28} 
                      color="white" 
                    />
                 </View>
              </View>
            </View>

            {/* ID Card download (FB-13) */}
            <TouchableOpacity
              onPress={() => setShowIdCard(true)}
              className={`mt-6 w-full flex-row items-center justify-center py-5 rounded-[28px] border-2 shadow-lg ${theme === 'dark' ? 'bg-brand-pink/10 border-brand-pink/30' : 'bg-white border-brand-pink/30'}`}
            >
              <MaterialCommunityIcons name="card-account-details-outline" size={22} color="#F472B6" />
              <Text className="text-brand-pink font-black uppercase tracking-[2px] text-xs ml-3">Download ID Card</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Info Content */}
        <View className="px-6 pb-24 w-full">
          {/* General Information Card */}
          <View className={`${colors.surface} rounded-[48px] p-8 shadow-xl border ${colors.border} mb-8 w-full`}>
            <View className="flex-row items-center mb-10">
              <View className="w-8 h-1 bg-brand-pink rounded-full mr-3" />
              <Text className="text-brand-pink font-black text-lg uppercase tracking-widest">General Info</Text>
            </View>
            
            {renderInfoRow('Category', student.category, 'school', '#F472B6')}
            {renderInfoRow('Blood Group', student.bloodGroup, 'water', '#EF4444')}
            {renderInfoRow('Admission Date', student.admissionDate, 'calendar-star', '#F472B6')}
            {renderInfoRow('Monthly Fees', student.fees, 'cash-multiple', '#10B981')}
            {renderInfoRow('Monthly Due Day', student.fee_due_day ? `Day ${student.fee_due_day} of every month` : undefined, 'calendar-clock', '#FBBF24')}
            {renderInfoRow('Full Address', student.address, 'map-marker', '#F59E0B')}
          </View>

          {/* Family Contact Card */}
          <View className={`${colors.surface} rounded-[48px] p-8 shadow-xl border ${colors.border} w-full`}>
            <View className="flex-row items-center mb-10">
              <View className="w-8 h-1 bg-blue-500 rounded-full mr-3" />
              <Text className="text-blue-500 font-black text-lg uppercase tracking-widest">Family & Contacts</Text>
            </View>
            
            <View className="mb-2">
              <Text className={`font-bold text-[10px] uppercase mb-8 ml-1 tracking-[4px] ${theme === 'dark' ? colors.textTertiary : 'text-gray-400'}`}>Paternal Records</Text>
              {renderInfoRow('Father Name', student.fatherName, 'account-tie', colors.textSecondary, false, student.fatherPhoto)}
              {renderInfoRow('Father Phone', student.fatherPhone, 'phone', '#22C55E', true)}
            </View>

            <View className={`pt-8 border-t ${theme === 'dark' ? 'border-gray-800' : 'border-gray-100'} mb-2`}>
              <Text className={`font-bold text-[10px] uppercase mb-8 ml-1 tracking-[4px] ${theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`}>Maternal Records</Text>
              {renderInfoRow('Mother Name', student.motherName, 'account-outline', colors.textSecondary, false, student.motherPhoto)}
              {renderInfoRow('Mother Phone', student.motherPhone, 'phone', '#22C55E', true)}
            </View>

            <View className={`pt-8 border-t ${theme === 'dark' ? 'border-gray-800' : 'border-gray-100'}`}>
              <Text className={`font-bold text-[10px] uppercase mb-8 ml-1 tracking-[4px] ${theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`}>Legal Guardian</Text>
              {renderInfoRow('Guardian Name', student.parentName, 'account-group', colors.textSecondary, false, student.guardianPhoto)}
              {renderInfoRow('Guardian Phone', student.guardianPhone, 'phone', '#22C55E', true)}
            </View>
          </View>
        </View>
        <View className="h-32" />
      </ScrollView>

      {/* ── ID Card preview & download (FB-13) ── */}
      <Modal visible={showIdCard} transparent animationType="fade" onRequestClose={() => setShowIdCard(false)}>
        <View className="flex-1 bg-black/85 items-center justify-center px-6">
          <View ref={idCardRef} collapsable={false} style={{ width: ID_CARD_WIDTH, height: ID_CARD_HEIGHT, borderRadius: 16, overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
            {/* Branding header */}
            <LinearGradient
              colors={['#F472B6', '#EC4899']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ height: 54, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10 }}
            >
              <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                <Image source={require('../../assets/images/chk_logo_4.png')} style={{ width: 30, height: 30 }} resizeMode="contain" />
              </View>
              <View style={{ flex: 1, marginLeft: 8 }}>
                <Text numberOfLines={1} style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 13 }}>Chithode Happy Kids</Text>
                <Text numberOfLines={1} style={{ color: '#FDF2F8', fontWeight: '800', fontSize: 6.5, letterSpacing: 1.1, marginTop: 1 }}>
                  PLAY SCHOOL • DAYCARE • CHITHODE
                </Text>
              </View>
              <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 9, letterSpacing: 1.5 }}>ID</Text>
            </LinearGradient>

            {/* Photo + details */}
            <View style={{ flex: 1, flexDirection: 'row', padding: 9 }}>
              <View style={{ width: 74, borderRadius: 10, overflow: 'hidden', backgroundColor: '#FCE7F3', alignItems: 'center', justifyContent: 'center' }}>
                {student.avatar ? (
                  <Image source={{ uri: student.avatar }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                ) : (
                  <MaterialCommunityIcons name="account" size={52} color="#F472B6" />
                )}
              </View>
              <View style={{ flex: 1, marginLeft: 10, justifyContent: 'center' }}>
                <Text numberOfLines={1} style={{ fontSize: 15, fontWeight: '900', color: '#111827', letterSpacing: -0.3 }}>
                  {student.name}
                </Text>
                <View style={{ flexDirection: 'row' }}>
                  <View style={{ flex: 1 }}>{idCardField('CLASS', student.category)}</View>
                  <View style={{ flex: 1 }}>{idCardField('ADMISSION NO', student.studentId)}</View>
                </View>
                {idCardField('EMERGENCY CONTACT', emergencyContact)}
              </View>
            </View>

            {/* Footer */}
            <View style={{ height: 26, backgroundColor: '#FDF2F8', borderTopWidth: 1, borderTopColor: '#FBCFE8', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10 }}>
              <Text numberOfLines={1} style={{ fontSize: 6.5, fontWeight: '900', letterSpacing: 1, color: '#BE185D' }}>
                CHITHODE, ERODE
              </Text>
              <Text style={{ fontSize: 6.5, fontWeight: '900', letterSpacing: 1, color: '#BE185D' }}>
                STUDENT IDENTITY CARD
              </Text>
            </View>
          </View>

          <View className="flex-row items-center mt-8 gap-3">
            <TouchableOpacity
              onPress={() => setShowIdCard(false)}
              className={`px-6 h-12 rounded-2xl items-center justify-center border ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
            >
              <Text className={`font-black uppercase text-xs tracking-widest ${colors.text}`}>Close</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleDownloadIdCard}
              disabled={isGeneratingCard}
              className="bg-brand-pink px-8 h-12 rounded-2xl items-center justify-center flex-row shadow-lg"
            >
              {isGeneratingCard ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <MaterialCommunityIcons name="download" size={18} color="white" />
                  <Text className="text-white font-black uppercase text-xs tracking-widest ml-2">Download</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <Text className="text-white/50 text-[10px] font-bold mt-4 text-center">
            {Platform.OS === 'android' ? 'Saved as a PDF via the share sheet' : 'Exported as a PDF'}
          </Text>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

import React from 'react';
import { View, ScrollView, TouchableOpacity, Image, Linking, Alert, RefreshControl, Modal, ActivityIndicator, Platform } from 'react-native';
import { Text } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { captureRef } from 'react-native-view-shot';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import AuroraBackground from '../../components/ui/AuroraBackground';

const NAVY = '#1E3A8A';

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
          <View className="items-center px-8">
          <View className="w-16 h-16 rounded-[22px] items-center justify-center mb-4" style={{ backgroundColor: '#EEF2FF' }}>
            <MaterialCommunityIcons name="account-search-outline" size={30} color={NAVY} />
          </View>
          <Text className={`text-[14px] font-black ${colors.text} text-center`}>Student not found</Text>
          <TouchableOpacity 
            onPress={() => navigation.goBack()} 
            className="mt-6 px-6 py-3.5 rounded-[18px]"
            style={{ backgroundColor: NAVY }}
          >
            <Text className="text-white font-black text-[11px] uppercase tracking-widest">Back to list</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const renderInfoRow = (label: string, value: string | undefined, icon: string, color: string = colors.textTertiary, isPhone: boolean = false, photo?: string) => (
    <View className="mb-4 w-full">
      <View className="flex-row items-start">
        <View className={`${theme === 'dark' ? 'bg-gray-800' : 'bg-[#EEF2FF]'} w-11 h-11 rounded-[15px] items-center justify-center mr-3 overflow-hidden`}>
          {photo ? (
            <Image source={{ uri: photo }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
          ) : (
            <MaterialCommunityIcons name={icon as any} size={20} color={color} />
          )}
        </View>
        <View className="flex-1">
          <Text className={`text-[9px] font-black uppercase tracking-widest ${colors.textTertiary} mb-1`}>{label}</Text>
          <View className="flex-row items-center justify-between">
            <Text className={`text-[14px] font-bold ${colors.text} flex-1 mr-2`} style={{ lineHeight: 20 }}>
              {value || 'Not provided'}
            </Text>
            {isPhone && value && (
              <TouchableOpacity 
                onPress={() => Linking.openURL(`tel:${value}`)}
                className="w-11 h-11 rounded-[15px] items-center justify-center"
                style={{ backgroundColor: '#DCFCE7' }}
              >
                <MaterialCommunityIcons name="phone" size={18} color="#16A34A" />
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
            <title>ID_Card_${(student.name || 'Student').replace(/[^a-z0-9]/gi, '_').replace(/_+/g, '_')}</title>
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
        dialogTitle: `ID Card - ${student.name || 'Student'}`,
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
      <AuroraBackground />
      <ScrollView 
        className="flex-1" 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#1E3A8A"
            colors={["#1E3A8A"]}
            progressBackgroundColor={theme === 'dark' ? '#1E293B' : '#FFFFFF'}
          />
        }
      >
        {/* Profile Header */}
        <View className="px-6 pt-4 pb-6 w-full">
          {/* Navigation Bar */}
          <View className="flex-row items-center justify-between mb-6 w-full">
            <TouchableOpacity 
              onPress={() => navigation.goBack()} 
              className={`${colors.surface} w-14 h-14 rounded-[18px] items-center justify-center border ${colors.border}`}
            >
              <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text} />
            </TouchableOpacity>
            {user?.role !== 'teacher' && (
              <TouchableOpacity 
                onPress={() => navigation.navigate('profile', { studentId: student.id })}
                className="flex-row items-center px-3 py-1.5 rounded-full"
                style={{ backgroundColor: NAVY }}
              >
                <MaterialCommunityIcons name="pencil" size={14} color="#FFFFFF" />
                <Text className="text-white font-black ml-1.5 uppercase text-[10px] tracking-widest">Edit</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Profile Card */}
          <View className="items-center justify-center w-full">
            <View style={{ width: 128, height: 128, alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
              {/* Main Photo */}
              <View 
                className={`border-4 ${theme === 'dark' ? 'border-gray-800' : 'border-white'} shadow-2xl overflow-hidden items-center justify-center`} 
                style={{ width: 120, height: 120, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EEF2FF' }}
              >
                {student.avatar ? (
                  <Image source={{ uri: student.avatar }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                ) : (
                  <Image source={require('../../assets/icons/student.webp')} style={{ width: 60, height: 60 }} resizeMode="contain" />
                )}
              </View>
              
              {/* Verified Badge */}
              <View 
                className={`absolute bg-green-500 items-center justify-center border-4 ${theme === 'dark' ? 'border-gray-800' : 'border-white'} shadow-lg z-20`}
                style={{ width: 36, height: 36, borderRadius: 18, bottom: 4, right: 4 }}
              >
                <MaterialCommunityIcons name="check-decagram" size={18} color="white" />
              </View>
            </View>

            <Text className="text-[22px] font-black mt-4 tracking-tight text-center" style={{ color: theme === 'dark' ? '#FFFFFF' : '#111827' }} numberOfLines={1}>{student.name}</Text>
            
            <View className="flex-row items-center justify-center mt-3 flex-wrap">
              <View className="px-3 py-1.5 rounded-full flex-row items-center mr-2 mb-2" style={{ backgroundColor: '#EEF2FF' }}>
                <MaterialCommunityIcons name="tag-outline" size={12} color={NAVY} />
                <Text className="font-black text-[10px] ml-1.5 uppercase tracking-widest" style={{ color: NAVY }}>{student.studentId}</Text>
              </View>
              
              {/* Live Status Chip */}
              <View className={`${financialStatus?.isOverdue ? 'bg-[#FEE2E2]' : (financialStatus?.isPending ? 'bg-[#FEF3C7]' : 'bg-[#DCFCE7]')} px-3 py-1.5 rounded-full mb-2`}>
                <Text className={`font-black text-[9px] uppercase tracking-widest ${financialStatus?.isOverdue ? 'text-[#991B1B]' : (financialStatus?.isPending ? 'text-[#92400E]' : 'text-[#166534]')}`}>
                  {financialStatus?.isOverdue ? 'Overdue' : (financialStatus?.isPending ? 'Fee Pending' : 'Paid')}
                </Text>
              </View>
            </View>

            {/* Financial Summary + ID Card — same row */}
            <View className="flex-row items-stretch w-full mt-4">
              {/* Financial Summary Card */}
              <View 
                 className={`flex-1 mr-2 overflow-hidden rounded-[20px] border ${financialStatus?.isOverdue ? 'border-[#FECACA] bg-[#FEF2F2]' : (financialStatus?.isPending ? 'border-[#FDE68A] bg-[#FFFBEB]' : 'border-[#BBF7D0] bg-[#F0FDF4]')}`}
              >
                <View className="p-3">
                   <View className="flex-row items-center justify-between mb-1">
                     <Text className={`text-[8px] font-black uppercase tracking-widest flex-1 mr-1 ${financialStatus?.isOverdue ? 'text-[#991B1B]' : (financialStatus?.isPending ? 'text-[#92400E]' : 'text-[#166534]')}`} numberOfLines={2}>
                       {financialStatus?.title}
                     </Text>
                     <View className={`w-9 h-9 rounded-[12px] items-center justify-center ${financialStatus?.isOverdue ? 'bg-[#FEE2E2]' : (financialStatus?.isPending ? 'bg-[#FEF3C7]' : 'bg-[#DCFCE7]')}`}>
                       <MaterialCommunityIcons 
                         name={financialStatus?.isOverdue ? 'cash-remove' : (financialStatus?.isPending ? 'cash-clock' : 'cash-check')} 
                         size={18} 
                         color={financialStatus?.isOverdue ? '#991B1B' : (financialStatus?.isPending ? '#92400E' : '#166534')} 
                       />
                     </View>
                   </View>
                   <Text className={`text-[20px] font-black ${colors.text} tracking-tight`}>
                     ₹{totalPending.toLocaleString()}
                   </Text>
                </View>
              </View>

              {/* ID Card download (FB-13) */}
              <TouchableOpacity
                onPress={() => setShowIdCard(true)}
                className={`flex-1 ml-2 rounded-[20px] border items-center justify-center p-3 ${theme === 'dark' ? 'bg-[#1E293B] border-gray-700' : 'bg-[#EEF2FF] border-[#E0E7FF]'}`}
              >
                <MaterialCommunityIcons name="card-account-details-outline" size={20} color={NAVY} />
                <Text className="font-black uppercase tracking-widest text-[9px] mt-1.5 text-center" style={{ color: NAVY }}>Download{'\n'}ID Card</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Info Content */}
        <View className="px-6 pb-24 w-full">
          {/* General Information Card */}
          <View className={`${colors.surface} rounded-[24px] p-5 border ${colors.border} mb-4 w-full`} style={{ elevation: 3 }}>
            <View className="flex-row items-center mb-4">
              <View className="w-10 h-1 rounded-full mr-3" style={{ backgroundColor: NAVY }} />
              <Text className="font-black text-[16px] tracking-tight uppercase" style={{ color: NAVY }}>General Info</Text>
            </View>
            
            {renderInfoRow('Category', student.category, 'school', NAVY)}
            {renderInfoRow('Blood Group', student.bloodGroup, 'water', '#EF4444')}
            {renderInfoRow('Admission Date', student.admissionDate, 'calendar-star', NAVY)}
            {renderInfoRow('Monthly Fees', student.fees, 'cash-multiple', '#10B981')}
            {renderInfoRow('Monthly Due Day', student.fee_due_day ? `Day ${student.fee_due_day} of every month` : undefined, 'calendar-clock', '#FBBF24')}
            {renderInfoRow('Full Address', student.address, 'map-marker', '#F59E0B')}
          </View>

          {/* Family Contact Card */}
          <View className={`${colors.surface} rounded-[24px] p-5 border ${colors.border} w-full`} style={{ elevation: 3 }}>
            <View className="flex-row items-center mb-4">
              <View className="w-10 h-1 rounded-full mr-3" style={{ backgroundColor: NAVY }} />
              <Text className="font-black text-[16px] tracking-tight uppercase" style={{ color: NAVY }}>Family & Contacts</Text>
            </View>
            
            <View className="mb-1">
              <Text className={`font-bold text-[9px] uppercase mb-3 ml-1 tracking-widest ${theme === 'dark' ? colors.textTertiary : 'text-[#9CA3AF]'}`}>Paternal Records</Text>
              {renderInfoRow('Father Name', student.fatherName, 'account-tie', colors.textSecondary, false, student.fatherPhoto)}
              {renderInfoRow('Father Phone', student.fatherPhone, 'phone', '#22C55E', true)}
            </View>

            <View className={`pt-3 border-t ${theme === 'dark' ? 'border-gray-800' : 'border-[#F1F5F9]'} mb-1`}>
              <Text className={`font-bold text-[9px] uppercase mb-3 ml-1 tracking-widest ${theme === 'dark' ? 'text-gray-500' : 'text-[#9CA3AF]'}`}>Maternal Records</Text>
              {renderInfoRow('Mother Name', student.motherName, 'account-outline', colors.textSecondary, false, student.motherPhoto)}
              {renderInfoRow('Mother Phone', student.motherPhone, 'phone', '#22C55E', true)}
            </View>

            <View className={`pt-3 border-t ${theme === 'dark' ? 'border-gray-800' : 'border-[#F1F5F9]'}`}>
              <Text className={`font-bold text-[9px] uppercase mb-3 ml-1 tracking-widest ${theme === 'dark' ? 'text-gray-500' : 'text-[#9CA3AF]'}`}>Legal Guardian</Text>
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
              colors={['#262626', '#111111']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ height: 54, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10 }}
            >
              <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                <Image source={require('../../assets/images/chk_logo_4.png')} style={{ width: 30, height: 30 }} resizeMode="contain" />
              </View>
              <View style={{ flex: 1, marginLeft: 8 }}>
                <Text numberOfLines={1} style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 13 }}>Chithode Happy Kids</Text>
                <Text numberOfLines={1} style={{ color: '#FAFAF8', fontWeight: '800', fontSize: 6.5, letterSpacing: 1.1, marginTop: 1 }}>
                  PLAY SCHOOL • DAYCARE • CHITHODE
                </Text>
              </View>
              <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 9, letterSpacing: 1.5 }}>ID</Text>
            </LinearGradient>

            {/* Photo + details */}
            <View style={{ flex: 1, flexDirection: 'row', padding: 9 }}>
              <View style={{ width: 74, borderRadius: 10, overflow: 'hidden', backgroundColor: '#FEF3C7', alignItems: 'center', justifyContent: 'center' }}>
                {student.avatar ? (
                  <Image source={{ uri: student.avatar }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                ) : (
                  <MaterialCommunityIcons name="account" size={52} color="#1E3A8A" />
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
            <View style={{ height: 26, backgroundColor: '#FAFAF8', borderTopWidth: 1, borderTopColor: '#FEF3C7', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10 }}>
              <Text numberOfLines={1} style={{ fontSize: 6.5, fontWeight: '900', letterSpacing: 1, color: '#A67C00' }}>
                CHITHODE, ERODE
              </Text>
              <Text style={{ fontSize: 6.5, fontWeight: '900', letterSpacing: 1, color: '#A67C00' }}>
                STUDENT IDENTITY CARD
              </Text>
            </View>
          </View>

          <View className="flex-row items-center mt-8 gap-3">
            <TouchableOpacity
              onPress={() => setShowIdCard(false)}
              className={`px-5 h-12 rounded-[18px] items-center justify-center border ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-[#E5E7EB]'}`}
            >
              <Text className={`font-black uppercase text-[11px] tracking-widest ${colors.text}`}>Close</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleDownloadIdCard}
              disabled={isGeneratingCard}
              className="px-6 h-12 rounded-[18px] items-center justify-center flex-row"
              style={{ backgroundColor: NAVY }}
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

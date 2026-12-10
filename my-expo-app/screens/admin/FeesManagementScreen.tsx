import React, { useState, useCallback, memo, useMemo, useEffect } from 'react';
import { 
  View, Text, ScrollView, Pressable, TextInput, Alert, Modal, 
  ActivityIndicator, FlatList, TouchableOpacity, Image, Platform,
  KeyboardAvoidingView, RefreshControl
} from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth, FeeRecord } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { WebView } from 'react-native-webview';
import api from '../../services/api';
import { buildFeeReceiptHtml, getChkLogoBase64, A4_PRINT_OPTIONS } from '../../utils/feeReceiptHtml';

const formatDate = (dateString: string | undefined) => {
  if (!dateString) return 'N/A';
  try {
    // Check if it's YYYY-MM-DD format
    if (dateString.includes('-') && dateString.length <= 10) {
        const [year, month, day] = dateString.split('-');
        if (year && month && day) {
            return `${day}/${month}/${year}`;
        }
    }
    
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    const d = date.getDate().toString().padStart(2, '0');
    const m = (date.getMonth() + 1).toString().padStart(2, '0');
    const y = date.getFullYear();
    return `${d}/${m}/${y}`;
  } catch (e) {
    return dateString;
  }
};

// ─── CONSTANTS ───
const FEES_TABS = [
  { id: 'manage', label: 'Monthly' },
  { id: 'admission', label: 'Admission' },
  { id: 'history', label: 'History' }
] as const;

const YEAR_DATA = [
  { name: '2020', code: '2020' },
  { name: '2021', code: '2021' },
  { name: '2022', code: '2022' },
  { name: '2023', code: '2023' },
  { name: '2024', code: '2024' },
  { name: '2025', code: '2025' },
  { name: '2026', code: '2026' },
  { name: '2027', code: '2027' },
  { name: '2028', code: '2028' },
  { name: '2029', code: '2029' },
  { name: '2030', code: '2030' },
];

const MONTH_DATA = [
  { name: 'January', code: '01' },
  { name: 'February', code: '02' },
  { name: 'March', code: '03' },
  { name: 'April', code: '04' },
  { name: 'May', code: '05' },
  { name: 'June', code: '06' },
  { name: 'July', code: '07' },
  { name: 'August', code: '08' },
  { name: 'September', code: '09' },
  { name: 'October', code: '10' },
  { name: 'November', code: '11' },
  { name: 'December', code: '12' },
];

// ─── MEMOIZED SUB-COMPONENTS ───

const FEE_ICONS = {
  wallet: require('../../assets/icons/wallet.webp'),
  student: require('../../assets/icons/student.webp'),
  calendar: require('../../assets/icons/calendar.webp'),
  examResults: require('../../assets/icons/exam-results.webp'),
  error: require('../../assets/icons/error.webp'),
  bell: require('../../assets/icons/bell (1).webp'),
  notebook: require('../../assets/icons/note-book.webp'),
};

const MonthDropdown = memo(({ activeMonth, activeYear, onSelectMonth, onSelectYear, colors, theme }: any) => {
  const [isMonthOpen, setIsMonthOpen] = useState(false);
  const [isYearOpen, setIsYearOpen] = useState(false);
  
  return (
    <View className="mb-3">
      <View className="flex-row gap-2.5">
        {/* Month Picker */}
        <Pressable 
          onPress={() => setIsMonthOpen(true)}
          className={`flex-1 flex-row items-center justify-between px-3.5 py-2.5 rounded-[12px] border ${colors.surface} ${colors.border}`}
          style={{ backgroundColor: theme === 'dark' ? '#1E293B' : '#FFFFFF', borderColor: theme === 'dark' ? '#374151' : '#E5E7EB' }}
        >
          <View className="flex-row items-center">
            <Image source={FEE_ICONS.calendar} style={{ width: 15, height: 15, marginRight: 7 }} resizeMode="contain" />
            <Text className={`font-black text-[12px] uppercase tracking-wider ${colors.text}`}>{activeMonth.name}</Text>
          </View>
          <MaterialCommunityIcons name="chevron-down" size={16} color="#1E3A8A" />
        </Pressable>

        {/* Year Picker */}
        <Pressable 
          onPress={() => setIsYearOpen(true)}
          className={`w-[106px] flex-row items-center justify-between px-3.5 py-2.5 rounded-[12px] border ${colors.surface} ${colors.border}`}
          style={{ backgroundColor: theme === 'dark' ? '#1E293B' : '#FFFFFF', borderColor: theme === 'dark' ? '#374151' : '#E5E7EB' }}
        >
          <Text className={`font-black text-[12px] tracking-wider ${colors.text}`}>{activeYear.code}</Text>
          <MaterialCommunityIcons name="chevron-down" size={16} color="#1E3A8A" />
        </Pressable>
      </View>

      {/* Month Selection Modal */}
      <Modal visible={isMonthOpen} transparent animationType="fade">
        <TouchableOpacity 
          activeOpacity={1} 
          onPress={() => setIsMonthOpen(false)} 
          className="flex-1 bg-black/55 items-center justify-center px-6"
        >
          <View className={`${theme === 'dark' ? 'bg-[#1a1a1a]' : 'bg-white'} w-full rounded-[24px] p-5 shadow-2xl`}>
            <View className="flex-row items-center justify-center mb-4">
              <Image source={FEE_ICONS.calendar} style={{ width: 18, height: 18, marginRight: 8 }} resizeMode="contain" />
              <Text className={`text-[16px] font-black ${colors.text}`}>Select Month</Text>
            </View>
            <View className="flex-row flex-wrap justify-between">
              {MONTH_DATA.map(m => (
                <Pressable 
                  key={m.code}
                  onPress={() => { onSelectMonth(m); setIsMonthOpen(false); }}
                  className={`w-[31%] py-3 rounded-[12px] mb-2.5 items-center ${activeMonth.code === m.code ? 'bg-brand-gold' : (theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50')}`}
                >
                  <Text className={`text-[11px] font-black uppercase ${activeMonth.code === m.code ? 'text-white' : colors.textTertiary}`}>{m.name.substring(0,3)}</Text>
                </Pressable>
              ))}
            </View>
            <TouchableOpacity 
              onPress={() => setIsMonthOpen(false)}
              className="mt-2 py-3 rounded-[14px] bg-gray-100 dark:bg-gray-800 items-center"
            >
              <Text className="font-black text-gray-400 uppercase tracking-widest text-[10px]">Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Year Selection Modal */}
      <Modal visible={isYearOpen} transparent animationType="fade">
        <TouchableOpacity 
          activeOpacity={1} 
          onPress={() => setIsYearOpen(false)} 
          className="flex-1 bg-black/55 items-center justify-center px-6"
        >
          <View className={`${theme === 'dark' ? 'bg-[#1a1a1a]' : 'bg-white'} w-[280px] rounded-[24px] p-5 shadow-2xl items-center`}>
            <View className="flex-row items-center justify-center mb-4">
              <Image source={FEE_ICONS.calendar} style={{ width: 18, height: 18, marginRight: 8 }} resizeMode="contain" />
              <Text className={`text-[16px] font-black ${colors.text}`}>Select Year</Text>
            </View>
            <ScrollView className="w-full max-h-[300px] mb-3" showsVerticalScrollIndicator={false}>
              {YEAR_DATA.map(y => (
                <TouchableOpacity 
                  key={y.code}
                  onPress={() => { onSelectYear(y); setIsYearOpen(false); }}
                  className={`w-full py-3 rounded-[12px] mb-2 items-center ${activeYear.code === y.code ? 'bg-brand-gold' : (theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50')}`}
                >
                  <Text className={`font-black text-[13px] ${activeYear.code === y.code ? 'text-white' : colors.text}`}>{y.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity 
              onPress={() => setIsYearOpen(false)}
              className="w-full py-3 rounded-[14px] bg-gray-100 dark:bg-gray-800 items-center"
            >
              <Text className="font-black text-gray-400 uppercase tracking-widest text-[10px]">Close</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
});

const FeeEditorModal = memo(({ visible, onClose, item, onSave, colors, theme, students, structures }: any) => {
  const [amount,      setAmount]    = useState('');
  const [selectedType,setSelectedType] = useState('');
  const [sName,       setSName]     = useState('');
  const [sid,         setSid]       = useState('');
  const [dueDate,     setDueDate]   = useState(new Date().toISOString().split('T')[0]);
  const [showPicker,  setShowPicker]  = useState(false);
  const [showStudentPicker, setShowStudentPicker] = useState(false);
  const [showTypePicker,    setShowTypePicker]    = useState(false);
  const [studentSearch, setStudentSearch] = useState('');

  useEffect(() => {
    if (item && visible) {
      setAmount(item.amount?.toString() || '0');
      setSelectedType(item.type || '');
      setSName(item.student_name || item.studentName || '');
      setSid(item.student_id || item.studentId || '');
      setDueDate(item.due_date || new Date().toISOString().split('T')[0]);
    }
  }, [item, visible]);

  const filteredStudents = useMemo(() => {
    if (!studentSearch) return students;
    const sq = studentSearch.toLowerCase();
    return students?.filter((s: any) => 
      s.name.toLowerCase().includes(sq) || (s.studentId && s.studentId.toLowerCase().includes(sq))
    );
  }, [students, studentSearch]);

  const handleSave = () => {
    if (!sid || !sName || !selectedType) {
      Alert.alert('Incomplete Record', 'Please complete student and category selection.');
      return;
    }
    onSave({ 
      ...item, 
      amount: parseFloat(amount), 
      type: selectedType,
      student_name: sName,
      student_id: sid,
      due_date: dueDate,
      status: item?.status || 'unpaid',
      date: item?.date || new Date().toISOString().split('T')[0]
    });
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <View 
        className={`flex-1 ${theme === 'dark' ? 'bg-[#1c1c14]' : 'bg-white'}`}
        style={{ backgroundColor: theme === 'dark' ? '#1c1c14' : '#FFFFFF' }}
      >
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1">
          <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
            {/* ── Background Gradient & 3D Illustration ── */}
            <View className="absolute top-0 left-0 right-0 h-[450px] overflow-hidden">
                <LinearGradient
                    colors={[theme === 'dark' ? '#1e1b4b' : '#FDF2F8', theme === 'dark' ? '#1c1c14' : '#FFFFFF']}
                    className="absolute inset-0"
                />
                <Image 
                    source={require('../../assets/images/playschool_3d.webp')} 
                    style={{ width: '100%', height: '100%', opacity: theme === 'dark' ? 0.15 : 0.25, transform: [{ scale: 1.3 }, { translateY: -30 }] }}
                    resizeMode="cover"
                />
                <View className="absolute -top-20 -left-20 w-80 h-80 bg-brand-pink/10 rounded-full blur-3xl" />
                <LinearGradient
                    colors={['transparent', theme === 'dark' ? '#1c1c14' : '#FFFFFF']}
                    className="absolute bottom-0 left-0 right-0 h-40"
                />
            </View>

            {/* Header */}
            <View style={{ paddingTop: Math.max(useSafeAreaInsets().top, 16) }} className="px-5 pb-4 flex-row items-center justify-between">
                <View className="flex-1 mr-3">
                    <TouchableOpacity onPress={onClose} 
                        className={`${theme === 'dark' ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'} w-10 h-10 rounded-[13px] items-center justify-center border mb-3`}
                    >
                        <MaterialCommunityIcons name="close" size={20} color={theme === 'dark' ? '#FFF' : '#1E3A8A'} />
                    </TouchableOpacity>
                    <Text className="text-[10px] font-bold uppercase tracking-[1.5px]" style={{ color: '#9CA3AF' }}>
                        Fee Editor
                    </Text>
                    <Text className={`text-[21px] font-black ${colors.text} tracking-tight mt-0.5`}>
                        {item?.id === 'NEW' ? 'New Fee Entry' : 'Update Record'}
                    </Text>
                    <View
                        className="self-start flex-row items-center px-2.5 py-1 rounded-full mt-2"
                        style={{ backgroundColor: '#EEF2FF' }}
                    >
                        <Image source={FEE_ICONS.wallet} style={{ width: 11, height: 11 }} resizeMode="contain" />
                        <Text className="text-[9px] font-bold uppercase tracking-widest ml-1.5" style={{ color: '#1E3A8A' }}>
                            {item?.id === 'NEW' ? 'Entry' : 'Record'}
                        </Text>
                    </View>
                </View>
                <View
                    className="w-12 h-12 rounded-[16px] items-center justify-center border border-[#E5E7EB]"
                    style={{ backgroundColor: '#FFFFFF' }}
                >
                    <Image source={FEE_ICONS.wallet} style={{ width: 24, height: 24 }} resizeMode="contain" />
                </View>
            </View>

            <View className="px-5">
              {/* Student Selection */}
              <View className="mb-4">
                <Text className="text-[9px] font-black mb-1.5 uppercase tracking-widest" style={{ color: '#9CA3AF' }}>Student Detail</Text>
                <TouchableOpacity 
                  onPress={() => item?.id === 'NEW' && setShowStudentPicker(!showStudentPicker)} 
                  className={`p-3.5 rounded-[14px] border flex-row justify-between items-center ${theme === 'dark' ? 'bg-black/20 border-gray-800' : 'bg-gray-50 border-[#E5E7EB]'} ${item?.id !== 'NEW' ? 'opacity-60' : ''}`}
                >
                  <View className="flex-row items-center">
                    <Image source={FEE_ICONS.student} style={{ width: 18, height: 18, marginRight: 9 }} resizeMode="contain" />
                    <Text className={`font-black text-[12px] ${sName ? colors.text : colors.textTertiary}`}>
                        {sName || 'Select Student'}
                    </Text>
                  </View>
                  {item?.id === 'NEW' && <MaterialCommunityIcons name="chevron-right" size={18} color="#1E3A8A" />}
                </TouchableOpacity>

                {showStudentPicker && (
                  <View className={`mt-3 rounded-[18px] border p-3 ${theme === 'dark' ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'} max-h-[260px] shadow-lg`}>
                    <TextInput 
                        className={`px-3.5 py-2.5 font-bold text-[12px] ${colors.text} bg-black/5 dark:bg-white/5 rounded-[12px] mb-2.5`} 
                        placeholder="Search student..." 
                        placeholderTextColor="#9CA3AF"
                        value={studentSearch} 
                        onChangeText={setStudentSearch} 
                    />
                    <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={false}>
                        {filteredStudents?.map((s: any) => (
                      <TouchableOpacity 
                        key={s.id} 
                        className="p-3 rounded-[12px] mb-1.5 border border-gray-100 dark:border-white/5 flex-row items-center" 
                        onPress={() => { setSName(s.name); setSid(s.studentId || s.student_id); setShowStudentPicker(false); }}
                      >
                        <Image source={FEE_ICONS.student} style={{ width: 18, height: 18, marginRight: 10 }} resizeMode="contain" />
                        <View>
                          <Text className={`font-black text-[12px] ${colors.text}`}>{s.name}</Text>
                          <Text className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">{s.studentId || s.student_id}</Text>
                        </View>
                      </TouchableOpacity>
                    ))}</ScrollView>
                  </View>
                )}
              </View>

              {/* Category and Date Row */}
              <View className="flex-row gap-5 mb-8">
                <View className="flex-1">
                    <Text className={`text-[10px] font-black mb-4 uppercase tracking-[3px] ${colors.textTertiary} opacity-60`}>Category</Text>
                    <TouchableOpacity 
                      onPress={() => item?.id === 'NEW' && setShowTypePicker(!showTypePicker)} 
                      className={`p-6 rounded-[32px] border-2 flex-row justify-between items-center ${theme === 'dark' ? 'bg-black/20 border-gray-800' : 'bg-gray-50 border-gray-100'} ${item?.id !== 'NEW' ? 'opacity-60' : ''}`}
                    >
                      <Text className={`font-black uppercase text-[10px] tracking-widest ${selectedType ? colors.text : colors.textTertiary}`}>
                        {selectedType || 'Type'}
                      </Text>
                    </TouchableOpacity>
                    {showTypePicker && item?.id === 'NEW' && (
                      <View className="absolute top-24 left-0 right-0 bg-white dark:bg-gray-800 border border-gray-100 dark:border-white/5 rounded-[32px] shadow-2xl z-50 p-3">
                        <ScrollView className="max-h-[200px]" showsVerticalScrollIndicator={false}>
                          {structures.map((s: any) => (
                            <TouchableOpacity 
                                key={s.id} 
                              onPress={() => { 
                                  const cleanType = s.name.toLowerCase().includes('admission') ? 'Admission' : s.name;
                                  setSelectedType(cleanType); 
                                  setAmount(s.amount.toString()); 
                                  setShowTypePicker(false); 
                              }} 
                                className="p-5 rounded-2xl mb-1 dark:bg-white/5"
                            >
                              <Text className="font-black text-[11px] uppercase tracking-widest text-gray-600 dark:text-gray-300">{s.name}</Text>
                              <Text className="text-[10px] font-bold text-brand-pink mt-1">₹{s.amount}</Text>
                            </TouchableOpacity>
                          ))}
                        </ScrollView>
                      </View>
                    )}
                </View>
                <View className="flex-1">
                   <Text className={`text-[10px] font-black mb-4 uppercase tracking-[3px] ${colors.textTertiary} opacity-60`}>Due Date</Text>
                    <TouchableOpacity onPress={() => setShowPicker(true)} className={`p-6 rounded-[32px] border-2 bg-gray-50 dark:bg-black/20 border-gray-100 dark:border-gray-800 flex-row justify-between items-center`}>
                       <Text className={`font-black text-[10px] tracking-widest ${colors.text}`}>{formatDate(dueDate)}</Text>
                       <MaterialCommunityIcons name="calendar-clock" size={22} color="#F472B6" />
                    </TouchableOpacity>
                   {showPicker && <DateTimePicker value={new Date(dueDate)} mode="date" display="default" onChange={(_: DateTimePickerEvent, d?: Date) => { setShowPicker(false); if(d) setDueDate(d.toISOString().split('T')[0]); }} />}
                </View>
              </View>

              {/* Amount Entry */}
              <View className="mb-12">
                <Text className={`text-[10px] font-black mb-4 uppercase tracking-[3px] ${colors.textTertiary} opacity-60`}>Fee Amount</Text>
                <View className={`flex-row items-center p-4 rounded-[40px] border-2 shadow-sm ${theme === 'dark' ? 'bg-black/20 border-gray-800' : 'bg-white border-brand-pink/10'}`}>
                   <View className="bg-brand-pink w-20 h-20 rounded-[30px] items-center justify-center shadow-lg shadow-brand-pink/30">
                     <Text className="text-4xl font-black text-white">₹</Text>
                   </View>
                   <TextInput 
                        className={`flex-1 ml-6 text-5xl font-black ${colors.text} tracking-tighter`} 
                        value={amount} 
                        onChangeText={setAmount} 
                        keyboardType="numeric" 
                        placeholder="0.00"
                        placeholderTextColor={theme === 'dark' ? '#333' : '#FBCFE8'}
                   />
                </View>
              </View>

              {/* Save Actions */}
              <View className="flex-row gap-5">
                 <TouchableOpacity 
                    onPress={handleSave} 
                    className="flex-1 bg-brand-pink p-8 rounded-[36px] items-center justify-center flex-row shadow-2xl shadow-brand-pink/40"
                    style={{ elevation: 15 }}
                 >
                    <MaterialCommunityIcons name="check-all" size={28} color="white" />
                    <Text className="text-white font-black uppercase tracking-[3px] text-lg ml-3">Authorize</Text>
                 </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
});

const StatusToggleModal = memo(({ visible, onClose, item, student, onConfirm, colors, theme }: any) => {
  const [amountText, setAmountText] = useState('');
  const [paymentMode, setPaymentMode] = useState<'UPI' | 'Cash'>('Cash');
  const [payerRole, setPayerRole] = useState<'Mother' | 'Father' | 'Guardian'>('Mother');
  const [showPayerDropdown, setShowPayerDropdown] = useState(false);
  const [payDate, setPayDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [showDatePicker, setShowDatePicker] = useState(false);

  useEffect(() => {
    if (visible && item) {
      setAmountText(String(item.amount ?? '0'));
      const rawMode = String(item.payment_mode || '').toLowerCase();
      setPaymentMode(rawMode.includes('upi') ? 'UPI' : 'Cash');
      const rawPayer = String(item.payer_name || '').toLowerCase();
      if (rawPayer.includes('father')) setPayerRole('Father');
      else if (rawPayer.includes('guardian')) setPayerRole('Guardian');
      else setPayerRole('Mother');
      setShowPayerDropdown(false);
      setPayDate(new Date().toISOString().split('T')[0]);
    }
  }, [visible, item]);

  if (!item) return null;
  const targetStatus = item.status === 'paid' ? 'unpaid' : 'paid';
  const isMarkingPaid = targetStatus === 'paid';
  const color = isMarkingPaid ? '#10B981' : '#EF4444';
  const isDark = theme === 'dark';

  const getPayerLabel = (role: 'Mother' | 'Father' | 'Guardian') => {
    if (role === 'Mother' && student?.motherName) return `Mother (${student.motherName})`;
    if (role === 'Father' && student?.fatherName) return `Father (${student.fatherName})`;
    if (role === 'Guardian' && student?.parentName) return `Guardian (${student.parentName})`;
    return role;
  };

  const handleConfirmPress = () => {
    if (!isMarkingPaid) {
      onConfirm(item, null);
      return;
    }
    const parsedAmt = parseFloat(amountText);
    if (isNaN(parsedAmt) || parsedAmt <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid positive amount.');
      return;
    }
    onConfirm(item, {
      amount: parsedAmt,
      paymentMode,
      payerName: getPayerLabel(payerRole),
      date: payDate,
    });
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 bg-black/60 items-center justify-center px-5"
      >
        <View className={`${isDark ? 'bg-[#1a1a1a]' : 'bg-white'} w-full rounded-[32px] p-6 shadow-2xl max-h-[90%]`}>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View className="items-center mb-4">
              <View
                style={{ backgroundColor: color + '15', borderColor: color + '30' }}
                className="w-16 h-16 rounded-[24px] items-center justify-center mb-3 border-2"
              >
                <MaterialCommunityIcons
                  name={isMarkingPaid ? 'check-decagram' : 'alert-circle-outline'}
                  size={36}
                  color={color}
                />
              </View>
              <Text className={`text-xl font-black ${colors.text} text-center tracking-tight`}>
                {isMarkingPaid ? 'Confirm Fee Payment' : 'Mark as Unpaid'}
              </Text>
              <Text className={`${colors.textTertiary} text-center font-bold text-xs mt-1`}>
                {item.student_name} · {item.type || 'Monthly Fee'}
              </Text>
            </View>

            {isMarkingPaid ? (
              <View className="mb-4">
                {/* Editable Amount */}
                <Text className="text-[10px] font-black uppercase tracking-widest mb-1.5" style={{ color: '#64748B' }}>
                  Amount (₹)
                </Text>
                <View className={`flex-row items-center px-4 py-3 rounded-[16px] border mb-3 ${isDark ? 'bg-white/5 border-gray-700' : 'bg-[#F8FAFC] border-[#E2E8F0]'}`}>
                  <Text className="text-base font-black mr-2" style={{ color: '#1E3A8A' }}>₹</Text>
                  <TextInput
                    value={amountText}
                    onChangeText={setAmountText}
                    keyboardType="numeric"
                    placeholder="Enter amount"
                    placeholderTextColor="#94A3B8"
                    className={`flex-1 font-black text-base p-0 ${colors.text}`}
                  />
                </View>

                {/* Changeable Payment Date */}
                <Text className="text-[10px] font-black uppercase tracking-widest mb-1.5" style={{ color: '#64748B' }}>
                  Payment Date
                </Text>
                <TouchableOpacity
                  onPress={() => setShowDatePicker(true)}
                  activeOpacity={0.8}
                  className={`flex-row items-center justify-between px-4 py-3 rounded-[16px] border mb-3 ${isDark ? 'bg-white/5 border-gray-700' : 'bg-[#F8FAFC] border-[#E2E8F0]'}`}
                >
                  <View className="flex-row items-center">
                    <MaterialCommunityIcons name="calendar-edit" size={18} color="#1E3A8A" />
                    <Text className={`ml-2.5 font-bold text-[13px] ${colors.text}`}>
                      {formatDate(payDate)}
                    </Text>
                  </View>
                  <Text className="text-[10px] font-black uppercase tracking-wider" style={{ color: '#1E3A8A' }}>
                    Change
                  </Text>
                </TouchableOpacity>
                {showDatePicker && (
                  <DateTimePicker
                    value={(() => { const d = new Date(payDate); return isNaN(d.getTime()) ? new Date() : d; })()}
                    mode="date"
                    display="default"
                    onChange={(event: DateTimePickerEvent, selected?: Date) => {
                      setShowDatePicker(false);
                      if (event.type === 'dismissed' || !selected) return;
                      const y = selected.getFullYear();
                      const m = String(selected.getMonth() + 1).padStart(2, '0');
                      const d = String(selected.getDate()).padStart(2, '0');
                      setPayDate(`${y}-${m}-${d}`);
                    }}
                  />
                )}

                {/* Payment Mode: UPI or Cash ONLY */}
                <Text className="text-[10px] font-black uppercase tracking-widest mb-1.5" style={{ color: '#64748B' }}>
                  Payment Mode
                </Text>
                <View className="flex-row gap-2.5 mb-3">
                  {(['UPI', 'Cash'] as const).map((mode) => {
                    const active = paymentMode === mode;
                    return (
                      <TouchableOpacity
                        key={mode}
                        onPress={() => setPaymentMode(mode)}
                        activeOpacity={0.85}
                        className="flex-1 py-3 rounded-[16px] border flex-row items-center justify-center"
                        style={
                          active
                            ? { backgroundColor: '#1E3A8A', borderColor: '#1E3A8A' }
                            : { backgroundColor: isDark ? '#1E293B' : '#FFFFFF', borderColor: '#E2E8F0' }
                        }
                      >
                        <MaterialCommunityIcons
                          name={mode === 'UPI' ? 'qrcode-scan' : 'cash'}
                          size={16}
                          color={active ? '#FFFFFF' : '#64748B'}
                        />
                        <Text
                          className="ml-2 text-xs font-black uppercase tracking-widest"
                          style={{ color: active ? '#FFFFFF' : '#475569' }}
                        >
                          {mode}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Payer Dropdown: Mother / Father / Guardian */}
                <Text className="text-[10px] font-black uppercase tracking-widest mb-1.5" style={{ color: '#64748B' }}>
                  Payer
                </Text>
                <TouchableOpacity
                  onPress={() => setShowPayerDropdown((v) => !v)}
                  activeOpacity={0.85}
                  className={`flex-row items-center justify-between px-4 py-3 rounded-[16px] border ${isDark ? 'bg-white/5 border-gray-700' : 'bg-[#F8FAFC] border-[#E2E8F0]'}`}
                >
                  <View className="flex-row items-center flex-1 mr-2">
                    <MaterialCommunityIcons name="account-check-outline" size={18} color="#1E3A8A" />
                    <Text className={`ml-2.5 font-bold text-[13px] ${colors.text}`} numberOfLines={1}>
                      {getPayerLabel(payerRole)}
                    </Text>
                  </View>
                  <MaterialCommunityIcons
                    name={showPayerDropdown ? 'chevron-up' : 'chevron-down'}
                    size={20}
                    color="#64748B"
                  />
                </TouchableOpacity>
                {showPayerDropdown && (
                  <View className={`mt-1.5 rounded-[16px] border overflow-hidden ${isDark ? 'bg-[#1E293B] border-gray-700' : 'bg-white border-[#E2E8F0]'}`}>
                    {(['Mother', 'Father', 'Guardian'] as const).map((role) => {
                      const selected = payerRole === role;
                      return (
                        <TouchableOpacity
                          key={role}
                          onPress={() => {
                            setPayerRole(role);
                            setShowPayerDropdown(false);
                          }}
                          className="px-4 py-3 flex-row items-center justify-between border-b border-gray-100"
                          style={selected ? { backgroundColor: '#EEF2FF' } : undefined}
                        >
                          <Text className="text-[13px] font-bold" style={{ color: selected ? '#1E3A8A' : '#334155' }}>
                            {getPayerLabel(role)}
                          </Text>
                          {selected && <MaterialCommunityIcons name="check" size={16} color="#1E3A8A" />}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </View>
            ) : (
              <Text className={`${colors.textTertiary} text-center font-bold px-2 mb-6 leading-5`}>
                Are you sure you want to mark this ₹{Number(item.amount || 0).toLocaleString()} record as <Text style={{ color }}>UNPAID</Text>?
              </Text>
            )}

            {/* Action Buttons */}
            <View className="w-full gap-3 mt-1">
              <TouchableOpacity
                onPress={handleConfirmPress}
                style={{ backgroundColor: color }}
                className="py-4 rounded-[22px] items-center justify-center shadow-xl flex-row"
              >
                <MaterialCommunityIcons name="shield-check-outline" size={20} color="white" />
                <Text className="text-white font-black uppercase tracking-[2px] ml-2 text-xs">
                  {isMarkingPaid ? 'Confirm & Mark Paid' : 'Yes, Mark Unpaid'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={onClose}
                className="py-3.5 rounded-[22px] bg-gray-100 dark:bg-gray-800 items-center justify-center"
              >
                <Text className="font-black text-gray-500 uppercase tracking-widest text-[10px]">Cancel</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
});

const InvoicePopupModal = memo(({ visible, onClose, payment, colors, theme, student, onDownload }: any) => {
  const insets = useSafeAreaInsets();
  const [logoBase64, setLogoBase64] = useState<string | null>(null);

  useEffect(() => {
    if (visible && !logoBase64) {
      getChkLogoBase64().then((b64) => {
        if (b64) setLogoBase64(b64);
      });
    }
  }, [visible, logoBase64]);

  const previewHtml = useMemo(() => {
    if (!payment) return '';
    return buildFeeReceiptHtml(
      {
        ...payment,
        student_id: student?.studentId || payment.student_id,
        payer_name: payment.payer_name || payment.parent_name || payment.father_name || student?.parentName || student?.fatherName || '',
        phone: payment.phone || student?.phone || student?.fatherPhone || student?.motherPhone || '',
        grade: student?.category || 'Playschool / Pre-KG',
      },
      { forPreview: true, logoBase64 }
    );
  }, [payment, student, logoBase64]);

  // NOTE: keep this early-return AFTER all hooks, otherwise the hook count
  // changes between renders and React throws "Expected static flag was missing".
  if (!payment) return null;

  const invoiceNo = `HK-${new Date(payment.paid_at || payment.date || Date.now()).getFullYear()}${String(payment.id ?? '0').replace(/[^0-9]/g, '').slice(-4).padStart(4, '0')}`;
  const studentIdValue = student?.studentId || payment.student_id || 'N/A';
  const paidAmount = Number(
    payment.paid_amount && Number(payment.paid_amount) > 0 ? payment.paid_amount : (payment.amount ?? 0)
  );

  const formatDateLocal = (dateString: string | undefined) => {
    if (!dateString) return 'N/A';
    try {
      if (dateString.includes('-') && dateString.length <= 10) {
          const [year, month, day] = dateString.split('-');
          return `${day}/${month}/${year}`;
      }
      const date = new Date(dateString);
      return isNaN(date.getTime()) ? dateString : `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getFullYear()}`;
    } catch (e) { return dateString; }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.72)',
          paddingTop: Math.max(insets.top, 14) + 8,
          paddingBottom: Math.max(insets.bottom, 14) + 8,
          paddingHorizontal: 12,
        }}
      >
        <View
          className={`${theme === 'dark' ? 'bg-[#1E293B]' : 'bg-white'} rounded-[24px] border-2 border-[#1D7ED8] overflow-hidden`}
          style={{ flex: 1, minHeight: 0, width: '100%', maxWidth: 480, alignSelf: 'center' }}
        >
          {/* Branded Top Bar: logo + school name + receipt meta */}
          <View className="bg-[#1D7ED8] px-4 pt-3.5 pb-3" style={{ flexShrink: 0 }}>
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center flex-1 mr-2">
                <View className="bg-white w-11 h-11 rounded-[13px] items-center justify-center mr-3 overflow-hidden p-1">
                  <Image source={require('../../assets/images/chk_logo_3.webp')} style={{ width: 34, height: 34 }} resizeMode="contain" />
                </View>
                <View className="flex-1">
                  <Text className="text-white text-[15px] font-black tracking-tight" numberOfLines={1}>
                    Chithode Happykids
                  </Text>
                  <Text className="text-[#FDE047] text-[8px] font-bold uppercase tracking-[1.5px]" numberOfLines={1}>
                    Fee Receipt · A4 Preview
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={onClose}
                activeOpacity={0.8}
                className="bg-white/20 w-8 h-8 rounded-full items-center justify-center"
              >
                <MaterialCommunityIcons name="close" size={18} color="white" />
              </TouchableOpacity>
            </View>

            {/* Meta chips: receipt no / student id / amount */}
            <View className="flex-row gap-2 mt-3">
              <View className="flex-1 bg-white/15 rounded-[10px] px-2.5 py-1.5">
                <Text className="text-white/70 text-[7px] font-black uppercase tracking-wider">Receipt No</Text>
                <Text className="text-white text-[10px] font-black mt-0.5" numberOfLines={1}>{invoiceNo}</Text>
              </View>
              <View className="flex-1 bg-white/15 rounded-[10px] px-2.5 py-1.5">
                <Text className="text-white/70 text-[7px] font-black uppercase tracking-wider">Student ID</Text>
                <Text className="text-white text-[10px] font-black mt-0.5" numberOfLines={1}>{studentIdValue}</Text>
              </View>
              <View className="flex-1 bg-white/15 rounded-[10px] px-2.5 py-1.5">
                <Text className="text-white/70 text-[7px] font-black uppercase tracking-wider">Amount</Text>
                <Text className="text-[#FDE047] text-[10px] font-black mt-0.5" numberOfLines={1}>₹{paidAmount.toLocaleString('en-IN')}</Text>
              </View>
            </View>
          </View>

          {/* Exact A4 HTML Preview */}
          <View style={{ flex: 1, flexBasis: 0, flexShrink: 1, minHeight: 0, backgroundColor: '#EAF7FE', overflow: 'hidden' }}>
            <WebView
              originWhitelist={['*']}
              source={{ html: previewHtml }}
              scalesPageToFit={true}
              showsVerticalScrollIndicator={true}
              style={{ flex: 1, backgroundColor: '#EAF7FE' }}
            />
          </View>

          {/* Always-Visible Bottom Actions */}
          <View
            className={`px-3.5 py-3 flex-row gap-2 border-t ${theme === 'dark' ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-gray-100'}`}
            style={{ flexShrink: 0 }}
          >
            <TouchableOpacity
              onPress={onClose}
              activeOpacity={0.8}
              className="px-3.5 py-3 rounded-[12px] items-center justify-center bg-gray-100 dark:bg-gray-800"
            >
              <Text className="text-[11px] font-black uppercase tracking-wider text-gray-600 dark:text-gray-300">
                Close
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onDownload(payment, 'view')}
              activeOpacity={0.85}
              className="flex-1 py-3 rounded-[12px] items-center justify-center flex-row border border-[#1D7ED8]"
            >
              <MaterialCommunityIcons name="printer-outline" size={17} color={theme === 'dark' ? '#FFF' : '#1D7ED8'} />
              <Text className="text-[11px] font-black uppercase tracking-wider ml-1.5" style={{ color: theme === 'dark' ? '#FFF' : '#1D7ED8' }}>
                Print
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onDownload(payment, 'download')}
              activeOpacity={0.85}
              className="flex-1 bg-[#1D7ED8] py-3 rounded-[12px] items-center justify-center flex-row"
            >
              <MaterialCommunityIcons name="file-pdf-box" size={17} color="#FDE047" />
              <Text className="text-white text-[11px] font-black uppercase tracking-wider ml-1.5">
                PDF
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
});

const HeroStat = memo(({ label, value, icon, tint }: { label: string; value: string; icon: string; tint: string }) => (
  <View className="flex-1 items-center">
    <View className="w-8 h-8 rounded-full items-center justify-center mb-1" style={{ backgroundColor: 'rgba(255,255,255,0.12)' }}>
      <MaterialCommunityIcons name={icon as any} size={15} color={tint} />
    </View>
    <Text className="text-[12px] font-black text-white" numberOfLines={1}>{value}</Text>
    <Text className="text-[8px] font-black uppercase tracking-widest mt-0.5" style={{ color: 'rgba(255,255,255,0.6)' }}>{label}</Text>
  </View>
));

export default function FeesManagementScreen({ navigation }: any) {
  const { colors, theme } = useTheme();
  const { users, fees, transactions, refreshFees, addTransaction, updateTransaction, deleteTransaction, fetchData, updateUser } = useAuth();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchData();
    } catch (error) {
      console.error('Refresh Error:', error);
    } finally {
      setRefreshing(false);
    }
  }, [fetchData]);

  const [activeTab, setActiveTab] = useState('manage');
  const [editModal, setEditModal] = useState({ visible: false, item: null });
  const [statusModal, setStatusModal] = useState({ visible: false, item: null });
  const [searchQuery, setSearchQuery] = useState('');
  const [isLocalLoading, setIsLocalLoading] = useState(false);
  const [feeStructures, setFeeStructures] = useState<any[]>([]);
  const [isProcessingPdf, setIsProcessingPdf] = useState(false);
  const [invoiceModalVisible, setInvoiceModalVisible] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);

  const generateInvoiceHtml = (item: any, logoBase64?: string | null) =>
    buildFeeReceiptHtml(item, { forPreview: false, logoBase64 });

  const handleInvoiceAction = async (item: FeeRecord, mode: 'view' | 'download') => {
    try {
      setIsProcessingPdf(true);
      
      const student = users.find(u => u.id?.toString() === item.student_id?.toString() || u.studentId === item.student_id);
      const resolvedItem = {
        ...item,
        student_id: student?.studentId || item.student_id,
        parent_name: student?.parentName || student?.fatherName || '',
        due_day: student?.fee_due_day || '05',
        phone: student?.phone || student?.fatherPhone || student?.motherPhone || '',
        grade: student?.category || 'Playschool / Pre-KG',
      };
      
      const logoBase64 = await getChkLogoBase64();
      const html = generateInvoiceHtml(resolvedItem as any, logoBase64);
      
      if (mode === 'view') {
        await Print.printAsync({ html, ...A4_PRINT_OPTIONS });
      } else {
        const { uri } = await Print.printToFileAsync({ html, ...A4_PRINT_OPTIONS });
        
        // Requested format: StudentName_Date.pdf
        const sanitizedName = (item.student_name || 'Student').replace(/[^a-z0-9]/gi, '_').replace(/_+/g, '_');
        const fileName = `${sanitizedName}_${item.date}.pdf`;
        const newUri = `${FileSystem.cacheDirectory}${fileName}`;
        
        try {
          // Idempotent delete avoids need for getInfoAsync check
          await FileSystem.deleteAsync(newUri, { idempotent: true });
          await FileSystem.moveAsync({ from: uri, to: newUri });
        } catch (fileErr) {
          console.error('File operation error:', fileErr);
          // Fallback to original if renaming fails
          await Sharing.shareAsync(uri, { 
            UTI: 'com.adobe.pdf', 
            mimeType: 'application/pdf'
          });
          return;
        }
        
        // Share/Download
        await Sharing.shareAsync(newUri, { 
          UTI: 'com.adobe.pdf', 
          mimeType: 'application/pdf',
          dialogTitle: `Save Receipt: ${sanitizedName}`
        });
      }
    } catch (err: any) {
      console.error('PDF Generation/Sharing Error:', err);
      Alert.alert('PDF Error', `Action could not be completed: ${err.message || 'Unknown error'}`);
    } finally {
      setIsProcessingPdf(false);
    }
  };

  const currentMonthIdx = new Date().getMonth();
  const currentYearStr  = new Date().getFullYear().toString();
  const [activeMonth, setActiveMonth] = useState(MONTH_DATA[currentMonthIdx]);
  const [activeYear,  setActiveYear]  = useState(YEAR_DATA.find(y => y.code === currentYearStr) || YEAR_DATA[6]); 

  useEffect(() => {
    api.get('/fee-structures').then(res => setFeeStructures(res.data)).catch(() => {});
    refreshFees();
  }, []);

  const students = useMemo(() => users.filter(u => u.role === 'student' && u.status === 'active'), [users]);

  const filteredFees = useMemo(() => {
    let list = [...fees];
    const sq = searchQuery.toLowerCase();

    // 2. Tab & Month & Year filter
    const yCode = activeYear.code;
    const mCode = activeMonth.code;
    const monthPrefix = `${yCode}-${mCode}-`;

    let baseList: any[] = [];

    if (activeTab === 'manage') {
        const todayStr = new Date().toISOString().split('T')[0];
        
        // Find existing monthly fees
        const existingMonthly = list.filter(f => {
            const types = (f.type || '').toLowerCase();
            const isSelectedMonth = f.due_date ? f.due_date.includes(monthPrefix) : f.date.includes(monthPrefix);
            const isOverdue = f.status === 'unpaid' && f.due_date && f.due_date < todayStr;
            return !types.includes('admission') && (isSelectedMonth || isOverdue);
        });

        // Add "Implicit Fees" for students who don't have a record for this month yet
        const implicitFees: any[] = [];
        students.forEach(student => {
            const studentFeeAmount = parseInt(student.fees || '0');
            if (studentFeeAmount > 0) {
                // Check if this student already has a monthly record for THIS SPECIFIC selected month
                const dbId = student.id?.toString();
                const schoolId = student.studentId?.toString();
                
                const hasRecordThisMonth = list.some(f => 
                    (f.student_id?.toString() === dbId || f.student_id?.toString() === schoolId) && 
                    (f.due_date ? f.due_date.includes(monthPrefix) : f.date.includes(monthPrefix)) &&
                    !(f.type || '').toLowerCase().includes('admission')
                );

                if (!hasRecordThisMonth) {
                    const dueDay = student.fee_due_day?.toString() || '5';
                    const dueDate = `${yCode}-${mCode}-${dueDay.padStart(2, '0')}`;
                    
                    implicitFees.push({
                        id: `VIRTUAL_${student.id}_${mCode}_${yCode}`,
                        student_id: student.studentId || student.id,
                        student_name: student.name,
                        type: 'Monthly Fee',
                        amount: studentFeeAmount,
                        status: 'unpaid',
                        date: todayStr, // Use today for transaction date if marked today
                        due_date: dueDate,
                        isVirtual: true
                    });
                }
            }
        });

        baseList = [...existingMonthly, ...implicitFees];
    } else if (activeTab === 'admission') {
        baseList = list.filter(f => (f.type || '').split(',').some((t:any) => t.trim().toLowerCase() === 'admission'));
    } else if (activeTab === 'history') {
        // Show all paid records globally for a true "history", or filtered by month if active
        baseList = list.filter(f => 
          (f.status || '').toLowerCase() === 'paid' || 
          f.date.includes(monthPrefix)
        );
    }

    // 3. Search filter at the end
    if (sq) {
        baseList = baseList.filter(f => 
            (f.student_name || '').toLowerCase().includes(sq) || 
            (f.student_id || '').toLowerCase().includes(sq)
        );
    }

    return baseList.filter(f => {
      const student = users.find(u => u.id?.toString() === f.student_id?.toString() || u.studentId === f.student_id);
      // Only show fees for students who exist in the system and are active
      return student && student.status === 'active';
    }).sort((a, b) => b.date.localeCompare(a.date));
  }, [fees, activeTab, activeMonth, activeYear, searchQuery, students, users]);

  const stats = useMemo(() => {
    const total = filteredFees.reduce((acc, f) => acc + (f.amount || 0), 0);
    const paid = filteredFees.filter(f => f.status === 'paid').reduce((acc, f) => acc + (f.amount || 0), 0);
    const todayStr = new Date().toISOString().split('T')[0];
    const overdue = filteredFees.filter(f => f.status === 'unpaid' && f.due_date && f.due_date < todayStr).reduce((acc, f) => acc + (f.amount || 0), 0);
    return { 
      total, 
      paid, 
      pending: total - paid, 
      overdue,
      count: filteredFees.length,
      pct: total > 0 ? Math.round((paid/total) * 100) : 0
    };
  }, [filteredFees]);

  const syncStudentMonthlyAmount = async (studentId: any, newAmount: number, feeType?: string, skipFeeId?: any) => {
    if ((feeType || '').toLowerCase().includes('admission')) return;
    if (!newAmount || isNaN(newAmount) || newAmount <= 0) return;

    const student = users.find(
      (u) => u.id?.toString() === studentId?.toString() || u.studentId?.toString() === studentId?.toString()
    );
    if (!student) return;

    const dbId = student.id?.toString();
    const schoolId = student.studentId?.toString();

    // Update student's monthly fee so all upcoming virtual months use the edited amount
    if (Number(student.fees || 0) !== newAmount) {
      try {
        await updateUser(student.id, { fees: String(newAmount) });
      } catch (err) {
        console.error('Failed to sync student monthly fee:', err);
      }
    }

    // Update all existing unpaid / overdue non-admission fee records for this student
    const unpaidMatches = fees.filter(
      (f) =>
        f.status === 'unpaid' &&
        !(f.type || '').toLowerCase().includes('admission') &&
        f.id?.toString() !== skipFeeId?.toString() &&
        ((dbId && f.student_id?.toString() === dbId) || (schoolId && f.student_id?.toString() === schoolId)) &&
        Number(f.amount) !== newAmount
    );

    if (unpaidMatches.length > 0) {
      await Promise.all(
        unpaidMatches.map((f) => api.put(`/fees/${f.id}`, { amount: newAmount }).catch(() => null))
      );
    }
  };

  const handleUpdateFee = async (updatedItem: any) => {
    try {
      setIsLocalLoading(true);
      const payload = {
          student_id: updatedItem.student_id,
          student_name: updatedItem.student_name,
          type: updatedItem.type,
          amount: updatedItem.amount,
          status: updatedItem.status,
          date: updatedItem.date,
          due_date: updatedItem.due_date
      };
      if (updatedItem.id === 'NEW' || (updatedItem.id?.toString().startsWith('VIRTUAL_'))) {
        await api.post('/fees', payload);
      } else {
        await api.put(`/fees/${updatedItem.id}`, payload);
      }
      
      const student = users.find(u => u.id?.toString() === updatedItem.student_id?.toString() || u.studentId === updatedItem.student_id);

      await syncStudentMonthlyAmount(updatedItem.student_id, Number(updatedItem.amount), updatedItem.type, updatedItem.id);
      await Promise.all([refreshFees(), fetchData()]);
      
      // SYNC: Update the student's profile fee_due_day if the due date was changed in this record
      if (updatedItem.due_date && student) {
        const newDueDay = updatedItem.due_date.split('-')[2];
        const currentDueDay = student.fee_due_day?.toString().padStart(2, '0');
        
        if (newDueDay !== currentDueDay && (updatedItem.type || '').toLowerCase().includes('monthly')) {
          try {
            await updateUser(student.id, { 
              fee_due_day: parseInt(newDueDay).toString() 
            });
          } catch (syncErr) {
            console.error('Failed to sync due day to user profile:', syncErr);
          }
        }
      }
      
      // Automatically post to income ledger if marked as paid
      const today = new Date().toISOString().split('T')[0];
      const isAdmission = (updatedItem.type || '').toLowerCase().includes('admission');
      const txName = isAdmission 
        ? `Admission: ${updatedItem.student_name}` 
        : `Monthly Fee: ${updatedItem.student_name}`;

      if (updatedItem.status === 'paid') {
        try {
          // Check for existing transaction for this student and fee type today to prevent duplicates
          const existingTx = (transactions || []).find(t => 
            t.category === 'Fees' && 
            t.type === 'income' &&
            t.name === txName &&
            t.date === today
          );

          if (existingTx) {
            await updateTransaction(existingTx.id, {
              amount: updatedItem.amount,
              name: txName,
              date: today
            });
          } else {
            await addTransaction({
              id: Date.now().toString(),
              name: txName,
              amount: updatedItem.amount,
              category: 'Fees',
              type: 'income',
              date: today,
              student_id: updatedItem.student_id?.toString()
            });
          }
        } catch (txErr) {
          console.error('Failed to sync income ledger:', txErr);
        }
      } else {
        // If marked as unpaid, remove any existing transaction for this specific fee today
        try {
          const existingTx = (transactions || []).find(t => 
            t.category === 'Fees' && 
            t.type === 'income' &&
            t.name === txName
          );
          if (existingTx) {
            await deleteTransaction(existingTx.id);
          }
        } catch (txErr) {
          console.error('Failed to remove from income ledger:', txErr);
        }
      }

      setIsLocalLoading(false);
      setEditModal({ visible: false, item: null });
      // Small timeout to allow state to settle before alert
      setTimeout(() => {
        Alert.alert('Treasury Update ✨', 'The record has been updated and posted to income history.');
      }, 300);
    } catch (err) {
      console.error('Update fee error:', err);
      setIsLocalLoading(false);
      Alert.alert('Error', 'Financial update failed.');
    }
  };

  const toggleStatus = async (item: FeeRecord) => {
    setStatusModal({ visible: true, item: item as any });
  };

  const handleConfirmStatus = async (item: any, details?: { amount: number; paymentMode: 'UPI' | 'Cash'; payerName: string; date: string } | null) => {
    try {
      // Close modal first for snappier UI
      setStatusModal({ visible: false, item: null });
      setIsLocalLoading(true);
      const targetStatus = item.status === 'paid' ? 'unpaid' : 'paid';
      const finalAmount = targetStatus === 'paid' && details?.amount ? details.amount : Number(item.amount || 0);
      const payDate = targetStatus === 'paid' && details?.date ? details.date : new Date().toISOString().split('T')[0];
      const timePart = new Date().toTimeString().slice(0, 8);
      const paidAt = targetStatus === 'paid' ? `${payDate} ${timePart}` : null;
      const paymentMode = details?.paymentMode || 'Cash';
      const payerName = details?.payerName || '';

      if (item.id.toString().startsWith('VIRTUAL_')) {
        // Correct logic for virtual items: create new record
        const payload = {
          student_id: item.student_id,
          student_name: item.student_name,
          type: item.type,
          amount: finalAmount,
          status: targetStatus,
          date: payDate,
          due_date: item.due_date,
          paid_at: paidAt,
          payment_mode: paymentMode,
          payer_name: payerName,
        };
        await api.post('/fees', payload);
      } else {
        await api.post(
          `/fees/${item.id}/toggle-status`,
          targetStatus === 'paid'
            ? {
                amount: finalAmount,
                payment_mode: paymentMode,
                payer_name: payerName,
                date: payDate,
                paid_at: paidAt,
              }
            : {}
        );
      }

      if (targetStatus === 'paid') {
        await syncStudentMonthlyAmount(item.student_id, finalAmount, item.type, item.id);
      }

      // Automatically post to income ledger if marked as paid
      const isAdmission = (item.type || '').toLowerCase().includes('admission');
      const txName = isAdmission 
        ? `Admission: ${item.student_name}` 
        : `Monthly Fee: ${item.student_name}`;

      if (targetStatus === 'paid') {
          try {
            // Check for existing transaction for this student and fee type on payDate to prevent duplicates
            const existingTx = (transactions || []).find(t => 
              t.category === 'Fees' && 
              t.type === 'income' &&
              t.name === txName &&
              t.date === payDate
            );

            if (existingTx) {
              await updateTransaction(existingTx.id, {
                amount: finalAmount,
                name: txName,
                date: payDate
              });
            } else {
              await addTransaction({
                id: Date.now().toString(),
                name: txName,
                amount: finalAmount,
                category: 'Fees',
                type: 'income',
                date: payDate,
                student_id: item.student_id?.toString()
              });
            }
          } catch (txErr) {
            console.error('Failed to sync income ledger:', txErr);
          }
      } else {
          // If marked as unpaid, remove from ledger
          try {
            const existingTx = (transactions || []).find(t => 
              t.category === 'Fees' && 
              t.type === 'income' &&
              t.name === txName
            );
            if (existingTx) {
              await deleteTransaction(existingTx.id);
            }
          } catch (txErr) {
            console.error('Failed to remove from income ledger:', txErr);
          }
      }

      // Re-load everything to ensure Transactions sync up too
      await Promise.all([refreshFees(), fetchData()]);
      setIsLocalLoading(false);
    } catch (err) {
      console.error('Status toggle error:', err);
      setIsLocalLoading(false);
      Alert.alert('Error', 'Update failed.');
    }
  };

  const renderFeeItem = useCallback(({ item }: any) => {
    const isOverdue = item.status === 'unpaid' && item.due_date && new Date(item.due_date) < new Date(new Date().toISOString().split('T')[0]);
    const isPaid = item.status?.toLowerCase() === 'paid';

    // Find directory ID if the record has database ID
    const student = users.find(u => u.id?.toString() === item.student_id?.toString() || u.studentId === item.student_id);
    const displayId = student?.studentId || item.student_id;

    const accent = isPaid ? '#10B981' : (isOverdue ? '#EF4444' : '#F59E0B');

    return (
      <View
        style={{ elevation: 2 }}
        className={`mx-5 rounded-[20px] mb-3 overflow-hidden border ${theme === 'dark' ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'}`}
      >
        <View className="flex-row">
          <View style={{ width: 5, backgroundColor: accent }} />

          <View className="flex-1 p-4">
            {/* Top row: student + status */}
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center flex-1 mr-2">
                <View
                  className="w-11 h-11 rounded-[14px] items-center justify-center mr-3"
                  style={{ backgroundColor: isOverdue ? '#FEF2F2' : (isPaid ? '#ECFDF5' : '#EEF2FF') }}
                >
                  <Image source={isOverdue ? FEE_ICONS.error : FEE_ICONS.student} style={{ width: 22, height: 22 }} resizeMode="contain" />
                </View>
                <View className="flex-1">
                  <Text className={`font-black text-[14px] tracking-tight ${colors.text}`} numberOfLines={1}>{item.student_name}</Text>
                  <Text className={`text-[9px] font-black uppercase tracking-wider mt-0.5 ${colors.textTertiary}`} numberOfLines={1}>
                    {displayId ? `ID ${displayId}` : 'STUDENT'} · {item.type}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={() => toggleStatus(item as any)}
                activeOpacity={0.8}
                className="px-3 py-1.5 rounded-full flex-row items-center"
                style={{ backgroundColor: accent + '18' }}
              >
                <View className="w-1.5 h-1.5 rounded-full mr-1.5" style={{ backgroundColor: accent }} />
                <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: accent }}>
                  {isPaid ? 'Paid' : (isOverdue ? 'Overdue' : 'Pending')}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Amount + meta */}
            <View className="flex-row items-end justify-between mt-3.5">
              <View>
                <Text className={`text-[8px] font-black uppercase tracking-widest ${colors.textTertiary}`}>Amount</Text>
                <Text className={`font-black text-[22px] tracking-tight ${colors.text}`}>₹{Number(item.amount || 0).toLocaleString()}</Text>
              </View>
              <View className="items-end">
                <View className={`flex-row items-center px-2.5 py-1 rounded-full ${isOverdue ? 'bg-red-50' : (theme === 'dark' ? 'bg-white/5' : 'bg-gray-50')}`}>
                  <MaterialCommunityIcons name="calendar-clock" size={11} color={isOverdue ? '#EF4444' : '#9CA3AF'} />
                  <Text className={`text-[9px] font-black ml-1 ${isOverdue ? 'text-red-500' : colors.textTertiary}`}>
                    Due {formatDate(item.due_date)}{student?.fee_due_day ? ` · Day ${student.fee_due_day}` : ''}
                  </Text>
                </View>
                {isPaid && (
                  <Text className="text-[9px] font-black uppercase tracking-wider text-green-500 mt-1">
                    Paid {formatDate(item.paid_at || item.date)}
                  </Text>
                )}
              </View>
            </View>

            {/* Actions */}
            {isPaid && (
              <View className={`flex-row gap-2 mt-3 pt-3 border-t ${theme === 'dark' ? 'border-gray-800' : 'border-[#F1F5F9]'}`}>
                <TouchableOpacity
                  onPress={() => { setSelectedInvoice(item); setInvoiceModalVisible(true); }}
                  activeOpacity={0.85}
                  className={`flex-1 py-2.5 rounded-[12px] flex-row items-center justify-center border ${theme === 'dark' ? 'border-white/10 bg-white/5' : 'border-[#E5E7EB] bg-white'}`}
                >
                  <MaterialCommunityIcons name="eye-outline" size={16} color="#1E3A8A" />
                  <Text className="text-[10px] font-black uppercase tracking-wider ml-1.5" style={{ color: '#1E3A8A' }}>Receipt</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleInvoiceAction(item as any, 'download')}
                  activeOpacity={0.85}
                  className="flex-1 py-2.5 rounded-[12px] flex-row items-center justify-center"
                  style={{ backgroundColor: '#1E3A8A' }}
                >
                  <MaterialCommunityIcons name="file-download-outline" size={16} color="white" />
                  <Text className="text-white text-[10px] font-black uppercase tracking-wider ml-1.5">PDF</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>

        {isOverdue && (
          <View className="bg-red-500 py-1 items-center">
            <Text className="text-[8px] font-black text-white uppercase tracking-widest">Delayed Payment</Text>
          </View>
        )}
      </View>
    );
  }, [colors, theme, users]);


  const ListHeader = useMemo(() => (
    <View className={`${theme === 'dark' ? 'bg-[#1c1c14]' : 'bg-white'}`}>
      {/* ── Background Header Illustration ── */}
      <View className="absolute top-0 left-0 right-0 h-[450px] overflow-hidden">
          <LinearGradient
              colors={[theme === 'dark' ? '#1e1b4b' : '#FDF2F8', theme === 'dark' ? '#1c1c14' : '#FFFFFF']}
              className="absolute inset-0"
          />
          <Image 
              source={require('../../assets/images/playschool_3d.webp')} 
              style={{ width: '100%', height: '100%', opacity: theme === 'dark' ? 0.1 : 0.2, transform: [{ scale: 1.5 }, { translateY: -40 }] }}
              resizeMode="cover"
          />
      </View>

      {/* Header */}
      <View style={{ paddingTop: Math.max(insets.top, 16) }} className="px-5 pb-3">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center flex-1 mr-3">
            <TouchableOpacity onPress={() => navigation.goBack()} 
              className={`${theme === 'dark' ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'} w-11 h-11 rounded-[14px] items-center justify-center border mr-3`}>
              <MaterialCommunityIcons name="arrow-left" size={22} color={theme === 'dark' ? '#FFF' : '#1E3A8A'} />
            </TouchableOpacity>
            <View className="flex-1">
              <Text className="text-[9px] font-bold uppercase tracking-[2px]" style={{ color: '#9CA3AF' }}>
                Finance Console
              </Text>
              <Text className={`text-[24px] font-black ${colors.text} tracking-tight`} numberOfLines={1}>Fee Portal</Text>
            </View>
          </View>
          <View
            className={`w-12 h-12 rounded-[16px] items-center justify-center border ${theme === 'dark' ? 'bg-white/5 border-white/10' : 'bg-white border-[#E5E7EB]'}`}
            style={{ elevation: 2 }}
          >
            <Image source={FEE_ICONS.wallet} style={{ width: 26, height: 26 }} resizeMode="contain" />
          </View>
        </View>
      </View>

      {/* Financial hero */}
      <View className="px-5 mb-4">
        <LinearGradient
          colors={theme === 'dark' ? ['#152C68', '#1E3A8A'] : ['#1E3A8A', '#2563EB']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ borderRadius: 26, padding: 18, overflow: 'hidden' }}
        >
          <View style={{ position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(255,255,255,0.08)', top: -55, right: -35 }} />
          <View style={{ position: 'absolute', width: 90, height: 90, borderRadius: 45, backgroundColor: 'rgba(255,255,255,0.06)', bottom: -40, left: 20 }} />

          <View className="flex-row items-start justify-between">
            <View>
              <Text className="text-[9px] font-black uppercase tracking-[2px]" style={{ color: 'rgba(255,255,255,0.7)' }}>
                Collected this period
              </Text>
              <Text className="text-[30px] font-black text-white tracking-tight mt-1">
                ₹{stats.paid.toLocaleString()}
              </Text>
            </View>
            <View className="px-3 py-1.5 rounded-full flex-row items-center" style={{ backgroundColor: 'rgba(255,255,255,0.15)' }}>
              <MaterialCommunityIcons name="file-document-multiple-outline" size={12} color="#FDE68A" />
              <Text className="text-[9px] font-black text-white ml-1.5 uppercase tracking-wider">{stats.count} records</Text>
            </View>
          </View>

          {/* Progress */}
          <View className="mt-4">
            <View style={{ height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.18)', overflow: 'hidden' }}>
              <View style={{ height: 8, width: `${Math.min(stats.pct, 100)}%`, borderRadius: 4, backgroundColor: '#FDE047' }} />
            </View>
            <View className="flex-row items-center justify-between mt-1.5">
              <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: '#FDE047' }}>
                {stats.pct}% collected
              </Text>
              <Text className="text-[9px] font-bold" style={{ color: 'rgba(255,255,255,0.7)' }}>
                of ₹{stats.total.toLocaleString()}
              </Text>
            </View>
          </View>

          <View className="flex-row mt-4 pt-4" style={{ borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.15)' }}>
            <HeroStat label="Pending" value={`₹${stats.pending.toLocaleString()}`} icon="clock-outline" tint="#FBBF24" />
            <HeroStat label="Overdue" value={`₹${stats.overdue.toLocaleString()}`} icon="alert-circle-outline" tint="#F87171" />
            <HeroStat label="Records" value={`${stats.count}`} icon="format-list-bulleted" tint="#93C5FD" />
          </View>
        </LinearGradient>
      </View>

      {/* Search */}
      <View className="px-5 mb-4">
        <View
          className={`flex-row items-center rounded-[16px] px-4 py-3 border ${theme === 'dark' ? 'bg-black/20 border-gray-800' : 'bg-white border-[#E5E7EB]'}`}
          style={{ elevation: 1 }}
        >
          <MaterialCommunityIcons name="magnify" size={18} color={colors.textTertiary} />
          <TextInput
            placeholder="Search by student name or ID..."
            placeholderTextColor={colors.textTertiary}
            className={`ml-2.5 flex-1 text-[12px] font-bold ${colors.text}`}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <MaterialCommunityIcons name="close-circle" size={17} color={colors.textTertiary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Segmented tabs */}
      <View className="px-5 mb-4">
        <View
          className={`flex-row p-1 rounded-[16px] border ${theme === 'dark' ? 'bg-black/20 border-gray-800' : 'bg-white border-[#E5E7EB]'}`}
        >
          {FEES_TABS.map((tab) => {
            const active = activeTab === tab.id;
            const iconName = tab.id === 'manage' ? 'calendar-month' : (tab.id === 'admission' ? 'account-plus' : 'history');
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
                activeOpacity={0.85}
                className="flex-1 py-2.5 rounded-[12px] items-center justify-center flex-row"
                style={{ backgroundColor: active ? '#1E3A8A' : 'transparent' }}
              >
                <MaterialCommunityIcons name={iconName as any} size={15} color={active ? '#FDE047' : colors.textTertiary} />
                <Text
                  className="text-[10px] font-black uppercase tracking-wider ml-1.5"
                  style={{ color: active ? '#FFFFFF' : colors.textTertiary }}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Section heading + month filter */}
      <View className="px-5 mb-3">
        <View className="flex-row justify-between items-center mb-3">
          <View>
            <Text className={`text-[13px] font-black ${colors.text} tracking-tight`}>
              {activeTab === 'manage' ? 'Monthly Dues' : (activeTab === 'admission' ? 'Admissions' : 'Transaction Log')}
            </Text>
            <Text className={`text-[9px] font-black uppercase tracking-widest ${colors.textTertiary} mt-0.5`}>
              {stats.count} {stats.count === 1 ? 'record' : 'records'}
            </Text>
          </View>
          {activeTab === 'admission' && (
            <TouchableOpacity
              onPress={() => setEditModal({ visible: true, item: { id: 'NEW', student_id: '', student_name: '', amount: 0, type: 'Admission', status: 'unpaid', date: new Date().toISOString().split('T')[0], due_date: new Date().toISOString().split('T')[0] } as any })}
              activeOpacity={0.85}
              className="flex-row items-center px-3.5 py-2.5 rounded-[13px]"
              style={{ backgroundColor: '#1E3A8A', elevation: 3 }}
            >
              <MaterialCommunityIcons name="plus" size={18} color="#FDE047" />
              <Text className="text-white font-black text-[10px] uppercase tracking-wider ml-1">New</Text>
            </TouchableOpacity>
          )}
        </View>
        {(activeTab === 'manage' || activeTab === 'history') && (
          <MonthDropdown activeMonth={activeMonth} activeYear={activeYear} onSelectMonth={setActiveMonth} onSelectYear={setActiveYear} colors={colors} theme={theme} />
        )}
      </View>
    </View>
  ), [activeTab, activeMonth, activeYear, colors, theme, stats, searchQuery, insets]);

  return (
    <View style={{ flex: 1, backgroundColor: theme === 'dark' ? '#1c1c14' : '#FFFFFF' }}>
      <FlatList
        data={filteredFees}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderFeeItem}
        ListHeaderComponent={ListHeader}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#F472B6"
            colors={["#F472B6"]}
            progressBackgroundColor={theme === 'dark' ? '#1c1c14' : '#FFFFFF'}
          />
        }
        ListEmptyComponent={
          <View className="px-6 py-16 items-center">
            <View className={`w-20 h-20 rounded-[24px] items-center justify-center mb-4 ${theme === 'dark' ? 'bg-white/5' : 'bg-[#EEF2FF]'}`}>
              <Image source={FEE_ICONS.wallet} style={{ width: 40, height: 40 }} resizeMode="contain" />
            </View>
            <Text className={`text-[14px] font-black ${colors.text}`}>No records found</Text>
            <Text className={`text-[11px] font-bold text-center mt-1 px-8 ${colors.textTertiary}`}>
              {searchQuery
                ? `No fee record matches "${searchQuery}".`
                : 'Fee records for this view will appear here.'}
            </Text>
          </View>
        }
        initialNumToRender={10}
        windowSize={5}
        ListFooterComponent={<View className="h-32" />}
      />

      <FeeEditorModal 
        visible={editModal.visible} 
        onClose={() => setEditModal({ visible: false, item: null })}
        item={editModal.item}
        colors={colors}
        theme={theme}
        students={students}
        structures={feeStructures}
        onSave={handleUpdateFee}
      />

      <StatusToggleModal 
        visible={statusModal.visible}
        onClose={() => setStatusModal({ visible: false, item: null })}
        item={statusModal.item}
        student={users.find(u => u.id?.toString() === statusModal.item?.student_id?.toString() || u.studentId === statusModal.item?.student_id)}
        colors={colors}
        theme={theme}
        onConfirm={handleConfirmStatus}
      />

      <InvoicePopupModal 
        visible={invoiceModalVisible}
        onClose={() => setInvoiceModalVisible(false)}
        payment={selectedInvoice}
        colors={colors}
        theme={theme}
        student={users.find(u => u.id?.toString() === selectedInvoice?.student_id?.toString() || u.studentId === selectedInvoice?.student_id)}
        onDownload={handleInvoiceAction}
      />
      
      {(isLocalLoading || isProcessingPdf) && (
          <View className="absolute inset-0 bg-black/40 flex items-center justify-center z-50">
             <ActivityIndicator color="#F472B6" size="large" />
             <Text className="text-white font-black mt-4 uppercase tracking-[3px] text-[10px]">Processing Finance Document...</Text>
          </View>
      )}
    </View>
  );
}

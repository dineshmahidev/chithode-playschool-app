import React, { useState, useCallback, memo, useMemo, useEffect } from 'react';
import { View, ScrollView, Pressable, Alert, Modal, ActivityIndicator, FlatList, TouchableOpacity, Platform, KeyboardAvoidingView, RefreshControl, Image } from 'react-native';
import { Text, TextInput } from '../../components/ui/AppText';
import AppStatusBar from '../../components/ui/AppStatusBar';
import AuroraBackground from '../../components/ui/AuroraBackground';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth, FeeRecord } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import api from '../../services/api';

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

const MonthDropdown = memo(({ activeMonth, activeYear, onSelectMonth, onSelectYear, colors, theme }: any) => {
  const [isMonthOpen, setIsMonthOpen] = useState(false);
  const [isYearOpen, setIsYearOpen] = useState(false);
  
  return (
    <View className="mb-4">
      <View className="flex-row gap-3 px-6">
        {/* Month Picker */}
        <Pressable 
          onPress={() => setIsMonthOpen(true)}
          className={`flex-1 flex-row items-center justify-between px-4 py-3 rounded-[14px] border ${colors.surface} ${colors.border}`}
          style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E7EB' }}
        >
          <Text className={`font-black text-[13px] uppercase tracking-widest ${colors.text}`}>{activeMonth.name}</Text>
          <MaterialCommunityIcons name="chevron-down" size={18} color="#1E3A8A" />
        </Pressable>

        {/* Year Picker */}
        <Pressable 
          onPress={() => setIsYearOpen(true)}
          className={`w-[120px] flex-row items-center justify-between px-4 py-3 rounded-[14px] border ${colors.surface} ${colors.border}`}
          style={{ backgroundColor: '#FFFFFF', borderColor: '#E5E7EB' }}
        >
          <Text className={`font-black text-[13px] tracking-widest ${colors.text}`}>{activeYear.code}</Text>
          <MaterialCommunityIcons name="chevron-down" size={18} color="#1E3A8A" />
        </Pressable>
      </View>

      {/* Month Selection Modal */}
      <Modal visible={isMonthOpen} transparent animationType="fade">
        <TouchableOpacity 
          activeOpacity={1} 
          onPress={() => setIsMonthOpen(false)} 
          className="flex-1 bg-black/60 items-center justify-center px-6"
        >
          <View className={`${theme === 'dark' ? 'bg-[#1a1a1a]' : 'bg-white'} w-full rounded-[40px] p-8 shadow-2xl`}>
            <Text className={`text-xl font-black ${colors.text} mb-6 text-center`}>Select Month 📅</Text>
            <View className="flex-row flex-wrap justify-between">
              {MONTH_DATA.map(m => (
                <Pressable 
                  key={m.code}
                  onPress={() => { onSelectMonth(m); setIsMonthOpen(false); }}
                  className={`w-[31%] py-5 rounded-2xl mb-3 items-center ${activeMonth.code === m.code ? 'bg-brand-gold' : (theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50')}`}
                >
                  <Text className={`text-[11px] font-black uppercase ${activeMonth.code === m.code ? 'text-white' : colors.textTertiary}`}>{m.name.substring(0,3)}</Text>
                </Pressable>
              ))}
            </View>
            <TouchableOpacity 
              onPress={() => setIsMonthOpen(false)}
              className="mt-4 py-4 rounded-3xl bg-gray-100 dark:bg-gray-800 items-center"
            >
              <Text className="font-black text-gray-400 uppercase tracking-widest text-[10px]">Cancel Selection</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Year Selection Modal */}
      <Modal visible={isYearOpen} transparent animationType="fade">
        <TouchableOpacity 
          activeOpacity={1} 
          onPress={() => setIsYearOpen(false)} 
          className="flex-1 bg-black/60 items-center justify-center px-6"
        >
          <View className={`${theme === 'dark' ? 'bg-[#1a1a1a]' : 'bg-white'} w-[300px] rounded-[40px] p-8 shadow-2xl items-center`}>
            <Text className={`text-xl font-black ${colors.text} mb-6 text-center`}>Select Year 🔢</Text>
            <ScrollView className="w-full max-h-[350px] mb-4" showsVerticalScrollIndicator={false}>
              {YEAR_DATA.map(y => (
                <TouchableOpacity 
                  key={y.code}
                  onPress={() => { onSelectYear(y); setIsYearOpen(false); }}
                  className={`w-full py-4 rounded-2xl mb-3 items-center ${activeYear.code === y.code ? 'bg-brand-gold' : (theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50')}`}
                >
                  <Text className={`font-black ${activeYear.code === y.code ? 'text-white' : colors.text}`}>{y.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity 
              onPress={() => setIsYearOpen(false)}
              className="w-full py-4 rounded-3xl bg-gray-100 dark:bg-gray-800 items-center"
            >
              <Text className="font-black text-gray-400 uppercase tracking-widest text-[10px]">Close</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
});

const SummaryCard = memo(({ label, value, icon, color, colors, theme }: any) => (
  <View 
    style={{ elevation: 3 }}
    className={`p-4 rounded-[20px] border border-[#E5E7EB] flex-row items-center mr-3 min-w-[180px] ${theme === 'dark' ? 'bg-[#1E293B] border-gray-800' : 'bg-white'}`}
  >
    <View style={{ backgroundColor: color + '20' }} className="w-11 h-11 rounded-[15px] items-center justify-center mr-3">
      <MaterialCommunityIcons name={icon} size={22} color={color} />
    </View>
    <View>
      <Text className="text-[9px] font-black tracking-widest uppercase mb-0.5" style={{ color: '#9CA3AF' }}>{label}</Text>
      <Text className={`text-[18px] font-black ${colors.text} tracking-tight`}>{value}</Text>
    </View>
  </View>
));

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
        className={`flex-1 ${theme === 'dark' ? 'bg-[#1E293B]' : 'bg-white'}`}
        style={{ backgroundColor: theme === 'dark' ? '#1E293B' : '#FAFAF8' }}
      >
        <AppStatusBar />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1">
          <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
            {/* ── Background Gradient & 3D Illustration ── */}
            <View className="absolute top-0 left-0 right-0 h-[450px] overflow-hidden">
                <LinearGradient
                    colors={[theme === 'dark' ? '#152C68' : '#FAFAF8', theme === 'dark' ? '#1E293B' : '#FFFFFF']}
                    className="absolute inset-0"
                />
                <View className="absolute -top-20 -left-20 w-80 h-80 bg-brand-gold/10 rounded-full blur-3xl" />
                <LinearGradient
                    colors={['transparent', theme === 'dark' ? '#1E293B' : '#FFFFFF']}
                    className="absolute bottom-0 left-0 right-0 h-40"
                />
            </View>

            {/* Header */}
            <View style={{ paddingTop: Math.max(useSafeAreaInsets().top, 20) }} className="px-6 pb-5 flex-row items-center justify-between">
                <View className="flex-1 mr-4">
                    <TouchableOpacity onPress={onClose} 
                        className={`${theme === 'dark' ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'} w-14 h-14 rounded-[18px] items-center justify-center border mb-4`}
                    >
                        <MaterialCommunityIcons name="close" size={24} color={theme === 'dark' ? '#FFF' : '#1E3A8A'} />
                    </TouchableOpacity>
                    <Text className="text-[11px] font-bold uppercase tracking-[2px]" style={{ color: '#9CA3AF' }}>
                        Fee Editor
                    </Text>
                    <Text className={`text-[26px] font-black ${colors.text} tracking-tight mt-1`}>
                        {item?.id === 'NEW' ? 'New Fee Entry' : 'Update Record'}
                    </Text>
                    <View
                        className="self-start flex-row items-center px-3 py-1.5 rounded-full mt-3"
                        style={{ backgroundColor: '#EEF2FF' }}
                    >
                        <MaterialCommunityIcons name={item?.id === 'NEW' ? "cash-plus" : "file-edit-outline"} size={12} color="#1E3A8A" />
                        <Text className="text-[10px] font-bold uppercase tracking-widest ml-1.5" style={{ color: '#1E3A8A' }}>
                            {item?.id === 'NEW' ? 'Entry' : 'Record'}
                        </Text>
                    </View>
                </View>
                <View
                    className="w-16 h-16 rounded-[22px] items-center justify-center border border-[#E5E7EB]"
                    style={{ backgroundColor: '#FFFFFF' }}
                >
                    <MaterialCommunityIcons name={item?.id === 'NEW' ? "cash-plus" : "file-edit-outline"} size={30} color="#1E3A8A" />
                </View>
            </View>

            <View className="px-6">
              {/* Student Selection */}
              <View className="mb-6">
                <Text className="text-[10px] font-black mb-2 uppercase tracking-widest" style={{ color: '#9CA3AF' }}>Student Detail</Text>
                <TouchableOpacity 
                  onPress={() => item?.id === 'NEW' && setShowStudentPicker(!showStudentPicker)} 
                  className={`p-4 rounded-[16px] border flex-row justify-between items-center ${theme === 'dark' ? 'bg-black/20 border-gray-800' : 'bg-gray-50 border-[#E5E7EB]'} ${item?.id !== 'NEW' ? 'opacity-60' : ''}`}
                >
                  <View className="flex-row items-center">
                    <MaterialCommunityIcons name="account-search-outline" size={20} color="#1E3A8A" style={{ marginRight: 10 }} />
                    <Text className={`font-black text-[13px] ${sName ? colors.text : colors.textTertiary}`}>
                        {sName || 'Select Student Vendor'}
                    </Text>
                  </View>
                  {item?.id === 'NEW' && <MaterialCommunityIcons name="chevron-right" size={20} color="#1E3A8A" />}
                </TouchableOpacity>

                {showStudentPicker && (
                  <View className={`mt-4 rounded-[32px] border-2 p-4 ${theme === 'dark' ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-brand-gold/10'} max-h-[300px] shadow-2xl`}>
                    <TextInput 
                        className={`p-5 font-bold text-base ${colors.text} bg-black/5 dark:bg-white/5 rounded-2xl mb-4`} 
                        placeholder="Search student..." 
                        placeholderTextColor="#9CA3AF"
                        value={studentSearch} 
                        onChangeText={setStudentSearch} 
                    />
                    <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={false}>
                        {filteredStudents?.map((s: any) => (
                      <TouchableOpacity 
                        key={s.id} 
                        className="p-5 rounded-2xl mb-2 border border-gray-100 dark:border-white/5" 
                        onPress={() => { setSName(s.name); setSid(s.studentId || s.student_id); setShowStudentPicker(false); }}
                      >
                        <Text className={`font-black ${colors.text}`}>{s.name}</Text>
                        <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">{s.studentId || s.student_id}</Text>
                      </TouchableOpacity>
                    ))}</ScrollView>
                  </View>
                )}
              </View>

              {/* Category and Date Row */}
              <View className="flex-row gap-4 mb-6">
                <View className="flex-1">
                    <Text className="text-[10px] font-black mb-2 uppercase tracking-widest" style={{ color: '#9CA3AF' }}>Category</Text>
                    <TouchableOpacity 
                      onPress={() => item?.id === 'NEW' && setShowTypePicker(!showTypePicker)} 
                      className={`p-4 rounded-[16px] border flex-row justify-between items-center ${theme === 'dark' ? 'bg-black/20 border-gray-800' : 'bg-gray-50 border-[#E5E7EB]'} ${item?.id !== 'NEW' ? 'opacity-60' : ''}`}
                    >
                      <Text className={`font-black uppercase text-[11px] tracking-widest ${selectedType ? colors.text : colors.textTertiary}`}>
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
                              <Text className="text-[10px] font-bold text-brand-gold mt-1">₹{s.amount}</Text>
                            </TouchableOpacity>
                          ))}
                        </ScrollView>
                      </View>
                    )}
                </View>
                <View className="flex-1">
                   <Text className="text-[10px] font-black mb-2 uppercase tracking-widest" style={{ color: '#9CA3AF' }}>Due Date</Text>
                    <TouchableOpacity onPress={() => setShowPicker(true)} className={`p-4 rounded-[16px] border bg-gray-50 dark:bg-black/20 border-[#E5E7EB] dark:border-gray-800 flex-row justify-between items-center`}>
                       <Text className={`font-black text-[11px] tracking-widest ${colors.text}`}>{formatDate(dueDate)}</Text>
                       <MaterialCommunityIcons name="calendar-clock" size={20} color="#1E3A8A" />
                    </TouchableOpacity>
                   {showPicker && <DateTimePicker value={new Date(dueDate)} mode="date" display="default" onChange={(_: DateTimePickerEvent, d?: Date) => { setShowPicker(false); if(d) setDueDate(d.toISOString().split('T')[0]); }} />}
                </View>
              </View>

              {/* Amount Entry */}
              <View className="mb-8">
                <Text className="text-[10px] font-black mb-2 uppercase tracking-widest" style={{ color: '#9CA3AF' }}>Fee Amount</Text>
                <View className={`flex-row items-center p-3 rounded-[20px] border ${theme === 'dark' ? 'bg-black/20 border-gray-800' : 'bg-white border-[#E5E7EB]'}`}>
                   <View className="w-12 h-12 rounded-[15px] items-center justify-center" style={{ backgroundColor: '#EEF2FF' }}>
                     <Text className="text-[20px] font-black" style={{ color: '#1E3A8A' }}>₹</Text>
                   </View>
                   <TextInput 
                        className={`flex-1 ml-3 text-[24px] font-black ${colors.text} tracking-tight`} 
                        value={amount} 
                        onChangeText={setAmount} 
                        keyboardType="numeric" 
                        placeholder="0.00"
                        placeholderTextColor={theme === 'dark' ? '#333' : '#9CA3AF'}
                   />
                </View>
              </View>

              {/* Save Actions */}
              <View className="flex-row gap-5">
                 <TouchableOpacity 
                    onPress={handleSave} 
                    className="flex-1 py-4 rounded-[18px] items-center justify-center flex-row"
                    style={{ backgroundColor: '#1E3A8A', elevation: 3 }}
                 >
                    <MaterialCommunityIcons name="check-all" size={20} color="white" />
                    <Text className="text-white font-black uppercase tracking-widest text-[13px] ml-2">Authorize</Text>
                 </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
});

const PAYMENT_MODES = ['Cash', 'GPay', 'UPI', 'Bank', 'Cheque'];

const StatusToggleModal = memo(({ visible, onClose, item, onConfirm, colors, theme }: any) => {
  const [amount, setAmount] = useState('');
  const [payerName, setPayerName] = useState('');
  const [paymentMode, setPaymentMode] = useState<string>('Cash');

  // Pre-fill with the billed amount every time the popup opens
  useEffect(() => {
    if (visible && item) {
      setAmount(String(Number(item.amount) || ''));
      setPayerName(item.payer_name || '');
      setPaymentMode(item.payment_mode || 'Cash');
    }
  }, [visible, item?.id]);

  if (!item) return null;
  const targetStatus = item.status === 'paid' ? 'unpaid' : 'paid';
  const color = targetStatus === 'paid' ? '#10B981' : '#EF4444';

  const billedAmount = Number(item.amount) || 0;
  const receivedAmount = Number(amount);
  const isAmountValid = amount.trim() !== '' && !isNaN(receivedAmount) && receivedAmount > 0;
  const isPartial = targetStatus === 'paid' && isAmountValid && receivedAmount < billedAmount;
  
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity 
        activeOpacity={1} 
        onPress={onClose} 
        className="flex-1 bg-black/60 items-center justify-center px-6"
      >
        <View className={`${theme === 'dark' ? 'bg-[#1E293B]' : 'bg-white'} w-full rounded-[24px] p-6 border border-[#E5E7EB] items-center`}>
          {/* Visual Indicator */}
          <View 
            style={{ backgroundColor: color + '15', borderColor: color + '30' }} 
            className="w-16 h-16 rounded-[20px] items-center justify-center mb-4 border"
          >
            <MaterialCommunityIcons 
              name={targetStatus === 'paid' ? 'check-decagram' : 'alert-circle-outline'} 
              size={32} 
              color={color} 
            />
          </View>

          <Text className={`text-[16px] font-black ${colors.text} text-center tracking-tight mb-1.5`}>
            Update Payment Status
          </Text>
          <Text className={`${colors.textTertiary} text-center text-[11px] font-bold px-2 mb-5 leading-4`}>
            {targetStatus === 'paid'
              ? 'Confirm the amount received and mark this record as PAID?'
              : <>Are you sure you want to mark this ₹{billedAmount.toLocaleString()} record as <Text style={{ color }}>UNPAID</Text>?</>}
          </Text>

          {targetStatus === 'paid' && (
            <View className="w-full mb-6">
              <Text className="text-[10px] font-black uppercase tracking-widest mb-1.5 ml-1" style={{ color: '#9CA3AF' }}>Amount received (₹)</Text>
              <View 
                className={`flex-row items-center rounded-[16px] border px-4 ${isAmountValid ? 'border-green-500/40' : 'border-red-500/60'} ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50'}`}
              >
                <Text className={`text-[14px] font-black ${colors.text} mr-1`}>₹</Text>
                <TextInput
                  value={amount}
                  onChangeText={(t) => setAmount(t.replace(/[^0-9.]/g, ''))}
                  keyboardType="decimal-pad"
                  placeholder={String(billedAmount)}
                  placeholderTextColor="#9CA3AF"
                  className={`flex-1 py-3 text-[16px] font-black ${colors.text}`}
                />
              </View>
              <View className="flex-row items-center justify-between mt-1.5 px-1">
                <Text className={`text-[10px] font-bold uppercase tracking-widest ${colors.textTertiary}`}>
                  Billed: ₹{billedAmount.toLocaleString()}
                </Text>
                {isPartial && (
                  <Text className="text-[10px] font-black uppercase tracking-widest text-amber-500">
                    Partial payment
                  </Text>
                )}
              </View>
              {!isAmountValid && (
                <Text className="text-[10px] font-black text-red-500 mt-1.5 ml-1">Enter an amount greater than 0</Text>
              )}

              <Text className="text-[10px] font-black uppercase tracking-widest mb-1.5 ml-1 mt-3" style={{ color: '#9CA3AF' }}>Paid by</Text>
              <View className={`flex-row items-center rounded-[16px] border px-4 border-[#E5E7EB] ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50'}`}>
                <MaterialCommunityIcons name="account-tie" size={18} color="#9CA3AF" />
                <TextInput
                  value={payerName}
                  onChangeText={setPayerName}
                  placeholder="Payer name (optional)"
                  placeholderTextColor="#9CA3AF"
                  className={`flex-1 py-3 ml-2 font-bold text-[13px] ${colors.text}`}
                />
              </View>

              <Text className="text-[10px] font-black uppercase tracking-widest mb-1.5 ml-1 mt-3" style={{ color: '#9CA3AF' }}>Mode of payment</Text>
              <View className="flex-row flex-wrap gap-2">
                {PAYMENT_MODES.map((mode) => (
                  <TouchableOpacity
                    key={mode}
                    onPress={() => setPaymentMode(mode)}
                    className={`px-3.5 py-2 rounded-full border ${paymentMode === mode ? 'border-[#1E3A8A]' : (theme === 'dark' ? 'border-white/10 bg-gray-800' : 'border-[#E5E7EB] bg-gray-50')}`}
                    style={paymentMode === mode ? { backgroundColor: '#EEF2FF' } : undefined}
                  >
                    <Text className={`text-[10px] font-black uppercase tracking-widest ${paymentMode === mode ? 'text-[#1E3A8A]' : (theme === 'dark' ? 'text-gray-400' : 'text-gray-500')}`}>
                      {mode}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Action Buttons */}
          <View className="w-full gap-3">
            <TouchableOpacity 
              onPress={() => onConfirm({
                ...item,
                amount: targetStatus === 'paid' ? receivedAmount : billedAmount,
                payer_name: targetStatus === 'paid' ? (payerName.trim() || null) : item.payer_name,
                payment_mode: targetStatus === 'paid' ? paymentMode : item.payment_mode,
              })}
              disabled={targetStatus === 'paid' && !isAmountValid}
              style={{ backgroundColor: color, opacity: targetStatus === 'paid' && !isAmountValid ? 0.5 : 1 }}
              className="py-4 rounded-[18px] items-center justify-center flex-row"
            >
              <MaterialCommunityIcons name="shield-check-outline" size={20} color="white" />
              <Text className="text-white font-black uppercase tracking-widest text-[13px] ml-2">Yes, Update Now</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              onPress={onClose}
              className="py-3.5 rounded-[18px] bg-gray-100 dark:bg-gray-800 items-center justify-center"
            >
              <Text className="font-black uppercase tracking-widest text-[10px]" style={{ color: '#9CA3AF' }}>Cancel Transaction</Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </Modal>
  );
});

const InvoicePopupModal = memo(({ visible, onClose, payment, colors, theme, student, onDownload }: any) => {
  if (!payment) return null;
  const invoiceNo = `HK-${new Date(payment.paid_at || payment.date).getFullYear()}${payment.id.toString().replace(/[^0-9]/g, '').slice(-4).padStart(4, '0')}`;

  // Paper details: billed / paid / balance and the period the fee covers
  const billedAmount = Number(payment.amount) || 0;
  const paidAmount = Number(payment.paid_amount) || billedAmount;
  const balanceAmount = Math.max(billedAmount - paidAmount, 0);
  const feePeriod = (() => {
    const source = payment.date || payment.paid_at;
    const parsed = source ? new Date(source) : new Date();
    if (isNaN(parsed.getTime())) return '—';
    return parsed.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
  })();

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
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity activeOpacity={1} onPress={onClose} className="flex-1 bg-black/70 justify-center items-center px-4">
        <TouchableOpacity activeOpacity={1} className={`${theme === 'dark' ? 'bg-[#1E293B]' : 'bg-white'} rounded-[32px] w-full max-w-md border-4 border-brand-gold shadow-2xl overflow-hidden`}>
          {/* Header */}
          <View className="bg-brand-gold p-6">
            <View className="flex-row items-center justify-between mb-4">
              <View className="flex-1 flex-row items-center">
                <View className="bg-white w-12 h-12 rounded-full items-center justify-center mr-3">
                  <MaterialCommunityIcons name="school" size={24} color="#1E3A8A" />
                </View>
                <View>
                  <Text className="text-white text-xl font-black">CHITHODE HAPPYKIDS</Text>
                  <Text className="text-white/80 text-xs font-bold uppercase tracking-widest">Official Fee Receipt</Text>
                  <Text className="text-white/70 text-[9px] font-bold mt-1">Chithode, Erode | +91 97877 51430</Text>
                </View>
              </View>
              <TouchableOpacity onPress={onClose} className="bg-white/20 w-10 h-10 rounded-full items-center justify-center">
                <MaterialCommunityIcons name="close" size={24} color="white" />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView className="max-h-[500px] p-6" showsVerticalScrollIndicator={false}>
             <View className="mb-6">
                <View className={`${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50'} rounded-2xl p-5 border border-gray-100 dark:border-white/5`}>
                  <View className="flex-row justify-between mb-3">
                    <Text className={`${colors.textSecondary} text-xs font-black uppercase opacity-60`}>Invoice No</Text>
                    <Text className={`${colors.text} font-black`}>{invoiceNo}</Text>
                  </View>
                  <View className="flex-row justify-between">
                    <Text className={`${colors.textSecondary} text-xs font-black uppercase opacity-60`}>Paid Date</Text>
                    <Text className={`${colors.text} font-black`}>{payment.paid_at ? formatDateLocal(payment.paid_at) : formatDateLocal(payment.date)}</Text>
                  </View>
                </View>
             </View>

             <View className="mb-6">
                <Text className={`text-[10px] font-black uppercase tracking-[3px] ${colors.textTertiary} mb-3 ml-1 opacity-60`}>Student Details</Text>
                <View className={`${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50'} rounded-2xl p-5 border border-gray-100 dark:border-white/5`}>
                   <View className="flex-row items-center">
                      <View className="bg-brand-yellow w-14 h-14 rounded-2xl items-center justify-center mr-4 border-2 border-white shadow-sm">
                         <MaterialCommunityIcons name="account-school" size={30} color="#1E3A8A" />
                      </View>
                      <View className="flex-1">
                         <Text className="font-black text-lg tracking-tighter" style={{ color: theme === 'dark' ? '#FFFFFF' : '#111827' }} numberOfLines={1}>{payment.student_name}</Text>
                         <Text className={`text-xs ${colors.textSecondary} font-bold`}>ID: {student?.studentId || payment.student_id}</Text>
                      </View>
                   </View>
                </View>
             </View>

             <View className="mb-4">
                <Text className={`text-sm ${colors.textSecondary} uppercase font-bold tracking-wider mb-2`}>Payer Information</Text>
                <View className={`${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50'} rounded-2xl p-4 border border-gray-100 dark:border-white/5`}>
                  <View className="flex-row items-center mb-2">
                    <MaterialCommunityIcons name="account-tie" size={18} color="#1E3A8A" />
                    <Text className={`${colors.textSecondary} text-xs font-bold ml-2`}>Payer Name:</Text>
                    <Text className={`${colors.text} font-bold ml-2`}>{payment.payer_name || (payment as any).parent_name || (payment as any).father_name || '---'}</Text>
                  </View>
                  <View className="flex-row items-center">
                    <MaterialCommunityIcons name="phone" size={18} color="#10B981" />
                    <Text className={`${colors.textSecondary} text-xs font-bold ml-2`}>Contact Phone:</Text>
                    <Text className={`${colors.textSecondary} ml-2 font-bold`}>{(payment as any).phone || '---'}</Text>
                  </View>
                  <View className="flex-row items-center mt-2">
                    <MaterialCommunityIcons name="cash-multiple" size={18} color="#F59E0B" />
                    <Text className={`${colors.textSecondary} text-xs font-bold ml-2`}>Mode:</Text>
                    <Text className={`${colors.text} font-bold ml-2`}>{payment.payment_mode || '---'}</Text>
                  </View>
                </View>
             </View>

             <View className="mb-6">
                <Text className={`text-[10px] font-black uppercase tracking-[3px] ${colors.textTertiary} mb-3 ml-1 opacity-60`}>Fee Break-up</Text>
                <View className={`${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50'} rounded-2xl p-5 border border-gray-100 dark:border-white/5`}>
                  {/* Table head */}
                  <View className={`flex-row pb-2 mb-1 border-b ${theme === 'dark' ? 'border-white/10' : 'border-gray-200'}`}>
                    <Text className={`flex-1 text-[9px] font-black uppercase tracking-widest ${colors.textTertiary}`}>Description</Text>
                    <Text className={`w-20 text-center text-[9px] font-black uppercase tracking-widest ${colors.textTertiary}`}>Period</Text>
                    <Text className={`w-20 text-right text-[9px] font-black uppercase tracking-widest ${colors.textTertiary}`}>Amount</Text>
                  </View>

                  {/* Fee line */}
                  <View className={`flex-row items-center py-3 border-b border-dashed ${theme === 'dark' ? 'border-white/10' : 'border-gray-200'}`}>
                    <Text className={`flex-1 font-bold text-xs ${colors.text}`} numberOfLines={1}>{payment.type}</Text>
                    <Text className={`w-20 text-center text-[10px] font-bold ${colors.textSecondary}`}>{feePeriod}</Text>
                    <Text className={`w-20 text-right font-black text-xs ${colors.text}`}>₹{billedAmount.toLocaleString('en-IN')}</Text>
                  </View>

                  {/* Totals */}
                  <View className="flex-row justify-between mt-3">
                    <Text className={`text-[10px] font-black uppercase tracking-widest ${colors.textTertiary}`}>Total Billed</Text>
                    <Text className={`text-xs font-black ${colors.text}`}>₹{billedAmount.toLocaleString('en-IN')}</Text>
                  </View>
                  <View className="flex-row justify-between mt-2">
                    <Text className={`text-[10px] font-black uppercase tracking-widest ${colors.textTertiary}`}>Amount Paid</Text>
                    <Text className="text-xs font-black text-green-600">₹{paidAmount.toLocaleString('en-IN')}</Text>
                  </View>
                  <View className="flex-row justify-between mt-2">
                    <Text className={`text-[10px] font-black uppercase tracking-widest ${colors.textTertiary}`}>Balance Due</Text>
                    <Text className={`text-xs font-black ${balanceAmount > 0 ? 'text-red-500' : (theme === 'dark' ? 'text-white' : 'text-gray-900')}`}>
                      ₹{balanceAmount.toLocaleString('en-IN')}
                    </Text>
                  </View>
                  <View className="flex-row justify-between mt-3 pt-3 border-t border-dashed border-gray-200 dark:border-white/10">
                    <Text className={`text-[10px] font-bold ${colors.textTertiary}`}>Due Date</Text>
                    <Text className={`text-[10px] font-bold ${colors.textSecondary}`}>{formatDateLocal(payment.due_date)}</Text>
                  </View>
                </View>
             </View>

             {/* Paper footer: received-by line and paid stamp */}
             <View className="flex-row items-end justify-between mb-6">
                <View>
                  <Text className={`text-[9px] font-black uppercase tracking-widest ${colors.textTertiary}`}>Received by</Text>
                  <View className={`mt-8 w-32 border-b ${theme === 'dark' ? 'border-white/25' : 'border-gray-300'}`} />
                  <Text className={`text-[8px] font-bold mt-1 ${colors.textTertiary}`}>Authorised Signatory</Text>
                </View>
                <View className="bg-green-500/15 px-4 py-2 rounded-xl border-2 border-green-500/40">
                  <Text className="text-green-600 font-black text-[10px] uppercase tracking-widest">Paid</Text>
                </View>
             </View>

             <TouchableOpacity 
                onPress={() => onDownload(payment, 'download')}
                className="bg-brand-gold py-5 rounded-[22px] items-center justify-center flex-row shadow-xl shadow-brand-gold/30 mb-2"
             >
                <MaterialCommunityIcons name="file-pdf-box" size={24} color="white" />
                <Text className="text-white font-black uppercase tracking-[2px] ml-3">Generate Receipt</Text>
             </TouchableOpacity>
          </ScrollView>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
});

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
  const [isTypeDropdownOpen, setIsTypeDropdownOpen] = useState(false);
  const [isLocalLoading, setIsLocalLoading] = useState(false);
  const [feeStructures, setFeeStructures] = useState<any[]>([]);
  const [isProcessingPdf, setIsProcessingPdf] = useState(false);
  const [invoiceModalVisible, setInvoiceModalVisible] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);

  const generateInvoiceHtml = (item: FeeRecord) => `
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
          .amount-label { font-size: 10px; font-weight: 900; color: #B8860B; text-transform: uppercase; letter-spacing: 2px; }
          .amount-value { font-size: 36px; font-weight: 900; color: #A67C00; margin-top: 5px; }
          .paid-stamp { border: 3px solid #10B981; color: #10B981; display: inline-block; padding: 5px 20px; border-radius: 10px; font-weight: 900; transform: rotate(-10deg); position: absolute; top: 100px; right: 80px; font-size: 24px; opacity: 0.5; }
          .footer { margin-top: 60px; text-align: center; font-size: 10px; color: #9CA3AF; border-top: 1px solid #F3F4F6; padding-top: 20px; }
          .contact-info { font-size: 10px; font-weight: 700; color: #4B5563; margin-top: 5px; }
        </style>
      </head>
      <body>
        <div class="paid-stamp">PAID</div>
        <div class="header">
          <div class="logo">H</div>
          <div class="title">CHITHODE HAPPYKIDS</div>
          <div class="subtitle">Official Fee Receipt</div>
          <div class="contact-info">Chithode, Erode | Phone: +91 97877 51430</div>
        </div>
        
        <div class="receipt-box">
          <div class="row">
            <span class="label">Invoice No</span>
            <span class="value">HK-${new Date(item.paid_at || item.date).getFullYear()}${item.id.toString().replace(/[^0-9]/g, '').slice(-4).padStart(4, '0')}</span>
          </div>
          <div class="row">
            <span class="label">Paid Date</span>
            <span class="value">${item.paid_at ? formatDate(item.paid_at) : formatDate(item.date)}</span>
          </div>
          <div class="row" style="margin-top: 20px;">
            <span class="label">Student Name</span>
            <span class="value" style="font-size: 18px;">${item.student_name}</span>
          </div>
          <div class="row">
            <span class="label">Student ID</span>
            <span class="value">${item.student_id}</span>
          </div>
          <div class="row">
            <span class="label">Due Date</span>
            <span class="value">${item.due_date ? formatDate(item.due_date) : (item.date ? formatDate(item.date) : 'N/A')}</span>
          </div>
          <div class="row" style="margin-top: 20px;">
            <span class="label">Payer Name</span>
            <span class="value">${(item as any).payer_name || (item as any).parent_name || (item as any).father_name || '---'}</span>
          </div>
          <div class="row">
            <span class="label">Contact Phone</span>
            <span class="value">${(item as any).phone || '---'}</span>
          </div>
          <div class="row">
            <span class="label">Payment Mode</span>
            <span class="value">${(item as any).payment_mode || '---'}</span>
          </div>
        </div>

        <div class="amount-box">
            <div class="amount-label">Total Amount Paid</div>
            <div class="amount-value">₹${item.amount.toLocaleString('en-IN')}</div>
        </div>

        <div class="footer">
          Computer Generated Receipt • Valid Without Signature • Issued on ${new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
        </div>
      </body>
    </html>
  `;

  const handleInvoiceAction = async (item: FeeRecord, mode: 'view' | 'download') => {
    try {
      setIsProcessingPdf(true);
      
      const student = users.find(u => u.id?.toString() === item.student_id?.toString() || u.studentId === item.student_id);
      const resolvedItem = {
        ...item,
        student_id: student?.studentId || item.student_id,
        parent_name: student?.parentName || student?.fatherName || '',
        due_day: student?.fee_due_day || '05',
        phone: student?.phone || student?.fatherPhone || student?.motherPhone || ''
      };
      
      const html = generateInvoiceHtml(resolvedItem as any);
      
      if (mode === 'view') {
        await Print.printAsync({ html });
      } else {
        const { uri } = await Print.printToFileAsync({ html });
        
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
      
      await refreshFees();
      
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

  const handleConfirmStatus = async (item: any) => {
    try {
      // Close modal first for snappier UI
      setStatusModal({ visible: false, item: null });
      setIsLocalLoading(true);
      const targetStatus = item.status === 'paid' ? 'unpaid' : 'paid';
      
      if (item.id.toString().startsWith('VIRTUAL_')) {
        // Correct logic for virtual items: create new record
        const payload = {
          student_id: item.student_id,
          student_name: item.student_name,
          type: item.type,
          amount: item.amount,
          status: targetStatus,
          date: new Date().toISOString().split('T')[0], // Use today's date for new record
          due_date: item.due_date,
          paid_at: targetStatus === 'paid' ? new Date().toISOString().replace('T', ' ').substring(0, 19) : null,
          payer_name: item.payer_name || null,
          payment_mode: item.payment_mode || null
        };
        await api.post('/fees', payload);
      } else {
        await api.post(`/fees/${item.id}/toggle-status`, {
          amount: item.amount,
          payer_name: item.payer_name || null,
          payment_mode: item.payment_mode || null,
        });
      }

      // Automatically post to income ledger if marked as paid
      const today = new Date().toISOString().split('T')[0];
      const isAdmission = (item.type || '').toLowerCase().includes('admission');
      const txName = isAdmission 
        ? `Admission: ${item.student_name}` 
        : `Monthly Fee: ${item.student_name}`;

      if (targetStatus === 'paid') {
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
                amount: item.amount,
                name: txName,
                date: today
              });
            } else {
              await addTransaction({
                id: Date.now().toString(),
                name: txName,
                amount: item.amount,
                category: 'Fees',
                type: 'income',
                date: today,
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
    
    // Find directory ID if the record has database ID
    const student = users.find(u => u.id?.toString() === item.student_id?.toString() || u.studentId === item.student_id);
    const displayId = student?.studentId || item.student_id;

    return (
      <View 
        style={{ elevation: 3 }}
        className={`mx-6 rounded-[20px] border border-[#E5E7EB] mb-4 overflow-hidden ${theme === 'dark' ? 'bg-[#1E293B] border-gray-800' : 'bg-white'}`}
      >
         <View className="flex-row items-center justify-between p-4">
            <View className="flex-row items-center flex-1">
               <View className={`w-11 h-11 rounded-[15px] items-center justify-center mr-3 ${isOverdue ? 'bg-red-500' : 'bg-[#EEF2FF]'}`}>
                 <MaterialCommunityIcons name="account-school-outline" size={22} color={isOverdue ? 'white' : '#1E3A8A'} />
               </View>
               <View className="flex-1">
                  <Text className="font-black text-[14px] tracking-tight" style={{ color: theme === 'dark' ? '#FFFFFF' : '#111827' }} numberOfLines={1}>{item.student_name}</Text>
                   <View className="flex-row flex-wrap items-center mt-1 gap-x-2">
                      <Text className={`text-[9px] font-black uppercase tracking-widest ${colors.textTertiary}`}>
                           ID: {displayId}
                      </Text>
                      <Text className={`text-[9px] font-black uppercase tracking-widest ${isOverdue ? "text-red-500" : colors.textTertiary}`}>
                           DUE: {formatDate(item.due_date)} {student?.fee_due_day && `(Day ${student.fee_due_day})`}
                      </Text>
                      {item.status === 'paid' && (
                        <Text className={`text-[9px] font-black uppercase tracking-widest text-green-500`}>
                             PAID: {formatDate(item.paid_at || item.date)}
                        </Text>
                      )}
                   </View>
               </View>
            </View>
            
            <TouchableOpacity 
              onPress={() => toggleStatus(item as any)}
              className={`px-4 py-2 rounded-full ml-2 ${item.status?.toLowerCase() === 'paid' ? 'bg-green-500' : 'bg-red-500'}`}
            >
               <Text className="text-[10px] font-black text-white uppercase tracking-widest">
                  {item.status?.toUpperCase()}
               </Text>
            </TouchableOpacity>
         </View>
         
         <View
            className={`p-4 flex-row justify-between items-center border-t ${theme === 'dark' ? 'border-gray-800 bg-[#152347]' : 'border-[#F1F5F9] bg-[#FAFAF8]'}`}
         >
            <View>
               <Text className={`text-[9px] font-black uppercase tracking-widest ${colors.textTertiary} mb-0.5`}>{item.type}</Text>
               <Text className={`font-black text-[22px] tracking-tight ${colors.text}`}>₹{item.amount.toLocaleString()}</Text>
            </View>
                        <View className="flex-row gap-3">
               {(item.status?.toLowerCase() === 'paid') && (
                 <>
                  <TouchableOpacity 
                    onPress={() => { setSelectedInvoice(item); setInvoiceModalVisible(true); }} 
                    className="w-11 h-11 rounded-[15px] bg-white border border-[#E5E7EB] items-center justify-center"
                  >
                    <MaterialCommunityIcons name="eye-outline" size={20} color="#1E3A8A" />
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    onPress={() => handleInvoiceAction(item as any, 'download')} 
                    className="w-11 h-11 rounded-[15px] items-center justify-center"
                    style={{ backgroundColor: '#1E3A8A' }}
                  >
                    <MaterialCommunityIcons name="file-download-outline" size={20} color="white" />
                  </TouchableOpacity>
                 </>
               )}
             </View>
         </View>
         
         {isOverdue && (
            <View className="bg-red-500 py-1 items-center">
                <Text className="text-[9px] font-black text-white uppercase tracking-widest">Delayed Payment</Text>
            </View>
         )}
      </View>
    );
  }, [colors, theme]);

  const ListHeader = useMemo(() => (
    <View className={theme === 'dark' ? 'bg-[#1E293B]' : ''}>
      {/* Header */}
      <View style={{ paddingTop: Math.max(insets.top, 20) }} className="px-6 pb-4">
        <View className="flex-row items-center justify-between">
          <View className="flex-1 mr-4">
            <TouchableOpacity onPress={() => navigation.goBack()} 
              className={`${theme === 'dark' ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'} w-14 h-14 rounded-[18px] items-center justify-center border mb-4`}>
              <MaterialCommunityIcons name="arrow-left" size={24} color={theme === 'dark' ? '#FFF' : '#1E3A8A'} />
            </TouchableOpacity>
            <Text className="text-[11px] font-bold uppercase tracking-[2px]" style={{ color: '#9CA3AF' }}>
              Finance Console
            </Text>
            <Text className={`text-[26px] font-black ${colors.text} tracking-tight mt-1`}>Fee Portal</Text>
            <View
              className="self-start flex-row items-center px-3 py-1.5 rounded-full mt-3"
              style={{ backgroundColor: '#EEF2FF' }}
            >
              <Image
                source={require('../../assets/icons/wallet.png')}
                style={{ width: 12, height: 12 }}
                resizeMode="contain"
              />
              <Text className="text-[10px] font-bold uppercase tracking-widest ml-1.5" style={{ color: '#1E3A8A' }}>
                School Treasury
              </Text>
            </View>
          </View>
          <View
            className="w-16 h-16 rounded-[22px] items-center justify-center border border-[#E5E7EB]"
            style={{ backgroundColor: '#FFFFFF' }}
          >
            <Image
              source={require('../../assets/icons/wallet.png')}
              style={{ width: 34, height: 34 }}
              resizeMode="contain"
            />
          </View>
        </View>
      </View>

      {/* Search & Summary Area */}
      <View className="px-6 mb-8 mt-2">
        <View className="flex-row items-center justify-between mb-5 px-1">
            <Text className={`text-[10px] font-black uppercase tracking-[3px] ${colors.textTertiary} opacity-70`}>Financial Health</Text>
            <View className={`${theme === 'dark' ? 'bg-black/20 border-gray-800' : 'bg-gray-50 border-gray-200'} flex-row items-center border rounded-full px-4 py-1.5 flex-1 ml-10`}>
              <MaterialCommunityIcons name="magnify" size={16} color={colors.textTertiary} />
              <TextInput 
                placeholder="Search..." 
                placeholderTextColor={colors.textTertiary}
                className={`ml-2 flex-1 text-xs font-bold ${colors.text}`}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="overflow-visible">
          <SummaryCard label="COLLECTED" value={`₹${stats.paid.toLocaleString()}`} icon="check-decagram-outline" color="#10B981" colors={colors} theme={theme} />
          <SummaryCard label="OVERDUE" value={`₹${stats.overdue.toLocaleString()}`} icon="clock-alert-outline" color="#EF4444" colors={colors} theme={theme} />
          <SummaryCard label="PENDING" value={`₹${stats.pending.toLocaleString()}`} icon="alert-circle-outline" color="#F59E0B" colors={colors} theme={theme} />
          <SummaryCard label="TOTAL RECORDS" value={stats.count} icon="file-document-outline" color="#1E3A8A" colors={colors} theme={theme} />
        </ScrollView>
      </View>


      {/* Category Selection Dropdown */}
      <View className="px-6 mb-8 mt-2">
        <Text className="text-[10px] font-black uppercase tracking-widest mb-3 opacity-70" style={{ color: '#9CA3AF' }}>Operational Ledger</Text>
        <TouchableOpacity 
          onPress={() => setIsTypeDropdownOpen(true)}
          activeOpacity={0.9}
          className={`${theme === 'dark' ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'} p-4 rounded-[20px] border flex-row items-center justify-between`}
          style={{ elevation: 3 }}
        >
          <View className="flex-row items-center">
            <View className="w-11 h-11 rounded-[15px] items-center justify-center mr-3" style={{ backgroundColor: '#EEF2FF' }}>
              <MaterialCommunityIcons 
                name={activeTab === 'manage' ? 'calendar-month' : (activeTab === 'admission' ? 'account-plus' : 'history')} 
                size={22} 
                color="#1E3A8A" 
              />
            </View>
            <View>
              <Text className="text-[10px] font-black uppercase tracking-widest opacity-70" style={{ color: '#9CA3AF' }}>Current View</Text>
              <Text className={`text-[14px] font-black ${colors.text} tracking-tight`}>
                {activeTab === 'manage' ? 'Monthly Dues' : (activeTab === 'admission' ? 'Admissions' : 'Transaction Log')}
              </Text>
            </View>
          </View>
          <MaterialCommunityIcons name="chevron-down" size={22} color={theme === 'dark' ? '#9CA3AF' : colors.textTertiary} />
        </TouchableOpacity>
      </View>

      {/* Action Line & Month Filter Dropdown */}
      <View className="px-6 mb-6">
        <View className="flex-row justify-between items-center mb-6">
            <Text className={`text-[11px] font-black uppercase tracking-[4px] ${colors.textTertiary} opacity-60`}>{activeTab.toUpperCase()} LEDGER</Text>
            {activeTab === 'admission' && (
              <TouchableOpacity 
                  onPress={() => setEditModal({ visible: true, item: { id: 'NEW', student_id: '', student_name: '', amount: 0, type: activeTab === 'admission' ? 'Admission' : 'Monthly Fee', status: 'unpaid', date: new Date().toISOString().split('T')[0], due_date: new Date().toISOString().split('T')[0] } as any })}
                  className="bg-brand-gold w-14 h-14 rounded-[24px] items-center justify-center shadow-2xl"
                  style={{ elevation: 15 }}
              >
                  <MaterialCommunityIcons name="plus" size={36} color="white" />
              </TouchableOpacity>
            )}
        </View>
        {(activeTab === 'manage' || activeTab === 'history') && (
            <MonthDropdown activeMonth={activeMonth} activeYear={activeYear} onSelectMonth={setActiveMonth} onSelectYear={setActiveYear} colors={colors} theme={theme} />
        )}
      </View>
    </View>
  ), [activeTab, activeMonth, activeYear, colors, theme, stats, searchQuery, isTypeDropdownOpen, insets]);

  return (
    <View style={{ flex: 1, backgroundColor: theme === 'dark' ? '#1E293B' : '#FAFAF8' }}>
      <AuroraBackground />
      <FlatList
        data={activeTab === 'list' ? [] : filteredFees}
        keyExtractor={(item) => item.id}
        renderItem={renderFeeItem}
        ListHeaderComponent={ListHeader}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#1E3A8A"
            colors={["#1E3A8A"]}
            progressBackgroundColor={theme === 'dark' ? '#1E293B' : '#FFFFFF'}
          />
        }
        ListEmptyComponent={activeTab === 'list' ? (
            <View className="px-6">
                {feeStructures.map(f => (
                    <View key={f.id} className={`p-6 rounded-[32px] border mb-4 ${colors.surface} ${colors.border}`}>
                        <Text className={`font-black text-lg ${colors.text}`}>{f.name}</Text>
                        <Text className="text-brand-gold font-black text-2xl">₹{f.amount}</Text>
                    </View>
                ))}
            </View>
        ) : (
            <View className="px-6 py-20 items-center">
                <Text className={`${colors.textTertiary} font-bold`}>No records found</Text>
            </View>
        )}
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
      
      {isTypeDropdownOpen && (
        <Modal visible={isTypeDropdownOpen} transparent animationType="fade">
          <TouchableOpacity 
            activeOpacity={1} 
            onPress={() => setIsTypeDropdownOpen(false)} 
            className="flex-1 bg-black/60 items-center justify-center px-6"
          >
            <View className={`${theme === 'dark' ? 'bg-[#1a1a1a]' : 'bg-white'} w-full rounded-[40px] p-8 shadow-2xl`}>
              <Text className={`text-xl font-black ${colors.text} mb-6 text-center`}>Choose Ledger Category</Text>
              
              {[
                { id: 'manage', label: 'Monthly Fees', icon: 'calendar-month' },
                { id: 'admission', label: 'Admission Fees', icon: 'account-plus' },
                { id: 'history', label: 'Transaction History', icon: 'history' }
              ].map((opt) => (
                <TouchableOpacity
                  key={opt.id}
                  onPress={() => { setActiveTab(opt.id); setIsTypeDropdownOpen(false); }}
                  className={`flex-row items-center p-5 rounded-[24px] mb-3 ${activeTab === opt.id ? 'bg-brand-gold shadow-lg shadow-brand-gold/30' : (theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50')}`}
                >
                  <View className={`w-10 h-10 rounded-xl items-center justify-center mr-4 ${activeTab === opt.id ? 'bg-white/20' : 'bg-brand-gold/10'}`}>
                    <MaterialCommunityIcons name={opt.icon as any} size={22} color={activeTab === opt.id ? 'white' : '#1E3A8A'} />
                  </View>
                  <Text className={`font-black text-base ${activeTab === opt.id ? 'text-white' : colors.text}`}>{opt.label}</Text>
                </TouchableOpacity>
              ))}
              
              <TouchableOpacity 
                onPress={() => setIsTypeDropdownOpen(false)}
                className="mt-4 py-4 rounded-3xl bg-gray-100 dark:bg-gray-800 items-center"
              >
                <Text className="font-black text-gray-500 uppercase tracking-widest text-[10px]">Cancel Selection</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>
      )}

      {(isLocalLoading || isProcessingPdf) && (
          <View className="absolute inset-0 bg-black/40 flex items-center justify-center z-50">
             <ActivityIndicator color="#1E3A8A" size="large" />
             <Text className="text-white font-black mt-4 uppercase tracking-[3px] text-[10px]">Processing Finance Document...</Text>
          </View>
      )}
    </View>
  );
}

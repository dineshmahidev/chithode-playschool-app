import React, { useState, memo, useCallback, useMemo, useEffect } from 'react';
import { View, ScrollView, TouchableOpacity, Alert, FlatList, Platform, ActivityIndicator, Modal, KeyboardAvoidingView, Image } from 'react-native';
import { Text, TextInput } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AuroraBackground from '../../components/ui/AuroraBackground';
import { useAuth, Transaction } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import DateTimePicker from '@react-native-community/datetimepicker';
import api from '../../services/api';
import ChoiceModal from '../../components/ChoiceModal';
import PremiumPopup from '../../components/PremiumPopup';
import Card from '../../components/ui/Card';
import SectionHeader from '../../components/ui/SectionHeader';

interface NavigationProps { navigate: (screen: string) => void; goBack: () => void; }
interface IncomeExpenseScreenProps { navigation: NavigationProps; }

const NAVY_COLOR = '#1E3A8A';

const ScreenHeader = ({
  navigation,
  theme,
  colors,
  onBack,
  backIcon = 'arrow-left',
}: {
  navigation: any;
  theme: string;
  colors: any;
  onBack?: () => void;
  backIcon?: string;
}) => (
  <View className="mb-4">
    <View className="flex-row items-center justify-between px-6 pt-12">
      <View className="flex-1 mr-4">
        <TouchableOpacity
          onPress={onBack || (() => navigation.goBack())}
          className={`${theme === 'dark' ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'} w-12 h-12 rounded-[16px] items-center justify-center border mb-3`}
        >
          <MaterialCommunityIcons name={backIcon as any} size={20} color={theme === 'dark' ? '#FFF' : '#1E3A8A'} />
        </TouchableOpacity>
        <Text className="text-[9px] font-bold uppercase tracking-[2px]" style={{ color: '#9CA3AF' }}>
          Finance Console
        </Text>
        <Text className={`text-[21px] font-black ${colors.text} tracking-tight mt-0.5`}>Finance Hub</Text>
        <View
          className="self-start flex-row items-center px-2.5 py-1 rounded-full mt-2"
          style={{ backgroundColor: '#EEF2FF' }}
        >
          <Image
            source={require('../../assets/icons/maths.webp')}
            style={{ width: 11, height: 11 }}
            resizeMode="contain"
          />
          <Text className="text-[9px] font-bold uppercase tracking-widest ml-1.5" style={{ color: '#1E3A8A' }}>
            Ledger Intelligence
          </Text>
        </View>
      </View>
      <View
        className="w-14 h-14 rounded-[20px] items-center justify-center border border-[#E5E7EB]"
        style={{ backgroundColor: '#FFFFFF' }}
      >
        <Image
          source={require('../../assets/icons/maths.webp')}
          style={{ width: 30, height: 30 }}
          resizeMode="contain"
        />
      </View>
    </View>
  </View>
);

// Compact ledger switcher + right-side duration date picker row.
const TypeSwitcher = ({
  value,
  onChange,
  theme,
  fromDate,
  toDate,
  onOpenDuration,
}: {
  value: 'all' | 'income' | 'expense';
  onChange: (v: 'all' | 'income' | 'expense') => void;
  theme: string;
  fromDate: string;
  toDate: string;
  onOpenDuration: () => void;
}) => {
  const options: Array<{ key: 'all' | 'income' | 'expense'; label: string }> = [
    { key: 'all', label: 'All' },
    { key: 'income', label: 'Income' },
    { key: 'expense', label: 'Expense' },
  ];
  const hasDuration = Boolean(fromDate || toDate);
  const formatShort = (d: string) => {
    const parts = d.split('-');
    return parts.length === 3 ? `${parts[2]}/${parts[1]}` : d;
  };
  const durationLabel = hasDuration
    ? `${fromDate ? formatShort(fromDate) : '...'} - ${toDate ? formatShort(toDate) : '...'}`
    : 'Duration';

  return (
    <View className="flex-row items-center justify-between gap-2">
      <View
        className={`flex-row p-1 rounded-full border ${theme === 'dark' ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'}`}
        style={{ elevation: 2 }}
      >
        {options.map((option) => {
          const active = value === option.key;
          return (
            <TouchableOpacity
              key={option.key}
              onPress={() => onChange(option.key)}
              activeOpacity={0.85}
              className="px-3 py-1.5 rounded-full"
              style={active ? { backgroundColor: NAVY_COLOR } : undefined}
            >
              <Text
                className="text-[9px] font-black uppercase tracking-widest"
                style={{ color: active ? '#FFFFFF' : '#94A3B8' }}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity
        onPress={onOpenDuration}
        activeOpacity={0.85}
        className={`flex-row items-center px-3 py-2 rounded-full border ${
          hasDuration
            ? 'border-[#1E3A8A]'
            : theme === 'dark'
              ? 'bg-[#1E293B] border-gray-800'
              : 'bg-white border-[#E5E7EB]'
        }`}
        style={{
          elevation: 2,
          ...(hasDuration ? { backgroundColor: theme === 'dark' ? 'rgba(30,58,138,0.28)' : '#EEF2FF' } : {}),
        }}
      >
        <MaterialCommunityIcons
          name="calendar-range"
          size={14}
          color={hasDuration ? (theme === 'dark' ? '#93C5FD' : NAVY_COLOR) : '#64748B'}
        />
        <Text
          className="text-[9px] font-black uppercase tracking-widest ml-1.5"
          style={{ color: hasDuration ? (theme === 'dark' ? '#93C5FD' : NAVY_COLOR) : '#64748B' }}
          numberOfLines={1}
        >
          {durationLabel}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const SummaryDashboard = ({ net, totalIncome, totalExpense, colors, theme, onPrint, pdfLoading, rupee }: any) => {
  const isDark = theme === 'dark';
  const positive = net >= 0;

  return (
    <View className="px-6 mb-8">
      {/* Overview card — mirrors the Admin Home "Campus Hub" stat card */}
      <View
        className={`rounded-[24px] border p-5 ${isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'}`}
        style={{
          shadowColor: '#0F172A',
          shadowOpacity: 0.06,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 6 },
          elevation: 5,
        }}
      >
        <View className="flex-row items-center justify-between mb-4">
          <Text className="text-[15px] font-black tracking-tight" style={{ color: NAVY_COLOR }}>
            Finance Overview
          </Text>
          <View className="flex-row items-center">
            <View className="px-2.5 py-1 rounded-full mr-2" style={{ backgroundColor: '#EEF2FF' }}>
              <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: NAVY_COLOR }}>
                Live
              </Text>
            </View>
            <TouchableOpacity
              onPress={onPrint}
              disabled={pdfLoading}
              className="w-9 h-9 rounded-[12px] items-center justify-center"
              style={{ backgroundColor: NAVY_COLOR }}
            >
              {pdfLoading
                ? <ActivityIndicator color="white" size="small" />
                : <MaterialCommunityIcons name="printer-eye" size={18} color="white" />}
            </TouchableOpacity>
          </View>
        </View>

        {/* Income / Expense stat tiles */}
        <View className="flex-row justify-between">
          <View
            className="w-[48%] rounded-[18px] p-3"
            style={{ backgroundColor: isDark ? 'rgba(16,185,129,0.14)' : '#DCFCE7' }}
          >
            <View className="flex-row items-center">
              <View className="w-9 h-9 rounded-[12px] items-center justify-center" style={{ backgroundColor: isDark ? '#0F2A22' : '#FFFFFF' }}>
                <MaterialCommunityIcons name="trending-up" size={20} color="#10B981" />
              </View>
              <View className="ml-2 flex-1">
                <Text className="text-[15px] font-black leading-5" style={{ color: isDark ? '#34D399' : '#15803D' }} numberOfLines={1}>
                  {rupee(totalIncome)}
                </Text>
                <Text className="text-[9px] font-black uppercase tracking-widest mt-0.5" style={{ color: isDark ? '#34D399' : '#15803D' }} numberOfLines={1}>
                  Income
                </Text>
              </View>
            </View>
          </View>

          <View
            className="w-[48%] rounded-[18px] p-3"
            style={{ backgroundColor: isDark ? 'rgba(239,68,68,0.14)' : '#FEE2E2' }}
          >
            <View className="flex-row items-center">
              <View className="w-9 h-9 rounded-[12px] items-center justify-center" style={{ backgroundColor: isDark ? '#2A1517' : '#FFFFFF' }}>
                <MaterialCommunityIcons name="trending-down" size={20} color="#EF4444" />
              </View>
              <View className="ml-2 flex-1">
                <Text className="text-[15px] font-black leading-5" style={{ color: isDark ? '#F87171' : '#B91C1C' }} numberOfLines={1}>
                  {rupee(totalExpense)}
                </Text>
                <Text className="text-[9px] font-black uppercase tracking-widest mt-0.5" style={{ color: isDark ? '#F87171' : '#B91C1C' }} numberOfLines={1}>
                  Expense
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Net position strip */}
        <View
          className={`flex-row items-center justify-between mt-4 pt-4 border-t ${isDark ? 'border-white/5' : 'border-[#F1F5F9]'}`}
        >
          <View className="flex-1 mr-3">
            <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
              Net Position
            </Text>
            <Text
              className="text-[22px] font-black tracking-tight mt-0.5"
              style={{ color: positive ? '#059669' : '#DC2626' }}
              numberOfLines={1}
            >
              {rupee(net)}
            </Text>
          </View>
          <View
            className="w-11 h-11 rounded-[15px] items-center justify-center"
            style={{ backgroundColor: positive ? (isDark ? 'rgba(16,185,129,0.14)' : '#DCFCE7') : (isDark ? 'rgba(239,68,68,0.14)' : '#FEE2E2') }}
          >
            <MaterialCommunityIcons
              name={positive ? 'chart-line-variant' : 'chart-line'}
              size={22}
              color={positive ? '#10B981' : '#EF4444'}
            />
          </View>
        </View>
      </View>
    </View>
  );
};

// ─── Professional Date Picker (Matches App Theme) ──────────────────────────────────
function ProfDatePicker({ label, value, onChange, theme, colors }: {
  label: string; value: string; onChange: (v: string) => void; theme: string; colors: any;
}) {
  const [show, setShow] = useState(false);
  const dateValue = value ? new Date(value) : new Date();

  return (
    <View style={{ flex: 1 }}>
      <Text className={`text-[10px] font-black uppercase tracking-[2px] ${colors.textTertiary} mb-2 ml-1`}>{label}</Text>
      <TouchableOpacity 
        activeOpacity={0.8}
        onPress={() => setShow(true)}
        className={`${theme === 'dark' ? 'bg-[#1e1e1e] border-gray-800' : 'bg-white border-gray-100'} p-4 rounded-2xl border flex-row items-center justify-between`}
      >
        <Text className={`font-black ${value ? colors.text : colors.textTertiary}`}>
          {value || 'Select Date'}
        </Text>
        <MaterialCommunityIcons name="calendar-edit" size={18} color="#1E3A8A" />
      </TouchableOpacity>
      {show && (
        <DateTimePicker
          value={dateValue}
          mode="date"
          display="default"
          onChange={(_, d) => {
            setShow(Platform.OS === 'ios');
            if (d) {
              const year = d.getFullYear();
              const month = String(d.getMonth() + 1).padStart(2, '0');
              const day = String(d.getDate()).padStart(2, '0');
              onChange(`${year}-${month}-${day}`);
            }
          }}
        />
      )}
    </View>
  );
}

const DropdownSelect = ({ label, value, options, onSelect, colors, theme, icon }: any) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <View className="mb-6 overflow-visible">
      <Text className="text-[10px] font-black uppercase tracking-widest mb-2 ml-1" style={{ color: '#9CA3AF' }}>{label}</Text>
      <TouchableOpacity 
        onPress={() => setIsOpen(true)}
        activeOpacity={0.9}
        className={`${theme === 'dark' ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'} p-4 rounded-[20px] border flex-row items-center justify-between`}
        style={{ elevation: 3 }}
      >
        <View className="flex-row items-center">
          <View className={`w-11 h-11 rounded-[15px] items-center justify-center mr-3 ${value === 'income' ? 'bg-[#DCFCE7]' : (value === 'expense' ? 'bg-[#FEE2E2]' : 'bg-[#EEF2FF]')}`}>
            <MaterialCommunityIcons name={icon || "layers-outline"} size={22} color={value === 'income' ? '#10B981' : (value === 'expense' ? '#EF4444' : '#1E3A8A')} />
          </View>
          <View>
            <Text className="text-[9px] font-black uppercase tracking-widest mb-0.5" style={{ color: '#9CA3AF' }}>Current Selection</Text>
            <Text className={`text-[14px] font-black ${value ? colors.text : colors.textTertiary} capitalize tracking-tight`}>{value || 'Select Choice'}</Text>
          </View>
        </View>
        <MaterialCommunityIcons name="chevron-down" size={22} color={theme === 'dark' ? '#9CA3AF' : colors.textTertiary} />
      </TouchableOpacity>

      <Modal visible={isOpen} transparent animationType="fade">
        <TouchableOpacity activeOpacity={1} onPress={() => setIsOpen(false)} className="flex-1 bg-black/60 items-center justify-center px-6">
          <View className={`${theme === 'dark' ? 'bg-[#1E293B]' : 'bg-white'} w-full rounded-[24px] p-5 border border-[#E5E7EB]`}>
            <Text className={`text-[16px] font-black ${colors.text} mb-5 text-center tracking-tight`}>Select Ledger</Text>
            {options.map((opt: any) => (
              <TouchableOpacity
                key={opt.value}
                onPress={() => { onSelect(opt.value); setIsOpen(false); }}
                className={`flex-row items-center p-4 rounded-[16px] mb-3 border ${value === opt.value ? 'border-[#1E3A8A]' : (theme === 'dark' ? 'bg-[#1E293B] border-white/5' : 'bg-gray-50 border-transparent')}`}
                style={value === opt.value ? { backgroundColor: '#EEF2FF' } : undefined}
              >
                <View className={`w-10 h-10 rounded-[13px] items-center justify-center ${value === opt.value ? 'bg-white' : 'bg-[#EEF2FF]'}`}>
                    <MaterialCommunityIcons name={opt.icon} size={20} color="#1E3A8A" />
                </View>
                <Text className={`ml-3 font-black text-[14px] ${value === opt.value ? 'text-[#1E3A8A]' : colors.text} tracking-tight`}>{opt.label}</Text>
                {value === opt.value && (
                    <MaterialCommunityIcons name="check-circle" size={18} color="#1E3A8A" style={{ marginLeft: 'auto' }} />
                )}
              </TouchableOpacity>
            ))}
            
            <TouchableOpacity onPress={() => setIsOpen(false)} className="mt-2 items-center py-3">
                <Text className="font-black uppercase tracking-widest text-[10px]" style={{ color: '#9CA3AF' }}>Cancel Action</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

// ─── Next-Gen Form (Matches AdminAccountScreen Grouped Card UI) ───────────────────────
const NewEntryForm = memo(({ theme, colors, onSubmit, isSubmitting, initialData, onCancel }: {
  theme: string; colors: any; onSubmit: (t: Omit<Transaction, 'id'>) => void; isSubmitting: boolean; 
  initialData?: Transaction | null; onCancel?: () => void;
}) => {
  const isDark = theme === 'dark';
  const [name,     setName]     = useState(initialData?.name || '');
  const [amount,   setAmount]   = useState(initialData?.amount?.toString() || '');
  const [category, setCategory] = useState(initialData?.category || '');
  const [type,     setType]     = useState<'income' | 'expense'>(initialData?.type || 'income');
  const [date,     setDate]     = useState(initialData?.date || (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  })());
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  useEffect(() => {
    if (initialData) {
      setName(initialData.name);
      setAmount(initialData.amount.toString());
      setCategory(initialData.category);
      setType(initialData.type);
      setDate(initialData.date);
    }
  }, [initialData]);

  const handleSubmit = useCallback(() => {
    if (!name.trim() || !amount || !category.trim()) {
      Alert.alert('Missing Fields', 'Please complete the details to post the entry.');
      return;
    }
    onSubmit({
      name:     name.trim(),
      amount:   parseFloat(amount),
      category: category.trim(),
      type,
      date,
    });
    if (!initialData) {
      setName(''); setAmount(''); setCategory('');
    }
  }, [name, amount, category, type, date, onSubmit, initialData]);

  const cardSurface = isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]';
  const rowDividerColor = isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9';

  return (
    <View style={{ flex: 1 }}>
      {/* Channel Selector */}
      <View className="flex-row items-center justify-between mb-3">
        <Text className="text-[16px] font-black tracking-tight" style={{ color: isDark ? '#FFFFFF' : NAVY_COLOR }}>
          Operational Channel
        </Text>
        <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
          Type
        </Text>
      </View>

      <View className="flex-row gap-3 mb-6">
        {([
          { key: 'income' as const, label: 'Income', sub: 'Asset inflow', icon: 'trending-up', tint: '#DCFCE7', accent: '#10B981' },
          { key: 'expense' as const, label: 'Expense', sub: 'Liability outflow', icon: 'trending-down', tint: '#FEE2E2', accent: '#EF4444' },
        ]).map((opt) => {
          const active = type === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              activeOpacity={0.85}
              onPress={() => setType(opt.key)}
              className={`flex-1 rounded-[22px] border p-3.5 flex-row items-center ${
                active ? 'border-[#1E3A8A]' : cardSurface
              }`}
              style={{
                elevation: active ? 4 : 2,
                ...(active ? { backgroundColor: isDark ? 'rgba(30,58,138,0.28)' : '#EEF2FF' } : {}),
              }}
            >
              <View
                className="w-10 h-10 rounded-[14px] items-center justify-center mr-3"
                style={{ backgroundColor: opt.tint }}
              >
                <MaterialCommunityIcons name={opt.icon as any} size={20} color={opt.accent} />
              </View>
              <View className="flex-1">
                <Text
                  className="text-[13px] font-black tracking-tight"
                  style={{ color: active ? (isDark ? '#FFFFFF' : NAVY_COLOR) : (isDark ? '#E2E8F0' : '#334155') }}
                  numberOfLines={1}
                >
                  {opt.label}
                </Text>
                <Text className="text-[10px] font-bold mt-0.5" style={{ color: '#9CA3AF' }} numberOfLines={1}>
                  {opt.sub}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Grouped Entry Details Card (AdminAccount style) */}
      <View className="flex-row items-center justify-between mb-3">
        <Text className="text-[16px] font-black tracking-tight" style={{ color: isDark ? '#FFFFFF' : NAVY_COLOR }}>
          Ledger Details
        </Text>
        <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
          Required
        </Text>
      </View>

      <View
        className={`${cardSurface} rounded-[24px] border overflow-hidden mb-6`}
        style={{
          shadowColor: '#0F172A',
          shadowOpacity: 0.05,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 4 },
          elevation: 3,
        }}
      >
        {/* Row 1: Description */}
        <View className="p-4 flex-row items-center border-b" style={{ borderBottomColor: rowDividerColor }}>
          <View className="w-11 h-11 rounded-[15px] items-center justify-center" style={{ backgroundColor: '#EEF2FF' }}>
            <MaterialCommunityIcons name="text-box-search-outline" size={21} color={NAVY_COLOR} />
          </View>
          <View className="flex-1 ml-3">
            <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
              Audit Description
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Ex: Term Fees, Salary..."
              placeholderTextColor={isDark ? '#475569' : '#9CA3AF'}
              className={`text-[14px] font-black ${colors.text} tracking-tight p-0 mt-0.5`}
            />
          </View>
        </View>

        {/* Row 2: Amount */}
        <View className="p-4 flex-row items-center border-b" style={{ borderBottomColor: rowDividerColor }}>
          <View
            className="w-11 h-11 rounded-[15px] items-center justify-center"
            style={{ backgroundColor: type === 'income' ? '#DCFCE7' : '#FEE2E2' }}
          >
            <MaterialCommunityIcons
              name="currency-inr"
              size={22}
              color={type === 'income' ? '#10B981' : '#EF4444'}
            />
          </View>
          <View className="flex-1 ml-3">
            <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
              Amount (₹)
            </Text>
            <TextInput
              value={amount}
              onChangeText={setAmount}
              placeholder="0.00"
              keyboardType="numeric"
              placeholderTextColor={isDark ? '#475569' : '#9CA3AF'}
              className={`text-[17px] font-black ${type === 'income' ? 'text-green-600' : 'text-red-500'} tracking-tight p-0 mt-0.5`}
            />
          </View>
        </View>

        {/* Row 3: Classification */}
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => setShowCategoryModal(true)}
          className="p-4 flex-row items-center border-b"
          style={{ borderBottomColor: rowDividerColor }}
        >
          <View className="w-11 h-11 rounded-[15px] items-center justify-center" style={{ backgroundColor: '#FEF3C7' }}>
            <MaterialCommunityIcons name="layers-triple-outline" size={21} color="#B45309" />
          </View>
          <View className="flex-1 ml-3">
            <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
              Classification
            </Text>
            <Text className={`text-[14px] font-black tracking-tight mt-0.5 ${category ? colors.text : colors.textTertiary}`}>
              {category || 'Select category'}
            </Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={20} color="#CBD5E1" />
        </TouchableOpacity>

        {/* Row 4: Audit Date */}
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => setShowDatePicker(true)}
          className="p-4 flex-row items-center"
        >
          <View className="w-11 h-11 rounded-[15px] items-center justify-center" style={{ backgroundColor: '#DBEAFE' }}>
            <MaterialCommunityIcons name="calendar-edit" size={21} color={NAVY_COLOR} />
          </View>
          <View className="flex-1 ml-3">
            <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
              Audit Date
            </Text>
            <Text className={`text-[14px] font-black tracking-tight mt-0.5 ${date ? colors.text : colors.textTertiary}`}>
              {date || 'Select Date'}
            </Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={20} color="#CBD5E1" />
        </TouchableOpacity>
      </View>

      {showDatePicker && (
        <DateTimePicker
          value={date ? new Date(date) : new Date()}
          mode="date"
          display="default"
          onChange={(_, d) => {
            setShowDatePicker(Platform.OS === 'ios');
            if (d) {
              const year = d.getFullYear();
              const month = String(d.getMonth() + 1).padStart(2, '0');
              const day = String(d.getDate()).padStart(2, '0');
              setDate(`${year}-${month}-${day}`);
            }
          }}
        />
      )}

      <ChoiceModal
        visible={showCategoryModal}
        onClose={() => setShowCategoryModal(false)}
        title="Entry Classification"
        message="Select the strategic audit group for this ledger transaction."
        iconName="layers-triple"
        accentColor="#1E3A8A"
        options={[
          { label: 'Staff Salaries', icon: 'account-cash', onPress: () => setCategory('Salaries') },
          { label: 'Fees Revenue', icon: 'school-outline', onPress: () => setCategory('Fees') },
          { label: 'Utility & Maint', icon: 'hammer-wrench', onPress: () => setCategory('Maintenance') },
          { label: 'Infrastructure', icon: 'office-building-marker', onPress: () => setCategory('Infrastructure') },
          { label: 'Office Stationery', icon: 'pencil-ruler', onPress: () => setCategory('Stationery') },
          { label: 'Other Audit', icon: 'dots-horizontal-circle', onPress: () => setCategory('Miscellaneous') },
        ]}
      />

      {/* Primary Action */}
      <TouchableOpacity
        onPress={handleSubmit}
        disabled={isSubmitting}
        activeOpacity={0.9}
        className="rounded-[20px] overflow-hidden"
        style={{ elevation: 4, backgroundColor: NAVY_COLOR }}
      >
        {isSubmitting ? (
          <View className="py-4 items-center justify-center">
            <ActivityIndicator color="white" />
          </View>
        ) : (
          <View className="py-4 items-center justify-center flex-row">
            <MaterialCommunityIcons name={initialData ? 'shield-sync-outline' : 'plus-circle-outline'} size={20} color="#FFFFFF" />
            <Text className="text-white font-black text-[14px] ml-2 tracking-tight">
              {initialData ? 'Authorize Update' : 'Publish Entry'}
            </Text>
          </View>
        )}
      </TouchableOpacity>

      {initialData && (
        <TouchableOpacity onPress={onCancel} className="mt-4 items-center py-2">
          <Text className={`font-black ${colors.textTertiary} text-[10px] uppercase tracking-widest`}>
            Discard Changes
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
});

// ─── Daily Log Item (Matches Attendance Log Style) ───────────────────────────────────
const TxItemComponent = ({ item, theme, colors, onDelete, onEdit, onPrint }: { 
    item: Transaction; 
    theme: string; 
    colors: any; 
    onDelete: (id: string) => void; 
    onEdit: (t: Transaction) => void; 
    onPrint?: (t: Transaction, mode: 'view' | 'download') => void; 
}) => {
    const isFee = item.category === 'Fees';
    let displayTitle = item.name;
    let feeTypeTag = '';

    if (isFee) {
        if (item.name.toLowerCase().startsWith('admission:')) {
            displayTitle = item.name.split(':')[1]?.trim() || item.name;
            feeTypeTag = 'ADMISSION';
        } else if (item.name.toLowerCase().startsWith('monthly fee:')) {
            displayTitle = item.name.split(':')[1]?.trim() || item.name;
            feeTypeTag = 'MONTHLY';
        }
    }

    return (
    <TouchableOpacity 
        activeOpacity={0.9} 
        onPress={() => onEdit(item)}
        style={{ elevation: 3 }}
        className={`${theme === 'dark' ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'} p-4 mb-3 border rounded-[20px] relative overflow-hidden`}
    >
        <View className="flex-row items-center justify-between">
            <View className="flex-row items-center flex-1">
                <View className={`${item.type === 'income' ? 'bg-green-500' : 'bg-red-500'} w-11 h-11 rounded-[15px] items-center justify-center mr-3 relative`}>
                    <MaterialCommunityIcons name={item.type === 'income' ? 'arrow-down-bold-circle-outline' : 'arrow-up-bold-circle-outline'} size={24} color="white" />
                </View>
                <View className="flex-1">
                    <Text className={`font-black ${colors.text} text-[14px] tracking-tight mb-1`} numberOfLines={1}>{displayTitle}</Text>
                    <View className="flex-row items-center flex-wrap">
                        {feeTypeTag ? (
                            <View className="px-2 py-0.5 rounded-md mr-2" style={{ backgroundColor: '#FEF3C7' }}>
                                <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: '#B45309' }}>{feeTypeTag}</Text>
                            </View>
                        ) : (
                            <View className={`px-2 py-0.5 rounded-md mr-2 ${item.type === 'income' ? 'bg-green-100 dark:bg-green-500/20' : 'bg-red-100 dark:bg-red-500/20'}`}>
                                <Text className={`text-[9px] font-black uppercase tracking-widest ${item.type === 'income' ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}`}>{item.category}</Text>
                            </View>
                        )}
                        <Text className={`text-[10px] font-black uppercase tracking-widest ${colors.textTertiary}`}>{item.date}</Text>
                    </View>
                </View>
            </View>
            
            <View className="items-end ml-3">
                <Text className={`font-black text-[18px] tracking-tight ${item.type === 'income' ? 'text-green-600' : 'text-red-500'}`}>
                    {item.type === 'income' ? '+' : '-'} ₹{item.amount.toLocaleString()}
                </Text>
                <View className="flex-row mt-2.5 gap-2">
                    <TouchableOpacity 
                        onPress={() => onEdit(item)} 
                        className="w-9 h-9 bg-gray-100 dark:bg-white/10 rounded-[12px] items-center justify-center border border-gray-200 dark:border-white/10"
                    >
                        <MaterialCommunityIcons name="pencil-outline" size={16} color={theme === 'dark' ? '#9CA3AF' : '#4B5563'} />
                    </TouchableOpacity>
                    <TouchableOpacity 
                        onPress={() => onDelete(item.id)} 
                        className="w-9 h-9 bg-red-500/10 rounded-[12px] items-center justify-center border border-red-500/20"
                    >
                        <MaterialCommunityIcons name="trash-can-outline" size={16} color="#EF4444" />
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    </TouchableOpacity>
    );
};

const TxItem = memo(TxItemComponent);

export default function IncomeExpenseScreen({ navigation }: IncomeExpenseScreenProps) {
  const { transactions, addTransaction, deleteTransaction, updateTransaction, users, fees, fetchData } = useAuth();
  const { theme, colors } = useTheme();
  const insets = useSafeAreaInsets();

  const [activeTab,    setActiveTab]    = useState<'history' | 'entry'>('history');
  const [editingItem,  setEditingItem]  = useState<Transaction | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fromDate,     setFromDate]     = useState('');
  const [toDate,       setToDate]       = useState('');
  const [showDurationModal, setShowDurationModal] = useState(false);
  const [typeFilter,   setTypeFilter]   = useState<'all' | 'income' | 'expense'>('all');
  const [pdfLoading,   setPdfLoading]   = useState(false);

  const generateInvoiceHtml = (item: any) => `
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
          <div class="row"><span class="label">Payment Date</span><span class="value">${item.date}</span></div>
          <div class="row" style="margin-top: 20px;"><span class="label">Reference</span><span class="value" style="font-size: 18px;">${item.name}</span></div>
          <div class="row"><span class="label">Classification</span><span class="value">${item.category}</span></div>
        </div>
        <div class="amount-box">
            <div class="amount-value">₹${item.amount.toLocaleString('en-IN')}</div>
        </div>
        <div class="footer">Computer Generated Document • Issued on ${new Date().toLocaleDateString()}</div>
      </body>
    </html>
  `;

  const handleInvoiceAction = async (item: Transaction, mode: 'view' | 'download') => {
    try {
      setPdfLoading(true);
      const html = generateInvoiceHtml(item);
      if (mode === 'view') {
        await Print.printAsync({ html });
      } else {
        const { uri } = await Print.printToFileAsync({ html });
        await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
      }
    } catch (err) {
      Alert.alert('PDF Error', 'Action could not be completed.');
    } finally {
      setPdfLoading(false);
    }
  };

  const filtered = useMemo(() => {
    let list = [...transactions];
    if (typeFilter !== 'all') list = list.filter(t => t.type === typeFilter);
    if (fromDate) list = list.filter(t => t.date >= fromDate);
    if (toDate)   list = list.filter(t => t.date <= toDate);
    return list.sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, typeFilter, fromDate, toDate]);

  const [statusModal, setStatusModal] = useState({ visible: false, title: '', message: '', type: 'info' as 'success' | 'info' | 'error' | 'action' });

  const totalIncome  = useMemo(() => filtered.filter(t => t.type === 'income').reduce((s, t)  => s + parseFloat(t.amount as any || 0), 0), [filtered]);
  const totalExpense = useMemo(() => filtered.filter(t => t.type === 'expense').reduce((s, t) => s + parseFloat(t.amount as any || 0), 0), [filtered]);
  const net          = totalIncome - totalExpense;

  const handleApplyAction = useCallback(async (data: Omit<Transaction, 'id'>) => {
    setIsSubmitting(true);
    try {
      if (editingItem) {
        await updateTransaction(editingItem.id, data);
        setStatusModal({
          visible: true,
          title: 'Updated ✅',
          message: 'The transaction record has been successfully updated in the school audit log.',
          type: 'success'
        });
      } else {
        await addTransaction({ ...data, id: Date.now().toString() });
        setStatusModal({
          visible: true,
          title: 'Posted 🚀',
          message: 'New transaction has been recorded and verified in the ledger.',
          type: 'success'
        });
      }
      setEditingItem(null);
      setActiveTab('history');
    } catch (err) {
      console.error('Transaction Action Error:', err);
      setStatusModal({
        visible: true,
        title: 'Error ❌',
        message: 'Failed to save the transaction to the database. Please check your connection.',
        type: 'error'
      });
    } finally {
      setIsSubmitting(false);
    }
  }, [addTransaction, updateTransaction, editingItem]);

  const handleDelete = useCallback((id: string) => {
    Alert.alert('Delete Record?', 'Are you sure you want to remove this entry from the database? 🗑️', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try {
          await deleteTransaction(id);
          Alert.alert('Deleted', 'Record removed successfully.');
        } catch (err) {
          Alert.alert('Error', 'Failed to delete record.');
        }
      }},
    ]);
  }, [deleteTransaction]);

  const handleEdit = useCallback((t: Transaction) => {
    setEditingItem(t);
    setActiveTab('entry');
  }, []);

  const generatePDF = useCallback(async () => {
    setPdfLoading(true);
    const html = `
      <html><body style="font-family: sans-serif; padding: 40px; color: #1F2937;">
        <h1 style="color:#1E3A8A; text-align:center; font-size:32px; font-weight:900;">Academic Financial Audit</h1>
        <hr style="border:0; border-top:2px solid #E5E7EB; margin:20px 0;"/>
        <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:20px; margin:40px 0;">
          <div style="background:#f0fdf4; padding:24px; border-radius:16px; border:1px solid #bbf7d0; text-align:center;">
            <div style="font-size:10px; font-weight:900; color:#166534; text-transform:uppercase; letter-spacing:2px;">Total Income</div>
            <div style="font-size:24px; font-weight:900; color:#14532D; margin-top:8px;">₹${totalIncome.toLocaleString()}</div>
          </div>
          <div style="background:#fef2f2; padding:24px; border-radius:16px; border:1px solid #fecaca; text-align:center;">
             <div style="font-size:10px; font-weight:900; color:#991b1b; text-transform:uppercase; letter-spacing:2px;">Total Expense</div>
             <div style="font-size:24px; font-weight:900; color:#7f1d1d; margin-top:8px;">₹${totalExpense.toLocaleString()}</div>
          </div>
          <div style="background:#FAFAF8; padding:24px; border-radius:16px; border:1px solid #FEF3C7; text-align:center;">
             <div style="font-size:10px; font-weight:900; color:#B8860B; text-transform:uppercase; letter-spacing:2px;">Net Balance</div>
             <div style="font-size:24px; font-weight:900; color:#A67C00; margin-top:8px;">₹${net.toLocaleString()}</div>
          </div>
        </div>
        <table style="width:100%; border-collapse:collapse; margin-top:40px;">
          <tr style="background:#F9FAFB; text-align:left; border-bottom:2px solid #E5E7EB;">
            <th style="padding:16px; font-size:10px; font-weight:900; color:#9CA3AF; text-transform:uppercase;">Date</th>
            <th style="padding:16px; font-size:10px; font-weight:900; color:#9CA3AF; text-transform:uppercase;">Description</th>
            <th style="padding:16px; font-size:10px; font-weight:900; color:#9CA3AF; text-transform:uppercase;">Type</th>
            <th style="padding:16px; font-size:10px; font-weight:900; color:#9CA3AF; text-transform:uppercase; text-align:right;">Amount</th>
          </tr>
          ${filtered.map(t => `<tr style="border-bottom:1px solid #F3F4F6;">
            <td style="padding:16px; font-weight:700;">${t.date}</td>
            <td style="padding:16px; font-weight:700;">${t.name}<br/><span style="font-size:10px; color:#9CA3AF; font-weight:400;">${t.category.toUpperCase()}</span></td>
            <td style="padding:16px; font-weight:900; color:${t.type === 'income' ? '#10B981' : '#EF4444'};">${t.type.toUpperCase()}</td>
            <td style="padding:16px; font-weight:900; text-align:right;">₹${t.amount.toLocaleString()}</td>
          </tr>`).join('')}
        </table>
        <div style="margin-top:60px; text-align:center; font-size:10px; color:#9CA3AF; font-weight:900; letter-spacing:2px; text-transform:uppercase;">
           Official Institutional Document • Generated ${new Date().toLocaleDateString()}
        </div>
      </body></html>`;
    try {
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri);
    } catch { Alert.alert('Error', 'Audit report generation failed.'); }
    finally { setPdfLoading(false); }
  }, [filtered, totalIncome, totalExpense, net]);

  const rupee = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

  const openEntryForm = () => {
    setEditingItem(null);
    setActiveTab('entry');
  };

  const closeEntryForm = () => {
    setEditingItem(null);
    setActiveTab('history');
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme === 'dark' ? '#1E293B' : '#FAFAF8' }}>
      <AuroraBackground />
      
      {activeTab === 'history' ? (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={({item}) => (
            <View className="px-6">
                <TxItem item={item} theme={theme} colors={colors} onDelete={handleDelete} onEdit={handleEdit} onPrint={handleInvoiceAction} />
            </View>
          )}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 100 }}
          ListHeaderComponent={
            <View>
               <ScreenHeader navigation={navigation} theme={theme} colors={colors} />
               <View className="px-6 mb-4">
                 <TypeSwitcher
                   value={typeFilter}
                   onChange={setTypeFilter}
                   theme={theme}
                   fromDate={fromDate}
                   toDate={toDate}
                   onOpenDuration={() => setShowDurationModal(true)}
                 />
               </View>
               <SummaryDashboard 
                  net={net} 
                  totalIncome={totalIncome} 
                  totalExpense={totalExpense} 
                  colors={colors} 
                  theme={theme} 
                  onPrint={generatePDF} 
                  pdfLoading={pdfLoading} 
                  rupee={rupee} 
               />

               <View className="px-6 mb-4">
                  <SectionHeader
                    title="Transaction Logs"
                    trailing={<Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>Audit Trail</Text>}
                  />
               </View>
            </View>
          }
          ListEmptyComponent={
            <View className="items-center py-24 opacity-30 px-6">
               <View className="bg-gray-100 dark:bg-white/5 p-12 rounded-[50px] mb-8">
                  <MaterialCommunityIcons name="database-off-outline" size={80} color={colors.textTertiary} />
               </View>
               <Text className={`font-black uppercase tracking-[5px] ${colors.textTertiary} text-center text-sm px-10`}>NO FINANCIAL DATA RETRIEVED</Text>
            </View>
          }
        />
      ) : (
        <View style={{ flex: 1, backgroundColor: theme === 'dark' ? '#1E293B' : '#FAFAF8' }}>
          <AuroraBackground />
          <ScrollView
            showsVerticalScrollIndicator={false}
            className="flex-1"
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 100 }}
          >
            {/* AdminAccount-style Header */}
            <View
              style={{
                paddingTop: Math.max(insets.top, 20),
                paddingHorizontal: 24,
                paddingBottom: 20,
              }}
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-1 mr-4">
                  <Text className="text-[11px] font-bold uppercase tracking-[2px]" style={{ color: '#9CA3AF' }}>
                    Finance Console
                  </Text>
                  <Text
                    className="text-[26px] font-black tracking-tight mt-1"
                    style={{ color: theme === 'dark' ? '#FFFFFF' : NAVY_COLOR }}
                    numberOfLines={1}
                  >
                    {editingItem ? 'Update Entry' : 'New Entry'}
                  </Text>

                  <View
                    className="self-start flex-row items-center px-3 py-1.5 rounded-full mt-3"
                    style={{ backgroundColor: theme === 'dark' ? 'rgba(30,58,138,0.35)' : '#EEF2FF' }}
                  >
                    <MaterialCommunityIcons
                      name={editingItem ? 'pencil-outline' : 'plus-circle-outline'}
                      size={12}
                      color={theme === 'dark' ? '#93C5FD' : NAVY_COLOR}
                    />
                    <Text
                      className="text-[10px] font-bold uppercase tracking-widest ml-1.5"
                      style={{ color: theme === 'dark' ? '#93C5FD' : NAVY_COLOR }}
                    >
                      {editingItem ? 'Edit Record' : 'Ledger Entry'}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={closeEntryForm}
                  activeOpacity={0.85}
                  accessibilityLabel="Close entry form"
                  className={`w-12 h-12 rounded-[16px] items-center justify-center border ${
                    theme === 'dark' ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'
                  }`}
                >
                  <MaterialCommunityIcons name="close" size={22} color={theme === 'dark' ? '#FFFFFF' : NAVY_COLOR} />
                </TouchableOpacity>
              </View>
            </View>

            <View className="px-6">
              <NewEntryForm
                theme={theme}
                colors={colors}
                onSubmit={handleApplyAction}
                isSubmitting={isSubmitting}
                initialData={editingItem}
                onCancel={closeEntryForm}
              />
            </View>
          </ScrollView>
        </View>
      )}

      {/* Floating add-entry button (client request) */}
      {activeTab === 'history' && (
        <TouchableOpacity
          onPress={openEntryForm}
          activeOpacity={0.9}
          accessibilityLabel="Add income or expense entry"
          style={{
            position: 'absolute',
            right: 24,
            bottom: Math.max(insets.bottom, 16) + 16,
            width: 60,
            height: 60,
            borderRadius: 22,
            backgroundColor: NAVY_COLOR,
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 30,
            elevation: 12,
            shadowColor: NAVY_COLOR,
            shadowOpacity: 0.35,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 8 },
          }}
        >
          <MaterialCommunityIcons name="plus" size={30} color="#FFFFFF" />
        </TouchableOpacity>
      )}

       {(isSubmitting || pdfLoading) && (
          <View className="absolute inset-0 bg-black/60 items-center justify-center z-50">
             <View className="bg-white dark:bg-[#1E293B] p-10 rounded-[40px] items-center shadow-2xl">
                <ActivityIndicator color="#1E3A8A" size="large" />
                <Text className="text-gray-900 dark:text-white font-black mt-6 uppercase tracking-[4px] text-[10px]">Processing Protocol...</Text>
             </View>
          </View>
      )}

      <Modal visible={showDurationModal} transparent animationType="fade" onRequestClose={() => setShowDurationModal(false)}>
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setShowDurationModal(false)}
          className="flex-1 bg-black/60 items-center justify-center px-6"
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={() => {}}
            className={`${theme === 'dark' ? 'bg-[#1E293B]' : 'bg-white'} w-full rounded-[28px] p-5`}
            style={{
              elevation: 20,
              shadowColor: '#0F172A',
              shadowOpacity: 0.16,
              shadowRadius: 20,
              shadowOffset: { width: 0, height: 8 },
            }}
          >
            <View className="flex-row items-center justify-between mb-4">
              <View>
                <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
                  Filter Ledger
                </Text>
                <Text className={`text-[16px] font-black ${colors.text} tracking-tight mt-0.5`}>
                  Duration Date Picker
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowDurationModal(false)}
                className={`w-9 h-9 rounded-[12px] items-center justify-center ${theme === 'dark' ? 'bg-white/10' : 'bg-gray-100'}`}
              >
                <MaterialCommunityIcons name="close" size={18} color={theme === 'dark' ? '#FFFFFF' : '#475569'} />
              </TouchableOpacity>
            </View>

            <View className="flex-row gap-3 mb-5">
              <ProfDatePicker label="FROM" value={fromDate} onChange={setFromDate} theme={theme} colors={colors} />
              <ProfDatePicker label="TO" value={toDate} onChange={setToDate} theme={theme} colors={colors} />
            </View>

            <View className="flex-row items-center gap-3">
              {(fromDate || toDate) && (
                <TouchableOpacity
                  onPress={() => { setFromDate(''); setToDate(''); }}
                  className="flex-1 py-3.5 rounded-[16px] border border-red-500/20 bg-red-500/10 flex-row items-center justify-center"
                >
                  <MaterialCommunityIcons name="refresh" size={16} color="#EF4444" />
                  <Text className="ml-1.5 text-[10px] font-black uppercase tracking-widest" style={{ color: '#EF4444' }}>
                    Clear
                  </Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={() => setShowDurationModal(false)}
                className="flex-1 py-3.5 rounded-[16px] items-center justify-center"
                style={{ backgroundColor: NAVY_COLOR }}
              >
                <Text className="text-white text-[10px] font-black uppercase tracking-widest">
                  Apply
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      <PremiumPopup
        visible={statusModal.visible}
        title={statusModal.title}
        message={statusModal.message}
        type={statusModal.type}
        onClose={() => setStatusModal({ ...statusModal, visible: false })}
        buttonText="Acknowledge"
      />
    </View>
  );
}

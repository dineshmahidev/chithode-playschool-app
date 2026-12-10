import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { View, ScrollView, TouchableOpacity, Alert, Modal, ActivityIndicator, KeyboardAvoidingView, Platform, FlatList, Animated, Easing, Image } from 'react-native';
import { Text, TextInput } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '../../services/api';
import AuroraBackground from '../../components/ui/AuroraBackground';

const NAVY = '#1E3A8A';

// ── Sticker PNG icons (assets/icons) ──
const PNG_ICONS: Record<string, any> = {
  calendar: require('../../assets/icons/calendar.webp'),
  noteBook: require('../../assets/icons/note-book.webp'),
  painting: require('../../assets/icons/painting.webp'),
  education: require('../../assets/icons/education.webp'),
  maths: require('../../assets/icons/maths.webp'),
  kindergarten: require('../../assets/icons/kindergarten.webp'),
  player: require('../../assets/icons/player.webp'),
  team: require('../../assets/icons/team.webp'),
  family: require('../../assets/icons/family.webp'),
};

// Render sticker PNG when available, else vector icon
const ActivityIcon = ({ name, size = 18, color = 'white' }: { name?: string; size?: number; color?: string }) => {
  const png = name ? PNG_ICONS[name] : null;
  if (png) return <Image source={png} style={{ width: size, height: size }} resizeMode="contain" />;
  return <MaterialCommunityIcons name={(name || 'book-outline') as any} size={size} color={color} />;
};

const DAYS = [
  { label: 'Monday', index: 0 },
  { label: 'Tuesday', index: 1 },
  { label: 'Wednesday', index: 2 },
  { label: 'Thursday', index: 3 },
  { label: 'Friday', index: 4 },
  { label: 'Saturday', index: 5 }
];

// ─── Custom Time Picker (Drum Roller Style) ──────────────────────────────────
const DrumColumn = ({ options, value, onSelect }: any) => (
  <View className="h-44 w-20 overflow-hidden">
    <FlatList
      data={options}
      keyExtractor={(item) => item.toString()}
      showsVerticalScrollIndicator={false}
      snapToInterval={44}
      contentContainerStyle={{ paddingVertical: 66 }}
      renderItem={({ item }) => (
        <TouchableOpacity 
          onPress={() => onSelect(item)}
          className="h-11 items-center justify-center"
        >
          <Text className={`text-2xl font-black ${value === item ? 'text-indigo-500 scale-125' : 'text-gray-300 dark:text-gray-700 opacity-40'}`}>
            {item.toString().padStart(2, '0')}
          </Text>
        </TouchableOpacity>
      )}
    />
  </View>
);

const TimeSelector = ({ visible, onClose, onConfirm, initialTime, title }: any) => {
  const [h, setH] = useState(initialTime?.split(':')[0] || '09');
  const [m, setM] = useState(initialTime?.split(':')[1]?.split(' ')[0] || '00');
  const [p, setP] = useState(initialTime?.split(' ')[1] || 'AM');

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View className="flex-1 bg-black/80 items-center justify-center px-6">
        <View className={`bg-white dark:bg-[#1E293B] w-full rounded-[24px] p-6 shadow-2xl overflow-hidden border border-[#E5E7EB] dark:border-white/10`}>
          <View className="absolute top-0 right-0 opacity-5">
             <MaterialCommunityIcons name="clock-digital" size={120} color={NAVY} />
          </View>
          <Text className="text-[16px] font-black text-gray-900 dark:text-white mb-5 text-center tracking-tight">{title}</Text>
          
          <View className="flex-row items-center justify-center bg-gray-50 dark:bg-black/20 rounded-[32px] p-4 border border-gray-100 dark:border-white/5">
            <DrumColumn options={Array.from({length: 12}, (_, i) => i + 1)} value={parseInt(h)} onSelect={(v: any) => setH(v.toString())} />
            <Text className="text-3xl font-black text-indigo-500 mx-2">:</Text>
            <DrumColumn options={['00', '15', '30', '45']} value={m} onSelect={setM} />
            <View className="ml-4 gap-2">
              {['AM', 'PM'].map(opt => (
                <TouchableOpacity 
                  key={opt}
                  onPress={() => setP(opt)}
                className={`px-3 py-1.5 rounded-xl border ${p === opt ? 'border-[#1E3A8A]' : 'border-gray-100 dark:border-white/10'}`}
                style={p === opt ? { backgroundColor: NAVY } : {}}
              >
                <Text className={`font-black text-[11px] ${p === opt ? 'text-white' : 'text-gray-400'}`}>{opt}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View className="flex-row mt-6" style={{ columnGap: 10 }}>
             <TouchableOpacity onPress={onClose} className="flex-1 py-3.5 rounded-[16px] border border-gray-100 dark:border-white/10 items-center">
                <Text className="font-black text-gray-400 uppercase tracking-widest text-[11px]">Cancel</Text>
             </TouchableOpacity>
             <TouchableOpacity 
                onPress={() => onConfirm(`${h.toString().padStart(2,'0')}:${m} ${p}`)} 
                className="flex-[1.5] py-3.5 rounded-[16px] items-center"
                style={{ backgroundColor: NAVY }}
             >
                <Text className="text-white font-black uppercase tracking-widest text-[11px]">Set Time</Text>
             </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default function TimetableScreen({ navigation }: any) {
  const { user, fetchData } = useAuth();
  const { colors, theme: appTheme } = useTheme();
  const insets = useSafeAreaInsets();
  const isDark = appTheme === 'dark';

  const todayIdx = new Date().getDay() === 0 ? 0 : new Date().getDay() - 1;
  const [selectedDayIdx, setSelectedDayIdx] = useState(todayIdx > 5 ? 0 : todayIdx);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingSlot, setEditingSlot] = useState<any>(null);
  
  const [startTime, setStartTime] = useState('09:00 AM');
  const [endTime, setEndTime] = useState('10:00 AM');
  const [activity, setActivity] = useState('');
  const [room, setRoom] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('noteBook');
  const [selectedColor, setSelectedColor] = useState('bg-indigo-500');

  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  
  // ICONS — sticker images + vector fallbacks
  const ICONS = ['noteBook','painting','education','maths','kindergarten','player','team','family','calendar','book-outline','brush-outline','music-note-outline','flask-outline','palette-outline','translate','calculator-variant-outline','basketball','image-multiple-outline','emoticon-happy-outline','toy-brick-outline','puzzle-outline'];

  const COLORS = [
    { name: 'Indigo', class: 'bg-indigo-500', hex: '#6366F1' },
    { name: 'Blue', class: 'bg-blue-500', hex: '#3B82F6' },
    { name: 'Gold', class: 'bg-amber-500', hex: '#1E3A8A' },
    { name: 'Red', class: 'bg-red-500', hex: '#EF4444' },
    { name: 'Orange', class: 'bg-orange-500', hex: '#F59E0B' },
    { name: 'Green', class: 'bg-green-500', hex: '#10B981' },
    { name: 'Purple', class: 'bg-purple-500', hex: '#8B5CF6' }
  ];
  
  const [timetable, setTimetable] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDayPickerOpen, setIsDayPickerOpen] = useState(false);

  const fetchTimetable = useCallback(async () => {
    try {
      const response = await api.get('/timetable');
      const data = response.data?.data || (Array.isArray(response.data) ? response.data : []);
      setTimetable(data);
    } catch (err) {
      console.error('Fetch Timetable Error:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTimetable();
  }, [fetchTimetable]);

  const timeToMinutes = useCallback((t: string) => {
    if (!t) return 0;
    const parts = t.trim().split(' ');
    if (parts.length < 2) return 0;
    const [time, period] = parts;
    const timeParts = time.split(':');
    let h = parseInt(timeParts[0]) || 0;
    let m = parseInt(timeParts[1]) || 0;
    if (period === 'PM' && h !== 12) h += 12;
    if (period === 'AM' && h === 12) h = 0;
    return h * 60 + m;
  }, []);

  const daySchedule = useMemo(() => {
    if (!timetable) return [];
    const list = timetable.filter((slot: any) => {
      const slotDay = typeof slot.day === 'string' ? parseInt(slot.day) : slot.day;
      return slotDay === selectedDayIdx;
    });

    return [...list].sort((a, b) => {
        const timeA = timeToMinutes(a.time.split(' - ')[0]);
        const timeB = timeToMinutes(b.time.split(' - ')[0]);
        return timeA - timeB;
    });
  }, [timetable, selectedDayIdx, timeToMinutes]);

  const handleApply = async () => {
    if (!activity.trim() || !room.trim()) {
      return Alert.alert('Attention', 'Fill all fields');
    }
    setIsSubmitting(true);
    try {
      const data = {
        day: selectedDayIdx,
        time: `${startTime} - ${endTime}`,
        activity,
        room,
        icon: selectedIcon,
        color: selectedColor
      };
      
      if (editingSlot) {
        await api.put(`/timetable/${editingSlot.id}`, data);
      } else {
        await api.post('/timetable', data);
      }
      
      await fetchTimetable();
      await fetchData();
      setIsModalOpen(false);
      resetForm();
    } catch (e) {
      Alert.alert('Error', 'Failed to save slot');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setActivity(''); setRoom(''); setEditingSlot(null);
    setStartTime('09:00 AM'); setEndTime('10:00 AM');
    setSelectedIcon('noteBook'); setSelectedColor('bg-indigo-500');
  };

  const handleDelete = (id: number) => {
    Alert.alert('Delete Slot?', 'Are you sure?', [
        { text: 'No' },
        { text: 'Yes, Remove', style: 'destructive', onPress: async () => {
            try {
                await api.delete(`/timetable/${id}`);
                await fetchTimetable();
                await fetchData();
            } catch (e) { Alert.alert('Error', 'Delete failed'); }
        }}
    ]);
  };

  return (
    <View className="flex-1" style={{ backgroundColor: colors.background }}>
      <AuroraBackground />

      <View className="flex-1">
        {/* Header */}
        <View style={{ paddingTop: Math.max(insets.top, 20) }} className="px-6 pb-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-1 mr-4">
               <TouchableOpacity 
                 onPress={() => navigation.goBack()}
                 className={`w-14 h-14 rounded-[18px] items-center justify-center border mb-4 ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-[#E5E7EB]'}`}
               >
                 <MaterialCommunityIcons name="arrow-left" size={24} color={isDark ? '#FFF' : NAVY} />
               </TouchableOpacity>
               <Text className="text-[10px] font-bold uppercase tracking-[2px]" style={{ color: '#9CA3AF' }}>Schedule</Text>
               <Text className={`text-[26px] font-black tracking-tight mt-1 ${colors.text}`} numberOfLines={1}>Daily</Text>
            </View>
            <View className={`w-16 h-16 rounded-[22px] items-center justify-center border ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-[#E5E7EB]'}`}>
               <Image source={PNG_ICONS.calendar} style={{ width: 34, height: 34 }} resizeMode="contain" />
            </View>
          </View>
        </View>

        {/* Day Selector (Dropdown Style) */}
        <View className="px-6 mb-5">
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setIsDayPickerOpen(true)}
            className={`flex-row items-center justify-between p-4 rounded-[20px] border ${isDark ? 'bg-white/5 border-white/5' : 'bg-white border-[#E5E7EB]'}`}
            style={{ elevation: 3 }}
          >
            <View className="flex-row items-center">
               <View className="w-11 h-11 rounded-[15px] items-center justify-center mr-3" style={{ backgroundColor: NAVY }}>
                  <Image source={PNG_ICONS.calendar} style={{ width: 22, height: 22 }} resizeMode="contain" />
               </View>
               <View>
                  <Text className={`text-[9px] font-black uppercase tracking-widest ${colors.textTertiary} mb-0.5`}>Schedule For</Text>
                  <Text className={`text-[14px] font-black ${colors.text} tracking-tight`}>{DAYS[selectedDayIdx].label}</Text>
               </View>
            </View>
            <View className={`w-11 h-11 rounded-[15px] items-center justify-center ${isDark ? 'bg-white/5' : 'bg-[#EEF2FF]'}`}>
                <MaterialCommunityIcons name="chevron-down" size={20} color={isDark ? '#FFF' : NAVY} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Day Selection Modal */}
        <Modal visible={isDayPickerOpen} transparent animationType="fade">
            <View className="flex-1 bg-black/80 items-center justify-center px-8">
                <View className={`${isDark ? 'bg-[#1E293B]' : 'bg-white'} w-full rounded-[24px] p-6 shadow-2xl overflow-hidden border border-[#E5E7EB] dark:border-white/10`}>
                    <View className="absolute top-0 right-0 opacity-5">
                       <Image source={PNG_ICONS.calendar} style={{ width: 120, height: 120 }} resizeMode="contain" />
                    </View>
                    
                    <Text className={`text-[16px] font-black ${colors.text} text-center mb-5 tracking-tight`}>Choose Day</Text>
                    
                    <View>
                        {DAYS.map((day) => (
                            <TouchableOpacity
                                key={day.index}
                                activeOpacity={0.7}
                                onPress={() => { 
                                    setSelectedDayIdx(day.index); 
                                    setIsDayPickerOpen(false); 
                                }}
                                className={`p-3.5 rounded-[16px] flex-row items-center justify-between border mb-2 ${selectedDayIdx === day.index ? 'border-[#1E3A8A]' : (isDark ? 'bg-white/5 border-white/5' : 'bg-[#F8FAFC] border-[#E5E7EB]')}`}
                                style={selectedDayIdx === day.index ? { backgroundColor: NAVY, borderColor: NAVY } : {}}
                            >
                                <View className="flex-row items-center">
                                    <View className={`w-9 h-9 rounded-[12px] items-center justify-center mr-3 ${selectedDayIdx === day.index ? 'bg-white/20' : 'bg-[#EEF2FF]'}`}>
                                        <Text className={`font-black text-[11px] ${selectedDayIdx === day.index ? 'text-white' : ''}`} style={selectedDayIdx === day.index ? {} : { color: NAVY }}>{day.label.charAt(0)}</Text>
                                    </View>
                                    <Text className={`font-black uppercase tracking-widest text-[11px] ${selectedDayIdx === day.index ? 'text-white' : colors.text}`}>
                                        {day.label}
                                    </Text>
                                </View>
                                {selectedDayIdx === day.index && (
                                    <MaterialCommunityIcons name="check-circle" size={18} color="white" />
                                )}
                            </TouchableOpacity>
                        ))}
                    </View>
                    
                    <TouchableOpacity 
                        activeOpacity={0.8}
                        onPress={() => setIsDayPickerOpen(false)}
                        className="mt-3 py-3.5 rounded-[16px] items-center"
                        style={{ backgroundColor: '#EEF2FF' }}
                    >
                        <Text className="font-black uppercase tracking-widest text-[9px]" style={{ color: NAVY }}>Dismiss Selection</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>

        {/* Timeline */}
        <View className="flex-1 px-6">
           {isLoading ? (
               <View className="flex-1 items-center justify-center">
                   <ActivityIndicator size="large" color="#1E3A8A" />
               </View>
           ) : daySchedule.length === 0 ? (
                <View className="flex-1 items-center justify-center pb-20">
                    <View className="w-16 h-16 rounded-[22px] items-center justify-center mb-3" style={{ backgroundColor: '#EEF2FF' }}>
                        <Image source={PNG_ICONS.calendar} style={{ width: 32, height: 32 }} resizeMode="contain" />
                    </View>
                    <Text className={`font-black uppercase tracking-widest ${colors.text} text-[11px] text-center`}>No Lectures Programmed</Text>
                </View>
           ) : (
               <FlatList
                   data={daySchedule}
                   keyExtractor={(item) => item.id.toString()}
                   showsVerticalScrollIndicator={false}
                   contentContainerStyle={{ paddingBottom: 100 }}
                   renderItem={({ item }) => (
                        <View className="flex-row mb-4">
                            {/* Time Pin */}
                            <View className="items-center mr-4">
                                <View className="w-3 h-3 rounded-full" style={{ backgroundColor: NAVY }} />
                                <View className="w-0.5 flex-1 bg-[#EEF2FF] dark:bg-white/5 my-1.5" />
                            </View>
                            
                            {/* Card */}
                            <View 
                                className={`${isDark ? 'bg-white/5 border-white/5' : 'bg-white border-[#E5E7EB]'} flex-1 p-4 rounded-[20px] border flex-row items-center justify-between`}
                                style={{ elevation: 3 }}
                            >
                                <View className="flex-1 mr-2" style={{ flexShrink: 1 }}>
                                    <Text className="font-black text-[9px] uppercase tracking-widest mb-1" style={{ color: NAVY }} numberOfLines={1}>{item.time}</Text>
                                    <View className="flex-row items-center">
                                        <View className={`${item.color || ''} w-11 h-11 rounded-[15px] items-center justify-center mr-3`} style={!item.color ? { backgroundColor: NAVY } : {}}>
                                           <ActivityIcon name={item.icon || 'noteBook'} size={20} color="white" />
                                        </View>
                                        <Text className={`text-[14px] font-black ${colors.text} tracking-tight`} numberOfLines={1}>{item.activity}</Text>
                                     </View>
                                     <View className="flex-row items-center mt-1.5 ml-14">
                                         {item.room && (
                                             <>
                                                 <MaterialCommunityIcons name="door-open" size={12} color={colors.textTertiary} />
                                                 <Text className={`text-[10px] font-bold ${colors.textTertiary} ml-1`} numberOfLines={1}>Room: {item.room}</Text>
                                             </>
                                         )}
                                     </View>
                                </View>
                                {user?.role === 'admin' && (
                                   <View className="flex-row">
                                       <TouchableOpacity 
                                          onPress={() => { 
                                               setEditingSlot(item); 
                                               setActivity(item.activity); 
                                               setRoom(item.room); 
                                               const times = item.time.split(' - ');
                                               if (times.length === 2) {
                                                   setStartTime(times[0]);
                                                   setEndTime(times[1]);
                                               } else {
                                                   setStartTime(item.time);
                                               }
                                               setSelectedIcon(item.icon || 'noteBook');
                                               setSelectedColor(item.color || 'bg-indigo-500');
                                               setIsModalOpen(true); 
                                           }}
                                          className={`w-11 h-11 rounded-[15px] items-center justify-center border mr-1.5 ${isDark ? 'bg-white/5 border-white/10' : 'bg-[#EEF2FF] border-[#E0E7FF]'}`}
                                       >
                                           <MaterialCommunityIcons name="pencil" size={16} color={NAVY} />
                                       </TouchableOpacity>
                                       <TouchableOpacity 
                                          onPress={() => handleDelete(item.id)}
                                          className="w-11 h-11 rounded-[15px] items-center justify-center border border-[#FECACA] bg-[#FEE2E2]"
                                       >
                                           <MaterialCommunityIcons name="trash-can-outline" size={16} color="#EF4444" />
                                       </TouchableOpacity>
                                   </View>
                                )}
                            </View>
                        </View>
                   )}
               />
           )}
        </View>

        {/* Admin floating button */}
        {user?.role === 'admin' && (
            <TouchableOpacity 
                onPress={() => { resetForm(); setIsModalOpen(true); }}
                activeOpacity={0.9}
                className="absolute bottom-8 right-8 w-14 h-14 rounded-[18px] items-center justify-center"
                style={{ backgroundColor: NAVY, elevation: 8 }}
            >
                <MaterialCommunityIcons name="plus" size={28} color="white" />
            </TouchableOpacity>
        )}

        {/* Add/Edit Modal — full screen */}
        <Modal visible={isModalOpen} animationType="slide" onRequestClose={() => setIsModalOpen(false)}>
            <View className={`flex-1 ${isDark ? 'bg-[#1c1c1a]' : 'bg-[#FAFAF8]'}`} style={{ paddingTop: Math.max(insets.top, 20) }}>
                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1">
                    <View className={`flex-row items-center justify-between px-6 py-4 border-b ${isDark ? 'border-white/10' : 'border-[#F1F5F9]'}`}>
                        <View className="flex-1 mr-4">
                            <Text className={`text-[20px] font-black ${colors.text} tracking-tight`} numberOfLines={1}>{editingSlot ? 'Edit Program' : 'Program'}</Text>
                            <Text className="text-[9px] font-black uppercase tracking-widest mt-0.5" style={{ color: '#9CA3AF' }}>Schedule Sync</Text>
                        </View>
                        <TouchableOpacity onPress={() => setIsModalOpen(false)} className={`w-11 h-11 rounded-[15px] items-center justify-center ${isDark ? 'bg-white/10' : 'bg-[#EEF2FF]'}`}>
                            <MaterialCommunityIcons name="close" size={20} color={NAVY} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView className="flex-1" showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 24 }}>
                        <View className="mb-4">
                            <Text className={`text-[10px] font-black uppercase tracking-widest ${colors.textTertiary} mb-2 ml-1`}>Activity Description</Text>
                            <View className={`${isDark ? 'bg-black/20 border-white/5' : 'bg-white border-[#E5E7EB]'} p-4 rounded-[16px] border flex-row items-center`}>
                               <ActivityIcon name={selectedIcon || 'noteBook'} size={20} color={NAVY} />
                               <TextInput 
                                  className={`flex-1 text-[13px] font-bold ml-3 ${colors.text}`}
                                  placeholder="Ex: Creative Arts, Phonics..."
                                  placeholderTextColor={isDark ? '#333' : '#9CA3AF'}
                                  value={activity}
                                  onChangeText={setActivity}
                               />
                            </View>
                        </View>

                        <View className="flex-row mb-4" style={{ columnGap: 12 }}>
                            <View className="flex-1">
                                <Text className={`text-[10px] font-black uppercase tracking-widest ${colors.textTertiary} mb-2 ml-1`}>Start Time</Text>
                                <TouchableOpacity 
                                   onPress={() => setShowStartPicker(true)}
                                   className={`${isDark ? 'bg-black/20 border-white/5' : 'bg-white border-[#E5E7EB]'} p-4 rounded-[16px] border flex-row items-center justify-between`}
                                >
                                   <Text className={`font-black ${colors.text} text-[12px]`} numberOfLines={1}>{startTime}</Text>
                                   <MaterialCommunityIcons name="clock-outline" size={16} color={NAVY} />
                                </TouchableOpacity>
                            </View>
                            <View className="flex-1">
                                <Text className={`text-[10px] font-black uppercase tracking-widest ${colors.textTertiary} mb-2 ml-1`}>End Time</Text>
                                <TouchableOpacity 
                                   onPress={() => setShowEndPicker(true)}
                                   className={`${isDark ? 'bg-black/20 border-white/5' : 'bg-white border-[#E5E7EB]'} p-4 rounded-[16px] border flex-row items-center justify-between`}
                                >
                                   <Text className={`font-black ${colors.text} text-[12px]`} numberOfLines={1}>{endTime}</Text>
                                   <MaterialCommunityIcons name="clock-check-outline" size={16} color={NAVY} />
                                </TouchableOpacity>
                            </View>
                        </View>

                        <View className="mb-4">
                            <Text className={`text-[10px] font-black uppercase tracking-widest ${colors.textTertiary} mb-2 ml-1`}>Visual Style (Icon)</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                {ICONS.map((icon, idx) => (
                                    <TouchableOpacity 
                                        key={icon}
                                        onPress={() => setSelectedIcon(icon)}
                                        className={`w-12 h-12 rounded-[14px] items-center justify-center border ${idx !== ICONS.length - 1 ? 'mr-2' : ''} ${selectedIcon === icon ? 'border-[#1E3A8A]' : (isDark ? 'bg-white/5 border-white/10' : 'bg-white border-[#E5E7EB]')}`}
                                        style={selectedIcon === icon ? { backgroundColor: NAVY, borderColor: NAVY } : {}}
                                    >
                                        <ActivityIcon name={icon} size={20} color={selectedIcon === icon ? 'white' : (isDark ? '#FFF' : NAVY)} />
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>

                        <View className="mb-4">
                            <Text className={`text-[10px] font-black uppercase tracking-widest ${colors.textTertiary} mb-2 ml-1`}>Card Theme (Color)</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                {COLORS.map((col, idx) => (
                                    <TouchableOpacity 
                                        key={col.class}
                                        onPress={() => setSelectedColor(col.class)}
                                        className={`w-10 h-10 rounded-full border-4 ${idx !== COLORS.length - 1 ? 'mr-2' : ''} ${selectedColor === col.class ? 'border-[#1E3A8A]' : 'border-transparent'}`}
                                        style={{ backgroundColor: col.hex }}
                                    />
                                ))}
                            </ScrollView>
                        </View>

                        <View className="mb-4">
                            <Text className={`text-[10px] font-black uppercase tracking-widest ${colors.textTertiary} mb-2 ml-1`}>Location / Room</Text>
                            <TextInput 
                                className={`${isDark ? 'bg-black/20 border-white/5' : 'bg-white border-[#E5E7EB]'} p-4 rounded-[16px] border text-[13px] font-bold ${colors.text}`}
                                placeholder="Room ID"
                                placeholderTextColor={isDark ? '#333' : '#9CA3AF'}
                                value={room}
                                onChangeText={setRoom}
                            />
                        </View>

                        <TouchableOpacity 
                           disabled={isSubmitting}
                           onPress={handleApply}
                           className="py-4 rounded-[18px] items-center justify-center flex-row"
                           style={{ backgroundColor: NAVY }}
                        >
                            {isSubmitting ? (
                                <ActivityIndicator color="white" />
                            ) : (
                                <>
                                    <MaterialCommunityIcons name="shield-check-outline" size={20} color="white" />
                                    <Text className="text-white font-black text-[12px] uppercase tracking-widest ml-2">Authorize Sync</Text>
                                </>
                            )}
                        </TouchableOpacity>
                        <View className="h-10" />
                    </ScrollView>
                </KeyboardAvoidingView>
            </View>
            
            <TimeSelector 
                visible={showStartPicker} 
                onClose={() => setShowStartPicker(false)} 
                title="Commencement Time"
                initialTime={startTime}
                onConfirm={(t: string) => { setStartTime(t); setShowStartPicker(false); if (endTime === '10:00 AM') setEndTime(t); }} 
            />
            <TimeSelector 
                visible={showEndPicker} 
                onClose={() => setShowEndPicker(false)} 
                title="Termination Time"
                initialTime={endTime}
                onConfirm={(t: string) => { setEndTime(t); setShowEndPicker(false); }} 
            />
        </Modal>
      </View>
    </View>
  );
}

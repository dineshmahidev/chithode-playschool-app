import React, { useState, memo, useCallback, useMemo, useRef, useEffect } from 'react';
import { View, TouchableOpacity, Alert, Modal, ActivityIndicator, KeyboardAvoidingView, Platform, Keyboard, FlatList, ListRenderItem, ScrollView, Image, Animated, Easing, RefreshControl } from 'react-native';
import { Text, TextInput } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { useAuth, User } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import StatusModal from '../../components/StatusModal';
import ChoiceModal from '../../components/ChoiceModal';
import AppStatusBar from '../../components/ui/AppStatusBar';
import AuroraBackground from '../../components/ui/AuroraBackground';
import { PaginationBar, SortPillsBar, SortOption, paginateItems } from '../../components/ui/ListControls';

interface NavigationProps { navigate: (screen: string) => void; goBack: () => void; }
interface UserManagementScreenProps { navigation: NavigationProps; }

const NAVY = '#1E3A8A';

const STUDENT_CATEGORIES = ['Playschool', 'PreKG', 'Daycare'] as const;
type CategoryType = typeof STUDENT_CATEGORIES[number];

// ─── Shared field label ────────────────────────────────────────────────────────
function FieldRow({ icon, label, required = false, theme, children }: {
  icon: string; label: string; required?: boolean; theme: string; children: React.ReactNode;
}) {
  return (
    <View style={{ marginBottom: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 7 }}>
        <View style={{
          width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center',
          backgroundColor: theme === 'dark' ? '#2a2a28' : '#F3F4F6', marginRight: 8,
        }}>
          <MaterialCommunityIcons name={icon as any} size={14} color="#1E3A8A" />
        </View>
        <Text style={{
          fontSize: 9, fontWeight: '900', letterSpacing: 2, textTransform: 'uppercase',
          color: theme === 'dark' ? '#9CA3AF' : '#6B7280',
        }}>
          {label}{required ? <Text style={{ color: '#1E3A8A' }}> *</Text> : ' (opt)'}
        </Text>
      </View>
      {children}
    </View>
  );
}

// ─── Shared User Form (used for both Add and Edit) ─────────────────────────────
const UserForm = memo(({ theme, onSubmit, isSubmitting, initialData, isEdit }: {
  theme: string; onSubmit: (data: any) => void;
  isSubmitting: boolean; initialData?: Partial<User>; isEdit?: boolean;
}) => {
  const [formData, setFormData] = useState({
    name:        initialData?.name        || '',
    username:    (initialData as any)?.username    || '',
    dateOfBirth: (initialData as any)?.date_of_birth || '',
    fatherName:  initialData?.fatherName || '',
    motherName:  initialData?.motherName || '',
    fatherPhone: initialData?.fatherPhone || '',
    motherPhone: initialData?.motherPhone || '',
    guardianName:   initialData?.parentName || '',
    guardianRelation: initialData?.guardianRelation || '',
    guardianPhone:  initialData?.guardianPhone || '',
    category:    (initialData?.category as CategoryType) || 'Playschool',
    email:       initialData?.email       || '',
    phone:       initialData?.phone       || '',
    password:    '',
    avatar:      (initialData as any)?.avatar || '',
    role:        initialData?.role === 'teacher' ? 'teacher' : 'student' as 'student' | 'teacher',
    gender:      (initialData?.gender as 'Male' | 'Female') || 'Male',
    fees:        initialData?.fees || '',
    fee_due_day: (initialData as any)?.fee_due_day || '5',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showDobPicker, setShowDobPicker] = useState(false);

  // Sync state if initialData changes (important for switching between edits)
  useEffect(() => {
    setFormData({
      name:        initialData?.name        || '',
      username:    (initialData as any)?.username    || '',
      dateOfBirth: (initialData as any)?.date_of_birth || '',
      fatherName:  initialData?.fatherName || '',
      motherName:  initialData?.motherName || '',
      fatherPhone: initialData?.fatherPhone || '',
      motherPhone: initialData?.motherPhone || '',
      guardianName:   initialData?.parentName || '',
      guardianRelation: initialData?.guardianRelation || '',
      guardianPhone:  initialData?.guardianPhone || '',
      category:    (initialData?.category as CategoryType) || 'Playschool',
      email:       initialData?.email       || '',
      phone:       initialData?.phone       || '',
      password:    '',
      avatar:      (initialData as any)?.avatar || '',
      role:        initialData?.role === 'teacher' ? 'teacher' : 'student' as 'student' | 'teacher',
      gender:      (initialData?.gender as 'Male' | 'Female') || 'Male',
      fees:        initialData?.fees || '',
      fee_due_day: (initialData as any)?.fee_due_day || '5',
    });
  }, [initialData]);
  const set = useCallback((field: string, value: any) =>
    setFormData(prev => ({ ...prev, [field]: value })), []);

  const pickAvatar = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'We need photo library permissions to upload an image.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.3,
        base64: true,
      });
      if (!result.canceled && result.assets[0].base64) {
        set('avatar', `data:image/jpeg;base64,${result.assets[0].base64}`);
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const missing = useMemo(() => {
    const m: string[] = [];
    if (!formData.name.trim())     m.push('Name');
    if (!formData.username.trim()) m.push('Username');
    if (!formData.phone.trim())    m.push('Phone Number');
    if (!isEdit && !formData.password.trim()) m.push('Initial Password');
    if (formData.password && formData.password.length < 6) m.push('Password (min 6 chars)');
    // Father and Mother name are now optional as per request
    return m;
  }, [formData, isEdit]);

  const isValid = missing.length === 0;

  const inp: any = {
    borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 13,
    fontSize: 14, fontWeight: '700',
    color: theme === 'dark' ? '#fff' : '#111',
    backgroundColor: theme === 'dark' ? '#1E293B' : '#F9FAFB',
    borderColor: theme === 'dark' ? '#475569' : '#E5E7EB',
  };

  const chip = (active: boolean, accent = '#1E3A8A') => ({
    flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center' as const,
    borderWidth: 1.5,
    backgroundColor: active ? accent : (theme === 'dark' ? '#1E293B' : '#fff'),
    borderColor: active ? accent : (theme === 'dark' ? '#475569' : '#E5E7EB'),
  });

  return (
    <View style={{ paddingBottom: 40 }}>

      {/* Optional photo (image) */}
      <FieldRow icon="camera-outline" label="Photo (optional)" theme={theme}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity activeOpacity={0.8} onPress={pickAvatar}
            style={{ width: 64, height: 64, borderRadius: 18, overflow: 'hidden', borderWidth: 1.5,
              borderColor: theme === 'dark' ? '#475569' : '#E5E7EB', alignItems: 'center', justifyContent: 'center',
              backgroundColor: theme === 'dark' ? '#1E293B' : '#F9FAFB' }}>
            {formData.avatar ? (
              <Image source={{ uri: formData.avatar }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
            ) : (
              <MaterialCommunityIcons name="image-plus" size={24} color="#9CA3AF" />
            )}
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <TouchableOpacity onPress={pickAvatar}
              style={{ borderWidth: 1.5, borderRadius: 14, paddingVertical: 10, alignItems: 'center',
                borderColor: NAVY, backgroundColor: theme === 'dark' ? '#1E293B' : '#EEF2FF' }}>
              <Text style={{ fontWeight: '900', fontSize: 11, color: NAVY, textTransform: 'uppercase', letterSpacing: 1 }}>
                {formData.avatar ? 'Change image' : 'Add image'}
              </Text>
            </TouchableOpacity>
            {formData.avatar ? (
              <TouchableOpacity onPress={() => set('avatar', '')} style={{ marginTop: 6, alignItems: 'center' }}>
                <Text style={{ fontWeight: '700', fontSize: 10, color: '#EF4444' }}>Remove</Text>
              </TouchableOpacity>
            ) : (
              <Text style={{ fontSize: 9, color: '#9CA3AF', marginTop: 6, textAlign: 'center' }}>Optional</Text>
            )}
          </View>
        </View>
      </FieldRow>

      {/* Role + Gender — same row */}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          {/* Role — disabled in edit mode */}
          <FieldRow icon="badge-account-horizontal" label="Role" required theme={theme}>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {(['student', 'teacher'] as const).map(r => (
                <TouchableOpacity key={r} activeOpacity={isEdit ? 1 : 0.7}
                  style={{ ...chip(formData.role === r, '#1E3A8A'), opacity: isEdit ? 0.5 : 1, paddingVertical: 9 }}
                  onPress={() => { if (!isEdit) { Keyboard.dismiss(); set('role', r); } }}>
                  <Text style={{ fontWeight: '900', textTransform: 'capitalize', fontSize: 11,
                    color: formData.role === r ? 'white' : (theme === 'dark' ? '#6B7280' : '#9CA3AF') }}>
                    {r}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </FieldRow>
        </View>

        <View style={{ flex: 1 }}>
          {/* Gender */}
          <FieldRow icon="gender-male-female" label="Gender" required theme={theme}>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {(['Male', 'Female'] as const).map(g => (
                <TouchableOpacity key={g} activeOpacity={0.7}
                  style={{ ...chip(formData.gender === g), paddingVertical: 9 }}
                  onPress={() => { Keyboard.dismiss(); set('gender', g); }}>
                  <Text style={{ fontSize: 11, fontWeight: '900',
                    color: formData.gender === g ? 'white' : (theme === 'dark' ? '#9CA3AF' : '#6B7280') }}>
                    {g}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </FieldRow>
        </View>
      </View>

      <FieldRow icon="account" label="Name" required theme={theme}>
        <TextInput style={inp} placeholder="e.g. Rahul Sharma" placeholderTextColor="#9CA3AF"
          value={formData.name} onChangeText={v => set('name', v)} />
      </FieldRow>

      <FieldRow icon="at" label="Username" required theme={theme}>
        <TextInput style={inp} placeholder="e.g. rahul_s" placeholderTextColor="#9CA3AF"
          autoCapitalize="none" value={formData.username} onChangeText={v => set('username', v)} />
        <Text style={{ fontSize: 9, color: '#1E3A8A', marginTop: 4, fontWeight: '700' }}>
          * MUST BE UNIQUE FOR LOGIN
        </Text>
      </FieldRow>

      {/* Student-only */}
      {formData.role === 'student' && (
        <>
          {/* Date of Birth — calendar picker */}
          <FieldRow icon="calendar" label="Date of Birth" theme={theme}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setShowDobPicker(true)}
              style={{ ...inp, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 11 }}
            >
              <Text style={{ fontWeight: '700', fontSize: 13, color: formData.dateOfBirth ? (theme === 'dark' ? '#fff' : '#111') : '#9CA3AF' }}>
                {formData.dateOfBirth || 'Select Birthday'}
              </Text>
              <Image source={require('../../assets/icons/calendar.webp')} style={{ width: 18, height: 18 }} resizeMode="contain" />
            </TouchableOpacity>
            {showDobPicker && (
              <DateTimePicker
                value={formData.dateOfBirth ? new Date(formData.dateOfBirth) : new Date()}
                mode="date"
                display="default"
                maximumDate={new Date()}
                onChange={(event: any, selectedDate?: Date) => {
                  setShowDobPicker(Platform.OS === 'ios');
                  if (event?.type === 'dismissed') return;
                  if (selectedDate) {
                    const y = selectedDate.getFullYear();
                    const m = String(selectedDate.getMonth() + 1).padStart(2, '0');
                    const d = String(selectedDate.getDate()).padStart(2, '0');
                    set('dateOfBirth', `${y}-${m}-${d}`);
                  }
                }}
              />
            )}
          </FieldRow>

          <FieldRow icon="account-tie" label="Father Details" theme={theme}>
            <TextInput style={{ ...inp, marginBottom: 8 }} placeholder="Father's Name" placeholderTextColor="#9CA3AF"
              value={formData.fatherName} onChangeText={v => set('fatherName', v)} />
            <TextInput style={inp} placeholder="Father's Phone" placeholderTextColor="#9CA3AF"
              keyboardType="phone-pad" maxLength={10} value={formData.fatherPhone} 
              onChangeText={v => set('fatherPhone', v.replace(/[^0-9]/g, '').slice(0, 10))} />
          </FieldRow>

          <FieldRow icon="account-heart" label="Mother Details" theme={theme}>
            <TextInput style={{ ...inp, marginBottom: 8 }} placeholder="Mother's Name" placeholderTextColor="#9CA3AF"
              value={formData.motherName} onChangeText={v => set('motherName', v)} />
            <TextInput style={inp} placeholder="Mother's Phone" placeholderTextColor="#9CA3AF"
              keyboardType="phone-pad" maxLength={10} value={formData.motherPhone} 
              onChangeText={v => set('motherPhone', v.replace(/[^0-9]/g, '').slice(0, 10))} />
          </FieldRow>

          <FieldRow icon="account-child-outline" label="Guardian Details (optional)" theme={theme}>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
              <TextInput style={{ ...inp, flex: 1 }} placeholder="Guardian's Name" placeholderTextColor="#9CA3AF"
                value={formData.guardianName} onChangeText={v => set('guardianName', v)} />
              <TextInput style={{ ...inp, flex: 1 }} placeholder="Relationship" placeholderTextColor="#9CA3AF"
                value={formData.guardianRelation} onChangeText={v => set('guardianRelation', v)} />
            </View>
            <TextInput style={inp} placeholder="Guardian's Phone" placeholderTextColor="#9CA3AF"
              keyboardType="phone-pad" maxLength={10} value={formData.guardianPhone}
              onChangeText={v => set('guardianPhone', v.replace(/[^0-9]/g, '').slice(0, 10))} />
          </FieldRow>

          <FieldRow icon="shape" label="Category" required theme={theme}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {STUDENT_CATEGORIES.map(cat => (
                <TouchableOpacity key={cat} activeOpacity={0.7}
                  style={chip(formData.category === cat, '#EAB308')}
                  onPress={() => { Keyboard.dismiss(); set('category', cat); }}>
                  <Text style={{ fontSize: 10, fontWeight: '900',
                    color: formData.category === cat ? '#78350F' : (theme === 'dark' ? '#9CA3AF' : '#6B7280') }}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </FieldRow>

          <FieldRow icon="currency-inr" label="Fee Details" theme={theme}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
               {/* Amount */}
               <View style={{ flex: 1.5, flexDirection: 'row', alignItems: 'center' }}>
                  <View className="bg-brand-gold w-12 h-[52px] rounded-l-xl items-center justify-center">
                     <Text className="text-white font-black text-lg">₹</Text>
                  </View>
                  <TextInput 
                     style={{ ...inp, flex: 1, borderTopLeftRadius: 0, borderBottomLeftRadius: 0 }} 
                     placeholder="Amount" 
                     placeholderTextColor="#9CA3AF"
                     keyboardType="numeric"
                     value={formData.fees ? formData.fees.toString() : ''} 
                     onChangeText={v => set('fees', v)} 
                  />
               </View>

               {/* Due Day */}
               <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                  <View className="bg-brand-yellow w-12 h-[52px] rounded-l-xl items-center justify-center">
                     <MaterialCommunityIcons name="calendar-clock" size={20} color="#1E3A8A" />
                  </View>
                  <TextInput 
                     style={{ ...inp, flex: 1, borderTopLeftRadius: 0, borderBottomLeftRadius: 0 }} 
                     placeholder="Due Date" 
                     placeholderTextColor="#9CA3AF"
                     keyboardType="numeric"
                     maxLength={2}
                     value={formData.fee_due_day ? formData.fee_due_day.toString() : ''} 
                     onChangeText={v => set('fee_due_day', v)} 
                  />
               </View>
            </View>
            <View className="flex-row justify-between mt-2">
               <Text style={{ fontSize: 9, color: '#1E3A8A', fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 }}>
                 * Monthly Amount
               </Text>
               <Text style={{ fontSize: 9, color: '#FBBF24', fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 }}>
                 Due Date (1-31)
               </Text>
            </View>
          </FieldRow>
        </>
      )}

      <FieldRow icon="email-outline" label="Email ID" theme={theme}>
        <TextInput style={inp} placeholder="email@example.com" placeholderTextColor="#9CA3AF"
          keyboardType="email-address" autoCapitalize="none"
          value={formData.email} onChangeText={v => set('email', v)} />
      </FieldRow>

      <FieldRow icon="phone" label="Phone Number" required theme={theme}>
        <TextInput style={inp} placeholder="10-digit Number" placeholderTextColor="#9CA3AF"
          keyboardType="phone-pad" maxLength={10} value={formData.phone} 
          onChangeText={v => set('phone', v.replace(/[^0-9]/g, '').slice(0, 10))} />
      </FieldRow>

      <FieldRow icon="lock-outline" label={isEdit ? 'New Password' : 'Initial Password'} required={!isEdit} theme={theme}>
        <View style={{ position: 'relative', justifyContent: 'center' }}>
          <TextInput 
            style={{ ...inp, paddingRight: 50 }} 
            placeholder={isEdit ? 'Leave blank to keep current' : '••••••••'}
            placeholderTextColor="#9CA3AF" 
            secureTextEntry={!showPassword}
            maxLength={20}
            value={formData.password} 
            onChangeText={v => set('password', v)} 
          />
          <TouchableOpacity 
            onPress={() => setShowPassword(!showPassword)}
            style={{ position: 'absolute', right: 15, padding: 5 }}
          >
            <MaterialCommunityIcons 
              name={showPassword ? "eye-off-outline" : "eye-outline"} 
              size={20} 
              color={theme === 'dark' ? '#6B7280' : '#9CA3AF'} 
            />
          </TouchableOpacity>
        </View>
        <Text style={{ fontSize: 9, color: formData.password.length > 0 && formData.password.length < 6 ? '#EF4444' : '#1E3A8A', marginTop: 4, fontWeight: '700' }}>
          * MUST BE AT LEAST 6 CHARACTERS
        </Text>
      </FieldRow>

      {missing.length > 0 && (
        <View style={{
          backgroundColor: '#FEF2F2', borderRadius: 14, borderWidth: 1, borderColor: '#FECACA',
          padding: 12, marginBottom: 12, flexDirection: 'row', alignItems: 'center',
        }}>
          <MaterialCommunityIcons name="alert-circle-outline" size={16} color="#EF4444" />
          <Text style={{ color: '#EF4444', fontSize: 12, fontWeight: '700', marginLeft: 8 }}>
            {missing.join(' · ')}
          </Text>
        </View>
      )}

      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => { 
          if (!isValid) {
            onSubmit(null); // Trigger validation popup in parent
            return;
          }
          if (!isSubmitting) onSubmit(formData); 
        }}
          style={{
          backgroundColor: isSubmitting ? '#D1D5DB' : (isValid ? NAVY : '#FCA5A5'),
          paddingVertical: 12, borderRadius: 16, alignItems: 'center',
          flexDirection: 'row', justifyContent: 'center',
          shadowColor: NAVY, shadowOpacity: isValid ? 0.35 : 0,
          shadowOffset: { width: 0, height: 6 }, shadowRadius: 12, elevation: 8,
        }}
      >
        {isSubmitting ? <ActivityIndicator color="white" /> : (
          <>
            <MaterialCommunityIcons name={isEdit ? 'content-save' : 'account-plus'} size={16}
              color="white" />
            <Text style={{ fontWeight: '900', fontSize: 12, marginLeft: 8,
              color: 'white', textTransform: 'uppercase', letterSpacing: 1 }}>
              {isEdit ? 'Save Changes' : (isValid ? 'Register Member' : 'Check Details')}
            </Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );
});

// ─── Shared modal shell (used for both Add & Edit) ────────────────────────────
const UserFormModal = memo(({ visible, onClose, onSubmit, isSubmitting, theme, initialData, isEdit }: any) => (
  <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
    <View 
        className={`flex-1 ${theme === 'dark' ? 'bg-[#1E293B]' : 'bg-white'}`}
        style={{ backgroundColor: theme === 'dark' ? '#1E293B' : '#FAFAF8' }}
    >
      <AppStatusBar />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1">
        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          {/* ── Background Gradient & 3D Illustration ── */}
          <View className="absolute top-0 left-0 right-0 h-[350px] overflow-hidden">
            <LinearGradient
                colors={[theme === 'dark' ? '#152C68' : '#FAFAF8', theme === 'dark' ? '#1E293B' : '#FFFFFF']}
                className="absolute inset-0"
            />
          </View>

          {/* Header */}
          <View className="px-6 pt-8 pb-4 flex-row items-center justify-between">
            <View className="flex-1 mr-4">
              <TouchableOpacity onPress={onClose} 
                className={`${theme === 'dark' ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'} w-14 h-14 rounded-[18px] items-center justify-center border mb-4`}
              >
                <MaterialCommunityIcons name="close" size={24} color={theme === 'dark' ? '#FFF' : NAVY} />
              </TouchableOpacity>
              <Text className="text-[24px] font-black tracking-tight" style={{ color: theme === 'dark' ? '#FFFFFF' : '#111827' }}>
                {isEdit ? 'Update Profile' : 'Register'}
              </Text>
              <Text className="text-[11px] font-bold uppercase tracking-[2px] mt-1" style={{ color: '#9CA3AF' }}>
                {isEdit ? 'Edit member' : 'New member'}
              </Text>
            </View>
            <View className={`w-16 h-16 rounded-[22px] items-center justify-center border ${theme === 'dark' ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'}`}>
                <Image source={require('../../assets/icons/customer.webp')} style={{ width: 34, height: 34 }} resizeMode="contain" />
            </View>
          </View>

          <View className="px-6">
            <UserForm
              key={initialData?.id || 'new-form'}
              theme={theme}
              onSubmit={onSubmit}
              isSubmitting={isSubmitting}
              initialData={initialData}
              isEdit={isEdit}
            />
          </View>
          <View className="h-32" />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  </Modal>
));

// ─── User Card ────────────────────────────────────────────────────────────────
const UserItem = memo(({ user, colors, theme, isMenuOpen, onMenuToggle, getRoleIcon, onStatusToggle, onDelete, onEdit }: any) => (
  <View 
    style={{ elevation: 3 }}
    className={`mb-4 rounded-[20px] overflow-hidden border ${theme === 'dark' ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'}`}
  >
    {user.status === 'inactive' && (
        <View className="absolute top-0 left-0 right-0 bottom-0 bg-black/5 z-10 pointer-events-none" />
    )}
    
    <View className="flex-row items-center p-4">
        <View className={`w-14 h-14 rounded-[18px] items-center justify-center overflow-hidden ${user.role === 'admin' ? 'bg-[#FEF3C7]' : user.role === 'teacher' ? 'bg-[#EEF2FF]' : 'bg-[#DBEAFE]'}`}>
            {user.avatar ? (
                <Image source={{ uri: user.avatar }} className="w-full h-full" resizeMode="cover" />
            ) : (
                <Image
                  source={
                    user.role === 'teacher' ? require('../../assets/icons/teacher.webp') :
                    user.role === 'admin' ? require('../../assets/icons/team.webp') :
                    require('../../assets/icons/student.webp')
                  }
                  style={{ width: 28, height: 28 }}
                  resizeMode="contain"
                />
            )}
        </View>

        <View className="ml-4 flex-1">
            <View className="flex-row items-center justify-between">
                <Text className="text-[14px] font-black tracking-tight" style={{ color: theme === 'dark' ? '#FFFFFF' : '#111827' }} numberOfLines={1}>{user.name}</Text>
                <View className={`px-2.5 py-1 rounded-full ${user.status === 'active' ? 'bg-[#DCFCE7]' : 'bg-[#FEE2E2]'}`}>
                    <Text className={`text-[9px] font-black uppercase tracking-widest ${user.status === 'active' ? 'text-[#166534]' : 'text-[#991B1B]'}`}>
                        {user.status}
                    </Text>
                </View>
            </View>
            
            <View className="flex-row items-center mt-1">
                <MaterialCommunityIcons name="at" size={11} color={NAVY} />
                <Text className="text-[10px] font-bold ml-1 lowercase tracking-widest" style={{ color: NAVY }}>{user.username}</Text>
                <View className="mx-1.5 w-1 h-1 rounded-full bg-gray-300 dark:bg-gray-700" />
                <MaterialCommunityIcons name="card-account-details-outline" size={11} color="#9CA3AF" />
                <Text className="text-[10px] font-bold text-gray-400 dark:text-gray-500 ml-1 uppercase tracking-widest">
                    {user.studentId || user.teacherId || 'ADMIN-UID'}
                </Text>
            </View>

            {/* Simplified Details Section */}
            <View className="flex-row flex-wrap items-center mt-2">
                {/* Role tag hidden — ID used for identification */}

                {/* Gender */}
                <View className="bg-[#F8FAFC] px-2.5 py-1 rounded-full border border-[#E5E7EB] mr-1.5 mt-1">
                    <Text className="text-gray-500 dark:text-gray-400 text-[9px] font-black uppercase">{user.gender}</Text>
                </View>

                {user.role === 'student' && (
                    <>
                        {/* Category */}
                        {user.category && (
                            <View className="px-2.5 py-1 rounded-full mr-1.5 mt-1" style={{ backgroundColor: '#FEF3C7' }}>
                                <Text className="text-[#92400E] text-[9px] font-black uppercase">{user.category}</Text>
                            </View>
                        )}

                        {/* Fees */}
                        {user.fees && (
                            <View className="px-2.5 py-1 rounded-full mt-1" style={{ backgroundColor: '#EEF2FF' }}>
                                <Text className="text-[9px] font-black uppercase" style={{ color: NAVY }}>₹{user.fees} (Day {user.fee_due_day || '5'})</Text>
                            </View>
                        )}
                    </>
                )}
            </View>
        </View>

        <TouchableOpacity onPress={onMenuToggle} className="w-11 h-11 rounded-[15px] items-center justify-center ml-2" style={{ backgroundColor: isMenuOpen ? '#EEF2FF' : 'transparent' }}>
            <MaterialCommunityIcons name={isMenuOpen ? "dots-horizontal" : "dots-vertical"} size={22} color={isMenuOpen ? NAVY : '#D1D5DB'} />
        </TouchableOpacity>
    </View>

    {isMenuOpen && (
        <View className={`flex-row justify-around p-4 border-t ${theme === 'dark' ? 'border-gray-800' : 'border-[#F1F5F9]'}`} style={{ backgroundColor: theme === 'dark' ? '#1E293B' : '#F8FAFC' }}>
            <TouchableOpacity onPress={() => { onMenuToggle(); onEdit(user); }} className="items-center">
                <View className="w-11 h-11 rounded-[15px] items-center justify-center border" style={{ backgroundColor: '#EEF2FF', borderColor: '#E0E7FF' }}>
                    <MaterialCommunityIcons name="pencil-outline" size={18} color={NAVY} />
                </View>
                <Text className={`text-[9px] font-black mt-1.5 uppercase tracking-widest ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>Edit</Text>
            </TouchableOpacity>

            <TouchableOpacity 
                disabled={user.role === 'admin'}
                onPress={() => { onMenuToggle(); onStatusToggle(user.id); }} 
                className={`items-center ${user.role === 'admin' ? 'opacity-30' : 'opacity-100'}`}
            >
                <View className={`w-11 h-11 rounded-[15px] items-center justify-center ${user.status === 'active' ? 'bg-[#FEE2E2]' : 'bg-[#DCFCE7]'}`}>
                    <MaterialCommunityIcons 
                        name={user.status === 'active' ? "account-cancel-outline" : "account-check-outline"} 
                        size={18} 
                        color={user.status === 'active' ? "#EF4444" : "#10B981"} 
                    />
                </View>
                <Text className={`text-[9px] font-black mt-1.5 uppercase tracking-widest ${user.status === 'active' ? 'text-[#991B1B]' : 'text-[#166534]'}`}>
                    {user.status === 'active' ? 'Halt' : 'Live'}
                </Text>
            </TouchableOpacity>

            <TouchableOpacity 
                disabled={user.role === 'admin'}
                onPress={() => { onMenuToggle(); onDelete(user.id, user.name); }} 
                className={`items-center ${user.role === 'admin' ? 'opacity-30' : 'opacity-100'}`}
            >
                <View className="w-11 h-11 rounded-[15px] items-center justify-center" style={{ backgroundColor: '#EF4444' }}>
                    <MaterialCommunityIcons name="trash-can-outline" size={18} color="white" />
                </View>
                <Text className="text-[9px] font-black mt-1.5 uppercase tracking-widest text-[#991B1B]">Delete</Text>
            </TouchableOpacity>
        </View>
    )}
  </View>
));

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function UserManagementScreen({ navigation }: UserManagementScreenProps) {
  const { users, addUser, updateUser, deleteUser, toggleUserStatus, fetchData } = useAuth();
  const { theme, colors } = useTheme();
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

  const [showAddForm,   setShowAddForm]   = useState(false);
  const [editingUser,   setEditingUser]   = useState<User | null>(null);
  const [isSubmitting,  setIsSubmitting]  = useState(false);
  const [activeMenuId,  setActiveMenuId]  = useState<string | null>(null);
  const [filter,        setFilter]        = useState<'all' | 'student' | 'teacher'>('all');
  const [search,        setSearch]        = useState('');
  const [userSort,      setUserSort]      = useState<'name-asc' | 'name-desc' | 'id' | 'inactive' | 'newest'>('name-asc');
  const [currentPage,   setCurrentPage]   = useState(1);
  const [showAll,       setShowAll]       = useState(false);
  const PAGE_SIZE = 10;
  const [statusModal, setStatusModal] = useState({ visible: false, title: '', message: '', type: 'error' as any });
  const [choiceModal, setChoiceModal] = useState({ visible: false, title: '', message: '', options: [] as any[], iconName: '', accentColor: '' });

  // ── Shake Animation Logic ──
  const shakeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const shake = () => {
      // Create a sequence: slight left, slight right, back to center
      Animated.sequence([
        Animated.timing(shakeAnim, { toValue: 10, duration: 60, useNativeDriver: true, easing: Easing.linear }),
        Animated.timing(shakeAnim, { toValue: -10, duration: 60, useNativeDriver: true, easing: Easing.linear }),
        Animated.timing(shakeAnim, { toValue: 8, duration: 60, useNativeDriver: true, easing: Easing.linear }),
        Animated.timing(shakeAnim, { toValue: -8, duration: 60, useNativeDriver: true, easing: Easing.linear }),
        Animated.timing(shakeAnim, { toValue: 5, duration: 60, useNativeDriver: true, easing: Easing.linear }),
        Animated.timing(shakeAnim, { toValue: -5, duration: 60, useNativeDriver: true, easing: Easing.linear }),
        Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true, easing: Easing.linear }),
      ]).start();
    };

    const interval = setInterval(shake, 3000);
    return () => clearInterval(interval);
  }, [shakeAnim]);

  const closeAdd  = useCallback(() => setShowAddForm(false), []);
  const closeEdit = useCallback(() => setEditingUser(null), []);

  const toggleFilter = useCallback((role: 'student' | 'teacher') => {
    setFilter(prev => prev === role ? 'all' : role);
    setActiveMenuId(null);
  }, []);

  const getRoleIcon = useCallback((role: string) => {
    switch (role) {
      case 'admin':   return 'shield-account';
      case 'teacher': return 'account-tie';
      case 'student': return 'school';
      default:        return 'account';
    }
  }, []);

  // ── Add ──
  const handleAddSubmit = useCallback(async (formData: any) => {
    if (!formData) {
       setStatusModal({
         visible: true,
         title: 'Form Incomplete',
         message: 'Please fill in all mandatory fields before saving.',
         type: 'info'
       });
       return;
    }
    setIsSubmitting(true);
    try {
      const maxId = users
        .filter(u => u.role === 'student' && u.studentId?.startsWith('chk'))
        .map(u => parseInt(u.studentId?.replace('chk', '') || '0'))
        .reduce((max, id) => Math.max(max, id), 0);
        
      const nextId = (maxId + 1).toString().padStart(3, '0');

      const payload: any = {};
      Object.entries({
        name:          formData.name,
        username:      formData.username   || undefined,
        date_of_birth: formData.dateOfBirth && formData.role === 'student' ? formData.dateOfBirth : undefined,
        email:         formData.email      || undefined,
        phone:         formData.phone,
        role:          formData.role,
        gender:        formData.gender,
        password:      formData.password,
        status:        'active',
        avatar:        formData.avatar || undefined,
        father_name:   formData.role === 'student' ? formData.fatherName : undefined,
        mother_name:   formData.role === 'student' ? formData.motherName : undefined,
        father_phone:  formData.role === 'student' ? formData.fatherPhone : undefined,
        mother_phone:  formData.role === 'student' ? formData.motherPhone : undefined,
        parent_name:      formData.role === 'student' ? formData.guardianName : undefined,
        guardian_relation: formData.role === 'student' ? formData.guardianRelation : undefined,
        guardian_phone:   formData.role === 'student' ? formData.guardianPhone : undefined,
        category:      formData.role === 'student' ? formData.category   : undefined,
        fees:          formData.role === 'student' ? formData.fees       : undefined,
        fee_due_day:   formData.role === 'student' ? formData.fee_due_day : undefined,
      }).forEach(([k, v]) => { if (v !== undefined) payload[k] = v; });

      // Handle custom logic after pruning
      if (formData.role === 'student') payload.student_id = `chk${nextId}`;
      if (formData.role === 'teacher') payload.teacher_id = `chkt${(users.filter(u => u.role === 'teacher').length + 1).toString().padStart(3,'0')}`;

      await addUser(payload);
      setShowAddForm(false);
      setStatusModal({
        visible: true,
        title: 'User Added!',
        message: `${formData.name} has been successfully registered in the system.`,
        type: 'success'
      });
    } catch (err: any) {
      console.log('Add User Error:', err?.response?.data || err.message);
      const errMsg = err?.response?.data?.message || 'Something went wrong while adding the user. Please try again.';
      setStatusModal({
        visible: true,
        title: 'System Error',
        message: errMsg,
        type: 'error'
      });
    } finally {
      setIsSubmitting(false);
    }
  }, [users, addUser]);

  // ── Edit ──
  const handleEditSubmit = useCallback(async (formData: any) => {
    if (!formData) {
       setStatusModal({
         visible: true,
         title: 'Form Incomplete',
         message: 'Please fill in all mandatory fields before saving.',
         type: 'info'
       });
       return;
    }
    if (!editingUser) return;
    setIsSubmitting(true);
    try {
      const payload: any = {};
      Object.entries({
        name:          formData.name,
        username:      formData.username   || undefined,
        email:         formData.email      || undefined,
        phone:         formData.phone,
        gender:        formData.gender,
        avatar:        formData.avatar || undefined,
        father_name:   formData.role === 'student' ? formData.fatherName : undefined,
        mother_name:   formData.role === 'student' ? formData.motherName : undefined,
        father_phone:  formData.role === 'student' ? formData.fatherPhone : undefined,
        mother_phone:  formData.role === 'student' ? formData.motherPhone : undefined,
        parent_name:      formData.role === 'student' ? formData.guardianName : undefined,
        guardian_relation: formData.role === 'student' ? formData.guardianRelation : undefined,
        guardian_phone:   formData.role === 'student' ? formData.guardianPhone : undefined,
        category:      formData.role === 'student' ? formData.category   : undefined,
        fees:          formData.role === 'student' ? formData.fees       : undefined,
        fee_due_day:   formData.role === 'student' ? formData.fee_due_day : undefined,
        date_of_birth: formData.role === 'student' && formData.dateOfBirth ? formData.dateOfBirth : undefined,
      }).forEach(([k, v]) => { if (v !== undefined) payload[k] = v; });

      if (formData.password) payload.password = formData.password;
      await updateUser(editingUser.id, payload);
      setEditingUser(null);
      setStatusModal({
        visible: true,
        title: 'Changes Saved!',
        message: 'The user profile has been updated successfully.',
        type: 'success'
      });
    } catch (err: any) {
      console.log('Edit User Error:', err?.response?.data || err.message);
      const errMsg = err?.response?.data?.message || 'Could not update user details. Please check your connection.';
      setStatusModal({
        visible: true,
        title: 'Update Failed',
        message: errMsg,
        type: 'error'
      });
    } finally {
      setIsSubmitting(false);
    }
  }, [editingUser, updateUser]);

  const handleDeleteUserPress = useCallback((userId: string, userName: string) => {
    const target = users.find(u => u.id === userId);
    if (target?.role === 'admin') {
        setStatusModal({
            visible: true,
            title: 'Protected Account',
            message: 'The Master Administrator account is protected and cannot be deleted for security reasons.',
            type: 'info'
        });
        return;
    }

    setChoiceModal({
        visible: true,
        title: 'Delete User?',
        message: `Are you sure you want to permanently remove ${userName}? All associated data will be lost.`,
        iconName: 'account-remove',
        accentColor: '#EF4444',
        options: [
            { 
              label: 'Yes, Delete User', 
              type: 'destructive', 
              onPress: async () => {
                try {
                  await deleteUser(userId);
                  setStatusModal({
                    visible: true,
                    title: 'Deleted!',
                    message: `User ${userName} has been successfully removed.`,
                    type: 'success'
                  });
                } catch (e) {
                  setStatusModal({
                    visible: true,
                    title: 'Error',
                    message: 'Failed to delete user. Please try again.',
                    type: 'error'
                  });
                }
              }
            }
        ]
    });
  }, [deleteUser, users]);

  const stats = useMemo(() => ({
    students: users.filter(u => u.role === 'student' && u.status === 'active').length,
    teachers: users.filter(u => u.role === 'teacher' && u.status === 'active').length,
  }), [users]);

  // ── Search + Filter ──
  const displayedUsers = useMemo(() => {
    let list = filter === 'all' ? users : users.filter(u => u.role === filter);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(u =>
        u.name.toLowerCase().includes(q) ||
        (u.studentId && u.studentId.toLowerCase().includes(q)) ||
        (u.teacherId && u.teacherId.toLowerCase().includes(q)) ||
        (u.email && u.email.toLowerCase().includes(q))
      );
    }
    // Active members come first unless sorting explicitly by 'inactive' first
    return [...list].sort((a, b) => {
      const aInactive = a.status !== 'active';
      const bInactive = b.status !== 'active';
      if (aInactive !== bInactive) {
        return userSort === 'inactive' ? (aInactive ? -1 : 1) : (aInactive ? 1 : -1);
      }

      if (userSort === 'id') {
        const idA = String(a.studentId || a.teacherId || a.id || '');
        const idB = String(b.studentId || b.teacherId || b.id || '');
        return idA.localeCompare(idB, undefined, { numeric: true, sensitivity: 'base' });
      }
      if (userSort === 'newest') {
        const da = (a as any).date || (a as any).createdAt || '';
        const db = (b as any).date || (b as any).createdAt || '';
        return db.localeCompare(da);
      }
      const cmp = (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' });
      return userSort === 'name-desc' ? -cmp : cmp;
    });
  }, [users, filter, search, userSort]);

  const userSortOptions: SortOption<'name-asc' | 'name-desc' | 'id' | 'inactive' | 'newest'>[] = useMemo(() => [
    { key: 'name-asc', label: 'A–Z' },
    { key: 'name-desc', label: 'Z–A' },
    { key: 'id', label: 'ID' },
    { key: 'inactive', label: 'Inactive' },
    { key: 'newest', label: 'Newest' },
  ], []);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, filter, userSort]);

  const { pagedItems: pagedUsers, totalPages, safePage } = useMemo(
    () => paginateItems(displayedUsers, currentPage, PAGE_SIZE, showAll),
    [displayedUsers, currentPage, showAll]
  );

  // ── Kids/members sorting cycle ──
  const USER_SORT_MODES: Array<'name-asc' | 'name-desc' | 'inactive' | 'newest'> = ['name-asc', 'name-desc', 'inactive', 'newest'];
  const cycleUserSort = () => {
    const idx = USER_SORT_MODES.indexOf(userSort);
    setUserSort(USER_SORT_MODES[(idx + 1) % USER_SORT_MODES.length]);
  };
  const userSortIcon =
    userSort === 'name-asc' ? 'sort-alphabetical-ascending' :
    userSort === 'name-desc' ? 'sort-alphabetical-descending' :
    userSort === 'inactive' ? 'account-cancel-outline' : 'sort-clock-descending';

  const ListHeader = useMemo(() => (
    <View className={theme === 'dark' ? 'bg-[#1E293B]' : ''}>
      <View style={{ paddingTop: Math.max(insets.top, 20) }} className="px-6 pb-4">
        <View className="flex-row items-center justify-between">
          <View className="flex-1 mr-4">
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              className={`${theme === 'dark' ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'} w-14 h-14 rounded-[18px] items-center justify-center border mb-4`}>
              <MaterialCommunityIcons name="arrow-left" size={24} color={theme === 'dark' ? '#FFF' : NAVY} />
            </TouchableOpacity>
            <Text className="text-[26px] font-black tracking-tight" style={{ color: theme === 'dark' ? '#FFFFFF' : '#111827' }}>Members</Text>
            <Text className="text-[11px] font-bold uppercase tracking-[2px] mt-1" style={{ color: '#9CA3AF' }}>Directory</Text>
          </View>
          <View className={`w-16 h-16 rounded-[22px] items-center justify-center border ${theme === 'dark' ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'}`}>
             <Image source={require('../../assets/icons/customer.webp')} style={{ width: 34, height: 34 }} resizeMode="contain" />
          </View>
        </View>
      </View>

      {/* Campus stats (AdminHome Campus Hub card) */}
      <View style={{ paddingHorizontal: 24, marginBottom: 16 }}>
        <View
          className={`rounded-[24px] border p-5 ${theme === 'dark' ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'}`}
          style={{ shadowColor: '#0F172A', shadowOpacity: 0.06, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 5 }}
        >
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-[15px] font-black tracking-tight" style={{ color: NAVY }}>
              Campus Hub
            </Text>
            <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: '#EEF2FF' }}>
              <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: NAVY }}>
                Live
              </Text>
            </View>
          </View>

          <View className="flex-row justify-between">
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => toggleFilter('student')}
              className={`w-[48%] rounded-[18px] p-3 border ${filter === 'student' ? 'border-[#1E3A8A]' : 'border-transparent'}`}
              style={{ backgroundColor: '#EEF2FF' }}
            >
              <View className="flex-row items-center">
                <Image
                  source={require('../../assets/icons/student.webp')}
                  style={{ width: 34, height: 34 }}
                  resizeMode="contain"
                />
                <View className="ml-2 flex-1">
                  <Text className="text-[22px] font-black leading-6" style={{ color: NAVY }}>
                    {stats.students}
                  </Text>
                  <Text className="text-[10px] font-bold" style={{ color: '#475569' }} numberOfLines={1}>
                    Students
                  </Text>
                </View>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => toggleFilter('teacher')}
              className={`w-[48%] rounded-[18px] p-3 border ${filter === 'teacher' ? 'border-[#1E3A8A]' : 'border-transparent'}`}
              style={{ backgroundColor: '#FEF3C7' }}
            >
              <View className="flex-row items-center">
                <Image
                  source={require('../../assets/icons/teacher.webp')}
                  style={{ width: 34, height: 34 }}
                  resizeMode="contain"
                />
                <View className="ml-2 flex-1">
                  <Text className="text-[22px] font-black leading-6" style={{ color: NAVY }}>
                    {stats.teachers}
                  </Text>
                  <Text className="text-[10px] font-bold" style={{ color: '#475569' }} numberOfLines={1}>
                    Staff
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Search bar — below Campus Hub, smaller */}
      <View style={{ paddingHorizontal: 24, marginBottom: 12 }}>
        <View className={`${theme === 'dark' ? 'bg-black/20 border-gray-800' : 'bg-white border-[#E5E7EB]'} flex-row items-center border rounded-[16px] px-3 py-2`}>
          <MaterialCommunityIcons name="magnify" size={18} color={NAVY} />
          <TextInput
            style={{
              flex: 1, marginLeft: 8, fontSize: 12, fontWeight: '700',
              color: theme === 'dark' ? '#fff' : '#111', paddingVertical: 4,
            }}
            placeholder="Search by name, ID or email..."
            placeholderTextColor={theme === 'dark' ? '#4B5563' : '#9CA3AF'}
            value={search}
            onChangeText={setSearch}
          />
          {search !== '' && (
            <TouchableOpacity onPress={() => setSearch('')} className="p-1 rounded-full" style={{ backgroundColor: '#F1F5F9' }}>
              <MaterialCommunityIcons name="close" size={14} color="#9CA3AF" />
            </TouchableOpacity>
          )}
        </View>
        <View style={{ marginTop: 10 }}>
          <SortPillsBar options={userSortOptions} selected={userSort} onSelect={setUserSort} />
        </View>
      </View>

      {/* Section label */}
      <View style={{ paddingHorizontal: 24, paddingBottom: 12, flexDirection: 'row', alignItems: 'center' }}>
        <Text className="text-[16px] font-black tracking-tight flex-1" style={{ color: theme === 'dark' ? '#FFFFFF' : '#111827' }}>
          {search ? `Results for "${search}"` : filter === 'all' ? 'Registered Members' : filter === 'student' ? 'Students' : 'Faculty Staff'}
          <Text className="text-[11px] ml-1.5" style={{ color: NAVY }}> ({displayedUsers.length})</Text>
        </Text>
        {(filter !== 'all' || search !== '') && (
          <TouchableOpacity onPress={() => { setFilter('all'); setSearch(''); }}
            className="px-3 py-1.5 rounded-full" style={{ backgroundColor: '#EEF2FF' }}>
            <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: NAVY }}>Clear all</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ), [stats.students, stats.teachers, theme, colors, filter, search, displayedUsers.length, userSort]);

  const renderItem: ListRenderItem<User> = useCallback(({ item }) => (
    <View style={{ paddingHorizontal: 24 }}>
      <UserItem
        user={item} colors={colors} theme={theme}
        isMenuOpen={activeMenuId === item.id}
        onMenuToggle={() => setActiveMenuId(prev => prev === item.id ? null : item.id)}
        getRoleIcon={getRoleIcon}
        onStatusToggle={toggleUserStatus}
        onDelete={handleDeleteUserPress}
        onEdit={(u: User) => setEditingUser(u)}
      />
    </View>
  ), [colors, theme, activeMenuId, getRoleIcon, toggleUserStatus, handleDeleteUserPress, insets, filter, search, stats]);

  return (
    <View className={`flex-1 ${colors.background}`}>
      <AuroraBackground />
        <FlatList
          data={pagedUsers}
          keyExtractor={item => String(item.id)}
          renderItem={renderItem}
          ListHeaderComponent={ListHeader}
          ListFooterComponent={
            <View style={{ paddingHorizontal: 24 }}>
              <PaginationBar
                currentPage={safePage}
                totalPages={totalPages}
                totalItems={displayedUsers.length}
                pageSize={PAGE_SIZE}
                showAll={showAll}
                onPageChange={setCurrentPage}
                onToggleShowAll={() => setShowAll((prev) => !prev)}
              />
              <View className="h-32" />
            </View>
          }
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
          keyboardShouldPersistTaps="handled"
          initialNumToRender={10}
          maxToRenderPerBatch={5}
          windowSize={5}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', paddingTop: 60, opacity: 0.3 }}>
              <MaterialCommunityIcons name="account-search-outline" size={64} color="#9CA3AF" />
              <Text style={{ fontWeight: '900', marginTop: 12, fontSize: 13,
                color: theme === 'dark' ? '#9CA3AF' : '#6B7280' }}>
                No users found
              </Text>
            </View>
          }
        />

        {/* FAB with Shake Animation */}
        <Animated.View
          style={{
            position: 'absolute',
            bottom: Math.max(insets.bottom, 24),
            right: 24,
            transform: [{ translateX: shakeAnim }],
            zIndex: 99
          }}
        >
          <TouchableOpacity
            className="h-14 rounded-[18px] items-center justify-center flex-row px-4"
            style={{ 
              elevation: 8,
              shadowColor: NAVY,
              shadowOffset: { width: 0, height: 10 },
              shadowOpacity: 0.5,
              shadowRadius: 15,
              backgroundColor: NAVY,
            }}
            onPress={() => setShowAddForm(true)}
            activeOpacity={0.9}
          >
            <MaterialCommunityIcons name="account-plus-outline" size={22} color="white" />
            <Text className="text-white font-black text-[12px] ml-2 uppercase tracking-widest">Add</Text>
          </TouchableOpacity>
        </Animated.View>

      {/* Add Modal */}
      <UserFormModal
        visible={showAddForm}
        onClose={closeAdd}
        onSubmit={handleAddSubmit}
        isSubmitting={isSubmitting}
        theme={theme}
        isEdit={false}
      />

      {/* Edit Modal */}
      <UserFormModal
        visible={!!editingUser}
        onClose={closeEdit}
        onSubmit={handleEditSubmit}
        isSubmitting={isSubmitting}
        theme={theme}
        initialData={editingUser}
        isEdit={true}
      />

      <ChoiceModal
        visible={choiceModal.visible}
        title={choiceModal.title}
        message={choiceModal.message}
        options={choiceModal.options}
        onClose={() => setChoiceModal(prev => ({ ...prev, visible: false }))}
        iconName={choiceModal.iconName}
        accentColor={choiceModal.accentColor}
      />

      <StatusModal
        visible={statusModal.visible}
        title={statusModal.title}
        message={statusModal.message}
        type={statusModal.type}
        onClose={() => setStatusModal(prev => ({ ...prev, visible: false }))}
      />
    </View>
  );
}

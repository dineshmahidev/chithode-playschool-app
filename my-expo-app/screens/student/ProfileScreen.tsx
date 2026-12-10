import React, { useState, useEffect, useRef } from 'react';
import { View, TouchableOpacity, ScrollView, Alert, KeyboardAvoidingView, Platform, Image, Modal } from 'react-native';
import { Text, TextInput } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth, User } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import AuroraBackground from '../../components/ui/AuroraBackground';

interface NavigationProps {
  navigate: (screen: string) => void;
  goBack: () => void;
}

interface ProfileScreenProps {
  navigation: NavigationProps;
  route?: { params?: { studentId?: string } };
}

const NAVY = '#1E3A8A';

// ── Sticker-image field icons (assets/icons PNGs) ──
const PNG_ICONS: Record<string, any> = {
  student: require('../../assets/icons/student.webp'),
  customer: require('../../assets/icons/customer.webp'),
  family: require('../../assets/icons/family.webp'),
  team: require('../../assets/icons/team.webp'),
  lock: require('../../assets/icons/lock.webp'),
  wallet: require('../../assets/icons/wallet.webp'),
  calendar: require('../../assets/icons/calendar.webp'),
  doctor: require('../../assets/icons/doctor.webp'),
  kindergarten: require('../../assets/icons/kindergarten.webp'),
  info: require('../../assets/icons/info.webp'),
};

// Map legacy vector-icon names → available PNG stickers (falls back to vector if none)
const MCI_TO_PNG: Record<string, string> = {
  account: 'student',
  'account-tie': 'customer',
  'face-woman': 'family',
  'account-group': 'team',
  'account-supervisor': 'team',
  'key-outline': 'lock',
  cash: 'wallet',
  calendar: 'calendar',
  'calendar-edit': 'calendar',
  'calendar-heart': 'calendar',
  cake: 'calendar',
  water: 'doctor',
};

const FieldIcon = ({ mci, png, color, size = 18 }: { mci?: string; png?: string; color?: string; size?: number }) => {
  const key = png || (mci ? MCI_TO_PNG[mci] : undefined);
  if (key && PNG_ICONS[key]) {
    return <Image source={PNG_ICONS[key]} style={{ width: size, height: size }} resizeMode="contain" />;
  }
  return <MaterialCommunityIcons name={(mci || 'information-outline') as any} size={size} color={color || NAVY} />;
};

// ─── Custom Date Picker Modal ──────────────────────────────────────────────────
function DatePickerModal({ visible, initialValue, onConfirm, onClose, theme, colors, title }: any) {
  const [year, setYear] = useState('');
  const [month, setMonth] = useState('');
  const [day, setDay] = useState('');

  useEffect(() => {
    if (visible) {
      const parts = initialValue ? initialValue.split('-') : ['', '', ''];
      setYear(parts[0] || '');
      setMonth(parts[1] || '');
      setDay(parts[2] || '');
    }
  }, [visible, initialValue]);

  const save = () => {
    if (day && month && year) {
      onConfirm(`${year}-${month.padStart(2,'0')}-${day.padStart(2,'0')}`);
      onClose();
    } else {
      Alert.alert('Oops!', 'Please fill Day, Month, and Year!');
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View className="flex-1 bg-black/60 items-center justify-center p-6">
        <View className={`${theme === 'dark' ? 'bg-[#1E293B]' : 'bg-white'} rounded-[24px] p-6 shadow-xl border ${theme === 'dark' ? 'border-gray-800' : 'border-[#E5E7EB]'}`}>
          <Text className={`text-2xl font-black ${colors.text} mb-1 tracking-tight`}>{title}</Text>
          <Text className={`text-[11px] ${colors.textTertiary} mb-5 font-bold`}>Enter details below to update date</Text>
          
          <View className="flex-row mb-5">
            <View className="flex-1 mr-2">
              <Text className={`text-[9px] font-black uppercase tracking-widest ${colors.textTertiary} mb-2 ml-1`}>Day</Text>
              <TextInput style={{ height: 52, borderRadius: 14, borderWidth: 1, textAlign: 'center', fontSize: 16, fontWeight: '700', color: theme === 'dark' ? '#fff' : '#111', backgroundColor: theme === 'dark' ? '#475569' : '#F9FAFB', borderColor: theme === 'dark' ? '#4e4e44' : '#E5E7EB' }}
                placeholder="DD" keyboardType="numeric" maxLength={2} value={day} onChangeText={setDay} />
            </View>
            <View className="flex-1 mx-1">
              <Text className={`text-[9px] font-black uppercase tracking-widest ${colors.textTertiary} mb-2 ml-1`}>Month</Text>
              <TextInput style={{ height: 52, borderRadius: 14, borderWidth: 1, textAlign: 'center', fontSize: 16, fontWeight: '700', color: theme === 'dark' ? '#fff' : '#111', backgroundColor: theme === 'dark' ? '#475569' : '#F9FAFB', borderColor: theme === 'dark' ? '#4e4e44' : '#E5E7EB' }}
                placeholder="MM" keyboardType="numeric" maxLength={2} value={month} onChangeText={setMonth} />
            </View>
            <View className="flex-[1.5] ml-2">
              <Text className={`text-[9px] font-black uppercase tracking-widest ${colors.textTertiary} mb-2 ml-1`}>Year</Text>
              <TextInput style={{ height: 52, borderRadius: 14, borderWidth: 1, textAlign: 'center', fontSize: 16, fontWeight: '700', color: theme === 'dark' ? '#fff' : '#111', backgroundColor: theme === 'dark' ? '#475569' : '#F9FAFB', borderColor: theme === 'dark' ? '#4e4e44' : '#E5E7EB' }}
                placeholder="YYYY" keyboardType="numeric" maxLength={4} value={year} onChangeText={setYear} />
            </View>
          </View>

          <TouchableOpacity onPress={save} className="py-4 rounded-[18px] items-center" style={{ backgroundColor: NAVY }}>
            <Text className="text-white font-black text-[13px]">Save Selection</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onClose} className="mt-3 py-3 items-center">
            <Text className={`${colors.textTertiary} font-black uppercase tracking-widest text-[10px]`}>Nevermind, Keep Old</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

export default function ProfileScreen({ navigation, route }: ProfileScreenProps) {
  const { user, users, updateProfile, updateUser, fees: allFees } = useAuth();
  const { colors, theme } = useTheme();
  
  const scrollRef = useRef<ScrollView>(null);
  const studentId = route?.params?.studentId;
  const targetUser = studentId ? users.find(u => u.id === studentId) : user;

  // Students may update parent/guardian details and password, but never their name or username.
  // Admin & Teacher own-profile only allows changing password (no parent/guardian fields, no username edit).
  const isStudentProfile = targetUser?.role === 'student';
  const isAdminEditingStudent = Boolean(studentId) && user?.role === 'admin';
  const canEditIdentity = isAdminEditingStudent;

  // ── Unified Financial Status Logic ──
  const financialSummary = React.useMemo(() => {
    if (!targetUser || targetUser.role !== 'student') return null;
    
    const dbId = targetUser.id?.toString();
    const schoolId = targetUser.studentId?.toString();
    const todayStr = new Date().toISOString().split('T')[0];
    const monthYearCode = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;

    const myFeesList = allFees.filter(f => (f.student_id?.toString() === dbId || f.student_id?.toString() === schoolId));
    const unpaidFees = myFeesList.filter(f => f.status === 'unpaid');
    const currentMonthPaid = myFeesList.find(f => f.date?.includes(monthYearCode) && f.status === 'paid');
    const currentMonthBilled = myFeesList.find(f => f.date?.includes(monthYearCode));

    let isOverdue = unpaidFees.some(f => f.due_date && f.due_date < todayStr);
    if (!isOverdue && !currentMonthPaid && !currentMonthBilled) {
      const dueDayNum = parseInt(targetUser.fee_due_day || '5');
      if (new Date().getDate() > dueDayNum) isOverdue = true;
    }

    const isPending = unpaidFees.length > 0 || (!currentMonthPaid && (targetUser.fees && parseInt(targetUser.fees) > 0));
    
    const dbUnpaidAmount = unpaidFees.reduce((sum, f) => sum + (f.amount || 0), 0);
    let extra = 0;
    if (!currentMonthBilled && targetUser.fees && parseInt(targetUser.fees) > 0) {
       extra = parseInt(targetUser.fees);
    }
    const totalAmount = dbUnpaidAmount + extra;

    return {
      status: isOverdue ? 'overdue' : (isPending ? 'pending' : 'paid'),
      total: totalAmount,
      title: isOverdue ? 'Balance Overdue' : (isPending ? 'Fees Pending' : 'Financials Secure')
    };
  }, [targetUser, allFees]);

  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 3;
  const [showBloodGroupPicker, setShowBloodGroupPicker] = useState(false);
  const bloodGroups = ['A+ve', 'A-ve', 'B+ve', 'B-ve', 'O+ve', 'O-ve', 'AB+ve', 'AB-ve'];

  const [name, setName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [fatherPhone, setFatherPhone] = useState('');
  const [motherName, setMotherName] = useState('');
  const [motherPhone, setMotherPhone] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [guardianRelation, setGuardianRelation] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [address, setAddress] = useState('');
  const [fees, setFees] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [admissionDate, setAdmissionDate] = useState('');
  const [avatar, setAvatar] = useState('');
  const [fatherPhoto, setFatherPhoto] = useState('');
  const [motherPhoto, setMotherPhoto] = useState('');
  const [guardianPhoto, setGuardianPhoto] = useState('');
  
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  
  // Date Picker Modal State
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerType, setPickerType] = useState<'dob' | 'admission'>('dob');

  // Sync state when targetUser changes
  useEffect(() => {
    if (targetUser) {
      setName(targetUser.name || '');
      setFatherName(targetUser.fatherName || '');
      setFatherPhone(targetUser.fatherPhone || '');
      setMotherName(targetUser.motherName || '');
      setMotherPhone(targetUser.motherPhone || '');
      setGuardianName(targetUser.parentName || '');
      setGuardianRelation(targetUser.guardianRelation || '');
      setGuardianPhone(targetUser.guardianPhone || '');
      setBloodGroup(targetUser.bloodGroup || '');
      setAddress(targetUser.address || '');
      setFees(targetUser.fees || '');
      setAdmissionDate(targetUser.admissionDate || '');
      setDateOfBirth(targetUser.date_of_birth || '');
      setAvatar(targetUser.avatar || '');
      setFatherPhoto(targetUser.fatherPhoto || '');
      setMotherPhoto(targetUser.motherPhoto || '');
      setGuardianPhoto(targetUser.guardianPhoto || '');
    }
  }, [targetUser]);

  // If redirected for specific student, start in edit mode
  useEffect(() => {
    if (studentId) {
      setIsEditing(true);
    }
  }, [studentId]);

  const handleUpdate = async () => {
    const trimmedPassword = newPassword.trim();
    if (trimmedPassword) {
      if (trimmedPassword.length < 6) {
        Alert.alert('Weak Password', 'Password must be at least 6 characters.');
        return;
      }
      if (trimmedPassword !== confirmPassword.trim()) {
        Alert.alert('Password Mismatch', 'New password and confirm password do not match.');
        return;
      }
    }

    // Non-student own profile (Admin / Teacher): password change only
    if (!studentId && !isStudentProfile) {
      if (!trimmedPassword) {
        Alert.alert('Enter Password', 'Please enter a new password to update.');
        return;
      }
      const success = await updateProfile({ password: trimmedPassword });
      if (success) {
        Alert.alert('Success', 'Password updated successfully!');
        setNewPassword('');
        setConfirmPassword('');
        setIsEditing(false);
      }
      return;
    }

    if (!name.trim()) {
      Alert.alert('Error', 'Name cannot be empty');
      return;
    }

    const updatedData: Partial<User> & { password?: string } = {
      name: canEditIdentity ? name : (targetUser?.name || name),
      fatherName,
      fatherPhone,
      motherName,
      motherPhone,
      parentName: guardianName,
      guardianRelation,
      guardianPhone,
      bloodGroup,
      address,
      fees,
      admissionDate: admissionDate || null,
      date_of_birth: dateOfBirth || null,
      avatar,
      fatherPhoto,
      motherPhoto,
      guardianPhoto,
    };

    if (trimmedPassword) {
      updatedData.password = trimmedPassword;
    }

    const success = studentId
      ? await updateUser(studentId, updatedData)
      : await updateProfile(updatedData);

    if (success) {
      Alert.alert('Success', studentId ? 'Student record updated!' : 'Profile updated!');
      setNewPassword('');
      setConfirmPassword('');
      setIsEditing(false);
      setCurrentStep(1);
      if (studentId) {
        navigation.goBack();
      }
    }
  };

  const renderInputField = (label: string, value: string, setValue: (val: string) => void, icon: string, placeholder: string, multiline: boolean = false) => (
    <View className="mb-4">
      <Text className={`text-[10px] font-black uppercase tracking-widest ${colors.textTertiary} mb-1.5 ml-1`}>{label}</Text>
      <View className={`flex-row items-center ${theme === 'dark' ? 'bg-[#475569]' : 'bg-gray-50'} rounded-[16px] px-4 border ${colors.border} ${multiline ? 'items-start py-3' : 'h-12'}`}>
        <FieldIcon mci={icon} color={NAVY} size={18} />
        <TextInput
          className={`flex-1 ${multiline ? 'h-20 pt-1' : ''} ml-3 font-bold text-[13px] ${colors.text}`}
          value={value}
          onChangeText={setValue}
          placeholder={placeholder}
          placeholderTextColor={theme === 'dark' ? '#6B7280' : '#9CA3AF'}
          editable={isEditing}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
        />
      </View>
    </View>
  );

  const pickImage = async (setter: (uri: string) => void) => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'We need camera roll permissions to upload photos!');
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
        setter(`data:image/jpeg;base64,${result.assets[0].base64}`);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const renderPhotoCard = (title: string, photoUri?: string, setter?: (uri: string) => void, png: string = 'student') => (
    <View className="items-center mx-2">
      <Text className={`text-[9px] font-black uppercase tracking-widest ${colors.textTertiary} mb-2`}>{title}</Text>
      <TouchableOpacity 
        activeOpacity={0.9}
        className="relative"
        onPress={() => isEditing && setter && pickImage(setter)}
      >
        {photoUri ? (
          <Image 
            source={{ uri: photoUri }} 
            style={{ width: 88, height: 88, borderRadius: 22 }} 
            resizeMode="cover" 
          />
        ) : (
          <Image 
            source={PNG_ICONS[png] || PNG_ICONS.student} 
            style={{ width: 88, height: 88, borderRadius: 22 }} 
            resizeMode="contain" 
          />
        )}
        
        {isEditing && (
          <View className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-[12px] items-center justify-center border-4 border-white" style={{ backgroundColor: NAVY }}>
            <MaterialCommunityIcons name="camera-flip-outline" size={14} color="white" />
          </View>
        )}
      </TouchableOpacity>
    </View>
  );

  const renderProgressBar = () => (
    <View className="flex-row items-center justify-center mb-6 px-4">
      {[1, 2, 3].map((step) => (
        <React.Fragment key={step}>
          <View className={`w-8 h-8 rounded-full items-center justify-center ${
            currentStep === step ? 'shadow-lg' : 
            currentStep > step ? 'bg-green-500' : (theme === 'dark' ? 'bg-gray-800' : 'bg-gray-200') + ' shadow-sm'
          }`} style={currentStep === step ? { backgroundColor: NAVY } : {}}>
            {currentStep > step ? (
              <MaterialCommunityIcons name="check" size={16} color="white" />
            ) : (
              <Text className={`text-[11px] font-black ${currentStep === step ? 'text-white' : 'text-gray-400'}`}>{step}</Text>
            )}
          </View>
          {step < 3 && (
            <View className={`w-10 h-1 mx-1.5 rounded-full ${
              currentStep > step ? 'bg-green-500' : (theme === 'dark' ? 'bg-gray-800' : 'bg-gray-200')
            }`} />
          )}
        </React.Fragment>
      ))}
    </View>
  );

  const renderDetailItem = (label: string, value: string | undefined, icon: string) => (
    <View className={`flex-row items-center mb-3 ${theme === 'dark' ? 'bg-[#1E293B] border-gray-800' : 'bg-[#F8FAFC] border-[#E5E7EB]'} p-3 rounded-[16px] border`}>
      <View className={`${theme === 'dark' ? 'bg-[#EEF2FF]/20' : 'bg-[#EEF2FF]'} w-9 h-9 rounded-[12px] items-center justify-center mr-3`}>
        <FieldIcon mci={icon} color={NAVY} size={18} />
      </View>
      <View className="flex-1">
        <Text className={`text-[9px] font-black uppercase tracking-widest ${theme === 'dark' ? 'text-gray-500' : 'text-gray-400'} mb-0.5`}>{label}</Text>
        <Text className={`text-[13px] font-black ${colors.text}`} numberOfLines={2}>{value || 'Not provided'}</Text>
      </View>
    </View>
  );

  const insets = useSafeAreaInsets();

  return (
    <View style={{ backgroundColor: colors.background }} className="flex-1">
      <AuroraBackground />
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <ScrollView ref={scrollRef} className="flex-1" showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={{ paddingTop: Math.max(insets.top, 20) }} className="px-6 pb-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-1 mr-4">
                <TouchableOpacity 
                  onPress={() => navigation.goBack()} 
                  className={`mb-4 ${colors.surface} w-14 h-14 rounded-[18px] items-center justify-center border ${colors.border}`}
                >
                  <MaterialCommunityIcons name="arrow-left" size={24} color={theme === 'dark' ? '#FFF' : NAVY} />
                </TouchableOpacity>
                <Text className="text-[10px] font-bold uppercase tracking-[2px]" style={{ color: '#9CA3AF' }}>
                  {studentId ? 'Student Record' : 'Account'}
                </Text>
                <Text className={`text-[24px] font-black tracking-tight mt-1 ${colors.text}`} numberOfLines={1}>
                  {studentId ? 'Edit Student' : 'My Profile'}
                </Text>
              </View>
              <View className={`w-14 h-14 rounded-[18px] items-center justify-center border ${theme === 'dark' ? 'bg-[#475569] border-gray-700' : 'bg-white border-[#E5E7EB]'}`}>
                <Image source={PNG_ICONS.student} style={{ width: 30, height: 30 }} resizeMode="contain" />
              </View>
            </View>
          </View>

          {/* Form Step Section */}
          <View className="px-6 mt-4">
            {isEditing && isStudentProfile && renderProgressBar()}

            <View className={`${theme === 'dark' ? 'bg-[#1E293B]' : 'bg-white'} rounded-[20px] p-4 shadow-lg border ${theme === 'dark' ? 'border-gray-800' : 'border-[#E5E7EB]'}`}>
              
              {!isEditing ? (
                // View Mode
                <View>
                   <View className="items-center mb-8">
                      {renderPhotoCard(
                        targetUser?.role === 'admin'
                          ? 'Admin Account'
                          : targetUser?.role === 'teacher'
                            ? 'Faculty Account'
                            : 'Student Account',
                        avatar,
                        undefined,
                        targetUser?.role === 'student' ? 'student' : 'customer'
                      )}
                        <Text className={`text-[14px] font-black ${colors.text} mt-3 tracking-tight`} numberOfLines={1}>{targetUser?.name}</Text>
                        <View className="px-3 py-1.5 rounded-full mt-2 flex-row items-center" style={{ backgroundColor: '#DCFCE7' }}>
                          <View className="w-1.5 h-1.5 rounded-full mr-1.5" style={{ backgroundColor: '#16A34A' }} />
                          <Text className="font-black text-[9px] uppercase tracking-widest" style={{ color: '#166534' }}>Verified Record</Text>
                        </View>
                    </View>

                    {/* Financial Summary Card (Cumulative) */}
                    {financialSummary && (
                       <View className={`mb-5 rounded-[20px] overflow-hidden border ${financialSummary.status === 'overdue' ? 'border-[#FECACA] bg-[#FEF2F2]' : (financialSummary.status === 'pending' ? 'border-[#FDE68A] bg-[#FFFBEB]' : 'border-[#BBF7D0] bg-[#F0FDF4]')}`}>
                          <View className="p-4 flex-row items-center justify-between">
                             <View>
                                <Text className={`text-[9px] font-black uppercase tracking-widest ${financialSummary.status === 'overdue' ? 'text-[#991B1B]' : (financialSummary.status === 'pending' ? 'text-[#92400E]' : 'text-[#166534]')}`}>
                                  {financialSummary.title}
                                </Text>
                                <Text className={`text-[22px] font-black ${colors.text} tracking-tight mt-1`}>
                                  ₹{financialSummary.total.toLocaleString()}
                                </Text>
                             </View>
                             <View className={`w-11 h-11 rounded-[15px] items-center justify-center ${financialSummary.status === 'overdue' ? 'bg-[#FEE2E2]' : (financialSummary.status === 'pending' ? 'bg-[#FEF3C7]' : 'bg-[#DCFCE7]')}`}>
                                <MaterialCommunityIcons 
                                  name={financialSummary.status === 'overdue' ? 'cash-remove' : (financialSummary.status === 'pending' ? 'cash-clock' : 'cash-check')} 
                                  size={22} 
                                  color={financialSummary.status === 'overdue' ? '#991B1B' : (financialSummary.status === 'pending' ? '#92400E' : '#166534')} 
                                />
                             </View>
                          </View>
                       </View>
                    )}


                    <View className="mb-5">
                      <View className="flex-row items-center justify-between mb-3">
                        <Text className={`text-[14px] font-black ${colors.text} tracking-tight`}>Identity Records</Text>
                        <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: '#EEF2FF' }}>
                          <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: NAVY }}>Secure</Text>
                        </View>
                      </View>
                     {renderDetailItem('Username (Locked)', targetUser?.username || targetUser?.email, 'lock')}
                     {renderDetailItem('Date of Birth', targetUser?.date_of_birth, 'calendar-heart')}
                     {isStudentProfile && renderDetailItem('Blood Group', targetUser?.bloodGroup, 'water')}
                     {renderDetailItem('Contact Number', targetUser?.phone, 'phone')}
                     {renderDetailItem('Home Address', targetUser?.address, 'map-marker')}
                   </View>

                    {isStudentProfile && (
                      <View className="mb-4">
                        <View className="flex-row items-center justify-between mb-3 pt-4 border-t border-[#F1F5F9]">
                          <Text className={`text-[14px] font-black ${colors.text} tracking-tight`}>Family & Guardian</Text>
                          <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: '#EEF2FF' }}>
                            <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: NAVY }}>Contact</Text>
                          </View>
                        </View>
                       {renderDetailItem("Father's Name", targetUser?.fatherName, 'account-tie')}
                       {renderDetailItem("Father's Contact", targetUser?.fatherPhone, 'phone')}
                       {renderDetailItem("Mother's Name", targetUser?.motherName, 'face-woman')}
                       {renderDetailItem("Mother's Contact", targetUser?.motherPhone, 'phone')}
                       {renderDetailItem("Guardian Name", targetUser?.parentName, 'account-group')}
                       {renderDetailItem("Guardian Relation", targetUser?.guardianRelation, 'account-supervisor')}
                       {renderDetailItem("Guardian Contact", targetUser?.guardianPhone, 'phone-check')}
                     </View>
                    )}

                   <TouchableOpacity 
                    onPress={() => setIsEditing(true)}
                    className={`${theme === 'dark' ? 'bg-[#475569] border-gray-700' : 'border-[#E0E7FF]'} py-4 rounded-[18px] items-center mt-4 border`}
                    style={theme === 'dark' ? {} : { backgroundColor: '#EEF2FF' }}
                  >
                    <View className="flex-row items-center">
                      <MaterialCommunityIcons name={isStudentProfile ? 'pencil-box-multiple-outline' : 'key-outline'} size={18} color={NAVY} />
                      <Text className="font-black text-[12px] ml-2" style={{ color: NAVY }}>
                        {isStudentProfile ? 'Edit Parent Details & Password' : 'Change Password'}
                      </Text>
                    </View>
                   </TouchableOpacity>
                </View>
              ) : !isStudentProfile ? (
                // Admin & Teacher own profile: Change Password Only (no username edit, no parent/guardian fields)
                <View>
                  <Text className="font-black text-[11px] mb-4 uppercase tracking-widest" style={{ color: NAVY }}>
                    Account Security · Change Password
                  </Text>

                  <View className="mb-4">
                    <Text className={`text-[10px] font-black uppercase tracking-widest ${colors.textTertiary} mb-1.5 ml-1`}>Username</Text>
                    <View className={`flex-row items-center ${theme === 'dark' ? 'bg-[#475569]/60' : 'bg-gray-100'} rounded-[16px] px-4 h-12 border ${colors.border}`}>
                      <FieldIcon png="lock" size={18} />
                      <Text className={`flex-1 ml-3 font-bold text-[13px] ${colors.text}`} numberOfLines={1}>
                        {targetUser?.username || targetUser?.email || '—'}
                      </Text>
                      <MaterialCommunityIcons name="lock" size={16} color={colors.textTertiary} />
                    </View>
                    <Text className={`text-[9px] font-bold mt-1.5 ml-1 ${colors.textTertiary}`}>
                      Username cannot be changed.
                    </Text>
                  </View>

                  <View className="mb-4">
                    <Text className={`text-[10px] font-black uppercase tracking-widest ${colors.textTertiary} mb-1.5 ml-1`}>New Password</Text>
                    <View className={`flex-row items-center ${theme === 'dark' ? 'bg-[#475569]' : 'bg-gray-50'} rounded-[16px] px-4 border ${colors.border} h-12`}>
                      <FieldIcon mci="key-outline" color={NAVY} size={18} />
                      <TextInput
                        className={`flex-1 ml-3 font-bold text-[13px] ${colors.text}`}
                        value={newPassword}
                        onChangeText={setNewPassword}
                        placeholder="Minimum 6 characters"
                        placeholderTextColor={theme === 'dark' ? '#6B7280' : '#9CA3AF'}
                        secureTextEntry={!showPassword}
                        autoCapitalize="none"
                      />
                      <TouchableOpacity onPress={() => setShowPassword(p => !p)}>
                        <MaterialCommunityIcons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.textTertiary} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View className="mb-4">
                    <Text className={`text-[10px] font-black uppercase tracking-widest ${colors.textTertiary} mb-1.5 ml-1`}>Confirm Password</Text>
                    <View className={`flex-row items-center ${theme === 'dark' ? 'bg-[#475569]' : 'bg-gray-50'} rounded-[16px] px-4 border ${colors.border} h-12`}>
                      <FieldIcon mci="key-outline" color={NAVY} size={18} />
                      <TextInput
                        className={`flex-1 ml-3 font-bold text-[13px] ${colors.text}`}
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                        placeholder="Re-enter new password"
                        placeholderTextColor={theme === 'dark' ? '#6B7280' : '#9CA3AF'}
                        secureTextEntry={!showPassword}
                        autoCapitalize="none"
                      />
                    </View>
                  </View>

                  <View className="flex-row mt-4" style={{ columnGap: 12 }}>
                    <TouchableOpacity
                      onPress={() => {
                        setIsEditing(false);
                        setNewPassword('');
                        setConfirmPassword('');
                      }}
                      className={`flex-1 ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-200'} py-3.5 rounded-[18px] items-center`}
                    >
                      <Text className={`${theme === 'dark' ? 'text-gray-300' : 'text-gray-600'} font-black text-[13px]`}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={handleUpdate}
                      className="flex-1 py-3.5 rounded-[18px] items-center"
                      style={{ backgroundColor: NAVY }}
                    >
                      <Text className="text-white font-black text-[13px]">Update Password</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                // Edit Mode with Steps
                <View>
                   {currentStep === 1 && (
                     <View>
                        <Text className="font-black text-[11px] mb-4 uppercase tracking-widest" style={{ color: NAVY }}>Step 1: Personal Info</Text>
                       <View className="items-center mb-8">
                         {renderPhotoCard('Account Profile', avatar, setAvatar)}
                       </View>
                       {canEditIdentity ? (
                         renderInputField('Student Name', name, setName, 'account', 'Full Name')
                       ) : (
                         <View className="mb-4">
                            <Text className={`text-[10px] font-black uppercase tracking-widest ${colors.textTertiary} mb-1.5 ml-1`}>Student Name</Text>
                            <View className={`flex-row items-center ${theme === 'dark' ? 'bg-[#475569]/60' : 'bg-gray-100'} rounded-[16px] px-4 h-12 border ${colors.border}`}>
                              <FieldIcon png="student" size={18} />
                              <Text className={`flex-1 ml-3 font-bold text-[13px] ${colors.text}`} numberOfLines={1}>{name || '—'}</Text>
                              <MaterialCommunityIcons name="lock" size={16} color={colors.textTertiary} />
                            </View>
                            <Text className={`text-[9px] font-bold mt-1.5 ml-1 ${colors.textTertiary}`}>
                              Name and username are updated by the school office.
                            </Text>
                          </View>
                       )}
                       
                        <View className="mb-4">
                          <Text className={`text-[10px] font-black uppercase tracking-widest ${colors.textTertiary} mb-1.5 ml-1`}>Date of Birth</Text>
                          <TouchableOpacity 
                            disabled={!isEditing}
                            onPress={() => { setPickerType('dob'); setPickerVisible(true); }}
                            className={`flex-row items-center ${theme === 'dark' ? 'bg-[#475569]' : 'bg-gray-50'} rounded-[16px] px-4 h-12 border ${colors.border}`}
                          >
                            <FieldIcon png="calendar" size={18} />
                            <Text className={`flex-1 ml-3 font-bold text-[13px] ${dateOfBirth ? colors.text : (theme === 'dark' ? 'text-gray-500' : 'text-gray-400')}`}>
                              {dateOfBirth || 'Select Birthday'}
                            </Text>
                            <FieldIcon png="calendar" size={18} />
                          </TouchableOpacity>
                        </View>
                        
                        <View className="mb-4">
                          <Text className={`text-[10px] font-black uppercase tracking-widest ${colors.textTertiary} mb-1.5 ml-1`}>Blood Group</Text>
                          <TouchableOpacity 
                            onPress={() => setShowBloodGroupPicker(true)}
                            className={`flex-row items-center ${theme === 'dark' ? 'bg-[#475569]' : 'bg-gray-50'} rounded-[16px] px-4 h-12 border ${colors.border}`}
                          >
                            <FieldIcon png="doctor" size={18} />
                            <Text className={`flex-1 ml-3 font-bold text-[13px] ${bloodGroup ? colors.text : (theme === 'dark' ? 'text-gray-500' : 'text-gray-400')}`}>
                              {bloodGroup || 'Select Blood Group'}
                            </Text>
                            <MaterialCommunityIcons name="chevron-down" size={20} color={colors.textTertiary} />
                          </TouchableOpacity>
                        </View>

                        {/* Admin specific fields */}
                        {user?.role === 'admin' && (
                          <View className={`pt-4 border-t ${theme === 'dark' ? 'border-gray-800' : 'border-gray-100'} mt-4`}>
                            <Text className={`${colors.textTertiary} font-black text-[10px] uppercase mb-4 tracking-widest`}>Admin Controls</Text>
                             <View className="mb-4">
                               <Text className={`text-[10px] font-black uppercase tracking-widest ${colors.textTertiary} mb-1.5 ml-1`}>Admission Date</Text>
                               <TouchableOpacity 
                                 disabled={!isEditing}
                                 onPress={() => { setPickerType('admission'); setPickerVisible(true); }}
                                 className={`flex-row items-center ${theme === 'dark' ? 'bg-[#475569]' : 'bg-gray-50'} rounded-[16px] px-4 h-12 border ${colors.border}`}
                               >
                                 <FieldIcon png="calendar" size={18} />
                                 <Text className={`flex-1 ml-3 font-bold text-[13px] ${admissionDate ? colors.text : (theme === 'dark' ? 'text-gray-500' : 'text-gray-400')}`}>
                                   {admissionDate || 'Select Date'}
                                 </Text>
                                 <FieldIcon png="calendar" size={18} />
                               </TouchableOpacity>
                             </View>
                            {renderInputField('Monthly Fees', fees, setFees, 'cash', 'e.g. ₹15,000')}
                          </View>
                        )}
                     </View>
                   )}

                   {currentStep === 2 && (
                     <View>
                        <Text className="font-black text-[11px] mb-4 uppercase tracking-widest" style={{ color: NAVY }}>Step 2: Family Info</Text>

                        {/* Father Category */}
                        <View className="mb-6 pt-4 border-t border-gray-100 dark:border-gray-800">
                          <Text className={`${colors.textTertiary} font-black text-[10px] uppercase mb-4 tracking-widest`}>Father Information</Text>
                          <View className="mb-4 items-center flex-row rounded-[20px] p-3 border border-[#E5E7EB] dark:border-gray-800">
                            {renderPhotoCard('Father Photo', fatherPhoto, setFatherPhoto, 'customer')}
                            <View className="flex-1 ml-3 pr-1">
                              <Text className={`text-[9px] font-bold ${colors.textTertiary} mb-1 uppercase tracking-widest`}>Verification Required</Text>
                              <Text className={`text-[11px] ${colors.text} font-black leading-4`}>Please upload a clear portrait for the student's records.</Text>
                            </View>
                          </View>
                         {renderInputField("Father's Name", fatherName, setFatherName, 'account-tie', 'Father Name')}
                         {renderInputField("Father's Phone", fatherPhone, setFatherPhone, 'phone', 'Father Number')}
                       </View>

                        {/* Mother Category */}
                        <View className="mb-6 pt-4 border-t border-gray-100 dark:border-gray-800">
                          <Text className={`${colors.textTertiary} font-black text-[10px] uppercase mb-4 tracking-widest`}>Mother Information</Text>
                          <View className="mb-4 items-center flex-row rounded-[20px] p-3 border border-[#E5E7EB] dark:border-gray-800">
                            {renderPhotoCard('Mother Photo', motherPhoto, setMotherPhoto, 'family')}
                            <View className="flex-1 ml-3 pr-1">
                              <Text className={`text-[9px] font-bold ${colors.textTertiary} mb-1 uppercase tracking-widest`}>Identity Photo</Text>
                              <Text className={`text-[11px] ${colors.text} font-black leading-4`}>Clear facial photo preferred for security verification.</Text>
                            </View>
                          </View>
                         {renderInputField("Mother's Name", motherName, setMotherName, 'face-woman', 'Mother Name')}
                         {renderInputField("Mother's Phone", motherPhone, setMotherPhone, 'phone', 'Mother Number')}
                       </View>

                        {/* Guardian Category */}
                        <View className="mb-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                          <Text className={`${colors.textTertiary} font-black text-[10px] uppercase mb-4 tracking-widest`}>Guardian Information</Text>
                          <View className="mb-4 items-center flex-row rounded-[20px] p-3 border border-[#E5E7EB] dark:border-gray-800">
                            {renderPhotoCard('Guardian Photo', guardianPhoto, setGuardianPhoto, 'team')}
                            <View className="flex-1 ml-3 pr-1">
                              <Text className={`text-[9px] font-bold ${colors.textTertiary} mb-1 uppercase tracking-widest`}>Optional Record</Text>
                              <Text className={`text-[11px] ${colors.text} font-black leading-4`}>Required if primary parents are not reachable.</Text>
                            </View>
                          </View>
                         {renderInputField('Guardian Name', guardianName, setGuardianName, 'account-group', 'Guardian Name')}
                         {renderInputField('Guardian Relation', guardianRelation, setGuardianRelation, 'account-supervisor', 'e.g. Uncle, Aunt, Grandparent')}
                         {renderInputField('Guardian Phone', guardianPhone, setGuardianPhone, 'phone', 'Guardian Number')}
                       </View>
                     </View>
                   )}

                   {currentStep === 3 && (
                     <View>
                        <Text className="font-black text-[11px] mb-4 uppercase tracking-widest" style={{ color: NAVY }}>Step 3: Contact & Security</Text>
                        {renderInputField('Residential Address', address, setAddress, 'map-marker', 'Full Address', true)}
                        {!studentId && (
                          <View className="mt-4">
                            <Text className="font-black text-[11px] mb-4 uppercase tracking-widest" style={{ color: NAVY }}>Account Security</Text>
                            <View className="mb-4">
                              <Text className={`text-[10px] font-black uppercase tracking-widest ${colors.textTertiary} mb-1.5 ml-1`}>New Password</Text>
                              <View className={`flex-row items-center ${theme === 'dark' ? 'bg-[#475569]' : 'bg-gray-50'} rounded-[16px] px-4 border ${colors.border} h-12`}>
                                <FieldIcon mci="key-outline" color={NAVY} size={18} />
                                <TextInput
                                  className={`flex-1 ml-3 font-bold text-[13px] ${colors.text}`}
                                  value={newPassword}
                                  onChangeText={setNewPassword}
                                  placeholder="Enter new password (min 6 chars)"
                                  placeholderTextColor={theme === 'dark' ? '#6B7280' : '#9CA3AF'}
                                  secureTextEntry={!showPassword}
                                  autoCapitalize="none"
                                />
                                <TouchableOpacity onPress={() => setShowPassword(p => !p)}>
                                  <MaterialCommunityIcons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.textTertiary} />
                                </TouchableOpacity>
                              </View>
                            </View>
                            {newPassword.length > 0 && (
                              <View className="mb-4">
                                <Text className={`text-[10px] font-black uppercase tracking-widest ${colors.textTertiary} mb-1.5 ml-1`}>Confirm Password</Text>
                                <View className={`flex-row items-center ${theme === 'dark' ? 'bg-[#475569]' : 'bg-gray-50'} rounded-[16px] px-4 border ${colors.border} h-12`}>
                                  <FieldIcon mci="key-outline" color={NAVY} size={18} />
                                  <TextInput
                                    className={`flex-1 ml-3 font-bold text-[13px] ${colors.text}`}
                                    value={confirmPassword}
                                    onChangeText={setConfirmPassword}
                                    placeholder="Re-enter new password"
                                    placeholderTextColor={theme === 'dark' ? '#6B7280' : '#9CA3AF'}
                                    secureTextEntry={!showPassword}
                                    autoCapitalize="none"
                                  />
                                </View>
                              </View>
                            )}
                          </View>
                        )}
                        {studentId && (
                           <View className={`mt-4 py-5 items-center px-4 rounded-[18px] border ${theme === 'dark' ? 'bg-[#1E293B] border-gray-700' : 'bg-[#EEF2FF] border-[#E0E7FF]'}`}>
                             <MaterialCommunityIcons name="shield-check" size={32} color={NAVY} />
                             <Text className="font-black text-[13px] text-center mt-2" style={{ color: NAVY }}>Professional Record Management</Text>
                             <Text className={`text-[10px] font-bold text-center px-6 mt-1 ${colors.textTertiary}`}>Changes are synced with the central student database instantly.</Text>
                           </View>
                        )}
                     </View>
                   )}

                    {/* Step Navigation Buttons */}
                    <View className="flex-row mt-6" style={{ columnGap: 12 }}>
                      {currentStep > 1 ? (
                        <TouchableOpacity 
                          onPress={() => setCurrentStep(prev => prev - 1)}
                          className={`flex-1 ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-200'} py-3.5 rounded-[18px] items-center`}
                        >
                          <Text className={`${theme === 'dark' ? 'text-gray-300' : 'text-gray-600'} font-black text-[13px]`}>Back</Text>
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity 
                         onPress={() => {
                           if (studentId) {
                             navigation.goBack();
                           } else {
                             setIsEditing(false);
                             setCurrentStep(1);
                           }
                         }}
                         className={`flex-1 ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-200'} py-3.5 rounded-[18px] items-center`}
                       >
                         <Text className={`${theme === 'dark' ? 'text-gray-300' : 'text-gray-600'} font-black text-[13px]`}>Cancel</Text>
                       </TouchableOpacity>
                      )}

                      {currentStep < totalSteps ? (
                        <TouchableOpacity 
                          onPress={() => {
                            setCurrentStep(prev => prev + 1);
                            scrollRef.current?.scrollTo({ y: 0, animated: true });
                          }}
                          className="flex-1 py-3.5 rounded-[18px] items-center"
                          style={{ backgroundColor: NAVY }}
                        >
                          <Text className="text-white font-black text-[13px]">Next</Text>
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity 
                          onPress={handleUpdate}
                          className="flex-1 py-3.5 rounded-[18px] items-center"
                          style={{ backgroundColor: NAVY }}
                        >
                          <Text className="text-white font-black text-[13px]">Finish</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                </View>
              )}
            </View>

          </View>
          <View className="h-32" />
        </ScrollView>
      </KeyboardAvoidingView>

      <DatePickerModal 
        visible={pickerVisible}
        title={pickerType === 'dob' ? 'Student Birthday' : 'Admission Date'}
        initialValue={pickerType === 'dob' ? dateOfBirth : admissionDate}
        onConfirm={pickerType === 'dob' ? setDateOfBirth : setAdmissionDate}
        onClose={() => setPickerVisible(false)}
        theme={theme}
        colors={colors}
      />

      {/* Blood Group Picker Modal - Root Level */}
      {showBloodGroupPicker && (
         <View className="absolute inset-0 z-[999] items-center justify-center p-6 bg-black/60">
            <View className={`${colors.surface} w-full rounded-[24px] p-6 border ${colors.border}`} style={{ elevation: 8 }}>
              <Text className={`text-[16px] font-black ${colors.text} mb-4`}>Select Blood Group</Text>
              <View className="flex-row flex-wrap justify-between">
                {bloodGroups.map((group) => (
                  <TouchableOpacity
                    key={group}
                    onPress={() => {
                      setBloodGroup(group);
                      setShowBloodGroupPicker(false);
                    }}
                    className={`w-[48%] py-3 rounded-[16px] mb-3 items-center border`}
                    style={bloodGroup === group ? { backgroundColor: NAVY, borderColor: NAVY } : { borderColor: colors.border || '#E5E7EB' }}
                  >
                    <Text className={`text-[12px] font-black ${bloodGroup === group ? 'text-white' : colors.text}`}>{group}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity 
                onPress={() => setShowBloodGroupPicker(false)}
                className={`mt-3 ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-200'} py-3 rounded-[16px] items-center`}
              >
                <Text className={`${theme === 'dark' ? 'text-gray-300' : 'text-gray-600'} font-black text-[12px]`}>Close</Text>
              </TouchableOpacity>
            </View>
         </View>
      )}
    </View>
  );
}


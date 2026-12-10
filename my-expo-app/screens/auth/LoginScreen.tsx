import React, { useEffect, useState } from 'react';
import {
  View,
  TouchableOpacity,
  Dimensions,
  Image,
  KeyboardAvoidingView,
  Platform,
  Modal,
  Linking,
  Keyboard,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Text, TextInput } from '../../components/ui/AppText';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, Easing } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../contexts/AuthContext';
import PremiumPopup from '../../components/PremiumPopup';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AuroraBackground from '../../components/ui/AuroraBackground';
import '../../global.css';

const { height } = Dimensions.get('window');

const NAVY = '#1E3A8A';
const NAVY_DARK = '#152C68';
const AMBER = '#FBBF24';
const ADMIN_PHONE_RAW = '9787751430';
const ADMIN_PHONE_DISPLAY = '+91 97877 51430';

interface LoginScreenProps {
  onLogin: () => void;
  onOpenPrivacy: () => void;
}

export default function LoginScreen({ onLogin, onOpenPrivacy }: LoginScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<'username' | 'password' | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [statusModal, setStatusModal] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'error' as 'success' | 'error' | 'info' | 'action',
  });

  const { login } = useAuth();
  const insets = useSafeAreaInsets();

  const formTranslateY = useSharedValue(height * 0.16);
  const formOpacity = useSharedValue(0);
  const headerOpacity = useSharedValue(1);
  const headerScale = useSharedValue(1);

  useEffect(() => {
    formTranslateY.value = withTiming(0, { duration: 700, easing: Easing.out(Easing.exp) });
    formOpacity.value = withTiming(1, { duration: 600 });

    const showSub = Keyboard.addListener('keyboardDidShow', () => {
      headerOpacity.value = withTiming(0.15, { duration: 220 });
      headerScale.value = withTiming(0.92, { duration: 220 });
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      headerOpacity.value = withTiming(1, { duration: 220 });
      headerScale.value = withTiming(1, { duration: 220 });
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const formAnimatedStyle = useAnimatedStyle(() => ({
    opacity: formOpacity.value,
    transform: [{ translateY: formTranslateY.value }],
  }));

  const headerAnimatedStyle = useAnimatedStyle(() => ({
    opacity: headerOpacity.value,
    transform: [{ scale: headerScale.value }],
  }));

  const handleLogin = async () => {
    if (!username.trim() || !password) {
      setStatusModal({
        visible: true,
        title: 'Missing Details',
        message: 'Please enter both your username and password to continue.',
        type: 'error',
      });
      return;
    }

    setIsLoading(true);
    try {
      const success = await login(username.trim(), password);
      if (success) {
        onLogin();
      } else {
        setStatusModal({
          visible: true,
          title: 'Login Failed',
          message: 'Invalid username or password. Please check your credentials and try again.',
          type: 'error',
        });
      }
    } catch (error: any) {
      if (error.message === 'INACTIVE_USER_ALERT') {
        setStatusModal({
          visible: true,
          title: 'Account Inactive',
          message: 'This account is currently inactive. Please contact the school admin to reactivate access.',
          type: 'info',
        });
      } else {
        setStatusModal({
          visible: true,
          title: 'Connection Error',
          message: 'Unable to sign in right now. Please try again or contact the school office.',
          type: 'error',
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleCallAdmin = () => {
    Linking.openURL(`tel:${ADMIN_PHONE_RAW}`);
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#FAFAF8' }}>
      <AuroraBackground />

      {/* Background artwork — clear top/middle with smooth bottom fade */}
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
        <Image
          source={require('../../assets/images/playschool_teacher_login_bg.webp')}
          style={{ width: '100%', height: '100%' }}
          resizeMode="cover"
        />
        <LinearGradient
          colors={[
            'rgba(250,250,248,0.2)',
            'rgba(250,250,248,0)',
            'rgba(250,250,248,0)',
            'rgba(250,250,248,0.75)',
            '#FAFAF8',
            '#FAFAF8',
          ]}
          locations={[0, 0.14, 0.48, 0.65, 0.78, 1]}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'space-between',
            paddingTop: Math.max(insets.top + 16, 36),
            paddingBottom: Math.max(insets.bottom + 16, 24),
            paddingHorizontal: 20,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Top Brand Section */}
          <Animated.View style={[headerAnimatedStyle, { alignItems: 'center', marginTop: 8 }]}>
            <View
              style={{
                width: 84,
                height: 84,
                borderRadius: 26,
                backgroundColor: '#FFFFFF',
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 2,
                borderColor: '#FEF3C7',
                shadowColor: NAVY,
                shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.14,
                shadowRadius: 18,
                elevation: 8,
              }}
            >
              <Image
                source={require('../../assets/images/splash-logo.png')}
                style={{ width: 66, height: 66 }}
                resizeMode="contain"
              />
            </View>

            <Image
              source={require('../../assets/images/splash-text.webp')}
              style={{ width: 200, height: 52, marginTop: 12 }}
              resizeMode="contain"
            />

            <View
              style={{
                marginTop: 8,
                paddingHorizontal: 14,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: '#FEF3C7',
                borderWidth: 1,
                borderColor: '#FDE68A',
                flexDirection: 'row',
                alignItems: 'center',
              }}
            >
              <MaterialCommunityIcons name="school-outline" size={13} color="#92400E" />
              <Text
                style={{
                  color: '#92400E',
                  fontSize: 10,
                  fontWeight: '800',
                  letterSpacing: 1.4,
                  marginLeft: 6,
                }}
              >
                PLAY SCHOOL PORTAL
              </Text>
            </View>
          </Animated.View>

          {/* Elevated Login Card */}
          <Animated.View style={[formAnimatedStyle, { marginTop: 24 }]}>
            <View
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.96)',
                borderRadius: 28,
                paddingHorizontal: 22,
                paddingTop: 26,
                paddingBottom: 22,
                borderWidth: 1,
                borderColor: '#E5E7EB',
                shadowColor: '#0F172A',
                shadowOffset: { width: 0, height: 12 },
                shadowOpacity: 0.08,
                shadowRadius: 24,
                elevation: 10,
              }}
            >
              {/* Card Title */}
              <View style={{ marginBottom: 20 }}>
                <Text style={{ color: NAVY, fontSize: 24, fontWeight: '800' }}>
                  Welcome Back
                </Text>
                <Text style={{ color: '#64748B', fontSize: 13, fontWeight: '500', marginTop: 3 }}>
                  Sign in with your school username and password
                </Text>
              </View>

              {/* Username Input */}
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: '800',
                  color: '#64748B',
                  letterSpacing: 1.2,
                  marginBottom: 6,
                  marginLeft: 2,
                }}
              >
                USERNAME
              </Text>
              <View
                style={{
                  backgroundColor: focusedField === 'username' ? '#FFFFFF' : '#F8FAFC',
                  borderRadius: 16,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  borderWidth: 1.5,
                  borderColor: focusedField === 'username' ? NAVY : '#E2E8F0',
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginBottom: 14,
                }}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 11,
                    backgroundColor: '#EEF2FF',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <MaterialCommunityIcons name="account-outline" size={19} color={NAVY} />
                </View>
                <TextInput
                  style={{
                    flex: 1,
                    marginLeft: 12,
                    fontWeight: '600',
                    color: '#0F172A',
                    fontSize: 15,
                    paddingVertical: Platform.OS === 'ios' ? 4 : 4,
                  }}
                  placeholder="Enter username"
                  placeholderTextColor="#94A3B8"
                  value={username}
                  onChangeText={setUsername}
                  onFocus={() => setFocusedField('username')}
                  onBlur={() => setFocusedField(null)}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              {/* Password Input */}
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: '800',
                  color: '#64748B',
                  letterSpacing: 1.2,
                  marginBottom: 6,
                  marginLeft: 2,
                }}
              >
                PASSWORD
              </Text>
              <View
                style={{
                  backgroundColor: focusedField === 'password' ? '#FFFFFF' : '#F8FAFC',
                  borderRadius: 16,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  borderWidth: 1.5,
                  borderColor: focusedField === 'password' ? NAVY : '#E2E8F0',
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 11,
                    backgroundColor: '#EEF2FF',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <MaterialCommunityIcons name="lock-outline" size={19} color={NAVY} />
                </View>
                <TextInput
                  style={{
                    flex: 1,
                    marginLeft: 12,
                    fontWeight: '600',
                    color: '#0F172A',
                    fontSize: 15,
                    paddingVertical: Platform.OS === 'ios' ? 4 : 4,
                  }}
                  placeholder="Enter password"
                  placeholderTextColor="#94A3B8"
                  value={password}
                  onChangeText={setPassword}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  style={{ padding: 4 }}
                >
                  <MaterialCommunityIcons
                    name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                    size={20}
                    color="#64748B"
                  />
                </TouchableOpacity>
              </View>

              {/* Forgot Password */}
              <TouchableOpacity
                onPress={() => setShowForgotModal(true)}
                activeOpacity={0.75}
                style={{
                  alignSelf: 'flex-end',
                  marginTop: 10,
                  marginBottom: 18,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <MaterialCommunityIcons name="help-circle-outline" size={15} color={NAVY} />
                <Text style={{ color: NAVY, fontWeight: '700', fontSize: 13, marginLeft: 5 }}>
                  Forgot Password?
                </Text>
              </TouchableOpacity>

              {/* Sign In Button */}
              <TouchableOpacity onPress={handleLogin} disabled={isLoading} activeOpacity={0.9}>
                <LinearGradient
                  colors={[NAVY, NAVY_DARK]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={{
                    borderRadius: 16,
                    paddingVertical: 15,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    shadowColor: NAVY,
                    shadowOffset: { width: 0, height: 8 },
                    shadowOpacity: 0.28,
                    shadowRadius: 14,
                    elevation: 6,
                  }}
                >
                  {isLoading ? (
                    <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 8 }} />
                  ) : null}
                  <Text
                    style={{
                      color: '#FFFFFF',
                      fontWeight: '800',
                      fontSize: 15,
                      letterSpacing: 0.8,
                      marginRight: isLoading ? 0 : 8,
                    }}
                  >
                    {isLoading ? 'SIGNING IN...' : 'SIGN IN'}
                  </Text>
                  {!isLoading && <MaterialCommunityIcons name="arrow-right" size={19} color={AMBER} />}
                </LinearGradient>
              </TouchableOpacity>

              {/* Footer */}
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: 18,
                  paddingTop: 14,
                  borderTopWidth: 1,
                  borderTopColor: '#F1F5F9',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <MaterialCommunityIcons name="shield-check-outline" size={14} color="#10B981" />
                  <Text style={{ color: '#94A3B8', fontSize: 11, fontWeight: '700', marginLeft: 5 }}>
                    Secure Portal
                  </Text>
                </View>

                <TouchableOpacity onPress={onOpenPrivacy} activeOpacity={0.75}>
                  <Text style={{ color: '#64748B', fontSize: 12, fontWeight: '700', textDecorationLine: 'underline' }}>
                    Privacy Policy
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Forgot Password -> Admin Contact Modal */}
      <Modal
        visible={showForgotModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowForgotModal(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            justifyContent: 'center',
            paddingHorizontal: 24,
          }}
        >
          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 28,
              padding: 24,
              borderWidth: 1,
              borderColor: '#E5E7EB',
              shadowColor: '#0F172A',
              shadowOffset: { width: 0, height: 12 },
              shadowOpacity: 0.15,
              shadowRadius: 24,
              elevation: 12,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 14,
                    backgroundColor: '#FEF3C7',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                  }}
                >
                  <MaterialCommunityIcons name="phone-in-talk-outline" size={22} color="#B45309" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 18, fontWeight: '800', color: NAVY }}>
                    Forgot Password?
                  </Text>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: '#94A3B8', marginTop: 1 }}>
                    ADMIN SUPPORT
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setShowForgotModal(false)}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 12,
                  backgroundColor: '#F1F5F9',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialCommunityIcons name="close" size={18} color="#64748B" />
              </TouchableOpacity>
            </View>

            <Text style={{ fontSize: 13, fontWeight: '500', color: '#475569', lineHeight: 20, marginBottom: 16 }}>
              Please contact the School Admin office to reset or recover your login password.
            </Text>

            {/* Admin Contact Card */}
            <View
              style={{
                backgroundColor: '#F8FAFC',
                borderRadius: 18,
                padding: 16,
                borderWidth: 1,
                borderColor: '#E2E8F0',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 18,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 10, fontWeight: '800', color: '#64748B', letterSpacing: 1 }}>
                  ADMIN CONTACT NUMBER
                </Text>
                <Text style={{ fontSize: 19, fontWeight: '800', color: NAVY, marginTop: 4 }}>
                  {ADMIN_PHONE_DISPLAY}
                </Text>
              </View>
              <View
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 14,
                  backgroundColor: '#DCFCE7',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialCommunityIcons name="phone" size={20} color="#15803D" />
              </View>
            </View>

            {/* Call Admin Button */}
            <TouchableOpacity onPress={handleCallAdmin} activeOpacity={0.9}>
              <LinearGradient
                colors={[NAVY, NAVY_DARK]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{
                  borderRadius: 16,
                  paddingVertical: 14,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialCommunityIcons name="phone-outgoing" size={18} color={AMBER} style={{ marginRight: 8 }} />
                <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 14, letterSpacing: 0.6 }}>
                  CALL ADMIN ({ADMIN_PHONE_RAW})
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setShowForgotModal(false)}
              activeOpacity={0.8}
              style={{
                marginTop: 10,
                paddingVertical: 12,
                borderRadius: 14,
                backgroundColor: '#F1F5F9',
                alignItems: 'center',
              }}
            >
              <Text style={{ color: '#475569', fontWeight: '700', fontSize: 13 }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <PremiumPopup
        visible={statusModal.visible}
        title={statusModal.title}
        message={statusModal.message}
        type={statusModal.type}
        onClose={() => setStatusModal({ ...statusModal, visible: false })}
        buttonText="Got it"
      />
    </View>
  );
}

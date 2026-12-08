import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { View, TouchableOpacity, BackHandler, Alert, ActivityIndicator, Animated, Easing, Dimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';
import * as Notifications from 'expo-notifications';

// Import screens
import LoginScreen from '../screens/auth/LoginScreen';
import AdminHomeScreen from '../screens/admin/AdminHomeScreen';
import AdminQuickActionScreen from '../screens/admin/AdminQuickActionScreen';
import AdminAccountScreen from '../screens/admin/AdminAccountScreen';
import UserManagementScreen from '../screens/admin/UserManagementScreen';
import FeesManagementScreen from '../screens/admin/FeesManagementScreen';
import AnnouncementsScreen from '../screens/admin/AnnouncementsScreen';
import ReportsScreen from '../screens/admin/ReportsScreen';
import BackupScreen from '../screens/admin/BackupScreen';
import SettingsScreen from '../screens/admin/SettingsScreen';
import StudentListScreen from '../screens/admin/StudentListScreen';
import StudentDetailScreen from '../screens/admin/StudentDetailScreen';
import IncomeExpenseScreen from '../screens/admin/IncomeExpenseScreen';
import StudentHomeScreen from '../screens/student/StudentHomeScreen';
import StudentQuickActionScreen from '../screens/student/StudentQuickActionScreen';
import StudentAccountScreen from '../screens/student/StudentAccountScreen';
import AttendanceScreen from '../screens/student/AttendanceScreen';
import ActivityFeedScreen from '../screens/student/ActivityFeedScreen';
import LiveCameraScreen from '../screens/student/LiveCameraScreen';
import HomeworkScreen from '../screens/student/HomeworkScreen';
import TimetableScreen from '../screens/student/TimetableScreen';
import EmergencyContactScreen from '../screens/student/EmergencyContactScreen';
import MyFeesScreen from '../screens/student/MyFeesScreen';
import RewardsScreen from '../screens/student/RewardsScreen';
import ProfileScreen from '../screens/student/ProfileScreen';
import TeacherHomeScreen from '../screens/teacher/TeacherHomeScreen';
import TeacherQuickActionScreen from '../screens/teacher/TeacherQuickActionScreen';
import TeacherAccountScreen from '../screens/teacher/TeacherAccountScreen';
import PostHomeworkScreen from '../screens/teacher/PostHomeworkScreen';
import TakeAttendanceScreen from '../screens/teacher/TakeAttendanceScreen';
import PostActivityScreen from '../screens/admin/PostActivityScreen';
import ViewSubmissionsScreen from '../screens/teacher/ViewSubmissionsScreen';
import ClassScheduleScreen from '../screens/teacher/ClassScheduleScreen';
import ParentMessagesScreen from '../screens/teacher/ParentMessagesScreen';
import MyAttendanceScreen from '../screens/teacher/MyAttendanceScreen';
import StudentAttendanceReportScreen from '../screens/teacher/StudentAttendanceReportScreen';
import TeacherAttendanceReportScreen from '../screens/admin/TeacherAttendanceReportScreen';
import SplashScreen from '../screens/auth/SplashScreen';
import PrivacyPolicyScreen from '../screens/auth/PrivacyPolicyScreen';
import NotificationSettingsScreen from '../screens/NotificationSettingsScreen';
import WebsiteCmsScreen from '../screens/admin/WebsiteCmsScreen';
import AdmissionsEnquiriesScreen from '../screens/admin/AdmissionsEnquiriesScreen';
import AlumniScreen from '../screens/admin/AlumniScreen';

type ScreenType = 'login' | 'privacyPolicy' | 'home' | 'quickAction' | 'account' | 'userManagement' | 'feesManagement' | 'announcements' | 'reports' | 'backup' | 'settings' | 'attendance' | 'activityFeed' | 'liveCamera' | 'homework' | 'emergencyContact' | 'myFees' | 'rewards' | 'profile' | 'timetable' | 'postHomework' | 'takeAttendance' | 'postActivity' | 'viewSubmissions' | 'classSchedule' | 'parentMessages' | 'studentList' | 'studentDetail' | 'incomeExpense' | 'myAttendance' | 'studentAttendanceReport' | 'teacherAttendanceReport' | 'notificationSettings' | 'websiteCms' | 'admissionsEnquiries' | 'alumni';

export default function AppNavigator() {
  const { user, announcements, isLoading } = useAuth();
  const { theme, setForcedTheme } = useTheme();
  
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('login');
  const [navigationStack, setNavigationStack] = useState<ScreenType[]>(['login']);
  const navigationStackRef = useRef<ScreenType[]>(['login']);
  const [params, setParams] = useState<any>(null);
  const [isHomeBlinking, setIsHomeBlinking] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  // Account screen is always light theme; everywhere else uses the normal auto theme
  useEffect(() => {
    setForcedTheme(currentScreen === 'account' ? 'light' : null);
  }, [currentScreen, setForcedTheme]);

  const navigate = useCallback((screen: ScreenType, resetOrParams: boolean | any = false, screenParams: any = null) => {
    setCurrentScreen(screen);
    const finalParams = typeof resetOrParams === 'object' ? resetOrParams : screenParams;
    setParams(finalParams);

    const nextStack = resetOrParams === true
      ? [screen]
      : [...navigationStackRef.current, screen];
    navigationStackRef.current = nextStack;
    setNavigationStack(nextStack);
  }, []);

  const goBack = useCallback(() => {
    const stack = navigationStackRef.current;
    if (stack.length > 1) {
      const nextStack = stack.slice(0, -1);
      const previousScreen = nextStack[nextStack.length - 1];
      navigationStackRef.current = nextStack;
      setNavigationStack(nextStack);
      setCurrentScreen(previousScreen);
      return true;
    }

    if (currentScreen !== 'home') {
      navigationStackRef.current = ['home'];
      setNavigationStack(['home']);
      setCurrentScreen('home');
      return true;
    }

    return false;
  }, [currentScreen]);

  const navigation = useMemo(() => ({ navigate, goBack }), [navigate, goBack]);

  // Handle Push Notification Navigation
  useEffect(() => {
    // Handling when notification is tapped
    const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      const data = response.notification.request.content.data;
      if (data?.screen) {
        // Short delay to ensure navigation state is ready
        setTimeout(() => {
          navigate(data.screen as ScreenType, data.params || null);
        }, 500);
      }
    });

    // Handling when notification is received while app is foreground
    const notificationListener = Notifications.addNotificationReceivedListener(notification => {
      // You can show a custom alert or just let the system handle it
      console.log('Notification received in foreground:', notification.request.content.title);
    });

    return () => {
      responseListener.remove();
      notificationListener.remove();
    };
  }, [navigate]);


  const insets = useSafeAreaInsets();
  
  // Redirect logic with splash transition
  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        if (currentScreen !== 'login' && currentScreen !== 'privacyPolicy') {
          // Trigger logout splash transition
          setIsTransitioning(true);
          setTimeout(() => {
            setCurrentScreen('login');
            navigationStackRef.current = ['login'];
            setNavigationStack(['login']);
            setIsTransitioning(false);
          }, 2000); // 2 seconds splash for logout
        }
      } else if (currentScreen === 'login') {
        // Trigger login splash transition
        setIsTransitioning(true);
        setTimeout(() => {
            navigate('home', true);
            setIsTransitioning(false);
        }, 2000); // 2 seconds splash for login
      }
    }
  }, [user, isLoading, currentScreen, navigate]);

  // Handle hardware back button: return to previous screen (Quick Action / Home / Account)
  // when inside a nested screen, return to Home from other tabs, and never close the app.
  useEffect(() => {
    const backAction = () => {
      // Signed out: swallow the press so the app stays open
      if (!user) return true;

      const isRootTab = ['home', 'quickAction', 'account'].includes(currentScreen);
      if (!isRootTab) {
        goBack();
        return true;
      }

      if (currentScreen !== 'home') {
        navigate('home', true);
      }

      // At Home: do nothing. The app is only closed from the task switcher.
      return true;
    };

    const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
    return () => backHandler.remove();
  }, [user, currentScreen, goBack, navigate]);

  // ── Tab Animation Animations ──
  const homeScale = useRef(new Animated.Value(1)).current;
  const homeY = useRef(new Animated.Value(0)).current;
  const quickScale = useRef(new Animated.Value(1)).current;
  const quickRotate = useRef(new Animated.Value(0)).current;
  const quickY = useRef(new Animated.Value(0)).current;
  const accountScale = useRef(new Animated.Value(1)).current;
  const accountY = useRef(new Animated.Value(0)).current;
  const homeActive = useRef(new Animated.Value(0)).current;
  const quickActive = useRef(new Animated.Value(0)).current;
  const accountActive = useRef(new Animated.Value(0)).current;

  // Map screens to their parent tabs for consistent highlighting
  const tabMapping: Record<string, string> = {
    home: 'home',
    activityFeed: 'home',
    timetable: 'home',
    attendance: 'home',
    liveCamera: 'home',
    homework: 'home',
    emergencyContact: 'home',
    myFees: 'home',
    rewards: 'home',
    profile: 'account',
    quickAction: 'quickAction',
    account: 'account',
    // Admin screens
    userManagement: 'quickAction',
    feesManagement: 'quickAction',
    announcements: 'quickAction',
    reports: 'quickAction',
    backup: 'quickAction',
    postActivity: 'quickAction',
    studentList: 'quickAction',
    studentDetail: 'quickAction',
    incomeExpense: 'quickAction',
    // Teacher screens
    postHomework: 'quickAction',
    takeAttendance: 'quickAction',
    viewSubmissions: 'home',
    classSchedule: 'home', 
    parentMessages: 'account',
    myAttendance: 'quickAction',
    studentAttendanceReport: 'quickAction',
    teacherAttendanceReport: 'quickAction',
    websiteCms: 'quickAction',
    admissionsEnquiries: 'quickAction',
    alumni: 'quickAction'
  };

  const isTabScreen = ['home', 'quickAction', 'account'].includes(currentScreen) && !!user;
  const activeTab = tabMapping[currentScreen] || 'home';

  useEffect(() => {
    if (!isTabScreen) return;
    
    const animateActive = (val: Animated.Value, active: boolean) => {
      Animated.spring(val, {
        toValue: active ? 1 : 0,
        useNativeDriver: true,
        friction: 8,
        tension: 50
      }).start();
    };

    animateActive(homeActive, activeTab === 'home');
    animateActive(quickActive, activeTab === 'quickAction');
    animateActive(accountActive, activeTab === 'account');
  }, [activeTab, isTabScreen]);


  const renderInnerContent = () => {
    const activeTab = currentScreen === 'login' ? 'home' : currentScreen;
    switch (activeTab) {
      case 'privacyPolicy':
        return <PrivacyPolicyScreen navigation={navigation} />;
      case 'home':
        return (
          <>
            {user?.role === 'admin' && <AdminHomeScreen navigation={navigation} />}
            {user?.role === 'student' && <StudentHomeScreen navigation={navigation} />}
            {user?.role === 'teacher' && <TeacherHomeScreen navigation={navigation} />}
          </>
        );
      case 'quickAction':
        return (
          <>
            {user?.role === 'admin' && <AdminQuickActionScreen navigation={navigation} />}
            {user?.role === 'student' && <StudentQuickActionScreen navigation={navigation} />}
            {user?.role === 'teacher' && <TeacherQuickActionScreen navigation={navigation} />}
          </>
        );
      case 'account':
        return (
          <>
            {user?.role === 'admin' && <AdminAccountScreen navigation={navigation} />}
            {user?.role === 'student' && <StudentAccountScreen navigation={navigation} />}
            {user?.role === 'teacher' && <TeacherAccountScreen navigation={navigation} />}
          </>
        );
      case 'userManagement': return <UserManagementScreen navigation={navigation} />;
      case 'feesManagement': return <FeesManagementScreen navigation={navigation} />;
      case 'announcements': return <AnnouncementsScreen navigation={navigation} />;
      case 'reports': return <ReportsScreen navigation={navigation} />;
      case 'backup': return <BackupScreen navigation={navigation} />;
      case 'settings': return <SettingsScreen navigation={navigation} />;
      case 'studentList': return <StudentListScreen navigation={navigation} />;
      case 'studentDetail': return <StudentDetailScreen navigation={navigation} route={{ params }} />;
      case 'attendance': return <AttendanceScreen navigation={navigation} />;
      case 'activityFeed': return <ActivityFeedScreen navigation={navigation} route={{ params }} />;
      case 'liveCamera': return <LiveCameraScreen navigation={navigation} />;
      case 'timetable': return <TimetableScreen navigation={navigation} />;
      case 'homework': return <HomeworkScreen navigation={navigation} />;
      case 'emergencyContact': return <EmergencyContactScreen navigation={navigation} />;
      case 'myFees': return <MyFeesScreen navigation={navigation} />;
      case 'myAttendance': return <MyAttendanceScreen navigation={navigation} />;
      case 'studentAttendanceReport': return <StudentAttendanceReportScreen navigation={navigation} />;
      case 'teacherAttendanceReport': return <TeacherAttendanceReportScreen navigation={navigation} />;
      case 'rewards': return <RewardsScreen navigation={navigation} />;
      case 'profile': return <ProfileScreen navigation={navigation} route={{ params }} />;
      case 'postHomework': return <PostHomeworkScreen navigation={navigation} />;
      case 'takeAttendance': return <TakeAttendanceScreen navigation={navigation} />;
      case 'postActivity': return <PostActivityScreen navigation={navigation} />;
      case 'viewSubmissions': return <ViewSubmissionsScreen navigation={navigation} />;
      case 'classSchedule': return <ClassScheduleScreen navigation={navigation} />;
      case 'parentMessages': return <ParentMessagesScreen navigation={navigation} />;
      case 'incomeExpense': return <IncomeExpenseScreen navigation={navigation} />;
      case 'notificationSettings': return <NotificationSettingsScreen navigation={navigation} />;
      case 'websiteCms': return <WebsiteCmsScreen navigation={navigation} />;
      case 'admissionsEnquiries': return <AdmissionsEnquiriesScreen navigation={navigation} />;
      case 'alumni': return <AlumniScreen navigation={navigation} />;
      default: return <AdminHomeScreen navigation={{ navigate, goBack }} />;
    }
  };

  if (isLoading || isTransitioning) {
    return <SplashScreen />;
  }

  if (!user) {
    if (currentScreen === 'privacyPolicy') {
        return <PrivacyPolicyScreen navigation={navigation} />;
    }
    return (
        <LoginScreen 
            onLogin={() => navigate('home', true)} 
            onOpenPrivacy={() => navigate('privacyPolicy')}
        />
    );
  }


  return (
    <View style={{ flex: 1, backgroundColor: theme === 'dark' ? '#1E3A8A' : '#FAFAF8' }}>
      
      {isTabScreen ? (
        <View className="flex-1">
          <View className="flex-1">
            {renderInnerContent()}
          </View>

          {/* ── Bottom Tab Bar (weight-bridge reference style) ── */}
          <View
            style={{
              backgroundColor: theme === 'dark' ? '#2D4A88' : '#FFFFFF',
              borderTopWidth: 0,
              height: 64 + insets.bottom,
              paddingTop: 6,
              paddingBottom: Math.max(insets.bottom, 8),
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              flexDirection: 'row',
              alignItems: 'center',
              shadowColor: '#0F172A',
              shadowOpacity: 0.08,
              shadowRadius: 16,
              shadowOffset: { width: 0, height: -4 },
              elevation: 12,
            }}
          >
            {['home', 'quickAction', 'account'].map((tab) => {
              const isActive = activeTab === tab;

              const getTabIcon = () => {
                if (tab === 'home') return isActive ? 'home' : 'home-outline';
                if (tab === 'quickAction') return isActive ? 'plus-circle' : 'plus-circle-outline';
                if (tab === 'account') return isActive ? 'account-circle' : 'account-circle-outline';
                return 'help-circle-outline';
              };

              // Palette: navy for active, soft grey for inactive
              const getTabColor = () => {
                if (!isActive) return theme === 'dark' ? '#CBD5E1' : '#9CA3AF';
                return theme === 'dark' ? '#FFFFFF' : '#1E3A8A';
              };

              return (
                <TouchableOpacity
                  key={tab}
                  activeOpacity={0.7}
                  onPress={() => navigate(tab as ScreenType, true)}
                  style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
                >
                  <View
                    collapsable={false}
                    style={{
                      width: 46,
                      height: 46,
                      borderRadius: 16,
                      overflow: 'hidden',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <View
                      pointerEvents="none"
                      style={{
                        position: 'absolute',
                        top: 0,
                        right: 0,
                        bottom: 0,
                        left: 0,
                        borderRadius: 16,
                        backgroundColor: theme === 'dark' ? '#2B4A9E' : '#FEF3C7',
                        opacity: isActive ? 1 : 0,
                      }}
                    />
                    <MaterialCommunityIcons
                      name={getTabIcon() as any}
                      size={28}
                      color={getTabColor()}
                    />
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      ) : (
        <View className="flex-1">
          {renderInnerContent()}
        </View>
      )}
    </View>
  );
}

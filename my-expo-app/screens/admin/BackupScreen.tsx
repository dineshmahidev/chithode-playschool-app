import React, { useEffect, useMemo, useState } from 'react';
import { View, ScrollView, TouchableOpacity, Alert, ActivityIndicator, Image } from 'react-native';
import { Text } from '../../components/ui/AppText';
import AuroraBackground from '../../components/ui/AuroraBackground';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import api from '../../services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

const NAVY = '#1E3A8A';
const HISTORY_KEY = 'backup_history';

interface NavigationProps {
  navigate: (screen: string) => void;
  goBack: () => void;
}

interface BackupScreenProps {
  navigation: NavigationProps;
}

interface BackupEntry {
  id: string;
  name: string;
  at: string;
  size?: number;
}

const formatSize = (bytes?: number) => {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const formatDateTime = (iso: string) => {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString();
};

const todayStamp = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export default function BackupScreen({ navigation }: BackupScreenProps) {
  const { colors, theme } = useTheme();
  const { users, fees, activities, announcements } = useAuth();
  const insets = useSafeAreaInsets();
  const isDark = theme === 'dark';

  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [history, setHistory] = useState<BackupEntry[]>([]);

  const studentCount = useMemo(
    () => users.filter((u) => u.role === 'student').length,
    [users]
  );

  const includedItems = useMemo(
    () => [
      { label: 'Students', value: studentCount, image: require('../../assets/icons/student.png') },
      { label: 'Fee Records', value: fees.length, image: require('../../assets/icons/wallet.png') },
      { label: 'Activities', value: activities.length, image: require('../../assets/icons/painting.png') },
      { label: 'Notices', value: announcements.length, image: require('../../assets/icons/megaphone.png') },
    ],
    [studentCount, fees.length, activities.length, announcements.length]
  );

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const raw = await AsyncStorage.getItem(HISTORY_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) setHistory(parsed);
      } catch (e) {
        console.error('Failed to load backup history:', e);
      }
    };
    loadHistory();
  }, []);

  const saveHistoryEntry = async (entry: BackupEntry) => {
    try {
      const next = [entry, ...history.filter((h) => h.name !== entry.name)].slice(0, 5);
      setHistory(next);
      await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch (e) {
      console.error('Failed to save backup history:', e);
    }
  };

  const handleBackup = async () => {
    try {
      setIsBackingUp(true);
      const token = await AsyncStorage.getItem('auth_token');
      const apiBase = (api.defaults.baseURL || '').replace(/\/$/, '');
      if (!apiBase) throw new Error('API base URL missing');

      const filename = `school_backup_${todayStamp()}.zip`;
      const fileUri = FileSystem.cacheDirectory + filename;

      const downloadRes = await FileSystem.downloadAsync(
        `${apiBase}/backup/export`,
        fileUri,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (downloadRes.status !== 200) {
        throw new Error(`Backup download failed (${downloadRes.status})`);
      }

      let size: number | undefined;
      try {
        const info: any = await FileSystem.getInfoAsync(downloadRes.uri);
        if (info?.exists) size = info.size;
      } catch (e) {
        // size is optional
      }

      await saveHistoryEntry({
        id: `${Date.now()}`,
        name: filename,
        at: new Date().toISOString(),
        size,
      });

      await Sharing.shareAsync(downloadRes.uri, {
        mimeType: 'application/zip',
        dialogTitle: 'Save School Backup',
      });
      Alert.alert('Backup Ready', 'Your backup file is ready. Save it somewhere safe.');
    } catch (error) {
      console.error(error);
      Alert.alert('Backup Failed', 'Could not create the backup. Please try again.');
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleImport = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/zip',
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      Alert.alert(
        'Restore Data',
        'Warning: This will overwrite ALL current school data with the backup file. Are you sure? ⚠️',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Restore Now',
            style: 'destructive',
            onPress: () => processImport(result.assets[0]),
          },
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to pick file');
    }
  };

  const processImport = async (file: any) => {
    setIsRestoring(true);
    try {
      const formData = new FormData();
      formData.append('backup_file', {
        uri: file.uri,
        name: file.name,
        type: 'application/zip',
      } as any);

      const response = await api.post('/backup/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (response.data) {
        Alert.alert('Restore Complete', 'System restored successfully. The app will reload now.', [
          { text: 'OK', onPress: () => navigation.navigate('login') },
        ]);
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Restore Failed', 'Please make sure this is a valid school backup file.');
    } finally {
      setIsRestoring(false);
    }
  };

  const latest = history[0];

  return (
    <View className={`flex-1 ${colors.background}`}>
      <AuroraBackground />

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: Math.max(insets.top, 20), paddingBottom: 120 }}
      >
        {/* Header */}
        <View className="px-6 pb-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-1 mr-4">
              <TouchableOpacity
                onPress={() => navigation.goBack()}
                activeOpacity={0.7}
                className={`mb-4 ${colors.surface} w-14 h-14 rounded-[18px] items-center justify-center border ${colors.border}`}
              >
                <MaterialCommunityIcons name="arrow-left" size={24} color={isDark ? '#FFF' : NAVY} />
              </TouchableOpacity>
              <Text className="text-[10px] font-bold uppercase tracking-[2px]" style={{ color: '#9CA3AF' }}>
                Data Vault
              </Text>
              <Text className={`text-[26px] font-black ${colors.text} tracking-tight mt-1`} numberOfLines={1}>
                Backup
              </Text>
            </View>
            <View
              className={`w-16 h-16 rounded-[22px] items-center justify-center border ${colors.border}`}
              style={{ backgroundColor: isDark ? colors.surface : '#FFFFFF' }}
            >
              <Image source={require('../../assets/icons/database.png')} style={{ width: 34, height: 34 }} resizeMode="contain" />
            </View>
          </View>
        </View>

        {/* Hero status card */}
        <View className="px-6 mb-4">
          <LinearGradient
            colors={isDark ? ['#152C68', '#1E3A8A'] : ['#1E3A8A', '#2563EB']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ borderRadius: 26, padding: 18, overflow: 'hidden' }}
          >
            <View style={{ position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(255,255,255,0.08)', top: -60, right: -30 }} />
            <View className="flex-row items-center">
              <View className="flex-1 mr-2">
                <Text className="text-[10px] font-black uppercase tracking-[2px]" style={{ color: 'rgba(255,255,255,0.7)' }}>
                  School Data Vault
                </Text>
                <Text className="text-[20px] font-black text-white mt-1 leading-6">
                  Keep every record safe
                </Text>
                <View className="flex-row items-center mt-2">
                  <MaterialCommunityIcons name="shield-check" size={14} color="#FDE68A" />
                  <Text className="text-[10px] font-bold ml-1.5" style={{ color: 'rgba(255,255,255,0.85)' }}>
                    {latest ? `Last backup: ${formatDateTime(latest.at)}` : 'No backup taken yet'}
                  </Text>
                </View>
              </View>
              <Image
                source={require('../../assets/images/playschool_settings.png')}
                style={{ width: 96, height: 96 }}
                resizeMode="contain"
              />
            </View>
          </LinearGradient>
        </View>

        {/* Included data */}
        <View className="px-6 mb-4">
          <Text className={`text-[13px] font-black tracking-tight mb-2.5 ${colors.text}`}>Included in backup</Text>
          <View className="flex-row flex-wrap justify-between">
            {includedItems.map((item) => (
              <View
                key={item.label}
                className={`rounded-[18px] border p-3 mb-2.5 flex-row items-center ${isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'}`}
                style={{ width: '48.5%', elevation: 2 }}
              >
                <View className={`w-11 h-11 rounded-[14px] items-center justify-center ${isDark ? 'bg-white/5' : 'bg-[#EEF2FF]'}`}>
                  <Image source={item.image} style={{ width: 26, height: 26 }} resizeMode="contain" />
                </View>
                <View className="ml-2.5 flex-1">
                  <Text className={`text-[17px] font-black leading-5 ${colors.text}`}>{item.value}</Text>
                  <Text className={`text-[9px] font-black uppercase tracking-wider ${colors.textTertiary}`} numberOfLines={1}>
                    {item.label}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Export card */}
        <View className="px-6 mb-4">
          <View className={`rounded-[24px] p-5 border ${colors.surface} ${colors.border}`} style={{ elevation: 3 }}>
            <View className="flex-row items-center mb-4">
              <View className="w-12 h-12 rounded-[16px] items-center justify-center mr-3" style={{ backgroundColor: '#EEF2FF' }}>
                <Image source={require('../../assets/icons/database.png')} style={{ width: 28, height: 28 }} resizeMode="contain" />
              </View>
              <View className="flex-1">
                <Text className={`text-[15px] font-black ${colors.text}`}>Create Backup</Text>
                <Text className={`text-[10px] font-bold ${colors.textSecondary}`}>Export all data as a secure .zip file</Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={handleBackup}
              disabled={isBackingUp || isRestoring}
              activeOpacity={0.85}
              className="py-4 rounded-[18px] items-center"
              style={{ backgroundColor: isBackingUp ? '#9CA3AF' : NAVY }}
            >
              <View className="flex-row items-center">
                {isBackingUp ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <MaterialCommunityIcons name="download-circle" size={22} color="#FFFFFF" />
                    <Text className="text-white font-black text-[12px] ml-2 uppercase tracking-widest">Export All Data</Text>
                  </>
                )}
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Restore card */}
        <View className="px-6 mb-4">
          <View
            className={`rounded-[24px] p-5 border ${colors.surface} ${colors.border}`}
            style={{ elevation: 3, borderStyle: 'dashed' }}
          >
            <View className="flex-row items-center mb-4">
              <View className="w-12 h-12 rounded-[16px] items-center justify-center mr-3" style={{ backgroundColor: '#FEF3C7' }}>
                <MaterialCommunityIcons name="restore" size={26} color="#B45309" />
              </View>
              <View className="flex-1">
                <Text className={`text-[15px] font-black ${colors.text}`}>Restore System</Text>
                <Text className={`text-[10px] font-bold ${colors.textSecondary}`}>Import a previous backup file</Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={handleImport}
              disabled={isBackingUp || isRestoring}
              activeOpacity={0.85}
              className="py-4 rounded-[18px] items-center"
              style={{ backgroundColor: isRestoring ? '#9CA3AF' : NAVY }}
            >
              <View className="flex-row items-center">
                {isRestoring ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <>
                    <MaterialCommunityIcons name="upload" size={22} color="white" />
                    <Text className="text-white font-black text-[12px] ml-2 uppercase tracking-widest">Import Backup</Text>
                  </>
                )}
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Backup history */}
        <View className="px-6 mb-4">
          <View className="flex-row items-center justify-between mb-2.5">
            <Text className={`text-[13px] font-black tracking-tight ${colors.text}`}>Recent Backups</Text>
            <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: '#EEF2FF' }}>
              <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: NAVY }}>
                {history.length}
              </Text>
            </View>
          </View>

          <View className={`rounded-[22px] border overflow-hidden ${isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'}`} style={{ elevation: 2 }}>
            {history.length > 0 ? (
              history.map((item, index) => (
                <View
                  key={item.id}
                  className={`flex-row items-center p-3.5 ${index < history.length - 1 ? `border-b ${isDark ? 'border-gray-800' : 'border-[#F1F5F9]'}` : ''}`}
                >
                  <View className={`w-10 h-10 rounded-[13px] items-center justify-center ${isDark ? 'bg-white/5' : 'bg-[#EEF2FF]'}`}>
                    <MaterialCommunityIcons name="file-outline" size={20} color={NAVY} />
                  </View>
                  <View className="flex-1 ml-3">
                    <Text className={`text-[12px] font-black ${colors.text}`} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text className={`text-[9px] font-bold ${colors.textTertiary} mt-0.5`}>
                      {formatDateTime(item.at)}{item.size ? ` • ${formatSize(item.size)}` : ''}
                    </Text>
                  </View>
                  <MaterialCommunityIcons name="check-circle" size={18} color="#22C55E" />
                </View>
              ))
            ) : (
              <View className="items-center py-7 px-6">
                <MaterialCommunityIcons name="history" size={26} color="#CBD5E1" />
                <Text className={`text-[11px] font-bold mt-2 text-center ${colors.textTertiary}`}>
                  No backups yet. Your first export will appear here.
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Security advisory */}
        <View className="px-6 mb-4">
          <View className="p-4 rounded-[20px] flex-row" style={{ backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA' }}>
            <Image source={require('../../assets/icons/error.png')} style={{ width: 22, height: 22 }} resizeMode="contain" />
            <View className="flex-1 ml-3">
              <Text className="text-[#991B1B] font-black mb-0.5 uppercase text-[9px] tracking-widest">Security Advisory</Text>
              <Text className="text-[#991B1B] text-[10px] font-bold leading-4">
                Backup files contain sensitive student data. Store them in a secure location or encrypted drive.
              </Text>
            </View>
          </View>
        </View>

        {/* How it works */}
        <View className="px-6">
          <Text className={`text-[13px] font-black tracking-tight mb-2.5 ${colors.text}`}>How it works</Text>
          <View className={`rounded-[22px] border p-4 ${isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'}`}>
            {[
              { icon: 'cloud-download-outline', title: 'Export', text: 'Create a zip with database + media' },
              { icon: 'shield-lock-outline', title: 'Save', text: 'Keep the file on a safe drive' },
              { icon: 'restore', title: 'Restore', text: 'Import it on the same or new device' },
            ].map((step, i) => (
              <View key={step.title} className={`flex-row items-center ${i < 2 ? 'mb-3.5' : ''}`}>
                <View className={`w-9 h-9 rounded-[12px] items-center justify-center mr-3 ${isDark ? 'bg-white/5' : 'bg-[#EEF2FF]'}`}>
                  <MaterialCommunityIcons name={step.icon as any} size={18} color={NAVY} />
                </View>
                <View className="flex-1">
                  <Text className={`text-[12px] font-black ${colors.text}`}>{`${i + 1}. ${step.title}`}</Text>
                  <Text className={`text-[10px] font-bold ${colors.textTertiary}`}>{step.text}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

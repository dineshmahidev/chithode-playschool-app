import React, { useState } from 'react';
import { View, ScrollView, TouchableOpacity, Alert, ActivityIndicator, Image } from 'react-native';
import { Text } from '../../components/ui/AppText';
import AuroraBackground from '../../components/ui/AuroraBackground';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import api from '../../services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

const NAVY = '#1E3A8A';

// Get API base URL from the axios instance
const BASE_URL = 'https://app.chithodehappykids.com/api';

interface NavigationProps {
  navigate: (screen: string) => void;
  goBack: () => void;
}

interface BackupScreenProps {
  navigation: NavigationProps;
}

export default function BackupScreen({ navigation }: BackupScreenProps) {
  const { colors, theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);

  const handleBackup = async () => {
    try {
      setIsBackingUp(true);
      const token = await AsyncStorage.getItem('auth_token');
      
      const getTodayDateString = () => {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      };
      
      const filename = `school_backup_${getTodayDateString()}.zip`;
      const fileUri = FileSystem.cacheDirectory + filename;

      const downloadRes = await FileSystem.downloadAsync(
        `${BASE_URL}/backup/export`,
        fileUri,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      if (downloadRes.status === 200) {
        await Sharing.shareAsync(downloadRes.uri);
        Alert.alert('Success', 'Backup file generated and ready to save!');
      } else {
        throw new Error('Failed to download backup');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to create backup. Please try again.');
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
        'Warning: This will overwrite ALL current school data with the backup file. Are you sure?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Restore Now',
            style: 'destructive',
            onPress: () => processImport(result.assets[0])
          }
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
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (response.data) {
        Alert.alert('Success', 'System restored successfully! The app will now reload.', [
          { text: 'OK', onPress: () => navigation.navigate('login') }
        ]);
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to restore backup. Ensure it is a valid school backup file.');
    } finally {
      setIsRestoring(false);
    }
  };

  return (
    <View className={`flex-1 ${colors.background}`}>
      <AuroraBackground />
        {/* Consistent Header */}
      <View style={{ paddingTop: Math.max(insets.top, 20) }} className="px-6 pb-4">
        <View className="flex-row items-center justify-between">
          <View className="flex-1 mr-4">
            <TouchableOpacity 
              onPress={() => navigation.goBack()} 
              className={`mb-4 ${colors.surface} w-14 h-14 rounded-[18px] items-center justify-center border ${colors.border}`}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="arrow-left" size={24} color={theme === 'dark' ? '#FFF' : NAVY} />
            </TouchableOpacity>
            <Text className="text-[10px] font-bold uppercase tracking-[2px]" style={{ color: '#9CA3AF' }}>Data Vault</Text>
            <Text className={`text-[26px] font-black ${colors.text} tracking-tight mt-1`} numberOfLines={1}>Backup</Text>
          </View>
          <View className={`w-16 h-16 rounded-[22px] items-center justify-center border ${colors.border}`} style={{ backgroundColor: theme === 'dark' ? colors.surface : '#FFFFFF' }}>
            <Image source={require('../../assets/icons/database.webp')} style={{ width: 34, height: 34 }} resizeMode="contain" />
          </View>
        </View>
      </View>

      <ScrollView className="flex-1 px-6" showsVerticalScrollIndicator={false}>
        {/* Backup Action Card */}
        <View className={`${colors.surface} rounded-[24px] p-6 mb-4 border ${colors.border}`} style={{ elevation: 3 }}>
          <View className="items-center mb-5">
            <View className="w-16 h-16 rounded-[22px] items-center justify-center mb-3" style={{ backgroundColor: '#EEF2FF' }}>
              <MaterialCommunityIcons name="cloud-download" size={30} color={NAVY} />
            </View>
            <Text className={`text-[16px] font-black ${colors.text} mb-1.5`}>Backup Center</Text>
            <Text className={`text-[11px] font-bold ${colors.textSecondary} text-center leading-4`}>
              Export all student profiles, activity media, and financial records into a single secure file.
            </Text>
          </View>

          <TouchableOpacity
            onPress={handleBackup}
            disabled={isBackingUp || isRestoring}
            className={`${isBackingUp ? 'bg-gray-400' : ''} py-4 rounded-[18px] items-center`}
            style={isBackingUp ? {} : { backgroundColor: NAVY }}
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

        {/* Restore Section */}
        <View className={`${colors.surface} rounded-[24px] p-6 mb-4 border ${colors.border}`} style={{ elevation: 3, borderStyle: 'dashed' }}>
          <View className="flex-row items-center mb-5">
            <View className="w-11 h-11 rounded-[15px] items-center justify-center mr-3" style={{ backgroundColor: '#EEF2FF' }}>
              <MaterialCommunityIcons name="upload-network" size={24} color={NAVY} />
            </View>
            <View className="flex-1">
              <Text className={`text-[14px] font-black ${colors.text}`}>Restore System</Text>
              <Text className={`text-[10px] font-bold ${colors.textSecondary}`}>Import a previous backup file</Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={handleImport}
            disabled={isBackingUp || isRestoring}
            className={`${isRestoring ? 'bg-gray-400' : ''} py-4 rounded-[18px] items-center`}
            style={isRestoring ? {} : { backgroundColor: NAVY }}
          >
            <View className="flex-row items-center">
              {isRestoring ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <MaterialCommunityIcons name="restore" size={22} color="white" />
                  <Text className="text-white font-black text-[12px] ml-2 uppercase tracking-widest">Import Backup</Text>
                </>
              )}
            </View>
          </TouchableOpacity>
        </View>

        {/* Security Warning */}
        <View className="p-4 rounded-[20px] mb-6 flex-row" style={{ backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA' }}>
            <MaterialCommunityIcons name="alert-decagram" size={20} color="#EF4444" />
            <View className="flex-1 ml-3">
                <Text className="text-[#991B1B] font-bold mb-0.5 uppercase text-[9px] tracking-widest">Security Advisory</Text>
                <Text className="text-[#991B1B] text-[10px] font-bold leading-4">
                    Backup files contain sensitive student data. Store them in a secure physical location or encrypted drive.
                </Text>
            </View>
        </View>

        <View className="h-32" />
      </ScrollView>
    </View>
  );
}

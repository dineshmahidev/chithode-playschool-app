import React, { useState } from 'react';
import { View, ScrollView, TouchableOpacity, Image, Alert, KeyboardAvoidingView, Platform, Modal, ActivityIndicator } from 'react-native';
import { Text, TextInput } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth, Activity } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import PremiumPopup from '../../components/PremiumPopup';
import AuroraBackground from '../../components/ui/AuroraBackground';

import * as ImagePicker from 'expo-image-picker';
import * as VideoThumbnails from 'expo-video-thumbnails';

interface NavigationProps {
  navigate: (screen: string) => void;
  goBack: () => void;
}

interface PostActivityScreenProps {
  navigation: NavigationProps;
}

export default function PostActivityScreen({ navigation }: PostActivityScreenProps) {
  const { users, user, addActivity } = useAuth();
  const { colors, theme } = useTheme();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const students = users.filter(u => u.role === 'student');

  const toggleStudentSelection = (id: string) => {
    setSelectedStudentIds(prev => 
      prev.includes(id) 
        ? prev.filter(sid => sid !== id) 
        : [...prev, id]
    );
  };

  const handlePost = async () => {
    if (!title.trim() || !description.trim() || selectedStudentIds.length === 0) {
      Alert.alert('Error', 'Please fill in all fields and select at least one student.');
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    // Simulated upload progress
    const progressInterval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return 90;
        }
        return prev + 10;
      });
    }, 200);

    try {
      const newActivity: Activity = {
        id: Date.now().toString(),
        title,
        description,
        mediaType,
        mediaUrl: mediaUrl || 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?q=80&w=800&auto=format&fit=crop',
        thumbnailUrl: thumbnailUrl || undefined,
        studentIds: selectedStudentIds,
        date: (() => {
          const d = new Date();
          return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        })(),
        author: user?.name || 'Admin',
        likesCount: 0,
        comments: [],
      };

      await addActivity(newActivity);
      setUploadProgress(100);
      clearInterval(progressInterval);
      
      setTimeout(() => {
        setIsUploading(false);
        setShowSuccessModal(true);
      }, 500);
    } catch (error: any) {
      setIsUploading(false);
      clearInterval(progressInterval);
      
      const errorMsg = error.response?.data?.message || error.response?.data?.error || 'Failed to post activity. Please try again.';
      console.error('Add Activity Full Debug Info:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      
      Alert.alert('Upload Error', errorMsg);
    }
  };

  const pickMedia = async (type: 'image' | 'video') => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'We need camera roll permissions to upload media! 📸');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: type === 'image' ? ImagePicker.MediaTypeOptions.Images : ImagePicker.MediaTypeOptions.Videos,
      allowsEditing: type === 'image', 
      quality: 0.5, 
      base64: type === 'image',
      videoExportPreset: ImagePicker.VideoExportPreset.MediumQuality,
    });

    if (!result.canceled && result.assets[0]) {
      setMediaType(type);
      const asset = result.assets[0];
      setMediaUrl(asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri);
      
      if (type === 'video') {
        try {
          const { uri } = await VideoThumbnails.getThumbnailAsync(
            result.assets[0].uri,
            { time: 500 }
          );
          setThumbnailUrl(uri);
        } catch (e) {
          console.warn('Failed to generate thumbnail', e);
          setThumbnailUrl(null);
        }
      } else {
        setThumbnailUrl(null);
      }
    }
  };

  return (
    <View 
        className={`flex-1 ${theme === 'dark' ? 'bg-[#1E293B]' : ''}`}
        style={{ backgroundColor: theme === 'dark' ? '#1E293B' : '#FAFAF8' }}
    >
      <AuroraBackground />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1">
        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={{ paddingTop: 48 }} className="px-6 pb-5 flex-row items-center justify-between">
            <View className="flex-1 mr-4">
              <TouchableOpacity 
                onPress={() => navigation.goBack()} 
                className={`${theme === 'dark' ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'} w-14 h-14 rounded-[18px] items-center justify-center border mb-4`}
              >
                <MaterialCommunityIcons name="arrow-left" size={24} color={theme === 'dark' ? '#FFF' : '#1E3A8A'} />
              </TouchableOpacity>
              <Text className="text-[11px] font-bold uppercase tracking-[2px]" style={{ color: '#9CA3AF' }}>
                Content Studio
              </Text>
              <Text className={`text-[26px] font-black ${colors.text} tracking-tight mt-1`}>Create Post</Text>
              <View
                className="self-start flex-row items-center px-3 py-1.5 rounded-full mt-3"
                style={{ backgroundColor: '#EEF2FF' }}
              >
                <Image
                  source={require('../../assets/icons/painting.png')}
                  style={{ width: 12, height: 12 }}
                  resizeMode="contain"
                />
                <Text className="text-[10px] font-bold uppercase tracking-widest ml-1.5" style={{ color: '#1E3A8A' }}>
                  Activity Post
                </Text>
              </View>
            </View>
            <View
              className="w-16 h-16 rounded-[22px] items-center justify-center border border-[#E5E7EB]"
              style={{ backgroundColor: '#FFFFFF' }}
            >
              <Image
                source={require('../../assets/icons/painting.png')}
                style={{ width: 34, height: 34 }}
                resizeMode="contain"
              />
            </View>
          </View>

          <View className="px-6 py-4">
            {/* Activity Title Card */}
            <View className={`${theme === 'dark' ? 'bg-[#1E293B]' : 'bg-white'} rounded-[20px] p-4 border ${theme === 'dark' ? 'border-gray-800' : 'border-[#E5E7EB]'} mb-4`} style={{ elevation: 3 }}>
                <Text className={`text-[10px] font-black uppercase tracking-widest ${colors.textSecondary} mb-3`} style={{ color: '#9CA3AF' }}>Activity Headline</Text>
                <View className={`flex-row items-center ${theme === 'dark' ? 'bg-black/20' : 'bg-gray-50'} rounded-[14px] px-4 border ${theme === 'dark' ? 'border-gray-800' : 'border-[#E5E7EB]'}`}>
                    <MaterialCommunityIcons name="format-title" size={20} color={theme === 'dark' ? '#9CA3AF' : '#9CA3AF'} />
                    <TextInput
                        className={`flex-1 h-12 ml-3 font-bold text-[14px] ${colors.text}`}
                        value={title}
                        onChangeText={setTitle}
                        placeholder="e.g. Creative Arts Festival"
                        placeholderTextColor={theme === 'dark' ? '#4B5563' : '#9CA3AF'}
                    />
                </View>
            </View>

            {/* Student Selector Section */}
            <View className="mb-6">
                <View className="flex-row items-center justify-between mb-3 px-1">
                    <Text className="text-[16px] font-black tracking-tight" style={{ color: '#1E3A8A' }}>Tag Students</Text>
                    <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: '#EEF2FF' }}>
                        <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: '#1E3A8A' }}>{selectedStudentIds.length} Selected</Text>
                    </View>
                </View>
                
                <ScrollView horizontal showsHorizontalScrollIndicator={false} className="py-1">
                    <TouchableOpacity 
                        onPress={() => {
                            if (selectedStudentIds.length === students.length) {
                                setSelectedStudentIds([]);
                            } else {
                                setSelectedStudentIds(students.map(s => s.id));
                            }
                        }}
                        className="items-center mr-4"
                    >
                        <View className={`w-16 h-16 rounded-[20px] items-center justify-center border border-dashed ${selectedStudentIds.length === students.length ? 'border-[#1E3A8A] bg-[#EEF2FF]' : (theme === 'dark' ? 'border-gray-800 bg-black/20' : 'border-[#E5E7EB] bg-gray-50')}`}>
                            <MaterialCommunityIcons 
                                name={selectedStudentIds.length === students.length ? "minus-circle-outline" : "plus-circle-outline"} 
                                size={24} 
                                color={selectedStudentIds.length === students.length ? '#1E3A8A' : colors.textTertiary} 
                            />
                        </View>
                        <Text className={`text-[9px] font-black mt-2 uppercase tracking-widest ${selectedStudentIds.length === students.length ? 'text-[#1E3A8A]' : colors.textTertiary}`}>
                            {selectedStudentIds.length === students.length ? 'Deselect' : 'All'}
                        </Text>
                    </TouchableOpacity>

                    {students.map((student) => {
                        const isSelected = selectedStudentIds.includes(student.id);
                        return (
                            <TouchableOpacity 
                                key={student.id} 
                                onPress={() => toggleStudentSelection(student.id)}
                                className="items-center mr-4"
                            >
                                <View className={`w-16 h-16 rounded-[20px] overflow-hidden border ${isSelected ? 'border-[#1E3A8A] bg-[#EEF2FF]' : (theme === 'dark' ? 'border-gray-800 bg-[#1E293B]' : 'border-[#E5E7EB] bg-white')}`}>
                                    {student.avatar ? (
                                        <Image source={{ uri: student.avatar }} className="w-full h-full" />
                                    ) : (
                                        <View className="flex-1 items-center justify-center">
                                            <MaterialCommunityIcons 
                                                name="account-child-circle" 
                                                size={30} 
                                                color={isSelected ? '#1E3A8A' : (theme === 'dark' ? '#3d3d2b' : '#9CA3AF')} 
                                            />
                                        </View>
                                    )}
                                    {isSelected && (
                                        <View className="absolute inset-0 bg-[#1E3A8A]/30 items-center justify-center">
                                            <View className="bg-white p-1.5 rounded-full">
                                                <MaterialCommunityIcons name="check-bold" size={14} color="#1E3A8A" />
                                            </View>
                                        </View>
                                    )}
                                </View>
                                <Text className={`text-[9px] font-black mt-1.5 uppercase tracking-tight text-center w-16 ${isSelected ? 'text-[#1E3A8A]' : colors.text}`} numberOfLines={1}>
                                    {student.name}
                                </Text>
                                <Text className={`text-[8px] font-bold ${isSelected ? 'text-[#1E3A8A]/60' : colors.textTertiary} uppercase tracking-widest mt-0.5`}>
                                    {isSelected ? 'TAGGED' : (student.studentId || 'ID#---')}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>
            </View>

            {/* Description Card */}
            <View className={`${theme === 'dark' ? 'bg-[#1E293B]' : 'bg-white'} rounded-[20px] p-4 border ${theme === 'dark' ? 'border-gray-800' : 'border-[#E5E7EB]'} mb-6`} style={{ elevation: 3 }}>
                <Text className="text-[10px] font-black uppercase tracking-widest mb-3" style={{ color: '#9CA3AF' }}>Story Details</Text>
                <TextInput
                    className={`w-full h-32 font-bold ${colors.text} text-[14px] leading-5`}
                    value={description}
                    onChangeText={setDescription}
                    placeholder="Capture the magic of today's learning journey..."
                    placeholderTextColor={theme === 'dark' ? '#6B7280' : '#9CA3AF'}
                    multiline
                    textAlignVertical="top"
                />
                <View className="h-px bg-gray-100 dark:bg-gray-800 my-3" />
                <View className="flex-row items-center justify-between">
                    <Text className={`text-[10px] font-black uppercase tracking-widest ${colors.textTertiary}`}>Author: {user?.name || 'Administrator'}</Text>
                    <MaterialCommunityIcons name="feather" size={16} color={colors.textTertiary} opacity={0.3} />
                </View>
            </View>

            {/* Media Choice Section */}
            <View className="mb-8">
                <View className="flex-row items-center justify-between mb-3 px-1">
                    <Text className="text-[16px] font-black tracking-tight" style={{ color: '#1E3A8A' }}>Add Media</Text>
                </View>

                <View className="flex-row justify-between">
                    <TouchableOpacity 
                        onPress={() => pickMedia('image')}
                        activeOpacity={0.9}
                        className="w-[48.5%] rounded-[20px] overflow-hidden border border-[#E5E7EB] bg-white"
                        style={{ elevation: 3 }}
                    >
                        <View className={`p-4 h-32 justify-between ${mediaType === 'image' && mediaUrl ? 'bg-[#1E3A8A]' : ''}`}>
                            <View className={`${mediaType === 'image' && mediaUrl ? 'bg-white/20' : 'bg-[#EEF2FF]'} self-start p-2.5 rounded-[14px]`}>
                                <MaterialCommunityIcons name="camera-plus-outline" size={22} color={mediaType === 'image' && mediaUrl ? '#FFF' : '#1E3A8A'} />
                            </View>
                            <View>
                                <Text className={`${mediaType === 'image' && mediaUrl ? 'text-white' : colors.text} text-[13px] font-black tracking-tight`}>Add Photo</Text>
                                <Text className={`${mediaType === 'image' && mediaUrl ? 'text-white/60' : 'text-[#9CA3AF]'} text-[9px] font-black uppercase tracking-widest mt-0.5`}>Captures Moments</Text>
                            </View>
                        </View>
                    </TouchableOpacity>

                    <TouchableOpacity 
                        onPress={() => pickMedia('video')}
                        activeOpacity={0.9}
                        className="w-[48.5%] rounded-[20px] overflow-hidden border border-[#E5E7EB] bg-white"
                        style={{ elevation: 3 }}
                    >
                        <View className={`p-4 h-32 justify-between ${mediaType === 'video' && mediaUrl ? 'bg-[#1E3A8A]' : ''}`}>
                            <View className={`${mediaType === 'video' && mediaUrl ? 'bg-white/20' : 'bg-[#DBEAFE]'} self-start p-2.5 rounded-[14px]`}>
                                <MaterialCommunityIcons name="video-plus-outline" size={22} color={mediaType === 'video' && mediaUrl ? '#FFF' : '#1E3A8A'} />
                            </View>
                            <View>
                                <Text className={`${mediaType === 'video' && mediaUrl ? 'text-white' : colors.text} text-[13px] font-black tracking-tight`}>Add Video</Text>
                                <Text className={`${mediaType === 'video' && mediaUrl ? 'text-white/60' : 'text-[#9CA3AF]'} text-[9px] font-black uppercase tracking-widest mt-0.5`}>Action Clips</Text>
                            </View>
                        </View>
                    </TouchableOpacity>
                </View>

                {mediaUrl && (
                    <View className="mt-4 rounded-[20px] overflow-hidden border border-[#E5E7EB] relative">
                        <Image source={{ uri: thumbnailUrl || mediaUrl }} className="w-full h-48" resizeMode="cover" />
                        <LinearGradient
                            colors={['transparent', 'rgba(0,0,0,0.6)']}
                            className="absolute inset-0 items-center justify-center"
                        >
                            <View className="bg-white/20 p-4 rounded-full border border-white/30">
                                <MaterialCommunityIcons 
                                    name={mediaType === 'video' ? "play-circle-outline" : "image-check-outline"} 
                                    size={44} 
                                    color="white" 
                                />
                            </View>
                        </LinearGradient>
                        <TouchableOpacity 
                            onPress={() => {setMediaUrl(null); setThumbnailUrl(null);}}
                            className="absolute top-3 right-3 bg-black/60 w-10 h-10 rounded-[14px] items-center justify-center border border-white/20"
                        >
                            <MaterialCommunityIcons name="close" size={20} color="white" />
                        </TouchableOpacity>
                        <View className="absolute bottom-3 left-3 bg-white/20 px-3 py-1.5 rounded-full">
                             <Text className="text-white font-black uppercase text-[9px] tracking-widest">Media Selected</Text>
                        </View>
                    </View>
                )}
            </View>

            {/* Post Action Button */}
            <TouchableOpacity 
                onPress={handlePost}
                activeOpacity={0.9}
                className="mb-14 rounded-[18px] overflow-hidden"
                style={{ elevation: 5 }}
            >
                <LinearGradient
                    colors={['#1E3A8A', '#152C68']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    className="py-4 flex-row items-center justify-center"
                >
                    <MaterialCommunityIcons name="rocket-launch-outline" size={20} color="white" />
                    <Text className="text-white font-black text-[14px] ml-2 uppercase tracking-widest">Share Magical Update</Text>
                </LinearGradient>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Uploading Status Overlay */}
      <Modal visible={isUploading} transparent animationType="slide">
        <View className="flex-1 bg-black/80 items-center justify-center px-8">
            <View className={`${theme === 'dark' ? 'bg-[#1E293B]' : 'bg-white'} w-full rounded-[24px] p-6 items-center border ${theme === 'dark' ? 'border-gray-800' : 'border-[#E5E7EB]'}`} style={{ elevation: 8 }}>
                <View className="bg-[#EEF2FF] w-14 h-14 rounded-[18px] items-center justify-center mb-4">
                    <ActivityIndicator size="large" color="#1E3A8A" />
                </View>
                
                <Text className={`text-[16px] font-black ${colors.text} tracking-tight text-center`}>Publishing Story</Text>
                <Text className={`text-[11px] ${colors.textSecondary} text-center mt-2 mb-6 leading-5 px-2`}>
                    We're preparing your magical moments for the school gallery...
                </Text>

                {/* Modern Progress Bar */}
                <View className="w-full h-1.5 bg-gray-100 dark:bg-black/20 rounded-full overflow-hidden mb-3">
                    <View 
                        style={{ width: `${uploadProgress}%`, backgroundColor: '#1E3A8A' }}
                        className="h-full rounded-full"
                    />
                </View>
                <View className="flex-row items-center justify-between w-full mb-8">
                     <Text className="font-black uppercase text-[9px] tracking-widest" style={{ color: '#1E3A8A' }}>{uploadProgress}% SYNCED</Text>
                     <Text className={`${colors.textTertiary} font-black text-[9px] uppercase tracking-widest`}>FINALIZING...</Text>
                </View>

                <TouchableOpacity 
                    onPress={() => setIsUploading(false)}
                    className="bg-gray-100 dark:bg-gray-800 px-8 py-3 rounded-[14px]"
                >
                    <Text className={`${colors.textTertiary} font-black uppercase tracking-widest text-[10px]`}>Cancel Request</Text>
                </TouchableOpacity>
            </View>
        </View>
      </Modal>

      <PremiumPopup
        visible={showSuccessModal}
        type="success"
        title="Epic Upload! 🚀"
        message="Your magical activity has been successfully published to the school gallery. Everyone is going to love it! ✨"
        buttonText="Back to Desk"
        onClose={() => {
          setShowSuccessModal(false);
          navigation.goBack();
        }}
      />
    </View>
  );
}


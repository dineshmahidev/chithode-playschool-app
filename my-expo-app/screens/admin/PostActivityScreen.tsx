import React, { useState } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { Text, TextInput } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth, Activity } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PremiumPopup from '../../components/PremiumPopup';
import AuroraBackground from '../../components/ui/AuroraBackground';

import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as VideoThumbnails from 'expo-video-thumbnails';

const NAVY = '#1E3A8A';
const AMBER = '#FBBF24';
const MAX_VIDEO_SECONDS = 240; // 4 minutes

const ICONS = {
  painting: require('../../assets/icons/painting.webp'),
  notebook: require('../../assets/icons/note-book.webp'),
  team: require('../../assets/icons/team.webp'),
  student: require('../../assets/icons/student.webp'),
  player: require('../../assets/icons/player.webp'),
  teacher: require('../../assets/icons/teacher.webp'),
  calendar: require('../../assets/icons/calendar.webp'),
};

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
  const isDark = theme === 'dark';
  const insets = useSafeAreaInsets();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [videoDurationLabel, setVideoDurationLabel] = useState<string | null>(null);
  const [isProcessingMedia, setIsProcessingMedia] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const students = users.filter(u => u.role === 'student');

  const toggleStudentSelection = (id: string) => {
    setSelectedStudentIds(prev =>
      prev.includes(id) ? prev.filter(sid => sid !== id) : [...prev, id]
    );
  };

  const formatDuration = (ms?: number | null) => {
    if (!ms || ms <= 0) return null;
    const totalSec = Math.round(ms / 1000);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
  };

  const compressToWebP = async (uri: string, maxWidth = 1280) => {
    const manipulated = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: maxWidth } }],
      {
        compress: 0.72,
        format: ImageManipulator.SaveFormat.WEBP,
      }
    );
    return manipulated.uri;
  };

  const handlePost = async () => {
    if (!title.trim() || !description.trim() || selectedStudentIds.length === 0) {
      Alert.alert('Missing Details', 'Please enter a title, story description, and tag at least one student.');
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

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
        title: title.trim(),
        description: description.trim(),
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
      }, 400);
    } catch (error: any) {
      setIsUploading(false);
      clearInterval(progressInterval);

      const errorMsg =
        error.response?.data?.message ||
        error.response?.data?.error ||
        'Failed to post activity. Please try again.';
      console.error('Add Activity Full Debug Info:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });

      Alert.alert('Upload Error', errorMsg);
    }
  };

  const pickMedia = async (type: 'image' | 'video') => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'We need photo library permissions to upload media.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: type === 'image' ? ImagePicker.MediaTypeOptions.Images : ImagePicker.MediaTypeOptions.Videos,
      allowsEditing: type === 'image',
      quality: 0.8,
      videoMaxDuration: MAX_VIDEO_SECONDS,
      videoExportPreset: ImagePicker.VideoExportPreset.MediumQuality,
    });

    if (result.canceled || !result.assets?.[0]) return;

    const asset = result.assets[0];

    if (type === 'video') {
      // Enforce 4-minute maximum duration (240,000 ms)
      if (asset.duration && asset.duration > MAX_VIDEO_SECONDS * 1000) {
        Alert.alert(
          'Video Too Long',
          'Videos must be 4 minutes (4:00) or shorter. Please pick a shorter clip or trim it.'
        );
        return;
      }

      setIsProcessingMedia(true);
      try {
        setMediaType('video');
        setMediaUrl(asset.uri);
        setVideoDurationLabel(formatDuration(asset.duration));

        try {
          const thumb = await VideoThumbnails.getThumbnailAsync(asset.uri, { time: 500 });
          const webpThumb = await compressToWebP(thumb.uri, 720);
          setThumbnailUrl(webpThumb);
        } catch (e) {
          console.warn('Failed to generate video thumbnail', e);
          setThumbnailUrl(null);
        }
      } finally {
        setIsProcessingMedia(false);
      }
      return;
    }

    // Compress image to WebP
    setIsProcessingMedia(true);
    try {
      const webpUri = await compressToWebP(asset.uri, 1280);
      setMediaType('image');
      setMediaUrl(webpUri);
      setThumbnailUrl(null);
      setVideoDurationLabel(null);
    } catch (e) {
      console.warn('WebP compression fallback:', e);
      setMediaType('image');
      setMediaUrl(asset.uri);
      setThumbnailUrl(null);
      setVideoDurationLabel(null);
    } finally {
      setIsProcessingMedia(false);
    }
  };

  const cardSurface = isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]';

  return (
    <View
      className={`flex-1 ${isDark ? 'bg-[#1E293B]' : ''}`}
      style={{ backgroundColor: isDark ? '#1E293B' : '#FAFAF8' }}
    >
      <AuroraBackground />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1">
        <ScrollView className="flex-1" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 48 }}>
          {/* Header */}
          <View style={{ paddingTop: Math.max(insets.top, 20) }} className="px-6 pb-5 flex-row items-center justify-between">
            <View className="flex-1 mr-4">
              <TouchableOpacity
                onPress={() => navigation.goBack()}
                activeOpacity={0.8}
                className={`${cardSurface} w-12 h-12 rounded-[16px] items-center justify-center border mb-3`}
              >
                <MaterialCommunityIcons name="arrow-left" size={22} color={isDark ? '#FFF' : NAVY} />
              </TouchableOpacity>
              <Text className="text-[10px] font-bold uppercase tracking-[2px]" style={{ color: '#9CA3AF' }}>
                Content Studio
              </Text>
              <Text className="text-[26px] font-black tracking-tight mt-0.5" style={{ color: isDark ? '#FFF' : NAVY }}>
                Create Post
              </Text>
              <View
                className="self-start flex-row items-center px-3 py-1 rounded-full mt-2"
                style={{ backgroundColor: isDark ? 'rgba(30,58,138,0.35)' : '#EEF2FF' }}
              >
                <Image source={ICONS.painting} style={{ width: 12, height: 12 }} resizeMode="contain" />
                <Text
                  className="text-[9px] font-bold uppercase tracking-widest ml-1.5"
                  style={{ color: isDark ? '#93C5FD' : NAVY }}
                >
                  Activity Feed
                </Text>
              </View>
            </View>

            <View
              className={`w-16 h-16 rounded-[22px] items-center justify-center border ${cardSurface}`}
              style={{ elevation: 3 }}
            >
              <Image source={ICONS.painting} style={{ width: 34, height: 34 }} resizeMode="contain" />
            </View>
          </View>

          <View className="px-6">
            {/* Story Card (Title + Description) */}
            <View
              className={`rounded-[24px] border p-5 mb-6 ${cardSurface}`}
              style={{
                shadowColor: '#0F172A',
                shadowOpacity: 0.05,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 4 },
                elevation: 3,
              }}
            >
              <View className="flex-row items-center mb-4">
                <View className="w-10 h-10 rounded-[13px] items-center justify-center mr-3" style={{ backgroundColor: '#EEF2FF' }}>
                  <Image source={ICONS.notebook} style={{ width: 22, height: 22 }} resizeMode="contain" />
                </View>
                <View className="flex-1">
                  <Text className="text-[14px] font-black tracking-tight" style={{ color: isDark ? '#FFF' : NAVY }}>
                    Story Details
                  </Text>
                  <Text className="text-[10px] font-bold" style={{ color: '#9CA3AF' }}>
                    Headline & classroom highlights
                  </Text>
                </View>
              </View>

              <Text className="text-[9px] font-black uppercase tracking-widest mb-1.5 ml-1" style={{ color: '#9CA3AF' }}>
                Activity Headline
              </Text>
              <TextInput
                className={`px-4 py-3 rounded-[16px] border font-black text-[14px] mb-4 ${colors.text} ${
                  isDark ? 'bg-black/20 border-gray-800' : 'bg-[#F8FAFC] border-[#E5E7EB]'
                }`}
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Creative Arts Festival"
                placeholderTextColor={isDark ? '#4B5563' : '#9CA3AF'}
              />

              <Text className="text-[9px] font-black uppercase tracking-widest mb-1.5 ml-1" style={{ color: '#9CA3AF' }}>
                Story Description
              </Text>
              <TextInput
                className={`px-4 py-3 rounded-[16px] border h-28 font-bold text-[13px] leading-5 ${colors.text} ${
                  isDark ? 'bg-black/20 border-gray-800' : 'bg-[#F8FAFC] border-[#E5E7EB]'
                }`}
                value={description}
                onChangeText={setDescription}
                placeholder="Capture the magic of today's learning journey..."
                placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
                multiline
                textAlignVertical="top"
              />

              <View className="flex-row items-center justify-between mt-3 pt-3 border-t" style={{ borderTopColor: isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9' }}>
                <View className="flex-row items-center">
                  <Image source={ICONS.teacher} style={{ width: 16, height: 16 }} resizeMode="contain" />
                  <Text className="text-[10px] font-black uppercase tracking-widest ml-1.5" style={{ color: '#64748B' }}>
                    {user?.name || 'Administrator'}
                  </Text>
                </View>
                <View className="flex-row items-center px-2.5 py-1 rounded-full" style={{ backgroundColor: '#FEF3C7' }}>
                  <Image source={ICONS.calendar} style={{ width: 11, height: 11 }} resizeMode="contain" />
                  <Text className="text-[9px] font-black uppercase tracking-widest ml-1" style={{ color: '#92400E' }}>
                    Today
                  </Text>
                </View>
              </View>
            </View>

            {/* Student Selector Section */}
            <View className="mb-6">
              <View className="flex-row items-center justify-between mb-3">
                <View className="flex-row items-center">
                  <Image source={ICONS.team} style={{ width: 18, height: 18 }} resizeMode="contain" />
                  <Text className="text-[16px] font-black tracking-tight ml-2" style={{ color: isDark ? '#FFF' : NAVY }}>
                    Tag Students
                  </Text>
                </View>
                <View className="px-3 py-1 rounded-full" style={{ backgroundColor: '#FEF3C7' }}>
                  <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: '#92400E' }}>
                    {selectedStudentIds.length} Selected
                  </Text>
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
                  activeOpacity={0.85}
                  className="items-center mr-4"
                >
                  <View
                    className={`w-16 h-16 rounded-[20px] items-center justify-center border ${
                      selectedStudentIds.length === students.length && students.length > 0
                        ? 'border-[#1E3A8A] bg-[#EEF2FF]'
                        : isDark
                          ? 'border-gray-800 bg-[#1E293B]'
                          : 'border-[#E5E7EB] bg-white'
                    }`}
                  >
                    <Image source={ICONS.team} style={{ width: 28, height: 28 }} resizeMode="contain" />
                  </View>
                  <Text className="text-[9px] font-black mt-2 uppercase tracking-widest" style={{ color: isDark ? '#93C5FD' : NAVY }}>
                    {selectedStudentIds.length === students.length && students.length > 0 ? 'Clear All' : 'Select All'}
                  </Text>
                </TouchableOpacity>

                {students.map((student) => {
                  const isSelected = selectedStudentIds.includes(student.id);
                  return (
                    <TouchableOpacity
                      key={student.id}
                      onPress={() => toggleStudentSelection(student.id)}
                      activeOpacity={0.85}
                      className="items-center mr-4"
                    >
                      <View
                        className={`w-16 h-16 rounded-[20px] overflow-hidden border-2 items-center justify-center ${
                          isSelected
                            ? 'border-[#1E3A8A] bg-[#EEF2FF]'
                            : isDark
                              ? 'border-gray-800 bg-[#1E293B]'
                              : 'border-[#E5E7EB] bg-white'
                        }`}
                      >
                        {student.avatar ? (
                          <Image source={{ uri: student.avatar }} style={{ width: 64, height: 64 }} resizeMode="cover" />
                        ) : (
                          <Image source={ICONS.student} style={{ width: 36, height: 36 }} resizeMode="contain" />
                        )}
                        {isSelected && (
                          <View
                            className="absolute top-1 right-1 w-5 h-5 rounded-full items-center justify-center"
                            style={{ backgroundColor: AMBER }}
                          >
                            <MaterialCommunityIcons name="check-bold" size={11} color={NAVY} />
                          </View>
                        )}
                      </View>
                      <Text
                        className={`text-[10px] font-black mt-1.5 tracking-tight text-center w-16 ${
                          isSelected ? (isDark ? 'text-white' : 'text-[#1E3A8A]') : colors.text
                        }`}
                        numberOfLines={1}
                      >
                        {student.name}
                      </Text>
                      <Text className="text-[8px] font-bold uppercase tracking-widest mt-0.5" style={{ color: '#9CA3AF' }}>
                        {isSelected ? 'Tagged' : student.studentId || 'Student'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Media Choice Section */}
            <View className="mb-7">
              <View className="flex-row items-center justify-between mb-3">
                <Text className="text-[16px] font-black tracking-tight" style={{ color: isDark ? '#FFF' : NAVY }}>
                  Add Media
                </Text>
                <Text className="text-[9px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
                  WebP · 4m Video Max
                </Text>
              </View>

              <View className="flex-row justify-between">
                <TouchableOpacity
                  onPress={() => pickMedia('image')}
                  disabled={isProcessingMedia}
                  activeOpacity={0.9}
                  className={`w-[48.5%] rounded-[22px] overflow-hidden border ${
                    mediaType === 'image' && mediaUrl ? 'border-[#1E3A8A]' : cardSurface
                  }`}
                  style={{
                    elevation: 3,
                    ...(mediaType === 'image' && mediaUrl ? { backgroundColor: NAVY } : {}),
                  }}
                >
                  <View className="p-4 h-32 justify-between">
                    <View
                      className="w-11 h-11 rounded-[14px] items-center justify-center"
                      style={{ backgroundColor: mediaType === 'image' && mediaUrl ? 'rgba(255,255,255,0.2)' : '#EEF2FF' }}
                    >
                      <Image source={ICONS.painting} style={{ width: 24, height: 24 }} resizeMode="contain" />
                    </View>
                    <View>
                      <Text className={`text-[14px] font-black tracking-tight ${mediaType === 'image' && mediaUrl ? 'text-white' : colors.text}`}>
                        Add Photo
                      </Text>
                      <Text
                        className="text-[9px] font-black uppercase tracking-widest mt-0.5"
                        style={{ color: mediaType === 'image' && mediaUrl ? 'rgba(255,255,255,0.75)' : '#9CA3AF' }}
                      >
                        Auto WebP Compress
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => pickMedia('video')}
                  disabled={isProcessingMedia}
                  activeOpacity={0.9}
                  className={`w-[48.5%] rounded-[22px] overflow-hidden border ${
                    mediaType === 'video' && mediaUrl ? 'border-[#1E3A8A]' : cardSurface
                  }`}
                  style={{
                    elevation: 3,
                    ...(mediaType === 'video' && mediaUrl ? { backgroundColor: NAVY } : {}),
                  }}
                >
                  <View className="p-4 h-32 justify-between">
                    <View
                      className="w-11 h-11 rounded-[14px] items-center justify-center"
                      style={{ backgroundColor: mediaType === 'video' && mediaUrl ? 'rgba(255,255,255,0.2)' : '#FEF3C7' }}
                    >
                      <Image source={ICONS.player} style={{ width: 24, height: 24 }} resizeMode="contain" />
                    </View>
                    <View>
                      <Text className={`text-[14px] font-black tracking-tight ${mediaType === 'video' && mediaUrl ? 'text-white' : colors.text}`}>
                        Add Video
                      </Text>
                      <Text
                        className="text-[9px] font-black uppercase tracking-widest mt-0.5"
                        style={{ color: mediaType === 'video' && mediaUrl ? 'rgba(255,255,255,0.75)' : '#9CA3AF' }}
                      >
                        Compressed · 4m Max
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              </View>

              {isProcessingMedia && (
                <View className={`mt-4 rounded-[20px] border p-4 flex-row items-center justify-center ${cardSurface}`}>
                  <ActivityIndicator size="small" color={NAVY} />
                  <Text className="ml-2.5 text-[11px] font-black uppercase tracking-widest" style={{ color: isDark ? '#93C5FD' : NAVY }}>
                    Compressing Media...
                  </Text>
                </View>
              )}

              {mediaUrl && !isProcessingMedia && (
                <View className={`mt-4 rounded-[22px] overflow-hidden border relative ${cardSurface}`} style={{ elevation: 3 }}>
                  <Image source={{ uri: thumbnailUrl || mediaUrl }} className="w-full h-52" resizeMode="cover" />
                  <View className="absolute inset-0 bg-black/25 items-center justify-center">
                    <View className="w-14 h-14 rounded-full bg-white/90 items-center justify-center">
                      <Image
                        source={mediaType === 'video' ? ICONS.player : ICONS.painting}
                        style={{ width: 28, height: 28 }}
                        resizeMode="contain"
                      />
                    </View>
                  </View>
                  <TouchableOpacity
                    onPress={() => {
                      setMediaUrl(null);
                      setThumbnailUrl(null);
                      setVideoDurationLabel(null);
                    }}
                    className="absolute top-3 right-3 bg-black/60 w-9 h-9 rounded-[12px] items-center justify-center"
                  >
                    <MaterialCommunityIcons name="close" size={18} color="#FFF" />
                  </TouchableOpacity>
                  <View className="absolute bottom-3 left-3 flex-row items-center gap-2">
                    <View className="px-3 py-1 rounded-full" style={{ backgroundColor: NAVY }}>
                      <Text className="text-white font-black uppercase text-[9px] tracking-widest">
                        {mediaType === 'video' ? 'Video Ready' : 'WebP Ready'}
                      </Text>
                    </View>
                    {videoDurationLabel && (
                      <View className="px-3 py-1 rounded-full" style={{ backgroundColor: AMBER }}>
                        <Text className="font-black uppercase text-[9px] tracking-widest" style={{ color: NAVY }}>
                          {videoDurationLabel} / 4:00
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              )}
            </View>

            {/* Post Action Button */}
            <TouchableOpacity
              onPress={handlePost}
              disabled={isUploading || isProcessingMedia}
              activeOpacity={0.9}
              className="mb-10 rounded-[20px] py-4 flex-row items-center justify-center"
              style={{ backgroundColor: NAVY, elevation: 5 }}
            >
              <Image source={ICONS.painting} style={{ width: 20, height: 20 }} resizeMode="contain" />
              <Text className="text-white font-black text-[14px] ml-2.5 uppercase tracking-widest">
                Publish Activity
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Uploading Status Overlay */}
      <Modal visible={isUploading} transparent animationType="fade">
        <View className="flex-1 bg-black/60 items-center justify-center px-8">
          <View className={`${isDark ? 'bg-[#1E293B]' : 'bg-white'} w-full rounded-[28px] p-6 items-center`} style={{ elevation: 16 }}>
            <View className="w-14 h-14 rounded-[18px] items-center justify-center mb-4" style={{ backgroundColor: '#EEF2FF' }}>
              <ActivityIndicator size="large" color={NAVY} />
            </View>

            <Text className={`text-[17px] font-black ${colors.text} tracking-tight text-center`}>Publishing Story</Text>
            <Text className={`text-[11px] ${colors.textSecondary} text-center mt-1.5 mb-5 leading-4 px-2`}>
              Uploading compressed media to the school feed...
            </Text>

            <View className="w-full h-2 bg-gray-100 dark:bg-black/20 rounded-full overflow-hidden mb-3">
              <View style={{ width: `${uploadProgress}%`, backgroundColor: NAVY }} className="h-full rounded-full" />
            </View>
            <View className="flex-row items-center justify-between w-full mb-5">
              <Text className="font-black uppercase text-[9px] tracking-widest" style={{ color: NAVY }}>
                {uploadProgress}% SYNCED
              </Text>
              <Text className={`${colors.textTertiary} font-black text-[9px] uppercase tracking-widest`}>
                FINALIZING...
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => setIsUploading(false)}
              className={`px-8 py-3 rounded-[14px] ${isDark ? 'bg-white/10' : 'bg-gray-100'}`}
            >
              <Text className={`${colors.textTertiary} font-black uppercase tracking-widest text-[10px]`}>
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <PremiumPopup
        visible={showSuccessModal}
        type="success"
        title="Published!"
        message="Your activity has been uploaded to the school feed."
        buttonText="Back to Desk"
        onClose={() => {
          setShowSuccessModal(false);
          navigation.goBack();
        }}
      />
    </View>
  );
}

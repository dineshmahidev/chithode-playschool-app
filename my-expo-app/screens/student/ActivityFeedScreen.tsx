import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  Image,
  Modal,
  Dimensions,
  FlatList,
  Animated,
  StyleSheet,
  Alert,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  StatusBar,
} from 'react-native';
import { Text, TextInput } from '../../components/ui/AppText';
import AuroraBackground from '../../components/ui/AuroraBackground';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { Video, ResizeMode } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import AsyncStorage from '@react-native-async-storage/async-storage';
import PremiumPopup from '../../components/PremiumPopup';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const COLUMN_WIDTH = (SCREEN_WIDTH - 6) / 3;

const NAVY = '#1E3A8A';
const AMBER = '#FBBF24';

const ICONS = {
  family: require('../../assets/icons/family.webp'),
  student: require('../../assets/icons/student.webp'),
  player: require('../../assets/icons/player.webp'),
  painting: require('../../assets/icons/painting.webp'),
  team: require('../../assets/icons/team.webp'),
  info: require('../../assets/icons/info.webp'),
};

interface Student {
  id: string;
  name: string;
  avatar: string;
  studentId?: string;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

interface Activity {
  id: string;
  type: 'image' | 'video';
  title: string;
  description?: string;
  media: string;
  thumbnail: string;
  studentName: string;
  studentId: string;
  studentAvatar: string;
  author: string;
  timestamp: string;
  groupParticipants: Student[];
  layoutType: 'square' | 'tall';
  likesCount: number;
  comments: any[];
}

interface ActivityFeedScreenProps {
  navigation: {
    navigate: (screen: string) => void;
    goBack: () => void;
  };
  route?: {
    params?: {
      id?: string | number;
      [key: string]: any;
    };
  };
}

const ReelItem = React.memo(({
  item,
  showReel,
  isActive,
  user,
  onDelete,
  onClose,
  onOpenGroup,
  onOpenInfo,
  isLiked,
  isSaved,
  onLike,
  onSave,
  onComment,
  containerHeight,
}: {
  item: Activity;
  showReel: boolean;
  isActive: boolean;
  user: any;
  onDelete: (id: string) => void;
  onClose: () => void;
  onOpenGroup: (p: Student[]) => void;
  onOpenInfo: (item: Activity) => void;
  isLiked: boolean;
  isSaved: boolean;
  onLike: () => void;
  onSave: () => void;
  onComment: (id: string) => void;
  containerHeight: number;
}) => {
  const videoRef = useRef<Video>(null);
  const progress = useRef(new Animated.Value(0)).current;
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);

  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoLoading, setIsVideoLoading] = useState(true);
  const [videoError, setVideoError] = useState<string | null>(null);
  const animationRef = useRef<Animated.CompositeAnimation | null>(null);

  const handleDownload = async () => {
    try {
      setIsDownloading(true);
      setDownloadProgress(0);

      const ext = item.type === 'video' ? '.mp4' : (item.media.toLowerCase().includes('.webp') ? '.webp' : '.jpg');
      const fileName = `${item.title.replace(/\s+/g, '_')}_${item.id}${ext}`;
      const cacheDir = FileSystem.cacheDirectory;
      if (!cacheDir) throw new Error('Cache directory not available');
      const fileUri = `${cacheDir}${fileName}`;

      const downloadResumable = FileSystem.createDownloadResumable(
        item.media,
        fileUri,
        {},
        (p) => {
          if (p.totalBytesExpectedToWrite > 0) {
            setDownloadProgress(p.totalBytesWritten / p.totalBytesExpectedToWrite);
          }
        }
      );

      const res = await downloadResumable.downloadAsync();
      if (res) {
        await Sharing.shareAsync(res.uri);
      }
      setIsDownloading(false);
    } catch (e) {
      console.error(e);
      setIsDownloading(false);
      Alert.alert('Error', 'Failed to download media');
    }
  };

  useEffect(() => {
    if (isActive && showReel && !isPaused) {
      if (item.type === 'image') {
        const currentVal = (progress as any)._value || 0;
        const remainingDuration = 7000 * (1 - currentVal);

        animationRef.current = Animated.timing(progress, {
          toValue: 1,
          duration: remainingDuration,
          useNativeDriver: false,
        });
        animationRef.current.start();
      }
    } else {
      if (animationRef.current) {
        animationRef.current.stop();
      }
      if (!isActive || !showReel) {
        progress.setValue(0);
      }
    }
  }, [isActive, showReel, isPaused, item.type]);

  const onPlaybackStatusUpdate = (status: any) => {
    if (!status.isLoaded) {
      if (status.error) {
        setVideoError(status.error);
        setIsVideoLoading(false);
      }
      return;
    }

    setIsVideoLoading(false);
    setVideoError(null);

    if (status.durationMillis) {
      progress.setValue(status.positionMillis / status.durationMillis);
    }
  };

  return (
    <View style={{ width: SCREEN_WIDTH, height: containerHeight, backgroundColor: '#000' }}>
      {/* Blurred Ambient Background */}
      <Image
        source={{ uri: item.thumbnail }}
        style={[StyleSheet.absoluteFill, { opacity: 0.35 }]}
        blurRadius={80}
      />

      {/* Full-bleed Media Layer (tap to toggle pause, long-press to hold pause) */}
      <Pressable
        onPress={() => setIsPaused(p => !p)}
        onLongPress={() => setIsPaused(true)}
        onPressOut={() => setIsPaused(false)}
        style={StyleSheet.absoluteFill}
      >
        {item.type === 'video' ? (
          <View style={StyleSheet.absoluteFill}>
            <Video
              ref={videoRef}
              source={{ uri: item.media }}
              style={StyleSheet.absoluteFill}
              resizeMode={ResizeMode.COVER}
              shouldPlay={showReel && isActive && !isPaused}
              isLooping
              isMuted={isMuted || !(showReel && isActive)}
              onPlaybackStatusUpdate={onPlaybackStatusUpdate}
              useNativeControls={false}
              posterSource={{ uri: item.thumbnail }}
              usePoster={true}
              posterStyle={{ resizeMode: 'cover' }}
            />
            {isVideoLoading && (
              <View className="absolute inset-0 items-center justify-center bg-black/20">
                <ActivityIndicator color="#FFFFFF" size="large" />
              </View>
            )}
            {videoError && (
              <View className="absolute inset-0 items-center justify-center bg-black/70 p-8">
                <MaterialCommunityIcons name="alert-circle-outline" size={40} color="#EF4444" />
                <Text className="text-white font-black text-[13px] text-center mt-3">Failed to load video</Text>
                <Text className="text-gray-400 text-[11px] text-center mt-1">{videoError}</Text>
              </View>
            )}
          </View>
        ) : (
          <Image
            source={{ uri: item.media || item.thumbnail }}
            style={StyleSheet.absoluteFill}
            resizeMode="contain"
          />
        )}

        {isPaused && (
          <View className="absolute inset-0 items-center justify-center bg-black/15">
            <View className="w-14 h-14 rounded-full bg-black/50 items-center justify-center">
              <MaterialCommunityIcons name="pause" size={28} color="#FFFFFF" />
            </View>
          </View>
        )}
      </Pressable>

      {/* Top Gradient Scrim + Slim Progress & Controls */}
      <LinearGradient
        colors={['rgba(0,0,0,0.65)', 'transparent']}
        pointerEvents="box-none"
        style={styles.topOverlay}
      >
        <View className="px-4 pt-3">
          <View className="h-[2px] bg-white/25 rounded-full overflow-hidden">
            <Animated.View
              style={{
                width: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0%', '100%'],
                }),
                height: '100%',
                backgroundColor: '#FFFFFF',
              }}
            />
          </View>
        </View>

        <View className="flex-row items-center justify-between px-4 pt-3 pb-2">
          <View className="flex-row items-center gap-2">
            <View className="bg-black/45 px-3 py-1 rounded-full flex-row items-center">
              <MaterialCommunityIcons
                name={item.type === 'video' ? 'play' : 'image-outline'}
                size={12}
                color="#FFFFFF"
                style={{ marginRight: 4 }}
              />
              <Text className="text-white font-black text-[9px] tracking-widest uppercase">
                {item.type === 'video' ? 'Reel' : 'Photo'}
              </Text>
            </View>
            {item.type === 'video' && (
              <TouchableOpacity
                onPress={() => setIsMuted(m => !m)}
                className="bg-black/45 w-8 h-8 rounded-full items-center justify-center"
              >
                <MaterialCommunityIcons name={isMuted ? 'volume-off' : 'volume-high'} size={15} color="#FFFFFF" />
              </TouchableOpacity>
            )}
          </View>

          <View className="flex-row items-center gap-2">
            {(user?.role === 'admin' || user?.role === 'teacher') && (
              <TouchableOpacity
                onPress={() => onDelete(item.id)}
                className="bg-red-500/75 w-9 h-9 rounded-full items-center justify-center"
              >
                <MaterialCommunityIcons name="trash-can-outline" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={onClose}
              className="bg-black/50 w-9 h-9 rounded-full items-center justify-center"
            >
              <MaterialCommunityIcons name="close" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      {/* Bottom Gradient Scrim + Compact Instagram-Reels Info */}
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.45)', 'rgba(0,0,0,0.82)']}
        pointerEvents="box-none"
        style={styles.bottomOverlay}
      >
        <View style={{ paddingRight: 58 }}>
          <View className="flex-row items-center mb-2">
            <View className="w-9 h-9 rounded-full bg-white p-0.5 mr-2.5 overflow-hidden items-center justify-center">
              {item.studentAvatar ? (
                <Image source={{ uri: item.studentAvatar }} style={{ width: '100%', height: '100%', borderRadius: 99 }} />
              ) : (
                <Image source={ICONS.student} style={{ width: 22, height: 22 }} resizeMode="contain" />
              )}
            </View>
            <View className="flex-1">
              <Text className="text-white text-[13px] font-black tracking-tight" numberOfLines={1}>
                {item.studentName}
              </Text>
              <Text className="text-white/70 text-[10px] font-bold" numberOfLines={1}>
                ID: {item.studentId} · {item.timestamp}
              </Text>
            </View>
          </View>

          <Text className="text-white font-black text-[14px] leading-5" numberOfLines={2}>
            {item.title}
          </Text>
          {item.description ? (
            <Text className="text-white/80 text-[11px] font-medium mt-1 leading-4" numberOfLines={2}>
              {item.description}
            </Text>
          ) : null}
        </View>
      </LinearGradient>

      {/* Instagram-style Right Vertical Action Bar */}
      <View style={styles.rightBar}>
        <TouchableOpacity onPress={onLike} className="items-center mb-4">
          <MaterialCommunityIcons
            name={isLiked ? 'heart' : 'heart-outline'}
            size={26}
            color={isLiked ? '#EF4444' : '#FFFFFF'}
            style={styles.iconShadow}
          />
          <Text className="text-white text-[11px] font-black mt-0.5" style={styles.textShadow}>
            {item.likesCount || 0}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => onComment(item.id)} className="items-center mb-4">
          <MaterialCommunityIcons
            name="comment-outline"
            size={24}
            color="#FFFFFF"
            style={styles.iconShadow}
          />
          <Text className="text-white text-[11px] font-black mt-0.5" style={styles.textShadow}>
            {item.comments?.length || 0}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={onSave} className="items-center mb-4">
          <MaterialCommunityIcons
            name={isSaved ? 'bookmark' : 'bookmark-outline'}
            size={24}
            color={isSaved ? AMBER : '#FFFFFF'}
            style={styles.iconShadow}
          />
          <Text className="text-white text-[10px] font-bold mt-0.5" style={styles.textShadow}>
            Save
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={handleDownload} className="items-center mb-4">
          <MaterialCommunityIcons
            name="download-outline"
            size={24}
            color="#FFFFFF"
            style={styles.iconShadow}
          />
          <Text className="text-white text-[10px] font-bold mt-0.5" style={styles.textShadow}>
            Get
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => onOpenInfo(item)} className="items-center mb-4">
          <MaterialCommunityIcons
            name="information-outline"
            size={24}
            color="#FFFFFF"
            style={styles.iconShadow}
          />
          <Text className="text-white text-[10px] font-bold mt-0.5" style={styles.textShadow}>
            Info
          </Text>
        </TouchableOpacity>

        {item.groupParticipants.length > 0 && (
          <TouchableOpacity
            onPress={() => onOpenGroup(item.groupParticipants)}
            className="w-9 h-9 rounded-[12px] bg-white/20 items-center justify-center relative"
          >
            <Image source={ICONS.team} style={{ width: 20, height: 20 }} resizeMode="contain" />
            <View className="absolute -top-1.5 -right-1.5 rounded-full min-w-[16px] h-4 px-1 items-center justify-center" style={{ backgroundColor: AMBER }}>
              <Text className="text-[9px] font-black" style={{ color: NAVY }}>
                {item.groupParticipants.length}
              </Text>
            </View>
          </TouchableOpacity>
        )}
      </View>

      {/* Download Progress Overlay */}
      {isDownloading && (
        <View style={StyleSheet.absoluteFill} className="bg-black/75 items-center justify-center z-50">
          <View className="bg-[#1E293B] p-6 rounded-[24px] items-center w-56">
            <ActivityIndicator size="large" color={AMBER} />
            <Text className="text-white text-[13px] font-black mt-4">Downloading...</Text>
            <Text className="text-[#FBBF24] text-[12px] font-black mt-1">{(downloadProgress * 100).toFixed(0)}%</Text>
            <View className="w-full h-1.5 bg-white/20 rounded-full mt-3 overflow-hidden">
              <View style={{ width: `${downloadProgress * 100}%`, backgroundColor: AMBER }} className="h-full" />
            </View>
          </View>
        </View>
      )}
    </View>
  );
});

const CommentModal = ({
  visible,
  onClose,
  activityId,
  comments,
  colors,
}: {
  visible: boolean;
  onClose: () => void;
  activityId: string | null;
  comments: any[];
  colors: any;
}) => {
  const [commentText, setCommentText] = useState('');
  const { addComment } = useAuth();

  const handleSend = async () => {
    if (commentText.trim() && activityId) {
      await addComment(activityId, commentText);
      setCommentText('');
    }
  };

  return (
    <Modal visible={visible} transparent={true} animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-black/45 justify-end">
        <Pressable className="flex-1" onPress={onClose} />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className={`${colors.surface} rounded-t-[24px] p-5`}
          style={{ maxHeight: '75%' }}
        >
          <View className="w-10 h-1 bg-gray-300 rounded-full self-center mb-4 opacity-40" />
          <View className="flex-row items-center justify-between mb-4">
            <Text className={`text-[15px] font-black ${colors.text}`}>Comments ({comments.length})</Text>
            <TouchableOpacity onPress={onClose} className="w-9 h-9 rounded-[12px] items-center justify-center" style={{ backgroundColor: '#EEF2FF' }}>
              <MaterialCommunityIcons name="close" size={18} color={NAVY} />
            </TouchableOpacity>
          </View>

          <ScrollView className="mb-3" showsVerticalScrollIndicator={false}>
            {comments.map(c => (
              <View key={c.id} className="flex-row items-start mb-3">
                <View className="w-9 h-9 rounded-full items-center justify-center mr-2.5 overflow-hidden" style={{ backgroundColor: '#EEF2FF' }}>
                  {c.avatar ? (
                    <Image source={{ uri: c.avatar }} className="w-full h-full" />
                  ) : (
                    <Text className="font-black text-[12px]" style={{ color: NAVY }}>{c.user?.[0] || 'U'}</Text>
                  )}
                </View>
                <View className="flex-1 bg-black/5 dark:bg-white/5 p-3 rounded-[14px]">
                  <View className="flex-row items-center justify-between mb-0.5">
                    <Text className={`font-black text-[12px] ${colors.text}`}>{c.user}</Text>
                    <Text className="text-[9px] font-bold uppercase tracking-widest text-[#9CA3AF]">{c.time}</Text>
                  </View>
                  <Text className={`${colors.textSecondary} text-[12px] leading-4`}>{c.text}</Text>
                </View>
              </View>
            ))}
            {comments.length === 0 && (
              <View className="py-6 items-center">
                <Image source={ICONS.info} style={{ width: 34, height: 34, opacity: 0.6 }} resizeMode="contain" />
                <Text className={`text-[12px] font-bold ${colors.textTertiary} mt-2`}>No comments yet. Be the first!</Text>
              </View>
            )}
          </ScrollView>

          <View className="flex-row items-center bg-black/5 dark:bg-white/5 p-1.5 rounded-[14px] mb-2">
            <TextInput
              placeholder="Add a comment..."
              placeholderTextColor={colors.textTertiary}
              className={`flex-1 px-3 py-2 font-bold text-[12px] ${colors.text}`}
              value={commentText}
              onChangeText={setCommentText}
            />
            <TouchableOpacity
              className="w-9 h-9 rounded-[12px] items-center justify-center"
              style={{ backgroundColor: NAVY }}
              onPress={handleSend}
            >
              <MaterialCommunityIcons name="send" size={16} color="white" />
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

export default function ActivityFeedScreen({ navigation, route }: ActivityFeedScreenProps) {
  const { colors, theme } = useTheme();
  const isDark = theme === 'dark';
  const { activities, users, user, deleteActivity, fetchData } = useAuth();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await fetchData();
    setIsRefreshing(false);
  }, [fetchData]);

  const [selectedInitialIndex, setSelectedInitialIndex] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [showReel, setShowReel] = useState(false);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [infoActivity, setInfoActivity] = useState<Activity | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [showMonthYearModal, setShowMonthYearModal] = useState(false);
  const [isMyKidOnly, setIsMyKidOnly] = useState(false);
  const [activeTab, setActiveTab] = useState<'posts' | 'saved'>('posts');
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [currentParticipants, setCurrentParticipants] = useState<Student[]>([]);
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [activeActivityId, setActiveActivityId] = useState<string | null>(null);
  const { likeActivity } = useAuth();
  const [reelHeight, setReelHeight] = useState(0);

  useEffect(() => {
    const loadSavedData = async () => {
      const saved = await AsyncStorage.getItem('saved_activities');
      const liked = await AsyncStorage.getItem('liked_activities');
      if (saved) setSavedIds(JSON.parse(saved));
      if (liked) setLikedIds(JSON.parse(liked));
    };
    loadSavedData();
  }, []);

  const toggleSave = useCallback(async (id: string) => {
    setSavedIds(prev => {
      const isSaved = prev.includes(id);
      const next = isSaved ? prev.filter(sid => sid !== id) : [...prev, id];
      AsyncStorage.setItem('saved_activities', JSON.stringify(next));
      return next;
    });
  }, []);

  const toggleLike = useCallback(async (id: string) => {
    setLikedIds(prev => {
      const next = prev.includes(id) ? prev.filter(lid => lid !== id) : [...prev, id];
      AsyncStorage.setItem('liked_activities', JSON.stringify(next));
      if (!prev.includes(id)) {
        likeActivity(id);
      }
      return next;
    });
  }, [likeActivity]);

  const [columns, setColumns] = useState<Activity[][]>([[], [], []]);

  const gridActivities: Activity[] = useMemo(() => {
    let filtered = activities;

    if (isMyKidOnly && user && user.role === 'student') {
      const studentIdStr = user.studentId || user.id.toString();
      filtered = activities.filter(act =>
        act.studentIds?.some(id => id.toString() === studentIdStr)
      );
    }

    if (activeTab === 'saved') {
      filtered = filtered.filter(a => savedIds.includes(a.id));
    }

    if (selectedMonth !== null) {
      filtered = filtered.filter(a => {
        if (!a.date) return false;
        const parsed = new Date(a.date);
        if (isNaN(parsed.getTime())) return false;
        return parsed.getMonth() === selectedMonth && parsed.getFullYear() === selectedYear;
      });
    }

    return filtered.map((act, index) => {
      const taggedStudents = users.filter(u => act.studentIds?.includes(u.id));
      const primaryStudent = taggedStudents.length > 0 ? taggedStudents[0] : null;

      return {
        id: act.id,
        type: (act.mediaType === 'video' ? 'video' : 'image') as 'image' | 'video',
        title: act.title,
        description: act.description,
        media: act.mediaUrl,
        thumbnail: act.thumbnailUrl || act.mediaUrl,
        studentName: primaryStudent ? primaryStudent.name : act.author,
        studentId: primaryStudent ? (primaryStudent.studentId || primaryStudent.id) : 'ADMIN',
        studentAvatar: primaryStudent?.avatar || '',
        author: act.author || 'Teacher',
        timestamp: act.date,
        groupParticipants: taggedStudents.map(s => ({
          id: s.id,
          name: s.name,
          avatar: s.avatar || '',
          studentId: s.studentId || s.id,
        })),
        layoutType: index % 3 === 1 ? 'tall' : 'square',
        likesCount: act.likesCount || 0,
        comments: act.comments || [],
      };
    });
  }, [activities, users, isMyKidOnly, user, savedIds, activeTab, selectedMonth, selectedYear]);

  useEffect(() => {
    if (route?.params?.id && gridActivities.length > 0) {
      const targetId = route.params.id.toString();
      const index = gridActivities.findIndex(a => a.id.toString() === targetId);
      if (index !== -1) {
        const timer = setTimeout(() => {
          openReel(index);
        }, 300);
        return () => clearTimeout(timer);
      }
    }
  }, [route?.params?.id, gridActivities.length]);

  useEffect(() => {
    const colHeights = [0, 0, 0];
    const tempCols: Activity[][] = [[], [], []];

    gridActivities.forEach((activity) => {
      const minHeight = Math.min(...colHeights);
      const colIndex = colHeights.indexOf(minHeight);
      tempCols[colIndex].push(activity);
      colHeights[colIndex] += activity.layoutType === 'tall' ? 1.55 : 1;
    });

    setColumns(tempCols);
  }, [gridActivities]);

  const openReel = useCallback((index: number) => {
    setSelectedInitialIndex(index);
    setActiveIndex(index);
    setShowReel(true);
  }, []);

  const closeReel = useCallback(() => {
    setShowReel(false);
  }, []);

  const handleDelete = useCallback((activityId: string) => {
    Alert.alert(
      'Delete Activity',
      'Are you sure you want to delete this activity?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const success = await deleteActivity(activityId);
            if (success) {
              closeReel();
            }
          },
        },
      ]
    );
  }, [deleteActivity, closeReel]);

  const openGroupModal = useCallback((participants: Student[]) => {
    setCurrentParticipants(participants);
    setShowGroupModal(true);
  }, []);

  const openInfoModal = useCallback((activityItem: Activity) => {
    setInfoActivity(activityItem);
    setShowInfoModal(true);
  }, []);

  const renderReelItem = useCallback(({ item, index }: { item: Activity; index: number }) => (
    <ReelItem
      item={item}
      showReel={showReel}
      isActive={activeIndex === index}
      user={user}
      onDelete={handleDelete}
      onClose={closeReel}
      onOpenGroup={openGroupModal}
      onOpenInfo={openInfoModal}
      isLiked={likedIds.includes(item.id)}
      isSaved={savedIds.includes(item.id)}
      onLike={() => toggleLike(item.id)}
      onSave={() => toggleSave(item.id)}
      onComment={(id) => {
        setActiveActivityId(id);
        setShowCommentModal(true);
      }}
      containerHeight={reelHeight}
    />
  ), [showReel, activeIndex, user, handleDelete, closeReel, openGroupModal, openInfoModal, likedIds, savedIds, toggleLike, toggleSave, reelHeight]);

  const insets = useSafeAreaInsets();
  const cardSurface = isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]';

  return (
    <View className="flex-1" style={{ backgroundColor: isDark ? '#1E293B' : '#FAFAF8' }}>
      <AuroraBackground />

      {/* Compact Header */}
      <View style={{ paddingTop: Math.max(insets.top, 16) }} className="px-5 pb-3">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center flex-1 mr-3">
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              activeOpacity={0.8}
              className={`w-10 h-10 rounded-[14px] items-center justify-center border mr-3 ${cardSurface}`}
            >
              <MaterialCommunityIcons name="arrow-left" size={20} color={isDark ? '#FFF' : NAVY} />
            </TouchableOpacity>
            <View className="flex-1">
              <Text className="text-[9px] font-bold uppercase tracking-[1.5px]" style={{ color: '#9CA3AF' }}>
                Highlights
              </Text>
              <Text className="text-[20px] font-black tracking-tight" style={{ color: isDark ? '#FFF' : NAVY }} numberOfLines={1}>
                Kids Activity
              </Text>
            </View>
          </View>

          <View className={`w-11 h-11 rounded-[15px] items-center justify-center border ${cardSurface}`}>
            <Image source={ICONS.family} style={{ width: 24, height: 24 }} resizeMode="contain" />
          </View>
        </View>

        {/* Compact Filter Bar: School Posts | Saved  +  My Kid toggle */}
        <View className="flex-row items-center justify-between mt-3 mb-3">
          <View className={`flex-row p-1 rounded-full border ${cardSurface}`} style={{ elevation: 2 }}>
            {([
              { key: 'posts' as const, label: 'All Posts' },
              { key: 'saved' as const, label: 'Saved' },
            ]).map((t) => {
              const active = activeTab === t.key;
              return (
                <TouchableOpacity
                  key={t.key}
                  onPress={() => setActiveTab(t.key)}
                  activeOpacity={0.85}
                  className="px-3.5 py-1.5 rounded-full"
                  style={active ? { backgroundColor: NAVY } : undefined}
                >
                  <Text
                    className="text-[9px] font-black uppercase tracking-widest"
                    style={{ color: active ? '#FFFFFF' : '#94A3B8' }}
                  >
                    {t.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {user?.role === 'student' ? (
            <TouchableOpacity
              onPress={() => setIsMyKidOnly(!isMyKidOnly)}
              activeOpacity={0.85}
              className={`flex-row items-center px-3 py-1.5 rounded-full border ${
                isMyKidOnly ? 'border-[#1E3A8A]' : cardSurface
              }`}
              style={isMyKidOnly ? { backgroundColor: NAVY } : undefined}
            >
              <Image source={ICONS.student} style={{ width: 13, height: 13 }} resizeMode="contain" />
              <Text
                className="ml-1.5 font-black text-[9px] uppercase tracking-widest"
                style={{ color: isMyKidOnly ? '#FFFFFF' : (isDark ? '#CBD5E1' : NAVY) }}
              >
                My Kid
              </Text>
            </TouchableOpacity>
          ) : (
            <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
              {gridActivities.length} Posts
            </Text>
          )}
        </View>

        {/* Month & Year Picker Bar */}
        <View className="flex-row items-center justify-between mb-1">
          <TouchableOpacity
            onPress={() => setShowMonthYearModal(true)}
            activeOpacity={0.85}
            className={`flex-row items-center px-3 py-1.5 rounded-full border ${cardSurface}`}
          >
            <MaterialCommunityIcons name="calendar-month-outline" size={14} color={isDark ? '#FBBF24' : NAVY} />
            <Text className="ml-1.5 text-[10px] font-black uppercase tracking-wider" style={{ color: isDark ? '#F8FAFC' : NAVY }}>
              {selectedMonth !== null ? `${MONTH_NAMES[selectedMonth]} ${selectedYear}` : `All Months · ${selectedYear}`}
            </Text>
            <MaterialCommunityIcons name="chevron-down" size={14} color="#9CA3AF" style={{ marginLeft: 4 }} />
          </TouchableOpacity>

          {selectedMonth !== null ? (
            <TouchableOpacity
              onPress={() => setSelectedMonth(null)}
              activeOpacity={0.8}
              className="flex-row items-center px-2.5 py-1 rounded-full"
              style={{ backgroundColor: isDark ? 'rgba(251,191,36,0.16)' : '#FEF3C7' }}
            >
              <Text className="text-[9px] font-black uppercase tracking-wider" style={{ color: isDark ? '#FBBF24' : '#B45309' }}>
                Clear Filter
              </Text>
              <MaterialCommunityIcons name="close" size={12} color={isDark ? '#FBBF24' : '#B45309'} style={{ marginLeft: 3 }} />
            </TouchableOpacity>
          ) : (
            <Text className="text-[9px] font-bold uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
              {gridActivities.length} {gridActivities.length === 1 ? 'Item' : 'Items'}
            </Text>
          )}
        </View>
      </View>

      {/* Instagram Reels 3-Column Grid */}
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={[NAVY]}
            tintColor={isDark ? '#FFF' : NAVY}
          />
        }
      >
        <View className="flex-row px-[2px]">
          {columns.map((col, colIdx) => (
            <View key={colIdx} style={{ flex: 1 }}>
              {col.map((activity) => (
                <TouchableOpacity
                  key={activity.id}
                  style={{
                    width: '100%',
                    height: activity.layoutType === 'tall' ? COLUMN_WIDTH * 1.55 : COLUMN_WIDTH,
                    padding: 1,
                  }}
                  activeOpacity={0.9}
                  onPress={() => {
                    const idx = gridActivities.findIndex(a => a.id === activity.id);
                    if (idx !== -1) openReel(idx);
                  }}
                >
                  <View
                    className="w-full h-full overflow-hidden rounded-[8px]"
                    style={{ backgroundColor: isDark ? '#0F172A' : '#E2E8F0' }}
                  >
                    <Image source={{ uri: activity.thumbnail }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                    <LinearGradient
                      colors={['transparent', 'rgba(0,0,0,0.55)']}
                      style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 6, paddingVertical: 5 }}
                    >
                      <Text className="text-white text-[10px] font-black" numberOfLines={1}>
                        {activity.title}
                      </Text>
                    </LinearGradient>

                    <View className="absolute top-1.5 right-1.5 bg-black/50 w-6 h-6 rounded-full items-center justify-center">
                      <Image
                        source={activity.type === 'video' ? ICONS.player : ICONS.painting}
                        style={{ width: 12, height: 12 }}
                        resizeMode="contain"
                      />
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          ))}
        </View>

        {gridActivities.length === 0 && (
          <View className="py-16 items-center">
            <View className="w-14 h-14 rounded-[18px] bg-[#EEF2FF] items-center justify-center mb-3">
              <Image source={ICONS.info} style={{ width: 28, height: 28, opacity: 0.7 }} resizeMode="contain" />
            </View>
            <Text className={`text-[12px] font-bold ${colors.textTertiary}`}>
              {activeTab === 'saved' ? 'No saved highlights yet' : 'No activity moments yet'}
            </Text>
          </View>
        )}
        <View className="h-24" />
      </ScrollView>

      {/* Fullscreen Instagram-Reel Modal */}
      <Modal
        visible={showReel}
        transparent={false}
        animationType="fade"
        onRequestClose={closeReel}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
          <View
            style={{ flex: 1 }}
            onLayout={(e) => {
              const h = e.nativeEvent.layout.height;
              if (h > 0) setReelHeight(h);
            }}
          >
            <StatusBar barStyle="light-content" backgroundColor="#F472B6" translucent={false} />
            {reelHeight > 0 && (
              <FlatList
                data={gridActivities}
                renderItem={renderReelItem}
                keyExtractor={(item) => item.id}
                pagingEnabled
                horizontal={false}
                showsVerticalScrollIndicator={false}
                initialScrollIndex={selectedInitialIndex}
                getItemLayout={(_, index) => ({
                  length: reelHeight,
                  offset: reelHeight * index,
                  index,
                })}
                removeClippedSubviews={false}
                initialNumToRender={4}
                windowSize={5}
                onScrollToIndexFailed={(info) => {
                  console.warn('Scroll failed:', info);
                }}
                onMomentumScrollEnd={(event) => {
                  const index = Math.round(event.nativeEvent.contentOffset.y / reelHeight);
                  setActiveIndex(index);
                }}
              />
            )}
          </View>
        </SafeAreaView>
      </Modal>

      {/* Tagged Students Instagram-Style Bottom Sheet */}
      <Modal
        visible={showGroupModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowGroupModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' }}>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setShowGroupModal(false)}
          />
          <View
            className={`${isDark ? 'bg-[#111827] border-gray-800' : 'bg-white border-gray-100'} rounded-t-[26px] border-t px-5 pt-2.5 pb-7`}
            style={{ maxHeight: '62%' }}
          >
            {/* Drag Handle */}
            <View className="items-center mb-3">
              <View className={`w-9 h-1 rounded-full ${isDark ? 'bg-gray-700' : 'bg-gray-300'}`} />
            </View>

            {/* Compact Header */}
            <View className={`flex-row items-center justify-between pb-3 mb-3 border-b ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
              <View className="flex-row items-center">
                <View className="w-8 h-8 rounded-full items-center justify-center mr-2.5" style={{ backgroundColor: '#EEF2FF' }}>
                  <Image source={ICONS.student} style={{ width: 18, height: 18 }} resizeMode="contain" />
                </View>
                <View>
                  <Text className={`text-[15px] font-black tracking-tight ${isDark ? 'text-white' : 'text-[#1E3A8A]'}`}>
                    Tagged Students
                  </Text>
                  <Text className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#9CA3AF' }}>
                    {currentParticipants.length} {currentParticipants.length === 1 ? 'Child' : 'Children'} in this reel
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={() => setShowGroupModal(false)}
                activeOpacity={0.75}
                className={`w-8 h-8 rounded-full items-center justify-center ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}
              >
                <MaterialCommunityIcons name="close" size={16} color={isDark ? '#E5E7EB' : '#4B5563'} />
              </TouchableOpacity>
            </View>

            {/* Student List */}
            {currentParticipants.length > 0 ? (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>
                {currentParticipants.map((p) => (
                  <View
                    key={p.id}
                    className={`flex-row items-center py-2.5 px-3 mb-2 rounded-[14px] border ${
                      isDark ? 'bg-[#1F2937] border-gray-800' : 'bg-[#F8FAFC] border-gray-100'
                    }`}
                  >
                    <View
                      className="w-10 h-10 rounded-full overflow-hidden items-center justify-center border"
                      style={{ backgroundColor: '#EEF2FF', borderColor: '#C7D2FE' }}
                    >
                      {p.avatar ? (
                        <Image source={{ uri: p.avatar }} style={{ width: 40, height: 40 }} resizeMode="cover" />
                      ) : (
                        <Image source={ICONS.student} style={{ width: 22, height: 22 }} resizeMode="contain" />
                      )}
                    </View>

                    <View className="ml-3 flex-1">
                      <Text className={`font-black text-[13px] tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`} numberOfLines={1}>
                        {p.name}
                      </Text>
                      <Text className="font-bold text-[10px] uppercase tracking-wider mt-0.5" style={{ color: '#9CA3AF' }}>
                        ID: {p.studentId || 'N/A'}
                      </Text>
                    </View>

                    <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: isDark ? 'rgba(99,102,241,0.18)' : '#EEF2FF' }}>
                      <Text className="text-[9px] font-black uppercase tracking-wider" style={{ color: '#4F46E5' }}>
                        Tagged
                      </Text>
                    </View>
                  </View>
                ))}
              </ScrollView>
            ) : (
              <View className="py-8 items-center">
                <View className="w-12 h-12 rounded-full items-center justify-center mb-2.5" style={{ backgroundColor: isDark ? '#1F2937' : '#F3F4F6' }}>
                  <Image source={ICONS.info} style={{ width: 24, height: 24, opacity: 0.7 }} resizeMode="contain" />
                </View>
                <Text className={`text-[13px] font-bold ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                  No specific students tagged
                </Text>
                <Text className="text-[11px] font-medium mt-0.5" style={{ color: '#9CA3AF' }}>
                  Shared with the whole school community
                </Text>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Post Info Bottom Sheet (Who posted & When) */}
      <Modal
        visible={showInfoModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowInfoModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' }}>
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={() => setShowInfoModal(false)} />
          <View
            className={`${isDark ? 'bg-[#111827] border-gray-800' : 'bg-white border-gray-100'} rounded-t-[26px] border-t px-5 pt-2.5 pb-7`}
          >
            <View className="items-center mb-3">
              <View className={`w-9 h-1 rounded-full ${isDark ? 'bg-gray-700' : 'bg-gray-300'}`} />
            </View>

            <View className={`flex-row items-center justify-between pb-3 mb-3 border-b ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
              <View className="flex-row items-center">
                <View className="w-8 h-8 rounded-full items-center justify-center mr-2.5" style={{ backgroundColor: '#EEF2FF' }}>
                  <Image source={ICONS.info} style={{ width: 18, height: 18 }} resizeMode="contain" />
                </View>
                <View>
                  <Text className={`text-[15px] font-black tracking-tight ${isDark ? 'text-white' : 'text-[#1E3A8A]'}`}>
                    Post Info
                  </Text>
                  <Text className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#9CA3AF' }}>
                    Activity details & author
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={() => setShowInfoModal(false)}
                activeOpacity={0.75}
                className={`w-8 h-8 rounded-full items-center justify-center ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}
              >
                <MaterialCommunityIcons name="close" size={16} color={isDark ? '#E5E7EB' : '#4B5563'} />
              </TouchableOpacity>
            </View>

            {infoActivity && (
              <View className="gap-2.5">
                <View className={`flex-row items-center p-3 rounded-[14px] border ${isDark ? 'bg-[#1F2937] border-gray-800' : 'bg-[#F8FAFC] border-gray-100'}`}>
                  <View className="w-10 h-10 rounded-full items-center justify-center" style={{ backgroundColor: '#EEF2FF' }}>
                    <MaterialCommunityIcons name="account-tie" size={20} color={NAVY} />
                  </View>
                  <View className="ml-3 flex-1">
                    <Text className="text-[9px] font-black uppercase tracking-wider" style={{ color: '#9CA3AF' }}>
                      Posted By
                    </Text>
                    <Text className={`text-[13px] font-black mt-0.5 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {infoActivity.author || 'Teacher'}
                    </Text>
                  </View>
                </View>

                <View className={`flex-row items-center p-3 rounded-[14px] border ${isDark ? 'bg-[#1F2937] border-gray-800' : 'bg-[#F8FAFC] border-gray-100'}`}>
                  <View className="w-10 h-10 rounded-full items-center justify-center" style={{ backgroundColor: '#FEF3C7' }}>
                    <MaterialCommunityIcons name="clock-outline" size={20} color="#D97706" />
                  </View>
                  <View className="ml-3 flex-1">
                    <Text className="text-[9px] font-black uppercase tracking-wider" style={{ color: '#9CA3AF' }}>
                      Posted On
                    </Text>
                    <Text className={`text-[13px] font-black mt-0.5 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {(() => {
                        const d = new Date(infoActivity.timestamp);
                        if (isNaN(d.getTime())) return infoActivity.timestamp || 'N/A';
                        return d.toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        });
                      })()}
                    </Text>
                  </View>
                </View>

                <View className={`flex-row items-center p-3 rounded-[14px] border ${isDark ? 'bg-[#1F2937] border-gray-800' : 'bg-[#F8FAFC] border-gray-100'}`}>
                  <View className="w-10 h-10 rounded-full items-center justify-center" style={{ backgroundColor: '#ECFDF5' }}>
                    <MaterialCommunityIcons name={infoActivity.type === 'video' ? 'video-outline' : 'image-outline'} size={20} color="#059669" />
                  </View>
                  <View className="ml-3 flex-1">
                    <Text className="text-[9px] font-black uppercase tracking-wider" style={{ color: '#9CA3AF' }}>
                      Activity Title
                    </Text>
                    <Text className={`text-[13px] font-black mt-0.5 ${isDark ? 'text-white' : 'text-gray-900'}`} numberOfLines={2}>
                      {infoActivity.title}
                    </Text>
                  </View>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Month & Year Picker Bottom Sheet */}
      <Modal
        visible={showMonthYearModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowMonthYearModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' }}>
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={() => setShowMonthYearModal(false)} />
          <View
            className={`${isDark ? 'bg-[#111827] border-gray-800' : 'bg-white border-gray-100'} rounded-t-[26px] border-t px-5 pt-2.5 pb-7`}
          >
            <View className="items-center mb-3">
              <View className={`w-9 h-1 rounded-full ${isDark ? 'bg-gray-700' : 'bg-gray-300'}`} />
            </View>

            <View className={`flex-row items-center justify-between pb-3 mb-3 border-b ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
              <Text className={`text-[15px] font-black ${isDark ? 'text-white' : 'text-[#1E3A8A]'}`}>
                Filter by Month & Year
              </Text>
              <TouchableOpacity
                onPress={() => setShowMonthYearModal(false)}
                className={`w-8 h-8 rounded-full items-center justify-center ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}
              >
                <MaterialCommunityIcons name="close" size={16} color={isDark ? '#E5E7EB' : '#4B5563'} />
              </TouchableOpacity>
            </View>

            {/* Year Selector */}
            <View className="flex-row items-center justify-between mb-4 px-2">
              <TouchableOpacity
                onPress={() => setSelectedYear(y => y - 1)}
                className={`w-9 h-9 rounded-full items-center justify-center ${isDark ? 'bg-gray-800' : 'bg-[#EEF2FF]'}`}
              >
                <MaterialCommunityIcons name="chevron-left" size={20} color={isDark ? '#FFF' : NAVY} />
              </TouchableOpacity>
              <Text className={`text-[16px] font-black ${isDark ? 'text-white' : 'text-[#1E3A8A]'}`}>
                {selectedYear}
              </Text>
              <TouchableOpacity
                onPress={() => setSelectedYear(y => y + 1)}
                className={`w-9 h-9 rounded-full items-center justify-center ${isDark ? 'bg-gray-800' : 'bg-[#EEF2FF]'}`}
              >
                <MaterialCommunityIcons name="chevron-right" size={20} color={isDark ? '#FFF' : NAVY} />
              </TouchableOpacity>
            </View>

            {/* Month Grid */}
            <View className="flex-row flex-wrap justify-between">
              {MONTH_NAMES.map((m, idx) => {
                const isSelected = selectedMonth === idx;
                return (
                  <TouchableOpacity
                    key={m}
                    onPress={() => {
                      setSelectedMonth(idx);
                      setShowMonthYearModal(false);
                    }}
                    className="w-[23%] py-2.5 rounded-[12px] items-center mb-2.5 border"
                    style={{
                      backgroundColor: isSelected ? NAVY : isDark ? '#1F2937' : '#F8FAFC',
                      borderColor: isSelected ? NAVY : isDark ? '#374151' : '#E5E7EB',
                    }}
                  >
                    <Text className="text-[12px] font-black" style={{ color: isSelected ? '#FFF' : isDark ? '#E5E7EB' : '#374151' }}>
                      {m}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              onPress={() => {
                setSelectedMonth(null);
                setShowMonthYearModal(false);
              }}
              className="mt-2 py-3 rounded-[14px] items-center"
              style={{ backgroundColor: isDark ? '#1F2937' : '#EEF2FF' }}
            >
              <Text className="text-[12px] font-black uppercase tracking-wider" style={{ color: isDark ? '#FBBF24' : NAVY }}>
                Show All Months
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <CommentModal
        visible={showCommentModal}
        onClose={() => setShowCommentModal(false)}
        activityId={activeActivityId}
        comments={gridActivities.find(a => a.id === activeActivityId)?.comments || []}
        colors={colors}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  topOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingBottom: 16,
    zIndex: 10,
  },
  bottomOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 32,
    paddingBottom: 24,
    zIndex: 10,
  },
  rightBar: {
    position: 'absolute',
    right: 12,
    bottom: 24,
    zIndex: 20,
    alignItems: 'center',
  },
  iconShadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.75,
    shadowRadius: 3,
  },
  textShadow: {
    textShadowColor: 'rgba(0,0,0,0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
});

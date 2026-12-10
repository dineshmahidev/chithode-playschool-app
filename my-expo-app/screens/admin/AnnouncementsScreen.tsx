import React, { useState, memo, useCallback, useMemo } from 'react';
import { View, ScrollView, TouchableOpacity, Alert, Image, Modal, ActivityIndicator, KeyboardAvoidingView, Platform, StatusBar } from 'react-native';
import { Text, TextInput } from '../../components/ui/AppText';
import PremiumPopup from '../../components/PremiumPopup';
import AppStatusBar from '../../components/ui/AppStatusBar';
import AuroraBackground from '../../components/ui/AuroraBackground';
import DateTimePicker from '@react-native-community/datetimepicker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAuth, Announcement } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

interface NavigationProps {
  navigate: (screen: string) => void;
  goBack: () => void;
}

const NAVY = '#1E3A8A';
interface AnnouncementsScreenProps {
  navigation: NavigationProps;
}

// Calendar helpers for the event date ─────────────────────────────────────────
const toYmd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const safeParseDate = (value: string) => {
  const parsed = new Date(value);
  return isNaN(parsed.getTime()) ? new Date() : parsed;
};

// ─── Isolated form — state lives here, never in parent ───────────────────────
const AddAnnouncementForm = memo(({
  theme, colors, userName, onClose, onSubmit, isSubmitting,
}: {
  theme: string; colors: any; userName: string;
  onClose: () => void; onSubmit: (a: Announcement) => void; isSubmitting: boolean;
}) => {
  const [title,   setTitle]   = useState('');
  const [content, setContent] = useState('');
  const [image,   setImage]   = useState('');
  const [date,    setDate]    = useState(new Date().toISOString().split('T')[0]);
  const [target,  setTarget]  = useState<'all' | 'student' | 'teacher'>('all');
  const [showDatePicker, setShowDatePicker] = useState(false);

  const pickImage = useCallback(async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission Required', 'Please allow access to your photo library');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.5,
        base64: true,
      });
      if (!result.canceled && result.assets[0]) {
        // Prefer base64 if available, fallback to uri
        setImage(result.assets[0].base64 ? `data:image/jpeg;base64,${result.assets[0].base64}` : result.assets[0].uri);
      }
    } catch {
      Alert.alert('Error', 'Failed to pick image');
    }
  }, []);

  const handlePost = useCallback(() => {
    if (!title.trim())   { Alert.alert('Missing Title', 'Please enter a title'); return; }
    if (!content.trim()) { Alert.alert('Missing Content', 'Please enter a message'); return; }
    if (!date.trim())    { Alert.alert('Missing Date', 'Please enter a date'); return; }
    onSubmit({
      id:      `ann_${Date.now()}`,
      title:   title.trim(),
      content: content.trim(),
      image:   image || undefined,
      date:    date.trim(),
      target,
      author:  userName,
    });
  }, [title, content, image, date, target, userName, onSubmit]);

  const chipStyle = useCallback((active: boolean) => ({
    flex: 1, paddingVertical: 10, borderRadius: 14, alignItems: 'center' as const,
    backgroundColor: active ? NAVY : (theme === 'dark' ? '#2a2a28' : '#F3F4F6'),
  }), [theme]);

  const inputStyle = {
    borderWidth: 1.5, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 13, fontWeight: '700' as const,
    color: theme === 'dark' ? '#fff' : '#111',
    backgroundColor: theme === 'dark' ? '#1E293B' : '#F9FAFB',
    borderColor: theme === 'dark' ? '#475569' : '#E5E7EB',
  };

  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <View style={{ flex: 1, backgroundColor: theme === 'dark' ? '#111' : '#F9FAFB' }}>

        {/* Header */}
        <View style={{
          flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
          paddingHorizontal: 24, paddingBottom: 16, paddingTop: Math.max(insets.top, 20),
          borderBottomWidth: 1, borderBottomColor: theme === 'dark' ? '#2a2a28' : '#F3F4F6',
        }}>
          <TouchableOpacity onPress={onClose} style={{
            width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center',
            backgroundColor: theme === 'dark' ? '#1E293B' : '#fff',
            borderWidth: 1.5, borderColor: theme === 'dark' ? '#475569' : '#E5E7EB',
          }}>
            <MaterialCommunityIcons name="close" size={20} color={theme === 'dark' ? 'white' : NAVY} />
          </TouchableOpacity>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ fontSize: 16, fontWeight: '900', color: theme === 'dark' ? '#fff' : '#111' }}>
              Broadcast Message
            </Text>
            <Text style={{ color: NAVY, fontWeight: '700', fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', marginTop: 2 }}>New Announcement</Text>
          </View>
        </View>

        <ScrollView
          style={{ flex: 1, paddingHorizontal: 24 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingTop: 20, paddingBottom: 40 }}
        >
          {/* ── Audience Target ── */}
          <Text style={{
            fontSize: 10, fontWeight: '900', letterSpacing: 2, textTransform: 'uppercase',
            color: '#9CA3AF', marginBottom: 10,
          }}>
            Audience Target
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 22 }}>
            {(['all', 'student', 'teacher'] as const).map(t => (
              <TouchableOpacity
                key={t}
                activeOpacity={0.7}
                style={chipStyle(target === t)}
                onPress={() => setTarget(t)}
              >
              <Text style={{ fontSize: 10, fontWeight: '900', textTransform: 'capitalize',
                  color: target === t ? 'white' : (theme === 'dark' ? '#9CA3AF' : '#6B7280') }}>
                  {t}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* ── Event Date ── */}
          <Text style={{
            fontSize: 10, fontWeight: '900', letterSpacing: 2, textTransform: 'uppercase',
            color: '#9CA3AF', marginBottom: 8,
          }}>
            Event Date *
          </Text>
          <View style={{ ...inputStyle, marginBottom: showDatePicker ? 10 : 18, flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14, backgroundColor: theme === 'dark' ? '#1E293B' : '#F9FAFB', borderColor: theme === 'dark' ? '#475569' : '#E5E7EB' }}>
            <MaterialCommunityIcons name="calendar-clock" size={20} color="#1E3A8A" style={{ marginRight: 10 }} />
            <TextInput
              style={{ flex: 1, color: theme === 'dark' ? '#fff' : '#111', fontWeight: '700', fontSize: 15 }}
              placeholder="e.g. 2026-03-15"
              placeholderTextColor="#9CA3AF"
              value={date}
              onChangeText={setDate}
            />
            <TouchableOpacity onPress={() => setShowDatePicker(true)} style={{ padding: 4 }}>
              <MaterialCommunityIcons name="calendar-month-outline" size={20} color="#1E3A8A" />
            </TouchableOpacity>
          </View>
          {showDatePicker && (
            <View style={{ marginBottom: 18 }}>
              <DateTimePicker
                value={safeParseDate(date)}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={(event, selected) => {
                  if (Platform.OS !== 'ios') setShowDatePicker(false);
                  if (event.type === 'dismissed') return;
                  if (selected) setDate(toYmd(selected));
                }}
              />
            </View>
          )}

          {/* ── Headline ── */}
          <Text style={{
            fontSize: 10, fontWeight: '900', letterSpacing: 2, textTransform: 'uppercase',
            color: '#9CA3AF', marginBottom: 8,
          }}>
            Headline *
          </Text>
          <TextInput
            style={{ ...inputStyle, marginBottom: 18 }}
            placeholder="e.g. School Reopening Update"
            placeholderTextColor="#9CA3AF"
            value={title}
            onChangeText={setTitle}
          />

          {/* ── Message ── */}
          <Text style={{
            fontSize: 10, fontWeight: '900', letterSpacing: 2, textTransform: 'uppercase',
            color: '#9CA3AF', marginBottom: 8,
          }}>
            Detailed Message *
          </Text>
          <TextInput
            style={{ ...inputStyle, minHeight: 110, textAlignVertical: 'top', marginBottom: 18 }}
            placeholder="Write your announcement here..."
            placeholderTextColor="#9CA3AF"
            multiline
            value={content}
            onChangeText={setContent}
          />

          {/* ── Banner Image ── */}
          <Text style={{
            fontSize: 10, fontWeight: '900', letterSpacing: 2, textTransform: 'uppercase',
            color: '#9CA3AF', marginBottom: 8,
          }}>
            Banner Image (optional)
          </Text>
          <TouchableOpacity
            onPress={pickImage}
            activeOpacity={0.7}
            style={{
              borderWidth: 1.5, borderRadius: 16, paddingVertical: 16,
              borderColor: image ? '#1E3A8A' : (theme === 'dark' ? '#475569' : '#E5E7EB'),
              backgroundColor: image ? '#FAFAF8' : (theme === 'dark' ? '#1E293B' : '#F9FAFB'),
              flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
              marginBottom: 12,
            }}
          >
            <MaterialCommunityIcons
              name={image ? 'image-check' : 'image-plus'} size={22}
              color={image ? '#1E3A8A' : '#9CA3AF'}
            />
            <Text style={{ fontWeight: '700', marginLeft: 10,
              color: image ? '#1E3A8A' : '#9CA3AF' }}>
              {image ? 'Change Image' : 'Select Image'}
            </Text>
          </TouchableOpacity>

          {image ? (
            <View style={{ borderRadius: 18, overflow: 'hidden', height: 180, marginBottom: 22 }}>
              <Image source={{ uri: image }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
              <TouchableOpacity
                onPress={() => setImage('')}
                style={{
                  position: 'absolute', top: 10, right: 10,
                  backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 10, padding: 6,
                }}
              >
                <MaterialCommunityIcons name="close" size={16} color="white" />
              </TouchableOpacity>
            </View>
          ) : null}

          {/* ── Post button ── */}
          <TouchableOpacity
            onPress={handlePost}
            disabled={isSubmitting}
            activeOpacity={0.85}
              style={{
              backgroundColor: isSubmitting ? '#D1D5DB' : NAVY,
              paddingVertical: 16, borderRadius: 18, alignItems: 'center',
              flexDirection: 'row', justifyContent: 'center',
              shadowColor: NAVY, shadowOpacity: 0.4,
              shadowOffset: { width: 0, height: 6 }, shadowRadius: 12, elevation: 8,
              marginTop: 4,
            }}
          >
            {isSubmitting ? (
              <ActivityIndicator color="white" />
            ) : (
              <>
                <MaterialCommunityIcons name="send" size={18} color="white" />
                <Text style={{ color: 'white', fontWeight: '900', fontSize: 13, marginLeft: 8, textTransform: 'uppercase', letterSpacing: 1 }}>
                  Post to Feed
                </Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
});

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function AnnouncementsScreen({ navigation }: AnnouncementsScreenProps) {
  const { announcements, addAnnouncement, deleteAnnouncement, user } = useAuth();
  const { colors, theme } = useTheme();
  const insets = useSafeAreaInsets();

  const [showForm, setShowForm]         = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedNotice, setSelectedNotice] = useState<any>(null);

  const openForm  = useCallback(() => setShowForm(true),  []);
  const closeForm = useCallback(() => setShowForm(false), []);

  const handleSubmit = useCallback(async (a: Announcement) => {
    setIsSubmitting(true);
    try {
      await addAnnouncement(a);
      setShowForm(false);
      Alert.alert('Posted!', 'Announcement is now live.');
    } catch {
      Alert.alert('Error', 'Failed to post announcement.');
    } finally {
      setIsSubmitting(false);
    }
  }, [addAnnouncement]);

  const handleDelete = useCallback((id: string, title: string) => {
    Alert.alert('Delete', `Remove "${title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteAnnouncement(id) },
    ]);
  }, [deleteAnnouncement]);

  return (
    <View className={`flex-1 ${colors.background}`}>
      <AuroraBackground />
        {/* ── Header ── */}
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
            <Text className="text-[10px] font-bold uppercase tracking-[2px]" style={{ color: '#9CA3AF' }}>Board</Text>
            <Text className={`text-[26px] font-black ${colors.text} tracking-tight mt-1`} numberOfLines={1}>Announcements</Text>
          </View>
          <View className="flex-row items-center">
            <TouchableOpacity
              onPress={openForm}
              activeOpacity={0.85}
              className="w-11 h-11 rounded-[15px] items-center justify-center mr-2"
              style={{ backgroundColor: NAVY }}
            >
              <MaterialCommunityIcons name="plus" size={22} color="white" />
            </TouchableOpacity>
            <View className={`w-16 h-16 rounded-[22px] items-center justify-center border ${colors.border}`} style={{ backgroundColor: theme === 'dark' ? colors.surface : '#FFFFFF' }}>
              <Image source={require('../../assets/icons/megaphone.webp')} style={{ width: 34, height: 34 }} resizeMode="contain" />
            </View>
          </View>
        </View>
      </View>

        {/* ── Feed list ── */}
      <ScrollView className="flex-1 px-6 pb-10" showsVerticalScrollIndicator={false}>
        <Text className={`text-[16px] font-black ${colors.text} mb-3 ml-1 tracking-tight`}>
          Recent Posts
        </Text>

        {announcements.length > 0 ? announcements.map((item) => (
          <TouchableOpacity
            key={item.id}
            activeOpacity={0.9}
            style={{ width: '100%', aspectRatio: 16 / 9 }}
            className="mb-4 relative overflow-hidden rounded-[20px] border border-[#E5E7EB]"
            onPress={() => setSelectedNotice(item)}
          >
            {item.image ? (
              <Image
                source={{ uri: item.image }}
                style={{ width: '100%', height: '100%' }}
                resizeMode="cover"
              />
            ) : (
              <View className="flex-1 items-center justify-center" style={{ backgroundColor: '#FEF3C7' }}>
                <Image source={require('../../assets/icons/megaphone.webp')} style={{ width: 40, height: 40 }} resizeMode="contain" />
              </View>
            )}

            {/* Overlay with shadow for text readability */}
            <View className="absolute inset-0 bg-black/40 justify-end p-4">
              <View className="flex-row items-center justify-between mb-1.5">
                <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: '#FEF3C7' }}>
                  <Text className="text-[9px] font-black text-[#92400E] uppercase tracking-widest">
                    {item.target}
                  </Text>
                </View>
                <View className="px-2.5 py-1 rounded-full flex-row items-center bg-white/20">
                  <MaterialCommunityIcons name="calendar-edit" size={11} color="white" style={{ marginRight: 4 }} />
                  <Text className="text-white text-[9px] font-black uppercase tracking-widest">{item.date}</Text>
                </View>
              </View>

              <Text className="text-white text-[16px] font-black tracking-tight mb-1" numberOfLines={2}>
                {item.title}
              </Text>

              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center">
                  <MaterialCommunityIcons name="account-circle-outline" size={13} color="white" />
                  <Text className="text-white/80 text-[10px] font-bold ml-1">{item.author || 'Admin'}</Text>
                </View>
                <Text className="text-white/60 text-[9px] font-bold">Tap to read more</Text>
              </View>
            </View>

            {/* Floating Delete Button */}
            <TouchableOpacity
              onPress={() => handleDelete(item.id, item.title)}
              className="absolute top-3 right-3 w-11 h-11 rounded-[15px] items-center justify-center border border-white/30"
              style={{ backgroundColor: 'rgba(239,68,68,0.85)' }}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="trash-can-outline" size={18} color="white" />
            </TouchableOpacity>
          </TouchableOpacity>
        )        ) : (
          <View className="items-center py-16">
            <View className="w-16 h-16 rounded-[22px] items-center justify-center mb-3" style={{ backgroundColor: '#EEF2FF' }}>
              <Image source={require('../../assets/icons/megaphone.webp')} style={{ width: 34, height: 34 }} resizeMode="contain" />
            </View>
            <Text className={`font-black text-[13px] uppercase tracking-widest ${colors.textSecondary}`}>
              No announcements yet
            </Text>
          </View>
        )}
        <View className="h-32" />
      </ScrollView>

      {/* ── Add form in Modal (fully isolated) ── */}
      <Modal visible={showForm} animationType="slide" transparent={false} onRequestClose={closeForm} statusBarTranslucent>
        <AppStatusBar />
        <AddAnnouncementForm
          theme={theme}
          colors={colors}
          userName={user?.name || 'Admin'}
          onClose={closeForm}
          onSubmit={handleSubmit}
          isSubmitting={isSubmitting}
        />
      </Modal>

      <PremiumPopup
        visible={!!selectedNotice}
        onClose={() => setSelectedNotice(null)}
        title={selectedNotice?.title || ''}
        message={selectedNotice?.content}
        type="info"
        icon="bullhorn"
      >
        {selectedNotice?.date && (
            <View className="px-3 py-1.5 rounded-full self-center mb-4 flex-row items-center" style={{ backgroundColor: '#FEF3C7', borderWidth: 1, borderColor: '#FDE68A' }}>
              <MaterialCommunityIcons name="calendar-clock" size={12} color={NAVY} />
              <Text className="text-[10px] font-black uppercase tracking-widest ml-2" style={{ color: '#92400E' }}>{selectedNotice.date}</Text>
            </View>
        )}
        {selectedNotice?.image && (
          <Image 
            source={{ uri: selectedNotice.image }} 
            style={{ width: '100%', height: 200, borderRadius: 24, marginBottom: 16 }}
            resizeMode="cover"
          />
        )}
      </PremiumPopup>
    </View>
  );
}


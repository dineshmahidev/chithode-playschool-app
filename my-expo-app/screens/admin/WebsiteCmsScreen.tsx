import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { Text, TextInput } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '../../contexts/ThemeContext';
import AuroraBackground from '../../components/ui/AuroraBackground';
import api from '../../services/api';

const NAVY = '#1E3A8A';

interface NavigationProps {
  navigate: (screen: string) => void;
  goBack: () => void;
}

type CmsTab = 'general' | 'hero' | 'gallery' | 'programs';

export default function WebsiteCmsScreen({ navigation }: { navigation: NavigationProps }) {
  const { colors, theme } = useTheme();
  const isDark = theme === 'dark';
  const insets = useSafeAreaInsets();

  const [activeTab, setActiveTab] = useState<CmsTab>('general');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [siteData, setSiteData] = useState<Record<string, any>>({});

  // General & Contact fields
  const [siteName, setSiteName] = useState('Chithode Happykids');
  const [phone, setPhone] = useState('+91 97877 51430');
  const [email, setEmail] = useState('chithodehappykids@gmail.com');
  const [address, setAddress] = useState('37/2 No 1 Vinayaga Residency, Kumilamparappu Pirivu, Chithode, Erode');
  const [hours, setHours] = useState('Mon–Sat: 8 AM – 5 PM');
  const [logoUrl, setLogoUrl] = useState('');

  // Hero & About fields
  const [heroTitle, setHeroTitle] = useState('LET THE LEARNING BEGIN');
  const [heroSubtitle, setHeroSubtitle] = useState('');
  const [aboutTitle, setAboutTitle] = useState('Creating Happy Memories Since 2012');
  const [aboutDesc, setAboutDesc] = useState('');

  // Gallery items
  const [galleryItems, setGalleryItems] = useState<Array<{ label: string; img: string; span?: string }>>([]);
  const [newGalleryLabel, setNewGalleryLabel] = useState('');

  // Programs
  const [programs, setPrograms] = useState<Array<{ title: string; age?: string; desc?: string }>>([]);

  const hydrateFromContent = (data: Record<string, any>) => {
    setSiteData(data || {});

    const settings = data?.settings || {};
    const contact = data?.contact_info || {};
    setSiteName(settings.siteName || contact.siteName || 'Chithode Happykids');
    setPhone(contact.phone || settings.phone || '+91 97877 51430');
    setEmail(contact.email || settings.email || 'chithodehappykids@gmail.com');
    setAddress(contact.address || settings.address || '');
    setHours(contact.hours || 'Mon–Sat: 8 AM – 5 PM');
    setLogoUrl(settings.logo || contact.logo || '');

    const hero = data?.hero || {};
    const about = data?.about || {};
    setHeroTitle(hero.title || hero.headline || 'LET THE LEARNING BEGIN');
    setHeroSubtitle(hero.subtitle || hero.description || '');
    setAboutTitle(about.title || 'Creating Happy Memories Since 2012');
    setAboutDesc(about.description || about.desc || '');

    const gal = Array.isArray(data?.gallery?.items) ? data.gallery.items : [];
    setGalleryItems(gal);

    const progs = Array.isArray(data?.programs?.items) ? data.programs.items : [];
    setPrograms(progs);
  };

  const fetchSiteContent = useCallback(async () => {
    try {
      const response = await api.get('/web/site-content');
      hydrateFromContent(response.data || {});
    } catch (error) {
      console.error('Failed to fetch website CMS:', error);
      Alert.alert('Sync Error', 'Could not load website CMS content.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchSiteContent();
  }, [fetchSiteContent]);

  const pickAndUploadImage = async (): Promise<string | null> => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Needed', 'Please allow photo library access to upload website images.');
        return null;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.75,
        base64: true,
      });

      if (result.canceled || !result.assets?.[0]?.base64) {
        return null;
      }

      setUploadingImage(true);
      const mime = result.assets[0].mimeType || 'image/jpeg';
      const dataUri = `data:${mime};base64,${result.assets[0].base64}`;
      const res = await api.post('/web/upload-image', { image: dataUri });
      return res.data?.url || null;
    } catch (error) {
      console.error('CMS image upload error:', error);
      Alert.alert('Upload Failed', 'Could not upload image to website server.');
      return null;
    } finally {
      setUploadingImage(false);
    }
  };

  const handleUploadLogo = async () => {
    const url = await pickAndUploadImage();
    if (url) {
      setLogoUrl(url);
      Alert.alert('Uploaded', 'Logo uploaded! Tap Save Changes to publish.');
    }
  };

  const handleAddGalleryPhoto = async () => {
    const url = await pickAndUploadImage();
    if (!url) return;
    const label = newGalleryLabel.trim() || `Campus Moment ${galleryItems.length + 1}`;
    const updated = [{ label, img: url, span: '' }, ...galleryItems];
    setGalleryItems(updated);
    setNewGalleryLabel('');

    try {
      setSaving(true);
      await api.post('/web/site-content', {
        gallery: {
          ...(siteData.gallery || {}),
          items: updated,
        },
      });
      Alert.alert('Published', 'Photo added to website gallery!');
    } catch {
      Alert.alert('Save Failed', 'Photo uploaded, but saving gallery failed. Tap Save Changes to retry.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveGalleryItem = (idx: number) => {
    Alert.alert('Remove Photo?', 'Remove this photo from the website gallery?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => setGalleryItems(prev => prev.filter((_, i) => i !== idx)),
      },
    ]);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload: Record<string, any> = {
        settings: {
          ...(siteData.settings || {}),
          siteName: siteName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          address: address.trim(),
          ...(logoUrl ? { logo: logoUrl } : {}),
        },
        contact_info: {
          ...(siteData.contact_info || {}),
          phone: phone.trim(),
          email: email.trim(),
          address: address.trim(),
          hours: hours.trim(),
          ...(logoUrl ? { logo: logoUrl } : {}),
        },
        hero: {
          ...(siteData.hero || {}),
          title: heroTitle.trim(),
          headline: heroTitle.trim(),
          subtitle: heroSubtitle.trim(),
          description: heroSubtitle.trim(),
        },
        about: {
          ...(siteData.about || {}),
          title: aboutTitle.trim(),
          description: aboutDesc.trim(),
          desc: aboutDesc.trim(),
        },
        gallery: {
          ...(siteData.gallery || {}),
          items: galleryItems,
        },
        programs: {
          ...(siteData.programs || {}),
          items: programs,
        },
      };

      await api.post('/web/site-content', payload);
      setSiteData(prev => ({ ...prev, ...payload }));
      Alert.alert('Published', 'Website CMS updated! Changes are now live on the website.');
    } catch (error) {
      console.error('CMS save error:', error);
      Alert.alert('Save Failed', 'Could not update website CMS. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const cardSurface = isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]';
  const inputBg = isDark ? 'bg-white/5 border-gray-700' : 'bg-[#F8FAFC] border-[#E5E7EB]';

  return (
    <View className="flex-1" style={{ backgroundColor: isDark ? '#1E293B' : '#FAFAF8' }}>
      <AuroraBackground />

      <View className="flex-1">
        {/* Header */}
        <View style={{ paddingTop: Math.max(insets.top, 20) }} className="px-6 pb-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-1 mr-4">
              <TouchableOpacity
                onPress={() => navigation.goBack()}
                activeOpacity={0.8}
                className={`w-12 h-12 rounded-[16px] items-center justify-center border mb-3 ${
                  isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'
                }`}
              >
                <MaterialCommunityIcons name="arrow-left" size={22} color={isDark ? '#FFF' : NAVY} />
              </TouchableOpacity>
              <Text className="text-[10px] font-bold uppercase tracking-[2px]" style={{ color: '#9CA3AF' }}>
                Website Control
              </Text>
              <Text className="text-[24px] font-black tracking-tight mt-0.5" style={{ color: isDark ? '#FFF' : NAVY }} numberOfLines={1}>
                Website CMS
              </Text>
              <View className="self-start flex-row items-center px-2.5 py-1 rounded-full mt-2" style={{ backgroundColor: '#EEF2FF' }}>
                <Image source={require('../../assets/icons/education.png')} style={{ width: 11, height: 11 }} resizeMode="contain" />
                <Text className="text-[9px] font-bold uppercase tracking-widest ml-1.5" style={{ color: NAVY }}>
                  Live Sync
                </Text>
              </View>
            </View>

            <View className={`w-14 h-14 rounded-[20px] items-center justify-center border ${cardSurface}`}>
              <Image source={require('../../assets/icons/painting.png')} style={{ width: 30, height: 30 }} resizeMode="contain" />
            </View>
          </View>

          {/* Tabs */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-4">
            <View className="flex-row gap-2">
              {([
                { key: 'general' as const, label: 'Contact & Logo' },
                { key: 'hero' as const, label: 'Hero & About' },
                { key: 'gallery' as const, label: 'Gallery' },
                { key: 'programs' as const, label: 'Programs' },
              ]).map((t) => {
                const active = activeTab === t.key;
                return (
                  <TouchableOpacity
                    key={t.key}
                    onPress={() => setActiveTab(t.key)}
                    activeOpacity={0.85}
                    className={`px-4 py-2 rounded-full border ${
                      active ? 'border-[#1E3A8A]' : cardSurface
                    }`}
                    style={active ? { backgroundColor: NAVY } : undefined}
                  >
                    <Text className="text-[10px] font-black uppercase tracking-widest" style={{ color: active ? '#FFFFFF' : '#64748B' }}>
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        </View>

        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color={NAVY} />
            <Text className="mt-3 text-[10px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
              Loading Website CMS...
            </Text>
          </View>
        ) : (
          <ScrollView
            className="flex-1 px-6"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 120 }}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchSiteContent(); }} tintColor={NAVY} />}
          >
            {activeTab === 'general' && (
              <View className={`rounded-[24px] border p-5 mb-5 ${cardSurface}`} style={{ elevation: 2 }}>
                <Text className="text-[15px] font-black mb-4" style={{ color: isDark ? '#FFF' : NAVY }}>
                  Branding & Contact Info
                </Text>

                {/* Logo Upload */}
                <View className="flex-row items-center justify-between mb-5 p-3.5 rounded-[18px] border border-[#E5E7EB] bg-[#F8FAFC]">
                  <View className="flex-row items-center flex-1 mr-3">
                    <View className="w-12 h-12 rounded-[14px] bg-white border border-[#E5E7EB] items-center justify-center overflow-hidden mr-3">
                      {logoUrl ? (
                        <Image source={{ uri: logoUrl }} style={{ width: 48, height: 48 }} resizeMode="contain" />
                      ) : (
                        <Image source={require('../../assets/icons/education.png')} style={{ width: 28, height: 28 }} resizeMode="contain" />
                      )}
                    </View>
                    <View className="flex-1">
                      <Text className="text-[12px] font-black" style={{ color: NAVY }}>Website Logo</Text>
                      <Text className="text-[10px] font-bold" style={{ color: '#64748B' }} numberOfLines={1}>
                        {logoUrl ? 'Custom logo active' : 'Default logo'}
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    onPress={handleUploadLogo}
                    disabled={uploadingImage}
                    className="px-3.5 py-2 rounded-full"
                    style={{ backgroundColor: NAVY }}
                  >
                    {uploadingImage ? (
                      <ActivityIndicator size="small" color="#FFF" />
                    ) : (
                      <Text className="text-white text-[10px] font-black uppercase tracking-widest">Upload</Text>
                    )}
                  </TouchableOpacity>
                </View>

                {[
                  { label: 'Website Title', value: siteName, setter: setSiteName, placeholder: 'Chithode Happykids' },
                  { label: 'Primary Phone', value: phone, setter: setPhone, placeholder: '+91 97877 51430' },
                  { label: 'Email Address', value: email, setter: setEmail, placeholder: 'chithodehappykids@gmail.com' },
                  { label: 'Opening Hours', value: hours, setter: setHours, placeholder: 'Mon–Sat: 8 AM – 5 PM' },
                  { label: 'Campus Address', value: address, setter: setAddress, placeholder: 'Full school address', multiline: true },
                ].map((f) => (
                  <View key={f.label} className="mb-4">
                    <Text className="text-[10px] font-black uppercase tracking-widest mb-1.5 ml-1" style={{ color: '#9CA3AF' }}>
                      {f.label}
                    </Text>
                    <TextInput
                      value={f.value}
                      onChangeText={f.setter}
                      placeholder={f.placeholder}
                      placeholderTextColor="#9CA3AF"
                      multiline={f.multiline}
                      className={`px-4 py-3 rounded-[16px] border font-bold text-[13px] ${colors.text} ${inputBg}`}
                    />
                  </View>
                ))}
              </View>
            )}

            {activeTab === 'hero' && (
              <View className={`rounded-[24px] border p-5 mb-5 ${cardSurface}`} style={{ elevation: 2 }}>
                <Text className="text-[15px] font-black mb-4" style={{ color: isDark ? '#FFF' : NAVY }}>
                  Hero & About Sections
                </Text>
                {[
                  { label: 'Hero Headline', value: heroTitle, setter: setHeroTitle, placeholder: 'LET THE LEARNING BEGIN' },
                  { label: 'Hero Description', value: heroSubtitle, setter: setHeroSubtitle, placeholder: 'Hero subtitle...', multiline: true },
                  { label: 'About Title', value: aboutTitle, setter: setAboutTitle, placeholder: 'Creating Happy Memories Since 2012' },
                  { label: 'About Description', value: aboutDesc, setter: setAboutDesc, placeholder: 'About playschool...', multiline: true },
                ].map((f) => (
                  <View key={f.label} className="mb-4">
                    <Text className="text-[10px] font-black uppercase tracking-widest mb-1.5 ml-1" style={{ color: '#9CA3AF' }}>
                      {f.label}
                    </Text>
                    <TextInput
                      value={f.value}
                      onChangeText={f.setter}
                      placeholder={f.placeholder}
                      placeholderTextColor="#9CA3AF"
                      multiline={f.multiline}
                      className={`px-4 py-3 rounded-[16px] border font-bold text-[13px] ${colors.text} ${inputBg}`}
                    />
                  </View>
                ))}
              </View>
            )}

            {activeTab === 'gallery' && (
              <View className="mb-5">
                <View className={`rounded-[24px] border p-5 mb-4 ${cardSurface}`} style={{ elevation: 2 }}>
                  <Text className="text-[15px] font-black mb-3" style={{ color: isDark ? '#FFF' : NAVY }}>
                    Add Website Gallery Photo
                  </Text>
                  <TextInput
                    value={newGalleryLabel}
                    onChangeText={setNewGalleryLabel}
                    placeholder="Photo title (e.g. Sports Day)"
                    placeholderTextColor="#9CA3AF"
                    className={`px-4 py-3 rounded-[16px] border font-bold text-[13px] mb-3 ${colors.text} ${inputBg}`}
                  />
                  <TouchableOpacity
                    onPress={handleAddGalleryPhoto}
                    disabled={uploadingImage || saving}
                    className="py-3.5 rounded-[16px] flex-row items-center justify-center"
                    style={{ backgroundColor: NAVY }}
                  >
                    {uploadingImage ? (
                      <ActivityIndicator color="#FFF" />
                    ) : (
                      <>
                        <MaterialCommunityIcons name="image-plus" size={18} color="#FFF" />
                        <Text className="text-white font-black text-[12px] ml-2 uppercase tracking-widest">
                          Pick & Upload Photo
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>

                <View className="flex-row flex-wrap justify-between">
                  {galleryItems.map((item, idx) => (
                    <View
                      key={`${item.label}-${idx}`}
                      className={`w-[48.5%] rounded-[20px] border overflow-hidden mb-3 ${cardSurface}`}
                      style={{ elevation: 2 }}
                    >
                      <Image source={{ uri: item.img }} style={{ width: '100%', height: 120 }} resizeMode="cover" />
                      <View className="p-3 flex-row items-center justify-between">
                        <Text className={`text-[12px] font-black flex-1 mr-1 ${colors.text}`} numberOfLines={1}>
                          {item.label}
                        </Text>
                        <TouchableOpacity onPress={() => handleRemoveGalleryItem(idx)}>
                          <MaterialCommunityIcons name="trash-can-outline" size={16} color="#EF4444" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                  {galleryItems.length === 0 && (
                    <View className={`w-full rounded-[24px] border p-8 items-center ${cardSurface}`}>
                      <Image source={require('../../assets/icons/info.png')} style={{ width: 40, height: 40, opacity: 0.6 }} resizeMode="contain" />
                      <Text className="mt-3 text-[11px] font-black uppercase tracking-widest" style={{ color: '#9CA3AF' }}>
                        No Custom Gallery Photos Yet
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            )}

            {activeTab === 'programs' && (
              <View className="mb-5">
                {programs.length === 0 ? (
                  <View className={`rounded-[24px] border p-8 items-center ${cardSurface}`}>
                    <Image source={require('../../assets/icons/info.png')} style={{ width: 40, height: 40, opacity: 0.6 }} resizeMode="contain" />
                    <Text className="mt-3 text-[11px] font-black uppercase tracking-widest text-center" style={{ color: '#9CA3AF' }}>
                      No custom programs saved yet. Tap Save Changes after editing on website or add below.
                    </Text>
                  </View>
                ) : (
                  programs.map((prog, idx) => (
                    <View key={idx} className={`rounded-[22px] border p-4 mb-3 ${cardSurface}`} style={{ elevation: 2 }}>
                      <Text className="text-[10px] font-black uppercase tracking-widest mb-1.5" style={{ color: '#9CA3AF' }}>
                        Program {idx + 1}
                      </Text>
                      <TextInput
                        value={prog.title}
                        onChangeText={(val) =>
                          setPrograms(prev => prev.map((p, i) => (i === idx ? { ...p, title: val } : p)))
                        }
                        placeholder="Program Title"
                        placeholderTextColor="#9CA3AF"
                        className={`px-3.5 py-2.5 rounded-[14px] border font-black text-[13px] mb-2 ${colors.text} ${inputBg}`}
                      />
                      <TextInput
                        value={prog.desc || ''}
                        onChangeText={(val) =>
                          setPrograms(prev => prev.map((p, i) => (i === idx ? { ...p, desc: val } : p)))
                        }
                        placeholder="Description"
                        placeholderTextColor="#9CA3AF"
                        multiline
                        className={`px-3.5 py-2.5 rounded-[14px] border font-bold text-[12px] ${colors.text} ${inputBg}`}
                      />
                    </View>
                  ))
                )}
              </View>
            )}

            <TouchableOpacity
              onPress={handleSave}
              disabled={saving}
              activeOpacity={0.9}
              className="py-4 rounded-[20px] flex-row items-center justify-center mt-2"
              style={{ backgroundColor: NAVY, elevation: 4 }}
            >
              {saving ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <>
                  <MaterialCommunityIcons name="cloud-upload-outline" size={20} color="#FFF" />
                  <Text className="text-white font-black text-[13px] ml-2 uppercase tracking-widest">
                    Publish to Website
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        )}
      </View>
    </View>
  );
}

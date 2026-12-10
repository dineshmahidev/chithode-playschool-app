import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Switch,
  Modal,
} from 'react-native';
import { Text, TextInput } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '../../contexts/ThemeContext';
import AuroraBackground from '../../components/ui/AuroraBackground';
import api from '../../services/api';

const NAVY = '#1E3A8A';
const AMBER = '#FBBF24';

interface NavigationProps {
  navigate: (screen: string) => void;
  goBack: () => void;
}

type CmsSectionId =
  | 'traffic'
  | 'hero'
  | 'about'
  | 'programs'
  | 'howItWorks'
  | 'features'
  | 'gallery'
  | 'testimonials'
  | 'admission'
  | 'enquiry'
  | 'settings'
  | 'homePopup'
  | 'summerCamp'
  | 'footer'
  | 'musicPlayer';

const SECTIONS: Array<{
  id: CmsSectionId;
  label: string;
  subtitle: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
}> = [
  { id: 'traffic', label: 'Traffic', subtitle: 'Live website visitors & page views', icon: 'chart-line' },
  { id: 'hero', label: 'Hero', subtitle: 'Homepage banner slides & CTAs', icon: 'home-outline' },
  { id: 'about', label: 'About', subtitle: 'Free trial, mascot & key highlights', icon: 'information-outline' },
  { id: 'programs', label: 'Programs', subtitle: 'Learning programs & curriculum cards', icon: 'book-open-variant' },
  { id: 'howItWorks', label: 'How It Works', subtitle: '4-step parent onboarding journey', icon: 'view-grid-outline' },
  { id: 'features', label: 'Features', subtitle: 'School USPs & smart app badges', icon: 'star-four-points-outline' },
  { id: 'gallery', label: 'Gallery', subtitle: 'Campus moments & photo grid', icon: 'image-multiple-outline' },
  { id: 'testimonials', label: 'Testimonials', subtitle: 'Parent reviews & star ratings', icon: 'message-text-outline' },
  { id: 'admission', label: 'Admission', subtitle: 'Enrollment steps, grades & contact', icon: 'account-group-outline' },
  { id: 'enquiry', label: 'Enquiry', subtitle: 'Leads dashboard, socials & contact', icon: 'email-outline' },
  { id: 'settings', label: 'Site Settings', subtitle: 'Logo, favicon & global SEO meta', icon: 'cog-outline' },
  { id: 'homePopup', label: 'Home Pop-up', subtitle: 'Arrival promo banner & CTA', icon: 'bell-ring-outline' },
  { id: 'summerCamp', label: 'Summer Camp', subtitle: 'Seasonal camp hero, activities & perks', icon: 'white-balance-sunny' },
  { id: 'footer', label: 'Footer', subtitle: 'Footer links & quick contact', icon: 'page-layout-footer' },
  { id: 'musicPlayer', label: 'Music Player', subtitle: 'Background audio & autoplay', icon: 'music-note-outline' },
];

const WEBSITE_PUBLIC_ROOT = 'https://chithodehappykids.com';

function resolveCmsImageUrl(rawPath?: string): string | undefined {
  if (!rawPath || typeof rawPath !== 'string') return undefined;
  const trimmed = rawPath.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('data:')) return trimmed;

  const apiRoot = (api.defaults.baseURL || '').replace(/\/api\/?$/, '');

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    const uploadsIdx = trimmed.indexOf('/uploads/');
    if (uploadsIdx !== -1 && apiRoot) {
      return `${apiRoot}${trimmed.slice(uploadsIdx)}`;
    }
    return trimmed;
  }

  const clean = trimmed.replace(/^\.\//, '').replace(/^\/+/, '');
  if (clean.startsWith('uploads/') && apiRoot) {
    return `${apiRoot}/${clean}`;
  }
  return `${WEBSITE_PUBLIC_ROOT}/${clean}`;
}

function moveArrayItem<T>(list: T[], index: number, direction: 'up' | 'down'): T[] {
  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= list.length) return list;
  const copy = [...list];
  const [moved] = copy.splice(index, 1);
  copy.splice(targetIndex, 0, moved);
  return copy;
}

const DEFAULT_CONTENT: Record<string, any> = {
  settings: {
    siteName: 'Chithode Happykids',
    logo: './fav/apple-touch-icon.png',
    favicon: '',
    seo: {
      metaTitle: 'Best Playschool & Pre-KG in Chithode – Chithode Happykids🐻',
      metaDesc:
        'Looking for the best playschool or daycare in Chithode? Chithode Happykids offers premium Pre-KG with live monitoring and daily activity reports. Enroll now!',
      keywords: 'best playschool chithode, pre-kg erode, daycare kumilamparappu, kids school erode',
    },
  },
  hero: [
    {
      id: 1,
      eyebrow: 'LET THE LEARNING BEGIN',
      title: 'LET THE\nLEARNING\nBEGIN',
      desc: 'Explore various programs and complete fun activities to unlock achievements. Learn with friends and grow together in a nurturing environment.',
      image: './hero_slide1.png',
      ctaText: 'Enroll Now',
      ctaLink: '#admission',
    },
    {
      id: 2,
      eyebrow: 'WHERE CURIOSITY MEETS FUN',
      title: 'WHERE\nCURIOSITY\nMEETS FUN',
      desc: 'Our unique curriculum blends play and education to spark creativity, critical thinking, and a lifelong love of learning.',
      image: './hero_slide2.png',
      ctaText: 'Our Programs',
      ctaLink: '#programs',
    },
    {
      id: 3,
      eyebrow: 'GROW TOGETHER EVERY DAY',
      title: 'GROW\nTOGETHER\nEVERY DAY',
      desc: 'Join our vibrant community of learners. Programs designed to help every child thrive academically, socially, and creatively.',
      image: './hero_slide3.png',
      ctaText: 'Contact Us',
      ctaLink: '#enquiry',
    },
  ],
  about: {
    trialTitle: '2 Days Free Trial',
    trialDesc:
      'Learning together is a great way for kids to bond with their parents. Play and learn every single day in a positive way.',
    mascotImage: './mascot.png',
    features: [
      { icon: '⭐', title: 'ALL PROGRAMS, ALL SEASON', desc: 'Most importantly, our renowned programs are always accessible.' },
      { icon: '📺', title: 'IT LOOKS GREAT ON THE BIG SCREEN', desc: 'Explore our curriculum on any device, anytime.' },
      { icon: '🕐', title: 'ANY TIME IS A GOOD TIME TO LEARN', desc: "Flexible schedules designed around your child's needs." },
    ],
  },
  programs: {
    eyebrow: 'LET THE LEARNING BEGIN',
    title: 'MEET OUR LEARNING PROGRAMS',
    desc: "From creative arts to STEM, our programs are thoughtfully crafted to develop every child's unique potential in a fun and supportive environment.",
    items: [
      { id: 1, icon: '🧩', title: 'PLAY BECAUSE YOU WANT TO', desc: 'Engaging curriculum designed to ignite curiosity and a love for learning in every child.' },
      { id: 2, icon: '📚', title: 'COOL UNDER PRESSURE', desc: 'Build resilience and problem-solving skills through exciting, real-world challenges.' },
      { id: 3, icon: '🎁', title: 'REWARDS & RECOGNITION', desc: 'Learning is to empower your child. The future is now — the best way to grow.' },
    ],
  },
  howItWorks: {
    tabs: [
      { id: 'enroll', label: '📋 Enroll', icon: '📋' },
      { id: 'visit', label: '🏫 Visit Us', icon: '🏫' },
      { id: 'join', label: '🎒 Join Class', icon: '🎒' },
      { id: 'grow', label: '🌟 Grow', icon: '🌟' },
    ],
    content: {
      enroll: {
        step: '01',
        title: 'FILL THE\nENROLLMENT FORM',
        desc: "Start your child's journey by filling our simple online admission form. Share basic details about your child and we'll get back to you within 24 hours.",
        cta: 'Enroll Now →',
        highlight: 'Simple & Quick',
      },
      visit: {
        step: '02',
        title: 'VISIT OUR\nSCHOOL',
        desc: 'Come visit Chithode Happykids and see the magic in person! Our team will guide you through our colorful classrooms, play areas, and activity zones.',
        cta: 'Book a Visit →',
        highlight: '2-Day Free Trial',
      },
      join: {
        step: '03',
        title: 'JOIN THE\nHAPPY CLASS',
        desc: "Once enrolled, your child steps into a world of joy and learning. From day one, they're welcomed by friendly teachers and fun activities.",
        cta: 'See Programs →',
        highlight: 'Day 1 Ready',
      },
      grow: {
        step: '04',
        title: 'WATCH YOUR\nCHILD GROW',
        desc: "Track your child's progress through our digital parent app. Get daily activity reports, live monitoring, and milestone updates in real time.",
        cta: 'Learn More →',
        highlight: 'Live App Access',
      },
    },
    illustration: './hero_slide3.png',
  },
  features: {
    eyebrow: 'WHY CHOOSE US',
    title: 'FEATURES OF CHITHODE HAPPYKIDS',
    desc: "We believe every parent deserves peace of mind. Here's what makes Chithode Happykids the smarter, safer choice for your child's early education.",
    items: [
      { icon: '📹', title: 'Live Monitoring', desc: 'Watch your child live from anywhere in the world.', badge: 'LIVE' },
      { icon: '📱', title: 'Digital Mobile App', desc: 'Our dedicated parent app keeps you connected 24/7.', badge: '' },
      { icon: '🏃', title: 'In & Out Tracking', desc: 'Get instant alerts the moment your child arrives or leaves school.', badge: 'REAL-TIME' },
      { icon: '🔔', title: 'Smart Notifications', desc: 'Receive instant push notifications for attendance and activity updates.', badge: '' },
    ],
  },
  gallery: {
    eyebrow: 'OUR SCHOOL LIFE',
    title: 'GALLERY',
    desc: 'A peek into the vibrant, joyful world of Chithode Happykids — where every day is an adventure.',
    items: [],
  },
  testimonials: {
    eyebrow: 'HAPPY FAMILIES',
    title: 'WHAT PARENTS SAY',
    desc: "Don't just take our word for it — hear from the families who have experienced the Chithode Happykids difference firsthand.",
    rating: '4.9',
    ratingDesc: 'from 200+ reviews',
    items: [],
  },
  admission: {
    steps: [
      { step: '01', icon: '📋', title: 'Fill the Form', desc: 'Quick online inquiry — takes just 2 minutes.' },
      { step: '02', icon: '📞', title: 'We Call You', desc: 'Our team calls within 24 hours to guide you.' },
      { step: '03', icon: '🏫', title: 'Visit & Trial', desc: 'Enjoy a 2-day free trial at our school.' },
      { step: '04', icon: '🎒', title: 'Get Enrolled', desc: 'Complete admission and your child is ready!' },
    ],
    grades: ['Playschool', 'Pre-KG', 'Daycare'],
    image: './admission_img.png',
    info: [
      { icon: '📍', text: '37/2 Vinayaga Residency, Chithode, Erode' },
      { icon: '📞', text: '+91 97877 51430' },
      { icon: '📧', text: 'chithodehappykids@gmail.com' },
      { icon: '🕐', text: 'Mon–Sat: 8 AM – 5 PM' },
    ],
  },
  enquiry: {
    image: './enquiry_img.png',
    contactInfo: [
      { icon: '📍', label: 'Address', value: '37/2 No 1 Vinayaga Residency, Kumilamparappu Pirivu, Chithode, Erode' },
      { icon: '📞', label: 'Phone', value: '+91 97877 51430' },
      { icon: '📧', label: 'Email', value: 'chithodehappykids@gmail.com' },
      { icon: '🕐', label: 'Hours', value: 'Mon–Sat: 8 AM – 5 PM' },
    ],
    socials: [
      { icon: 'f', label: 'Facebook', color: 'bg-blue-600', link: 'https://facebook.com' },
      { icon: '▶', label: 'YouTube', color: 'bg-red-600', link: 'https://youtube.com' },
      { icon: '📷', label: 'Instagram', color: 'bg-pink-500', link: 'https://instagram.com' },
    ],
    submissions: [],
  },
  summerCamp: {
    hero: {
      title: 'SUMMER CAMP 2026',
      eyebrow: 'Hurry Up! Registration Open',
      desc: "Make your child's summer unforgettable with our action-packed camp!",
      date: 'April 15, 2026',
      age: '3 - 10 Years',
    },
    seo: {
      metaTitle: 'Summer Camp 2026 – Fun & Learning at Chithode Happykids',
      metaDesc: 'Enroll your child in our exciting 2026 Summer Camp in Chithode!',
      keywords: 'summer camp 2026, kids summer class chithode, playschool activities erode',
    },
    activities: [],
    benefits: {
      title: 'WHY JOIN OUR SUMMER CAMP?',
      items: ['Safe & Secured Environment', 'Expert Caring Mentors', 'Healthy Refreshments Provided'],
    },
  },
  footer: {
    schoolEvents: ['Annual Day', 'Sports Day', 'Exhibitions', 'Parent Day'],
    quickLinks: ['Programs', 'Activities', 'Schedule', 'Events'],
    contact: {
      address: '37/2 No 1 Vinayaga Residency, Kumilamparappu Pirivu, Chithode, Erode',
      phone: '+91 97877 51430',
      email: 'chithodehappykids@gmail.com',
    },
  },
  homePopup: {
    enabled: true,
    image: './summer_camp_promo_2026.png',
    title: 'Summer Camp 2026',
    desc: 'Registration is now open for our exciting 2026 Summer Camp! Limited seats available.',
    ctaText: 'Learn More',
    ctaLink: '/summer-camp',
    ctaColor: 'yellow',
  },
  musicPlayer: {
    enabled: true,
    audioUrl: './bg_music.m4a',
    autoplay: true,
  },
};

export default function WebsiteCmsScreen({ navigation }: { navigation: NavigationProps }) {
  const { colors, theme } = useTheme();
  const isDark = theme === 'dark';
  const insets = useSafeAreaInsets();

  const [activeSection, setActiveSection] = useState<CmsSectionId>('hero');
  const [activeHeroSlide, setActiveHeroSlide] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [content, setContent] = useState<Record<string, any>>(DEFAULT_CONTENT);
  const [newGalleryLabel, setNewGalleryLabel] = useState('');
  const [selectedLead, setSelectedLead] = useState<any | null>(null);
  const [leadRemarks, setLeadRemarks] = useState('');
  const [leadStatus, setLeadStatus] = useState('New');
  const [mediaLibrary, setMediaLibrary] = useState<Array<{ name: string; url: string; size: number; updated_at: string }>>([]);
  const [mediaModalVisible, setMediaModalVisible] = useState(false);
  const [mediaTargetCallback, setMediaTargetCallback] = useState<((url: string) => void) | null>(null);
  const [trafficStats, setTrafficStats] = useState<any>({
    total_views: 0,
    today_views: 0,
    today_visitors: 0,
    week_views: 0,
    week_visitors: 0,
    month_views: 0,
    last_visit_at: null,
    daily: [],
    top_pages: [],
  });

  const hydrateContent = (data: Record<string, any>) => {
    const merged: Record<string, any> = { ...DEFAULT_CONTENT };
    for (const key of Object.keys(DEFAULT_CONTENT)) {
      if (data && data[key] !== undefined && data[key] !== null) {
        if (key === 'hero') {
          if (Array.isArray(data.hero) && data.hero.length > 0) {
            merged.hero = data.hero;
          } else if (typeof data.hero === 'object' && !Array.isArray(data.hero)) {
            merged.hero = [
              {
                ...DEFAULT_CONTENT.hero[0],
                title: data.hero.title || data.hero.headline || DEFAULT_CONTENT.hero[0].title,
                desc: data.hero.subtitle || data.hero.description || DEFAULT_CONTENT.hero[0].desc,
              },
              ...DEFAULT_CONTENT.hero.slice(1),
            ];
          }
        } else if (Array.isArray(data[key])) {
          merged[key] = { ...DEFAULT_CONTENT[key], items: data[key] };
        } else if (typeof data[key] === 'object') {
          merged[key] = { ...DEFAULT_CONTENT[key], ...data[key] };
        } else {
          merged[key] = data[key];
        }
      }
    }
    setContent(merged);
    setActiveHeroSlide(0);
  };

  const fetchSiteContent = useCallback(async () => {
    try {
      const [contentRes, mediaRes, trafficRes] = await Promise.allSettled([
        api.get('/web/site-content'),
        api.get('/web/media'),
        api.get('/web/traffic'),
      ]);
      if (contentRes.status === 'fulfilled') {
        hydrateContent(contentRes.value.data || {});
      } else {
        throw contentRes.reason;
      }
      if (mediaRes.status === 'fulfilled' && Array.isArray(mediaRes.value.data?.media)) {
        setMediaLibrary(mediaRes.value.data.media);
      }
      if (trafficRes.status === 'fulfilled' && trafficRes.value.data) {
        setTrafficStats(trafficRes.value.data);
      }
    } catch (error) {
      console.error('Failed to fetch website CMS:', error);
      Alert.alert('Sync Error', 'Could not load website CMS content from backend.');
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
        quality: 0.78,
        base64: true,
      });

      if (result.canceled || !result.assets?.[0]?.base64) {
        return null;
      }

      setUploadingImage(true);
      const mime = result.assets[0].mimeType || 'image/jpeg';
      const dataUri = `data:${mime};base64,${result.assets[0].base64}`;
      const res = await api.post('/web/upload-image', { image: dataUri });
      const uploadedUrl = res.data?.url || null;
      if (uploadedUrl) {
        api.get('/web/media').then(m => {
          if (Array.isArray(m.data?.media)) setMediaLibrary(m.data.media);
        }).catch(() => {});
      }
      return uploadedUrl;
    } catch (error) {
      console.error('CMS image upload error:', error);
      Alert.alert('Upload Failed', 'Could not upload image to app backend.');
      return null;
    } finally {
      setUploadingImage(false);
    }
  };

  const saveSection = async (sectionId: CmsSectionId = activeSection) => {
    setSaving(true);
    try {
      await api.post('/web/site-content', {
        [sectionId]: content[sectionId],
      });
      Alert.alert('Published', `${SECTIONS.find(s => s.id === sectionId)?.label || sectionId} updated on live website!`);
    } catch (error) {
      console.error('CMS save error:', error);
      Alert.alert('Save Failed', 'Could not publish section to backend.');
    } finally {
      setSaving(false);
    }
  };

  const updateSection = (sectionId: CmsSectionId, value: any) => {
    setContent(prev => ({ ...prev, [sectionId]: value }));
  };

  const updateNested = (sectionId: CmsSectionId, field: string, value: any) => {
    setContent(prev => ({
      ...prev,
      [sectionId]: { ...(prev[sectionId] || {}), [field]: value },
    }));
  };

  const handleUpdateLead = async () => {
    if (!selectedLead) return;
    setSaving(true);
    try {
      const res = await api.put(`/web/enquiries/${selectedLead.id}`, {
        status: leadStatus,
        remarks: leadRemarks,
      });
      const updated = res.data?.submission;
      const list = (content.enquiry?.submissions || []).map((s: any) =>
        String(s.id) === String(selectedLead.id) ? (updated || { ...s, status: leadStatus, remarks: leadRemarks }) : s
      );
      updateNested('enquiry', 'submissions', list);
      setSelectedLead(null);
      Alert.alert('Updated', 'Lead status & remarks saved.');
    } catch {
      Alert.alert('Error', 'Could not update lead.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLead = (id: string | number) => {
    Alert.alert('Delete Lead?', 'Remove this enquiry permanently?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/web/enquiries/${id}`);
            const list = (content.enquiry?.submissions || []).filter((s: any) => String(s.id) !== String(id));
            updateNested('enquiry', 'submissions', list);
            if (selectedLead && String(selectedLead.id) === String(id)) {
              setSelectedLead(null);
            }
          } catch {
            Alert.alert('Error', 'Could not delete lead.');
          }
        },
      },
    ]);
  };

  const cardSurface = isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]';
  const inputBg = isDark ? 'bg-white/5 border-gray-700' : 'bg-[#F8FAFC] border-[#E5E7EB]';
  const labelClass = 'text-[9px] font-black uppercase tracking-widest mb-1.5';

  const OrderControls = ({
    index,
    total,
    onMove,
    onDelete,
  }: {
    index: number;
    total: number;
    onMove: (dir: 'up' | 'down') => void;
    onDelete?: () => void;
  }) => (
    <View className="flex-row items-center gap-1.5">
      <View className="px-2 py-0.5 rounded-full" style={{ backgroundColor: isDark ? 'rgba(99,102,241,0.2)' : '#EEF2FF' }}>
        <Text className="text-[9px] font-black" style={{ color: isDark ? '#A5B4FC' : NAVY }}>
          #{index + 1}
        </Text>
      </View>
      <TouchableOpacity
        disabled={index === 0}
        onPress={() => onMove('up')}
        className={`w-7 h-7 rounded-[8px] items-center justify-center border ${inputBg}`}
        style={{ opacity: index === 0 ? 0.35 : 1 }}
      >
        <MaterialCommunityIcons name="chevron-up" size={16} color={isDark ? '#E5E7EB' : NAVY} />
      </TouchableOpacity>
      <TouchableOpacity
        disabled={index === total - 1}
        onPress={() => onMove('down')}
        className={`w-7 h-7 rounded-[8px] items-center justify-center border ${inputBg}`}
        style={{ opacity: index === total - 1 ? 0.35 : 1 }}
      >
        <MaterialCommunityIcons name="chevron-down" size={16} color={isDark ? '#E5E7EB' : NAVY} />
      </TouchableOpacity>
      {onDelete && (
        <TouchableOpacity
          onPress={onDelete}
          className="w-7 h-7 rounded-[8px] items-center justify-center"
          style={{ backgroundColor: isDark ? 'rgba(239,68,68,0.18)' : '#FEE2E2' }}
        >
          <MaterialCommunityIcons name="trash-can-outline" size={15} color="#EF4444" />
        </TouchableOpacity>
      )}
    </View>
  );

  const SectionCard = ({
    title,
    right,
    children,
  }: {
    title: string;
    right?: React.ReactNode;
    children: React.ReactNode;
  }) => (
    <View className={`rounded-[20px] border p-4 mb-3.5 ${cardSurface}`} style={{ elevation: 2 }}>
      <View className="flex-row items-center justify-between mb-3">
        <Text className={`text-[13px] font-black tracking-tight ${colors.text}`}>{title}</Text>
        {right}
      </View>
      {children}
    </View>
  );

  const openMediaLibrary = (onSelect: (url: string) => void) => {
    setMediaTargetCallback(() => onSelect);
    setMediaModalVisible(true);
  };

  const renderImagePickerBox = (
    currentUrl: string | undefined,
    onUploaded: (url: string) => void,
    buttonLabel = 'Upload'
  ) => {
    const resolvedPreview = resolveCmsImageUrl(currentUrl);
    const shortName = currentUrl ? currentUrl.split('/').pop() || currentUrl : 'No image selected';
    return (
      <View className={`rounded-[14px] border p-2.5 ${inputBg}`}>
        <View className="flex-row items-center gap-3">
          {resolvedPreview ? (
            <Image
              source={{ uri: resolvedPreview }}
              style={{ width: 62, height: 62, borderRadius: 12, backgroundColor: '#EEF2FF' }}
              resizeMode="cover"
            />
          ) : (
            <View className="w-[62px] h-[62px] rounded-[12px] items-center justify-center bg-[#EEF2FF]">
              <MaterialCommunityIcons name="image-outline" size={22} color={NAVY} />
            </View>
          )}
          <View className="flex-1">
            <Text className="text-[10px] font-bold mb-2" style={{ color: '#6B7280' }} numberOfLines={1}>
              {shortName}
            </Text>
            <View className="flex-row gap-2">
              <TouchableOpacity
                onPress={async () => {
                  const url = await pickAndUploadImage();
                  if (url) onUploaded(url);
                }}
                disabled={uploadingImage}
                activeOpacity={0.85}
                className="flex-1 py-2 px-2.5 rounded-[10px] items-center justify-center flex-row border border-[#C7D2FE]"
                style={{ backgroundColor: '#EEF2FF' }}
              >
                {uploadingImage ? (
                  <ActivityIndicator size="small" color={NAVY} />
                ) : (
                  <>
                    <MaterialCommunityIcons name="cloud-upload-outline" size={14} color={NAVY} />
                    <Text className="text-[10px] font-black uppercase tracking-wider ml-1" style={{ color: NAVY }}>
                      {buttonLabel}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => openMediaLibrary(onUploaded)}
                activeOpacity={0.85}
                className="py-2 px-3 rounded-[10px] items-center justify-center flex-row border border-[#FDE68A]"
                style={{ backgroundColor: '#FEF3C7' }}
              >
                <MaterialCommunityIcons name="image-search-outline" size={14} color="#B45309" />
                <Text className="text-[10px] font-black uppercase tracking-wider ml-1" style={{ color: '#B45309' }}>
                  Saved
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    );
  };

  const renderSectionBody = () => {
    switch (activeSection) {
      case 'traffic': {
        const daily: any[] = Array.isArray(trafficStats.daily) ? trafficStats.daily : [];
        const maxViews = Math.max(1, ...daily.map(d => d.views || 0));
        const topPages: any[] = Array.isArray(trafficStats.top_pages) ? trafficStats.top_pages : [];
        return (
          <View>
            <View className="flex-row flex-wrap justify-between mb-1">
              {[
                { label: 'Today Visitors', value: trafficStats.today_visitors ?? 0, sub: `${trafficStats.today_views ?? 0} views`, bg: '#EEF2FF', color: NAVY },
                { label: '7-Day Views', value: trafficStats.week_views ?? 0, sub: `${trafficStats.week_visitors ?? 0} visitors`, bg: '#ECFDF5', color: '#059669' },
                { label: '30-Day Views', value: trafficStats.month_views ?? 0, sub: 'Last 30 days', bg: '#FEF3C7', color: '#D97706' },
                { label: 'All-Time Views', value: trafficStats.total_views ?? 0, sub: 'Total hits', bg: '#FDF2F8', color: '#DB2777' },
              ].map((stat, i) => (
                <View key={i} className={`w-[48%] rounded-[18px] border p-3.5 mb-3 ${cardSurface}`}>
                  <Text className="text-[9px] font-black uppercase tracking-wider" style={{ color: '#9CA3AF' }}>
                    {stat.label}
                  </Text>
                  <Text className="text-[22px] font-black mt-1" style={{ color: stat.color }}>
                    {Number(stat.value).toLocaleString()}
                  </Text>
                  <View className="self-start px-2 py-0.5 rounded-full mt-1.5" style={{ backgroundColor: stat.bg }}>
                    <Text className="text-[9px] font-bold" style={{ color: stat.color }}>
                      {stat.sub}
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            <SectionCard title="Last 7 Days Traffic">
              {daily.length === 0 ? (
                <Text className="text-[12px] font-medium py-3 text-center" style={{ color: '#9CA3AF' }}>
                  No traffic recorded yet. Visits from your website will appear here automatically.
                </Text>
              ) : (
                <View className="flex-row items-end justify-between h-28 pt-2 px-1">
                  {daily.map((d, idx) => {
                    const barH = Math.max(8, Math.round(((d.views || 0) / maxViews) * 72));
                    return (
                      <View key={d.date || idx} className="items-center flex-1">
                        <Text className="text-[9px] font-black mb-1" style={{ color: NAVY }}>
                          {d.views || 0}
                        </Text>
                        <View style={{ width: 18, height: barH, borderRadius: 6, backgroundColor: NAVY }} />
                        <Text className="text-[9px] font-bold mt-1.5" style={{ color: '#9CA3AF' }}>
                          {d.label}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              )}
            </SectionCard>

            <SectionCard title="Top Visited Pages">
              {topPages.length === 0 ? (
                <Text className="text-[12px] font-medium py-2 text-center" style={{ color: '#9CA3AF' }}>
                  No page views recorded yet.
                </Text>
              ) : (
                topPages.map((p, idx) => (
                  <View key={idx} className={`flex-row items-center justify-between py-2.5 px-3 rounded-[12px] mb-2 border ${inputBg}`}>
                    <Text className={`text-[12px] font-bold flex-1 mr-2 ${colors.text}`} numberOfLines={1}>
                      {p.page}
                    </Text>
                    <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: '#EEF2FF' }}>
                      <Text className="text-[10px] font-black" style={{ color: NAVY }}>
                        {p.views} views
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </SectionCard>
          </View>
        );
      }
      case 'hero': {
        const slides: any[] = Array.isArray(content.hero) ? content.hero : [];
        const slideIdx = Math.min(activeHeroSlide, Math.max(0, slides.length - 1));
        const slide = slides[slideIdx] || { eyebrow: '', title: '', desc: '', image: '', ctaText: '', ctaLink: '' };
        const updateSlide = (field: string, val: string) => {
          const next = [...slides];
          next[slideIdx] = { ...slide, [field]: val };
          updateSection('hero', next);
        };
        return (
          <View>
            <View className="flex-row items-center justify-between mb-3">
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-1 mr-2">
                <View className="flex-row gap-2">
                  {slides.map((s, idx) => (
                    <TouchableOpacity
                      key={s.id || idx}
                      onPress={() => setActiveHeroSlide(idx)}
                      className="px-3.5 py-2 rounded-[12px] border"
                      style={{
                        backgroundColor: slideIdx === idx ? NAVY : isDark ? '#1E293B' : '#FFF',
                        borderColor: slideIdx === idx ? NAVY : isDark ? '#374151' : '#E5E7EB',
                      }}
                    >
                      <Text className="text-[11px] font-black" style={{ color: slideIdx === idx ? '#FFF' : colors.text }}>
                        Slide {idx + 1}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
              <TouchableOpacity
                onPress={() => {
                  const next = [
                    ...slides,
                    { id: Date.now(), eyebrow: 'NEW SLIDE', title: 'NEW HEADLINE', desc: '', image: '', ctaText: 'Learn More', ctaLink: '#programs' },
                  ];
                  updateSection('hero', next);
                  setActiveHeroSlide(next.length - 1);
                }}
                className="px-3 py-2 rounded-[12px]"
                style={{ backgroundColor: '#EEF2FF' }}
              >
                <Text className="text-[10px] font-black uppercase" style={{ color: NAVY }}>+ Slide</Text>
              </TouchableOpacity>
            </View>

            <SectionCard
              title={`Slide ${slideIdx + 1} Content`}
              right={
                <OrderControls
                  index={slideIdx}
                  total={slides.length}
                  onMove={(dir) => {
                    const next = moveArrayItem(slides, slideIdx, dir);
                    updateSection('hero', next);
                    setActiveHeroSlide(dir === 'up' ? Math.max(0, slideIdx - 1) : Math.min(next.length - 1, slideIdx + 1));
                  }}
                  onDelete={
                    slides.length > 1
                      ? () => {
                          const next = slides.filter((_, i) => i !== slideIdx);
                          updateSection('hero', next);
                          setActiveHeroSlide(0);
                        }
                      : undefined
                  }
                />
              }
            >
              <Text className={labelClass} style={{ color: '#9CA3AF' }}>Eyebrow Text</Text>
              <TextInput
                value={slide.eyebrow || ''}
                onChangeText={v => updateSlide('eyebrow', v)}
                className={`rounded-[12px] border px-3.5 py-2.5 text-[13px] font-bold mb-3 ${inputBg} ${colors.text}`}
              />

              <Text className={labelClass} style={{ color: '#9CA3AF' }}>Hero Headline</Text>
              <TextInput
                value={slide.title || ''}
                onChangeText={v => updateSlide('title', v)}
                multiline
                className={`rounded-[12px] border px-3.5 py-2.5 text-[13px] font-bold mb-3 ${inputBg} ${colors.text}`}
              />

              <Text className={labelClass} style={{ color: '#9CA3AF' }}>Description</Text>
              <TextInput
                value={slide.desc || ''}
                onChangeText={v => updateSlide('desc', v)}
                multiline
                className={`rounded-[12px] border px-3.5 py-2.5 text-[12px] font-semibold mb-3 min-h-[72px] ${inputBg} ${colors.text}`}
              />

              <View className="flex-row gap-2.5 mb-3">
                <View className="flex-1">
                  <Text className={labelClass} style={{ color: '#9CA3AF' }}>CTA Text</Text>
                  <TextInput
                    value={slide.ctaText || ''}
                    onChangeText={v => updateSlide('ctaText', v)}
                    className={`rounded-[12px] border px-3 py-2 text-[12px] font-bold ${inputBg} ${colors.text}`}
                  />
                </View>
                <View className="flex-1">
                  <Text className={labelClass} style={{ color: '#9CA3AF' }}>CTA Link</Text>
                  <TextInput
                    value={slide.ctaLink || ''}
                    onChangeText={v => updateSlide('ctaLink', v)}
                    className={`rounded-[12px] border px-3 py-2 text-[12px] font-bold ${inputBg} ${colors.text}`}
                  />
                </View>
              </View>

              <Text className={labelClass} style={{ color: '#9CA3AF' }}>Slide Image</Text>
              {renderImagePickerBox(slide.image, url => updateSlide('image', url), 'Change Slide Image')}
            </SectionCard>
          </View>
        );
      }

      case 'about': {
        const about = content.about || {};
        const features: any[] = Array.isArray(about.features) ? about.features : [];
        return (
          <View>
            <SectionCard title="Trial & Mascot">
              <Text className={labelClass} style={{ color: '#9CA3AF' }}>Trial Title</Text>
              <TextInput
                value={about.trialTitle || ''}
                onChangeText={v => updateNested('about', 'trialTitle', v)}
                className={`rounded-[12px] border px-3.5 py-2.5 text-[13px] font-bold mb-3 ${inputBg} ${colors.text}`}
              />
              <Text className={labelClass} style={{ color: '#9CA3AF' }}>Trial Description</Text>
              <TextInput
                value={about.trialDesc || ''}
                onChangeText={v => updateNested('about', 'trialDesc', v)}
                multiline
                className={`rounded-[12px] border px-3.5 py-2.5 text-[12px] font-semibold mb-3 min-h-[70px] ${inputBg} ${colors.text}`}
              />
              <Text className={labelClass} style={{ color: '#9CA3AF' }}>Mascot Image</Text>
              {renderImagePickerBox(about.mascotImage, url => updateNested('about', 'mascotImage', url), 'Upload Mascot')}
            </SectionCard>

            <SectionCard
              title={`About Highlights (${features.length})`}
              right={
                <TouchableOpacity
                  onPress={() => updateNested('about', 'features', [...features, { icon: '✨', title: 'NEW HIGHLIGHT', desc: '' }])}
                  className="px-3 py-1.5 rounded-[10px]"
                  style={{ backgroundColor: '#EEF2FF' }}
                >
                  <Text className="text-[10px] font-black uppercase" style={{ color: NAVY }}>+ Add</Text>
                </TouchableOpacity>
              }
            >
              {features.map((f, idx) => (
                <View key={idx} className={`rounded-[14px] border p-3 mb-2.5 ${inputBg}`}>
                  <View className="flex-row items-center justify-between mb-2">
                    <Text className="text-[10px] font-black uppercase tracking-wider" style={{ color: '#9CA3AF' }}>
                      Highlight Item
                    </Text>
                    <OrderControls
                      index={idx}
                      total={features.length}
                      onMove={dir => updateNested('about', 'features', moveArrayItem(features, idx, dir))}
                      onDelete={() => updateNested('about', 'features', features.filter((_, i) => i !== idx))}
                    />
                  </View>
                  <View className="flex-row items-center gap-2 mb-2">
                    <TextInput
                      value={f.icon || ''}
                      onChangeText={v => {
                        const next = [...features];
                        next[idx] = { ...f, icon: v };
                        updateNested('about', 'features', next);
                      }}
                      className={`w-12 text-center rounded-[10px] border py-1.5 text-[14px] ${cardSurface} ${colors.text}`}
                    />
                    <TextInput
                      value={f.title || ''}
                      onChangeText={v => {
                        const next = [...features];
                        next[idx] = { ...f, title: v };
                        updateNested('about', 'features', next);
                      }}
                      placeholder="Title"
                      className={`flex-1 rounded-[10px] border px-3 py-1.5 text-[12px] font-bold ${cardSurface} ${colors.text}`}
                    />
                  </View>
                  <TextInput
                    value={f.desc || ''}
                    onChangeText={v => {
                      const next = [...features];
                      next[idx] = { ...f, desc: v };
                      updateNested('about', 'features', next);
                    }}
                    placeholder="Description"
                    multiline
                    className={`rounded-[10px] border px-3 py-2 text-[11px] font-medium ${cardSurface} ${colors.text}`}
                  />
                </View>
              ))}
            </SectionCard>
          </View>
        );
      }

      case 'programs': {
        const progs = content.programs || {};
        const items: any[] = Array.isArray(progs.items) ? progs.items : [];
        return (
          <View>
            <SectionCard title="Programs Section Header">
              <Text className={labelClass} style={{ color: '#9CA3AF' }}>Eyebrow</Text>
              <TextInput
                value={progs.eyebrow || ''}
                onChangeText={v => updateNested('programs', 'eyebrow', v)}
                className={`rounded-[12px] border px-3.5 py-2 text-[12px] font-bold mb-2.5 ${inputBg} ${colors.text}`}
              />
              <Text className={labelClass} style={{ color: '#9CA3AF' }}>Title</Text>
              <TextInput
                value={progs.title || ''}
                onChangeText={v => updateNested('programs', 'title', v)}
                className={`rounded-[12px] border px-3.5 py-2 text-[13px] font-bold mb-2.5 ${inputBg} ${colors.text}`}
              />
              <Text className={labelClass} style={{ color: '#9CA3AF' }}>Description</Text>
              <TextInput
                value={progs.desc || ''}
                onChangeText={v => updateNested('programs', 'desc', v)}
                multiline
                className={`rounded-[12px] border px-3.5 py-2 text-[12px] font-medium ${inputBg} ${colors.text}`}
              />
            </SectionCard>

            <SectionCard
              title={`Program Cards (${items.length})`}
              right={
                <TouchableOpacity
                  onPress={() => updateNested('programs', 'items', [...items, { id: Date.now(), icon: '🎨', title: 'NEW PROGRAM', desc: '' }])}
                  className="px-3 py-1.5 rounded-[10px]"
                  style={{ backgroundColor: '#EEF2FF' }}
                >
                  <Text className="text-[10px] font-black uppercase" style={{ color: NAVY }}>+ Add</Text>
                </TouchableOpacity>
              }
            >
              {items.map((p, idx) => (
                <View key={p.id || idx} className={`rounded-[14px] border p-3 mb-2.5 ${inputBg}`}>
                  <View className="flex-row items-center justify-between mb-2">
                    <Text className="text-[10px] font-black uppercase tracking-wider" style={{ color: '#9CA3AF' }}>
                      Program Card
                    </Text>
                    <OrderControls
                      index={idx}
                      total={items.length}
                      onMove={dir => updateNested('programs', 'items', moveArrayItem(items, idx, dir))}
                      onDelete={() => updateNested('programs', 'items', items.filter((_, i) => i !== idx))}
                    />
                  </View>
                  <View className="flex-row items-center gap-2 mb-2">
                    <TextInput
                      value={p.icon || '📚'}
                      onChangeText={v => {
                        const next = [...items];
                        next[idx] = { ...p, icon: v };
                        updateNested('programs', 'items', next);
                      }}
                      className={`w-12 text-center rounded-[10px] border py-1.5 text-[14px] ${cardSurface} ${colors.text}`}
                    />
                    <TextInput
                      value={p.title || ''}
                      onChangeText={v => {
                        const next = [...items];
                        next[idx] = { ...p, title: v };
                        updateNested('programs', 'items', next);
                      }}
                      placeholder="Program Title"
                      className={`flex-1 rounded-[10px] border px-3 py-1.5 text-[12px] font-bold ${cardSurface} ${colors.text}`}
                    />
                  </View>
                  <TextInput
                    value={p.desc || ''}
                    onChangeText={v => {
                      const next = [...items];
                      next[idx] = { ...p, desc: v };
                      updateNested('programs', 'items', next);
                    }}
                    placeholder="Program Description"
                    multiline
                    className={`rounded-[10px] border px-3 py-2 text-[11px] font-medium ${cardSurface} ${colors.text}`}
                  />
                </View>
              ))}
            </SectionCard>
          </View>
        );
      }

      case 'howItWorks': {
        const hiw = content.howItWorks || DEFAULT_CONTENT.howItWorks;
        const tabs: any[] = Array.isArray(hiw.tabs) ? hiw.tabs : DEFAULT_CONTENT.howItWorks.tabs;
        const stepContent = hiw.content || DEFAULT_CONTENT.howItWorks.content;
        return (
          <View>
            <SectionCard title="Process Visual Illustration">
              {renderImagePickerBox(hiw.illustration, url => updateNested('howItWorks', 'illustration', url), 'Update Visual')}
            </SectionCard>

            {tabs.map((tab, idx) => {
              const item = stepContent[tab.id] || { step: '', title: '', desc: '', highlight: '', cta: '' };
              const updateStep = (field: string, val: string) => {
                updateNested('howItWorks', 'content', {
                  ...stepContent,
                  [tab.id]: { ...item, [field]: val },
                });
              };
              return (
                <SectionCard
                  key={tab.id}
                  title={`${tab.icon} Step ${item.step} — ${tab.label}`}
                  right={
                    <OrderControls
                      index={idx}
                      total={tabs.length}
                      onMove={dir => updateNested('howItWorks', 'tabs', moveArrayItem(tabs, idx, dir))}
                    />
                  }
                >
                  <Text className={labelClass} style={{ color: '#9CA3AF' }}>Headline</Text>
                  <TextInput
                    value={item.title}
                    onChangeText={v => updateStep('title', v)}
                    multiline
                    className={`rounded-[12px] border px-3 py-2 text-[12px] font-bold mb-2.5 ${inputBg} ${colors.text}`}
                  />
                  <Text className={labelClass} style={{ color: '#9CA3AF' }}>Description</Text>
                  <TextInput
                    value={item.desc}
                    onChangeText={v => updateStep('desc', v)}
                    multiline
                    className={`rounded-[12px] border px-3 py-2 text-[11px] font-medium mb-2.5 ${inputBg} ${colors.text}`}
                  />
                  <View className="flex-row gap-2">
                    <View className="flex-1">
                      <Text className={labelClass} style={{ color: '#9CA3AF' }}>Badge</Text>
                      <TextInput
                        value={item.highlight}
                        onChangeText={v => updateStep('highlight', v)}
                        className={`rounded-[10px] border px-3 py-2 text-[11px] font-bold ${inputBg} ${colors.text}`}
                      />
                    </View>
                    <View className="flex-1">
                      <Text className={labelClass} style={{ color: '#9CA3AF' }}>CTA Button</Text>
                      <TextInput
                        value={item.cta}
                        onChangeText={v => updateStep('cta', v)}
                        className={`rounded-[10px] border px-3 py-2 text-[11px] font-bold ${inputBg} ${colors.text}`}
                      />
                    </View>
                  </View>
                </SectionCard>
              );
            })}
          </View>
        );
      }

      case 'features': {
        const feat = content.features || {};
        const items: any[] = Array.isArray(feat.items) ? feat.items : [];
        return (
          <View>
            <SectionCard title="Features Header">
              <Text className={labelClass} style={{ color: '#9CA3AF' }}>Eyebrow</Text>
              <TextInput
                value={feat.eyebrow || ''}
                onChangeText={v => updateNested('features', 'eyebrow', v)}
                className={`rounded-[12px] border px-3.5 py-2 text-[12px] font-bold mb-2.5 ${inputBg} ${colors.text}`}
              />
              <Text className={labelClass} style={{ color: '#9CA3AF' }}>Title</Text>
              <TextInput
                value={feat.title || ''}
                onChangeText={v => updateNested('features', 'title', v)}
                className={`rounded-[12px] border px-3.5 py-2 text-[13px] font-bold mb-2.5 ${inputBg} ${colors.text}`}
              />
              <Text className={labelClass} style={{ color: '#9CA3AF' }}>Description</Text>
              <TextInput
                value={feat.desc || ''}
                onChangeText={v => updateNested('features', 'desc', v)}
                multiline
                className={`rounded-[12px] border px-3.5 py-2 text-[12px] font-medium ${inputBg} ${colors.text}`}
              />
            </SectionCard>

            <SectionCard
              title={`Feature Cards (${items.length})`}
              right={
                <TouchableOpacity
                  onPress={() => updateNested('features', 'items', [...items, { icon: '🌟', title: 'New Feature', desc: '', badge: '' }])}
                  className="px-3 py-1.5 rounded-[10px]"
                  style={{ backgroundColor: '#EEF2FF' }}
                >
                  <Text className="text-[10px] font-black uppercase" style={{ color: NAVY }}>+ Add</Text>
                </TouchableOpacity>
              }
            >
              {items.map((f, idx) => (
                <View key={idx} className={`rounded-[14px] border p-3 mb-2.5 ${inputBg}`}>
                  <View className="flex-row items-center justify-between mb-2">
                    <Text className="text-[10px] font-black uppercase tracking-wider" style={{ color: '#9CA3AF' }}>
                      Feature Item
                    </Text>
                    <OrderControls
                      index={idx}
                      total={items.length}
                      onMove={dir => updateNested('features', 'items', moveArrayItem(items, idx, dir))}
                      onDelete={() => updateNested('features', 'items', items.filter((_, i) => i !== idx))}
                    />
                  </View>
                  <View className="flex-row items-center gap-2 mb-2">
                    <TextInput
                      value={f.icon || ''}
                      onChangeText={v => {
                        const next = [...items];
                        next[idx] = { ...f, icon: v };
                        updateNested('features', 'items', next);
                      }}
                      className={`w-11 text-center rounded-[10px] border py-1.5 text-[14px] ${cardSurface} ${colors.text}`}
                    />
                    <TextInput
                      value={f.title || ''}
                      onChangeText={v => {
                        const next = [...items];
                        next[idx] = { ...f, title: v };
                        updateNested('features', 'items', next);
                      }}
                      placeholder="Title"
                      className={`flex-1 rounded-[10px] border px-3 py-1.5 text-[12px] font-bold ${cardSurface} ${colors.text}`}
                    />
                    <TextInput
                      value={f.badge || ''}
                      onChangeText={v => {
                        const next = [...items];
                        next[idx] = { ...f, badge: v };
                        updateNested('features', 'items', next);
                      }}
                      placeholder="Badge"
                      className={`w-20 rounded-[10px] border px-2 py-1.5 text-[10px] font-bold ${cardSurface} ${colors.text}`}
                    />
                  </View>
                  <TextInput
                    value={f.desc || ''}
                    onChangeText={v => {
                      const next = [...items];
                      next[idx] = { ...f, desc: v };
                      updateNested('features', 'items', next);
                    }}
                    placeholder="Description"
                    multiline
                    className={`rounded-[10px] border px-3 py-2 text-[11px] font-medium ${cardSurface} ${colors.text}`}
                  />
                </View>
              ))}
            </SectionCard>
          </View>
        );
      }

      case 'gallery': {
        const gal = content.gallery || {};
        const items: any[] = Array.isArray(gal.items) ? gal.items : [];
        return (
          <View>
            <SectionCard title="Gallery Header & Upload">
              <Text className={labelClass} style={{ color: '#9CA3AF' }}>Title</Text>
              <TextInput
                value={gal.title || 'GALLERY'}
                onChangeText={v => updateNested('gallery', 'title', v)}
                className={`rounded-[12px] border px-3.5 py-2 text-[13px] font-bold mb-2.5 ${inputBg} ${colors.text}`}
              />
              <Text className={labelClass} style={{ color: '#9CA3AF' }}>New Photo Caption</Text>
              <TextInput
                value={newGalleryLabel}
                onChangeText={setNewGalleryLabel}
                placeholder="e.g. Sports Day 2026"
                className={`rounded-[12px] border px-3.5 py-2.5 text-[12px] font-bold mb-3 ${inputBg} ${colors.text}`}
              />
              <View className="flex-row gap-2">
                <TouchableOpacity
                  onPress={async () => {
                    const url = await pickAndUploadImage();
                    if (!url) return;
                    const label = newGalleryLabel.trim() || `Campus Moment ${items.length + 1}`;
                    updateNested('gallery', 'items', [{ id: Date.now(), label, img: url }, ...items]);
                    setNewGalleryLabel('');
                  }}
                  disabled={uploadingImage}
                  className="flex-1 py-3.5 rounded-[14px] items-center justify-center flex-row"
                  style={{ backgroundColor: NAVY }}
                >
                  {uploadingImage ? (
                    <ActivityIndicator size="small" color="#FFF" />
                  ) : (
                    <>
                      <MaterialCommunityIcons name="plus-circle-outline" size={17} color="#FFF" />
                      <Text className="text-white text-[11px] font-black uppercase tracking-wider ml-1.5">
                        Upload Photo
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() =>
                    openMediaLibrary((url) => {
                      const label = newGalleryLabel.trim() || `Campus Moment ${items.length + 1}`;
                      updateNested('gallery', 'items', [{ id: Date.now(), label, img: url }, ...items]);
                      setNewGalleryLabel('');
                    })
                  }
                  className="py-3.5 px-4 rounded-[14px] items-center justify-center flex-row border border-[#FDE68A]"
                  style={{ backgroundColor: '#FEF3C7' }}
                >
                  <MaterialCommunityIcons name="image-search-outline" size={17} color="#B45309" />
                  <Text className="text-[11px] font-black uppercase tracking-wider ml-1.5" style={{ color: '#B45309' }}>
                    Saved
                  </Text>
                </TouchableOpacity>
              </View>
            </SectionCard>

            <View className="flex-row flex-wrap justify-between">
              {items.map((item, idx) => (
                <View key={item.id || idx} className={`w-[48%] rounded-[18px] border overflow-hidden mb-3 ${cardSurface}`}>
                  <Image source={{ uri: resolveCmsImageUrl(item.img) }} style={{ width: '100%', height: 105, backgroundColor: '#EEF2FF' }} resizeMode="cover" />
                  <View className="p-2.5">
                    <TextInput
                      value={item.label || ''}
                      onChangeText={v => {
                        const next = [...items];
                        next[idx] = { ...item, label: v };
                        updateNested('gallery', 'items', next);
                      }}
                      className={`text-[11px] font-bold mb-2 ${colors.text}`}
                    />
                    <OrderControls
                      index={idx}
                      total={items.length}
                      onMove={dir => updateNested('gallery', 'items', moveArrayItem(items, idx, dir))}
                      onDelete={() => updateNested('gallery', 'items', items.filter((_, i) => i !== idx))}
                    />
                  </View>
                </View>
              ))}
            </View>
          </View>
        );
      }

      case 'testimonials': {
        const test = content.testimonials || {};
        const items: any[] = Array.isArray(test.items) ? test.items : [];
        return (
          <View>
            <SectionCard title="Testimonials Header & Rating">
              <View className="flex-row gap-2.5 mb-2.5">
                <View className="w-24">
                  <Text className={labelClass} style={{ color: '#9CA3AF' }}>Rating</Text>
                  <TextInput
                    value={String(test.rating || '4.9')}
                    onChangeText={v => updateNested('testimonials', 'rating', v)}
                    className={`rounded-[12px] border px-3 py-2 text-[13px] font-bold ${inputBg} ${colors.text}`}
                  />
                </View>
                <View className="flex-1">
                  <Text className={labelClass} style={{ color: '#9CA3AF' }}>Rating Subtitle</Text>
                  <TextInput
                    value={test.ratingDesc || ''}
                    onChangeText={v => updateNested('testimonials', 'ratingDesc', v)}
                    className={`rounded-[12px] border px-3 py-2 text-[12px] font-bold ${inputBg} ${colors.text}`}
                  />
                </View>
              </View>
              <Text className={labelClass} style={{ color: '#9CA3AF' }}>Section Title</Text>
              <TextInput
                value={test.title || ''}
                onChangeText={v => updateNested('testimonials', 'title', v)}
                className={`rounded-[12px] border px-3.5 py-2 text-[13px] font-bold ${inputBg} ${colors.text}`}
              />
            </SectionCard>

            <SectionCard
              title={`Parent Reviews (${items.length})`}
              right={
                <TouchableOpacity
                  onPress={() =>
                    updateNested('testimonials', 'items', [
                      ...items,
                      { id: Date.now(), name: 'Parent Name', role: 'Parent of Kid, Pre-KG', avatar: '👩', rating: 5, text: '' },
                    ])
                  }
                  className="px-3 py-1.5 rounded-[10px]"
                  style={{ backgroundColor: '#EEF2FF' }}
                >
                  <Text className="text-[10px] font-black uppercase" style={{ color: NAVY }}>+ Add</Text>
                </TouchableOpacity>
              }
            >
              {items.map((t, idx) => (
                <View key={t.id || idx} className={`rounded-[14px] border p-3 mb-2.5 ${inputBg}`}>
                  <View className="flex-row items-center justify-between mb-2">
                    <Text className="text-[10px] font-black uppercase tracking-wider" style={{ color: '#9CA3AF' }}>
                      Review Item
                    </Text>
                    <OrderControls
                      index={idx}
                      total={items.length}
                      onMove={dir => updateNested('testimonials', 'items', moveArrayItem(items, idx, dir))}
                      onDelete={() => updateNested('testimonials', 'items', items.filter((_, i) => i !== idx))}
                    />
                  </View>
                  <View className="flex-row items-center gap-2 mb-2">
                    <TextInput
                      value={t.name || ''}
                      onChangeText={v => {
                        const next = [...items];
                        next[idx] = { ...t, name: v };
                        updateNested('testimonials', 'items', next);
                      }}
                      placeholder="Parent Name"
                      className={`flex-1 rounded-[10px] border px-3 py-1.5 text-[12px] font-bold ${cardSurface} ${colors.text}`}
                    />
                    <TextInput
                      value={t.role || ''}
                      onChangeText={v => {
                        const next = [...items];
                        next[idx] = { ...t, role: v };
                        updateNested('testimonials', 'items', next);
                      }}
                      placeholder="Role / Grade"
                      className={`flex-1 rounded-[10px] border px-3 py-1.5 text-[11px] font-semibold ${cardSurface} ${colors.text}`}
                    />
                  </View>
                  <TextInput
                    value={t.text || ''}
                    onChangeText={v => {
                      const next = [...items];
                      next[idx] = { ...t, text: v };
                      updateNested('testimonials', 'items', next);
                    }}
                    placeholder="Review text..."
                    multiline
                    className={`rounded-[10px] border px-3 py-2 text-[11px] font-medium ${cardSurface} ${colors.text}`}
                  />
                </View>
              ))}
            </SectionCard>
          </View>
        );
      }

      case 'admission': {
        const adm = content.admission || DEFAULT_CONTENT.admission;
        const steps: any[] = Array.isArray(adm.steps) ? adm.steps : [];
        const grades: string[] = Array.isArray(adm.grades) ? adm.grades : [];
        const info: any[] = Array.isArray(adm.info) ? adm.info : [];
        return (
          <View>
            <SectionCard title={`Enrollment Steps (${steps.length})`}>
              {steps.map((st, idx) => (
                <View key={idx} className={`rounded-[14px] border p-3 mb-2.5 ${inputBg}`}>
                  <View className="flex-row items-center justify-between mb-2">
                    <Text className="text-[10px] font-black uppercase tracking-wider" style={{ color: '#9CA3AF' }}>
                      Step {st.step || `0${idx + 1}`}
                    </Text>
                    <OrderControls
                      index={idx}
                      total={steps.length}
                      onMove={dir => updateNested('admission', 'steps', moveArrayItem(steps, idx, dir))}
                    />
                  </View>
                  <View className="flex-row items-center gap-2 mb-1.5">
                    <TextInput
                      value={st.icon || ''}
                      onChangeText={v => {
                        const next = [...steps];
                        next[idx] = { ...st, icon: v };
                        updateNested('admission', 'steps', next);
                      }}
                      className={`w-10 text-center rounded-[8px] border py-1 text-[13px] ${cardSurface} ${colors.text}`}
                    />
                    <TextInput
                      value={st.title || ''}
                      onChangeText={v => {
                        const next = [...steps];
                        next[idx] = { ...st, title: v };
                        updateNested('admission', 'steps', next);
                      }}
                      className={`flex-1 rounded-[8px] border px-2.5 py-1 text-[12px] font-bold ${cardSurface} ${colors.text}`}
                    />
                  </View>
                  <TextInput
                    value={st.desc || ''}
                    onChangeText={v => {
                      const next = [...steps];
                      next[idx] = { ...st, desc: v };
                      updateNested('admission', 'steps', next);
                    }}
                    multiline
                    className={`rounded-[8px] border px-2.5 py-1.5 text-[11px] ${cardSurface} ${colors.text}`}
                  />
                </View>
              ))}
            </SectionCard>

            <SectionCard
              title={`Target Programs (${grades.length})`}
              right={
                <TouchableOpacity
                  onPress={() => updateNested('admission', 'grades', [...grades, 'New Program'])}
                  className="px-3 py-1 rounded-[10px]"
                  style={{ backgroundColor: '#EEF2FF' }}
                >
                  <Text className="text-[10px] font-black uppercase" style={{ color: NAVY }}>+ Add</Text>
                </TouchableOpacity>
              }
            >
              {grades.map((g, idx) => (
                <View key={idx} className="flex-row items-center gap-2 mb-2.5">
                  <TextInput
                    value={g}
                    onChangeText={v => {
                      const next = [...grades];
                      next[idx] = v;
                      updateNested('admission', 'grades', next);
                    }}
                    className={`flex-1 rounded-[12px] border px-3 py-2 text-[12px] font-bold ${inputBg} ${colors.text}`}
                  />
                  <OrderControls
                    index={idx}
                    total={grades.length}
                    onMove={dir => updateNested('admission', 'grades', moveArrayItem(grades, idx, dir))}
                    onDelete={() => updateNested('admission', 'grades', grades.filter((_, i) => i !== idx))}
                  />
                </View>
              ))}
              <Text className={`${labelClass} mt-2`} style={{ color: '#9CA3AF' }}>Admission Banner Image</Text>
              {renderImagePickerBox(adm.image, url => updateNested('admission', 'image', url), 'Update Admission Image')}
            </SectionCard>

            <SectionCard title="Quick Contact Info">
              {info.map((row, idx) => (
                <View key={idx} className="flex-row items-center gap-2 mb-2.5">
                  <TextInput
                    value={row.icon || ''}
                    onChangeText={v => {
                      const next = [...info];
                      next[idx] = { ...row, icon: v };
                      updateNested('admission', 'info', next);
                    }}
                    className={`w-10 text-center rounded-[10px] border py-1.5 text-[13px] ${inputBg} ${colors.text}`}
                  />
                  <TextInput
                    value={row.text || ''}
                    onChangeText={v => {
                      const next = [...info];
                      next[idx] = { ...row, text: v };
                      updateNested('admission', 'info', next);
                    }}
                    className={`flex-1 rounded-[10px] border px-3 py-1.5 text-[12px] font-semibold ${inputBg} ${colors.text}`}
                  />
                  <OrderControls
                    index={idx}
                    total={info.length}
                    onMove={dir => updateNested('admission', 'info', moveArrayItem(info, idx, dir))}
                  />
                </View>
              ))}
            </SectionCard>
          </View>
        );
      }

      case 'enquiry': {
        const enq = content.enquiry || DEFAULT_CONTENT.enquiry;
        const submissions: any[] = Array.isArray(enq.submissions) ? enq.submissions : [];
        const contactInfo: any[] = Array.isArray(enq.contactInfo) ? enq.contactInfo : [];
        const socials: any[] = Array.isArray(enq.socials) ? enq.socials : [];
        return (
          <View>
            <SectionCard title={`Lead Dashboard (${submissions.length})`}>
              <Text className="text-[11px] font-medium mb-3" style={{ color: '#9CA3AF' }}>
                Tap any lead to update status & remarks
              </Text>
              {submissions.length === 0 ? (
                <Text className="text-[12px] font-semibold py-4 text-center" style={{ color: '#9CA3AF' }}>
                  No enquiries submitted yet.
                </Text>
              ) : (
                submissions.map((sub, idx) => (
                  <TouchableOpacity
                    key={sub.id || idx}
                    onPress={() => {
                      setSelectedLead(sub);
                      setLeadStatus(sub.status || 'New');
                      setLeadRemarks(sub.remarks || '');
                    }}
                    className={`rounded-[14px] border p-3 mb-2 flex-row items-center justify-between ${inputBg}`}
                  >
                    <View className="flex-1 mr-2">
                      <Text className={`text-[13px] font-black ${colors.text}`}>{sub.name}</Text>
                      <Text className="text-[11px] font-semibold" style={{ color: '#6B7280' }}>
                        {sub.phone} • {sub.program || sub.subject || 'Enquiry'} • {sub.date || ''}
                      </Text>
                    </View>
                    <View className="flex-row items-center gap-2">
                      <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: '#EEF2FF' }}>
                        <Text className="text-[9px] font-black uppercase" style={{ color: NAVY }}>{sub.status || 'New'}</Text>
                      </View>
                      <TouchableOpacity onPress={() => handleDeleteLead(sub.id)}>
                        <MaterialCommunityIcons name="trash-can-outline" size={16} color="#EF4444" />
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                ))
              )}

              {selectedLead && (
                <View className={`mt-3 p-3.5 rounded-[16px] border ${cardSurface}`}>
                  <Text className={`text-[13px] font-black mb-2 ${colors.text}`}>Update Lead: {selectedLead.name}</Text>
                  <View className="flex-row gap-2 mb-2.5">
                    {['New', 'In Progress', 'Enrolled'].map(st => (
                      <TouchableOpacity
                        key={st}
                        onPress={() => setLeadStatus(st)}
                        className="px-3 py-1.5 rounded-[10px] border"
                        style={{
                          backgroundColor: leadStatus === st ? NAVY : 'transparent',
                          borderColor: leadStatus === st ? NAVY : '#D1D5DB',
                        }}
                      >
                        <Text className="text-[10px] font-black" style={{ color: leadStatus === st ? '#FFF' : colors.text }}>
                          {st}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <TextInput
                    value={leadRemarks}
                    onChangeText={setLeadRemarks}
                    placeholder="Add follow-up remarks..."
                    multiline
                    className={`rounded-[12px] border px-3 py-2 text-[12px] mb-2.5 ${inputBg} ${colors.text}`}
                  />
                  <View className="flex-row gap-2">
                    <TouchableOpacity onPress={() => setSelectedLead(null)} className="flex-1 py-2.5 rounded-[12px] bg-gray-200 items-center">
                      <Text className="text-[11px] font-black text-gray-700">Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleUpdateLead} className="flex-1 py-2.5 rounded-[12px] items-center" style={{ backgroundColor: NAVY }}>
                      <Text className="text-[11px] font-black text-white">Save Lead</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </SectionCard>

            <SectionCard title="Enquiry Contact & Socials">
              {renderImagePickerBox(enq.image, url => updateNested('enquiry', 'image', url), 'Enquiry Banner')}
              <View className="mt-3 gap-2.5">
                {contactInfo.map((c, idx) => (
                  <View key={idx} className="flex-row items-center gap-2">
                    <TextInput
                      value={c.label || ''}
                      onChangeText={v => {
                        const next = [...contactInfo];
                        next[idx] = { ...c, label: v };
                        updateNested('enquiry', 'contactInfo', next);
                      }}
                      className={`w-20 rounded-[10px] border px-2.5 py-1.5 text-[11px] font-bold ${inputBg} ${colors.text}`}
                    />
                    <TextInput
                      value={c.value || ''}
                      onChangeText={v => {
                        const next = [...contactInfo];
                        next[idx] = { ...c, value: v };
                        updateNested('enquiry', 'contactInfo', next);
                      }}
                      className={`flex-1 rounded-[10px] border px-3 py-1.5 text-[11px] font-semibold ${inputBg} ${colors.text}`}
                    />
                    <OrderControls
                      index={idx}
                      total={contactInfo.length}
                      onMove={dir => updateNested('enquiry', 'contactInfo', moveArrayItem(contactInfo, idx, dir))}
                    />
                  </View>
                ))}
                {socials.map((s, idx) => (
                  <View key={idx} className="flex-row items-center gap-2">
                    <Text className="w-20 text-[11px] font-black" style={{ color: NAVY }}>{s.label}</Text>
                    <TextInput
                      value={s.link || ''}
                      onChangeText={v => {
                        const next = [...socials];
                        next[idx] = { ...s, link: v };
                        updateNested('enquiry', 'socials', next);
                      }}
                      className={`flex-1 rounded-[10px] border px-3 py-1.5 text-[11px] font-semibold ${inputBg} ${colors.text}`}
                    />
                    <OrderControls
                      index={idx}
                      total={socials.length}
                      onMove={dir => updateNested('enquiry', 'socials', moveArrayItem(socials, idx, dir))}
                    />
                  </View>
                ))}
              </View>
            </SectionCard>
          </View>
        );
      }

      case 'settings': {
        const settings = content.settings || DEFAULT_CONTENT.settings;
        const seo = settings.seo || {};
        return (
          <View>
            <SectionCard title="Site Identity & Assets">
              <Text className={labelClass} style={{ color: '#9CA3AF' }}>Site Title</Text>
              <TextInput
                value={settings.siteName || ''}
                onChangeText={v => updateNested('settings', 'siteName', v)}
                className={`rounded-[12px] border px-3.5 py-2.5 text-[13px] font-bold mb-3 ${inputBg} ${colors.text}`}
              />
              <Text className={labelClass} style={{ color: '#9CA3AF' }}>Navbar Logo</Text>
              {renderImagePickerBox(settings.logo, url => updateNested('settings', 'logo', url), 'Upload Navbar Logo')}
              <View className="h-3" />
              <Text className={labelClass} style={{ color: '#9CA3AF' }}>Favicon</Text>
              {renderImagePickerBox(settings.favicon, url => updateNested('settings', 'favicon', url), 'Upload Favicon')}
            </SectionCard>

            <SectionCard title="Global SEO Meta">
              <Text className={labelClass} style={{ color: '#9CA3AF' }}>Meta Title</Text>
              <TextInput
                value={seo.metaTitle || ''}
                onChangeText={v => updateNested('settings', 'seo', { ...seo, metaTitle: v })}
                className={`rounded-[12px] border px-3.5 py-2 text-[12px] font-bold mb-2.5 ${inputBg} ${colors.text}`}
              />
              <Text className={labelClass} style={{ color: '#9CA3AF' }}>Meta Description</Text>
              <TextInput
                value={seo.metaDesc || ''}
                onChangeText={v => updateNested('settings', 'seo', { ...seo, metaDesc: v })}
                multiline
                className={`rounded-[12px] border px-3.5 py-2 text-[12px] font-medium mb-2.5 ${inputBg} ${colors.text}`}
              />
              <Text className={labelClass} style={{ color: '#9CA3AF' }}>Keywords</Text>
              <TextInput
                value={seo.keywords || ''}
                onChangeText={v => updateNested('settings', 'seo', { ...seo, keywords: v })}
                className={`rounded-[12px] border px-3.5 py-2 text-[12px] font-medium ${inputBg} ${colors.text}`}
              />
            </SectionCard>
          </View>
        );
      }

      case 'homePopup': {
        const hp = content.homePopup || DEFAULT_CONTENT.homePopup;
        return (
          <SectionCard
            title="Home Screen Pop-up"
            right={
              <Switch value={!!hp.enabled} onValueChange={v => updateNested('homePopup', 'enabled', v)} trackColor={{ true: NAVY }} />
            }
          >
            <Text className={labelClass} style={{ color: '#9CA3AF' }}>Headline</Text>
            <TextInput
              value={hp.title || ''}
              onChangeText={v => updateNested('homePopup', 'title', v)}
              className={`rounded-[12px] border px-3.5 py-2.5 text-[13px] font-bold mb-2.5 ${inputBg} ${colors.text}`}
            />
            <Text className={labelClass} style={{ color: '#9CA3AF' }}>Message</Text>
            <TextInput
              value={hp.desc || ''}
              onChangeText={v => updateNested('homePopup', 'desc', v)}
              multiline
              className={`rounded-[12px] border px-3.5 py-2.5 text-[12px] font-medium mb-2.5 ${inputBg} ${colors.text}`}
            />
            <View className="flex-row gap-2.5 mb-2.5">
              <View className="flex-1">
                <Text className={labelClass} style={{ color: '#9CA3AF' }}>CTA Text</Text>
                <TextInput
                  value={hp.ctaText || ''}
                  onChangeText={v => updateNested('homePopup', 'ctaText', v)}
                  className={`rounded-[12px] border px-3 py-2 text-[12px] font-bold ${inputBg} ${colors.text}`}
                />
              </View>
              <View className="flex-1">
                <Text className={labelClass} style={{ color: '#9CA3AF' }}>CTA Link</Text>
                <TextInput
                  value={hp.ctaLink || ''}
                  onChangeText={v => updateNested('homePopup', 'ctaLink', v)}
                  className={`rounded-[12px] border px-3 py-2 text-[12px] font-bold ${inputBg} ${colors.text}`}
                />
              </View>
            </View>
            <Text className={labelClass} style={{ color: '#9CA3AF' }}>Theme Color</Text>
            <View className="flex-row gap-2.5 mb-3">
              {[
                { key: 'indigo', hex: '#4F46E5' },
                { key: 'yellow', hex: '#FACC15' },
                { key: 'pink', hex: '#E31C78' },
                { key: 'orange', hex: '#F97316' },
              ].map(c => (
                <TouchableOpacity
                  key={c.key}
                  onPress={() => updateNested('homePopup', 'ctaColor', c.key)}
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    backgroundColor: c.hex,
                    borderWidth: hp.ctaColor === c.key ? 3 : 0,
                    borderColor: NAVY,
                  }}
                />
              ))}
            </View>
            <Text className={labelClass} style={{ color: '#9CA3AF' }}>Promo Image</Text>
            {renderImagePickerBox(hp.image, url => updateNested('homePopup', 'image', url), 'Change Popup Image')}
          </SectionCard>
        );
      }

      case 'summerCamp': {
        const sc = content.summerCamp || DEFAULT_CONTENT.summerCamp;
        const hero = sc.hero || {};
        const seo = sc.seo || {};
        const activities: any[] = Array.isArray(sc.activities) ? sc.activities : [];
        const benefits = sc.benefits || { title: 'WHY JOIN OUR SUMMER CAMP?', items: [] };
        return (
          <View>
            <SectionCard title="Summer Camp Hero & SEO">
              <Text className={labelClass} style={{ color: '#9CA3AF' }}>Camp Title</Text>
              <TextInput
                value={hero.title || ''}
                onChangeText={v => updateNested('summerCamp', 'hero', { ...hero, title: v })}
                className={`rounded-[12px] border px-3.5 py-2 text-[13px] font-bold mb-2.5 ${inputBg} ${colors.text}`}
              />
              <Text className={labelClass} style={{ color: '#9CA3AF' }}>Eyebrow</Text>
              <TextInput
                value={hero.eyebrow || ''}
                onChangeText={v => updateNested('summerCamp', 'hero', { ...hero, eyebrow: v })}
                className={`rounded-[12px] border px-3.5 py-2 text-[12px] font-bold mb-2.5 ${inputBg} ${colors.text}`}
              />
              <View className="flex-row gap-2.5 mb-2.5">
                <View className="flex-1">
                  <Text className={labelClass} style={{ color: '#9CA3AF' }}>Date</Text>
                  <TextInput
                    value={hero.date || ''}
                    onChangeText={v => updateNested('summerCamp', 'hero', { ...hero, date: v })}
                    className={`rounded-[12px] border px-3 py-2 text-[12px] font-bold ${inputBg} ${colors.text}`}
                  />
                </View>
                <View className="flex-1">
                  <Text className={labelClass} style={{ color: '#9CA3AF' }}>Age Group</Text>
                  <TextInput
                    value={hero.age || ''}
                    onChangeText={v => updateNested('summerCamp', 'hero', { ...hero, age: v })}
                    className={`rounded-[12px] border px-3 py-2 text-[12px] font-bold ${inputBg} ${colors.text}`}
                  />
                </View>
              </View>
              <Text className={labelClass} style={{ color: '#9CA3AF' }}>SEO Meta Title</Text>
              <TextInput
                value={seo.metaTitle || ''}
                onChangeText={v => updateNested('summerCamp', 'seo', { ...seo, metaTitle: v })}
                className={`rounded-[12px] border px-3.5 py-2 text-[12px] font-semibold ${inputBg} ${colors.text}`}
              />
            </SectionCard>

            <SectionCard
              title={`Camp Activities (${activities.length})`}
              right={
                <TouchableOpacity
                  onPress={() =>
                    updateNested('summerCamp', 'activities', [...activities, { image: '', title: 'New Activity', desc: '' }])
                  }
                  className="px-3 py-1.5 rounded-[10px]"
                  style={{ backgroundColor: '#EEF2FF' }}
                >
                  <Text className="text-[10px] font-black uppercase" style={{ color: NAVY }}>+ Add</Text>
                </TouchableOpacity>
              }
            >
              {activities.map((a, idx) => (
                <View key={idx} className={`rounded-[14px] border p-3 mb-2.5 ${inputBg}`}>
                  <View className="flex-row items-center justify-between mb-2">
                    <Text className="text-[10px] font-black uppercase tracking-wider" style={{ color: '#9CA3AF' }}>
                      Activity Card
                    </Text>
                    <OrderControls
                      index={idx}
                      total={activities.length}
                      onMove={dir => updateNested('summerCamp', 'activities', moveArrayItem(activities, idx, dir))}
                      onDelete={() => updateNested('summerCamp', 'activities', activities.filter((_, i) => i !== idx))}
                    />
                  </View>
                  <TextInput
                    value={a.title || ''}
                    onChangeText={v => {
                      const next = [...activities];
                      next[idx] = { ...a, title: v };
                      updateNested('summerCamp', 'activities', next);
                    }}
                    placeholder="Activity Title"
                    className={`rounded-[10px] border px-3 py-1.5 text-[12px] font-bold mb-2 ${cardSurface} ${colors.text}`}
                  />
                  <TextInput
                    value={a.desc || ''}
                    onChangeText={v => {
                      const next = [...activities];
                      next[idx] = { ...a, desc: v };
                      updateNested('summerCamp', 'activities', next);
                    }}
                    placeholder="Activity description"
                    multiline
                    className={`rounded-[10px] border px-3 py-2 text-[11px] mb-2 ${cardSurface} ${colors.text}`}
                  />
                  {renderImagePickerBox(a.image, url => {
                    const next = [...activities];
                    next[idx] = { ...a, image: url };
                    updateNested('summerCamp', 'activities', next);
                  }, 'Activity Photo')}
                </View>
              ))}
            </SectionCard>

            <SectionCard
              title={`Camp Benefits (${(benefits.items || []).length})`}
              right={
                <TouchableOpacity
                  onPress={() => updateNested('summerCamp', 'benefits', { ...benefits, items: [...(benefits.items || []), 'New Benefit'] })}
                  className="px-3 py-1 rounded-[10px]"
                  style={{ backgroundColor: '#EEF2FF' }}
                >
                  <Text className="text-[10px] font-black uppercase" style={{ color: NAVY }}>+ Add</Text>
                </TouchableOpacity>
              }
            >
              {(benefits.items || []).map((b: string, idx: number) => (
                <View key={idx} className="flex-row items-center gap-2 mb-2.5">
                  <TextInput
                    value={b}
                    onChangeText={v => {
                      const next = [...(benefits.items || [])];
                      next[idx] = v;
                      updateNested('summerCamp', 'benefits', { ...benefits, items: next });
                    }}
                    className={`flex-1 rounded-[10px] border px-3 py-1.5 text-[12px] font-semibold ${inputBg} ${colors.text}`}
                  />
                  <OrderControls
                    index={idx}
                    total={(benefits.items || []).length}
                    onMove={dir =>
                      updateNested('summerCamp', 'benefits', {
                        ...benefits,
                        items: moveArrayItem(benefits.items || [], idx, dir),
                      })
                    }
                    onDelete={() =>
                      updateNested('summerCamp', 'benefits', {
                        ...benefits,
                        items: (benefits.items || []).filter((_: any, i: number) => i !== idx),
                      })
                    }
                  />
                </View>
              ))}
            </SectionCard>
          </View>
        );
      }

      case 'footer': {
        const ft = content.footer || DEFAULT_CONTENT.footer;
        const events: string[] = Array.isArray(ft.schoolEvents) ? ft.schoolEvents : [];
        const contact = ft.contact || {};
        return (
          <View>
            <SectionCard
              title={`School Events Links (${events.length})`}
              right={
                <TouchableOpacity
                  onPress={() => updateNested('footer', 'schoolEvents', [...events, 'New Event'])}
                  className="px-3 py-1 rounded-[10px]"
                  style={{ backgroundColor: '#EEF2FF' }}
                >
                  <Text className="text-[10px] font-black uppercase" style={{ color: NAVY }}>+ Add</Text>
                </TouchableOpacity>
              }
            >
              {events.map((ev, idx) => (
                <View key={idx} className="flex-row items-center gap-2 mb-2.5">
                  <TextInput
                    value={ev}
                    onChangeText={v => {
                      const next = [...events];
                      next[idx] = v;
                      updateNested('footer', 'schoolEvents', next);
                    }}
                    className={`flex-1 rounded-[12px] border px-3 py-2 text-[12px] font-bold ${inputBg} ${colors.text}`}
                  />
                  <OrderControls
                    index={idx}
                    total={events.length}
                    onMove={dir => updateNested('footer', 'schoolEvents', moveArrayItem(events, idx, dir))}
                    onDelete={() => updateNested('footer', 'schoolEvents', events.filter((_, i) => i !== idx))}
                  />
                </View>
              ))}
            </SectionCard>

            <SectionCard title="Footer Quick Contact">
              <Text className={labelClass} style={{ color: '#9CA3AF' }}>Email</Text>
              <TextInput
                value={contact.email || ''}
                onChangeText={v => updateNested('footer', 'contact', { ...contact, email: v })}
                className={`rounded-[12px] border px-3.5 py-2 text-[12px] font-bold mb-2.5 ${inputBg} ${colors.text}`}
              />
              <Text className={labelClass} style={{ color: '#9CA3AF' }}>Phone</Text>
              <TextInput
                value={contact.phone || ''}
                onChangeText={v => updateNested('footer', 'contact', { ...contact, phone: v })}
                className={`rounded-[12px] border px-3.5 py-2 text-[12px] font-bold mb-2.5 ${inputBg} ${colors.text}`}
              />
              <Text className={labelClass} style={{ color: '#9CA3AF' }}>Address</Text>
              <TextInput
                value={contact.address || ''}
                onChangeText={v => updateNested('footer', 'contact', { ...contact, address: v })}
                multiline
                className={`rounded-[12px] border px-3.5 py-2 text-[12px] font-medium ${inputBg} ${colors.text}`}
              />
            </SectionCard>
          </View>
        );
      }

      case 'musicPlayer': {
        const mp = content.musicPlayer || DEFAULT_CONTENT.musicPlayer;
        return (
          <SectionCard
            title="Background Music Player"
            right={
              <Switch value={!!mp.enabled} onValueChange={v => updateNested('musicPlayer', 'enabled', v)} trackColor={{ true: NAVY }} />
            }
          >
            <View className="flex-row items-center justify-between mb-4">
              <Text className={`text-[12px] font-bold ${colors.text}`}>Autoplay on Load</Text>
              <Switch value={!!mp.autoplay} onValueChange={v => updateNested('musicPlayer', 'autoplay', v)} trackColor={{ true: NAVY }} />
            </View>
            <Text className={labelClass} style={{ color: '#9CA3AF' }}>Audio File URL (.m4a, .mp3)</Text>
            <TextInput
              value={mp.audioUrl || ''}
              onChangeText={v => updateNested('musicPlayer', 'audioUrl', v)}
              placeholder="./bg_music.m4a or https://..."
              className={`rounded-[12px] border px-3.5 py-2.5 text-[12px] font-bold ${inputBg} ${colors.text}`}
            />
          </SectionCard>
        );
      }
    }
  };

  const activeMeta = SECTIONS.find(s => s.id === activeSection) || SECTIONS[0];

  return (
    <View className="flex-1" style={{ backgroundColor: isDark ? '#1E293B' : '#FAFAF8' }}>
      <AuroraBackground />

      <View className="flex-1">
        {/* Compact Header */}
        <View style={{ paddingTop: Math.max(insets.top, 16) }} className="px-4 pb-3">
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
                <View className="flex-row items-center">
                  <Text className="text-[9px] font-bold uppercase tracking-[1.5px]" style={{ color: '#9CA3AF' }}>
                    Website Control
                  </Text>
                  <TouchableOpacity
                    onPress={() => setActiveSection('traffic')}
                    className="ml-2 px-2 py-0.5 rounded-full flex-row items-center"
                    style={{ backgroundColor: '#DCFCE7' }}
                  >
                    <Text className="text-[8px] font-black uppercase" style={{ color: '#15803D' }}>
                      {trafficStats.today_visitors ?? 0} Today · {trafficStats.total_views ?? 0} Views
                    </Text>
                  </TouchableOpacity>
                </View>
                <Text className="text-[20px] font-black tracking-tight" style={{ color: isDark ? '#FFF' : NAVY }} numberOfLines={1}>
                  Website CMS
                </Text>
              </View>
            </View>

            <View className={`w-11 h-11 rounded-[15px] items-center justify-center border ${cardSurface}`}>
              <Image source={require('../../assets/icons/painting.webp')} style={{ width: 24, height: 24 }} resizeMode="contain" />
            </View>
          </View>

          {/* 14 Section Tabs */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-3.5">
            <View className="flex-row gap-2 pb-0.5">
              {SECTIONS.map((sec) => {
                const active = activeSection === sec.id;
                return (
                  <TouchableOpacity
                    key={sec.id}
                    onPress={() => setActiveSection(sec.id)}
                    activeOpacity={0.85}
                    className="px-3.5 py-2 rounded-[12px] border flex-row items-center"
                    style={{
                      backgroundColor: active ? NAVY : isDark ? '#1E293B' : '#FFF',
                      borderColor: active ? NAVY : isDark ? '#374151' : '#E5E7EB',
                    }}
                  >
                    <MaterialCommunityIcons name={sec.icon} size={14} color={active ? '#FFF' : isDark ? '#D1D5DB' : NAVY} />
                    <Text className="text-[11px] font-black ml-1.5" style={{ color: active ? '#FFF' : isDark ? '#E5E7EB' : '#374151' }}>
                      {sec.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          {/* Active Section Banner */}
          <View
            className={`mt-3 px-3.5 py-2.5 rounded-[14px] border flex-row items-center justify-between ${cardSurface}`}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-8 h-8 rounded-[10px] items-center justify-center mr-2.5" style={{ backgroundColor: '#EEF2FF' }}>
                <MaterialCommunityIcons name={activeMeta.icon} size={16} color={NAVY} />
              </View>
              <View className="flex-1">
                <Text className={`text-[12px] font-black ${colors.text}`}>{activeMeta.label}</Text>
                <Text className="text-[10px] font-medium" style={{ color: '#9CA3AF' }} numberOfLines={1}>
                  {activeMeta.subtitle}
                </Text>
              </View>
            </View>
            <View className="px-2 py-1 rounded-[8px]" style={{ backgroundColor: '#FEF3C7' }}>
              <Text className="text-[9px] font-black uppercase" style={{ color: '#B45309' }}>
                Use ↑↓ Order
              </Text>
            </View>
          </View>
        </View>

        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color={NAVY} />
            <Text className="text-[11px] font-bold uppercase tracking-widest mt-3" style={{ color: '#9CA3AF' }}>
              Syncing Website CMS...
            </Text>
          </View>
        ) : (
          <ScrollView
            className="flex-1 px-4"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingTop: 4, paddingBottom: 32 }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true);
                  fetchSiteContent();
                }}
                colors={[NAVY]}
              />
            }
          >
            {renderSectionBody()}

            {/* Publish Section Button (hidden on Traffic tab) */}
            {activeSection !== 'traffic' && (
              <TouchableOpacity
                onPress={() => saveSection(activeSection)}
                disabled={saving}
                activeOpacity={0.85}
                className="mt-2 py-4 rounded-[18px] items-center justify-center flex-row shadow-sm"
                style={{ backgroundColor: NAVY }}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <>
                    <MaterialCommunityIcons name="check-decagram" size={18} color={AMBER} />
                    <Text className="text-white text-[13px] font-black uppercase tracking-wider ml-2">
                      Publish {activeMeta.label}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </ScrollView>
        )}
      </View>

      {/* Saved / Already Uploaded Media Library Modal */}
      <Modal
        visible={mediaModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setMediaModalVisible(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' }}>
          <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={() => setMediaModalVisible(false)} />
          <View
            className={`${isDark ? 'bg-[#111827] border-gray-800' : 'bg-white border-gray-100'} rounded-t-[26px] border-t px-5 pt-2.5 pb-7`}
            style={{ maxHeight: '72%' }}
          >
            <View className="items-center mb-3">
              <View className={`w-9 h-1 rounded-full ${isDark ? 'bg-gray-700' : 'bg-gray-300'}`} />
            </View>
            <View className={`flex-row items-center justify-between pb-3 mb-3 border-b ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
              <View>
                <Text className={`text-[15px] font-black ${isDark ? 'text-white' : 'text-[#1E3A8A]'}`}>
                  Uploaded Media ({mediaLibrary.length})
                </Text>
                <Text className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#9CA3AF' }}>
                  Tap any existing image from backend
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setMediaModalVisible(false)}
                className={`w-8 h-8 rounded-full items-center justify-center ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}
              >
                <MaterialCommunityIcons name="close" size={16} color={isDark ? '#E5E7EB' : '#4B5563'} />
              </TouchableOpacity>
            </View>

            {mediaLibrary.length === 0 ? (
              <View className="py-8 items-center">
                <MaterialCommunityIcons name="image-off-outline" size={30} color="#9CA3AF" />
                <Text className="text-[12px] font-bold mt-2" style={{ color: '#9CA3AF' }}>
                  No uploaded images found on backend yet.
                </Text>
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View className="flex-row flex-wrap justify-between">
                  {mediaLibrary.map((m, idx) => (
                    <TouchableOpacity
                      key={m.name || idx}
                      onPress={() => {
                        if (mediaTargetCallback) {
                          mediaTargetCallback(m.url);
                        }
                        setMediaModalVisible(false);
                      }}
                      className={`w-[31.5%] rounded-[14px] border overflow-hidden mb-2.5 ${cardSurface}`}
                    >
                      <Image source={{ uri: resolveCmsImageUrl(m.url) }} style={{ width: '100%', height: 84, backgroundColor: '#EEF2FF' }} resizeMode="cover" />
                      <Text className={`text-[9px] font-bold px-1.5 py-1 ${colors.text}`} numberOfLines={1}>
                        {m.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

import React, { useState } from 'react';
import { View, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Text, TextInput } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import Card from '../../components/ui/Card';
import ScreenHeader from '../../components/ui/ScreenHeader';
import SectionHeader from '../../components/ui/SectionHeader';
import StickerIcon from '../../components/ui/StickerIcon';
import AuroraBackground from '../../components/ui/AuroraBackground';
import { palette, fontSize } from '../../components/ui/tokens';

interface NavigationProps {
  navigate: (screen: string) => void;
  goBack: () => void;
}

interface ParentMessagesScreenProps {
  navigation: NavigationProps;
}

const DISCUSSION = require('../../assets/icons/discussion (1).webp');
const FAMILY = require('../../assets/icons/family.webp');
const CUSTOMER = require('../../assets/icons/customer.webp');

export default function ParentMessagesScreen({ navigation }: ParentMessagesScreenProps) {
  const { colors, theme } = useTheme();
  const [showCompose, setShowCompose] = useState(false);
  const [message, setMessage] = useState('');
  const [selectedParent, setSelectedParent] = useState('');

  const parents = [
    { id: '1', name: 'Mr. John Doe', student: 'John Doe Jr.', lastMessage: 'Thank you for the update' },
    { id: '2', name: 'Mrs. Jane Smith', student: 'Sarah Smith', lastMessage: 'When is the next exam?' },
    { id: '3', name: 'Mr. Mike Johnson', student: 'Emily Johnson', lastMessage: 'Received' },
  ];

  const handleSend = () => {
    if (!message) { Alert.alert('Empty Message', 'Please type a message'); return; }
    Alert.alert('Success', 'Message sent successfully!');
    setMessage('');
    setShowCompose(false);
  };

  if (showCompose) {
    return (
      <SafeAreaView className="flex-1" style={{ backgroundColor: theme === 'dark' ? colors.backgroundHex : '#FAFAF8' }}>
        <AuroraBackground />
        <View className={`${colors.surface} px-6 py-4 flex-row items-center border-b border-[#F1F5F9]`}>
          <TouchableOpacity onPress={() => setShowCompose(false)} className="w-11 h-11 rounded-[15px] items-center justify-center" style={{ backgroundColor: '#EEF2FF' }} activeOpacity={0.7}>
            <MaterialCommunityIcons name="arrow-left" size={22} color={palette.navy} />
          </TouchableOpacity>
          <Text className={`text-[14px] font-black ${colors.text} ml-2`}>New Message</Text>
        </View>

        <ScrollView className="flex-1 px-6 py-5" keyboardShouldPersistTaps="always">
          <Card>
            <SectionHeader title="Select Parent" />
            <View className="mb-4">
              {parents.map((parent) => (
                <TouchableOpacity key={parent.id} onPress={() => setSelectedParent(parent.id)} className={`${selectedParent === parent.id ? 'bg-[#1E3A8A]' : theme === 'dark' ? 'bg-gray-700' : 'bg-[#F8FAFC]'} p-3 rounded-[14px] mb-2 flex-row items-center`} activeOpacity={0.8}>
                  <StickerIcon source={CUSTOMER} box={32} size={18} tint={selectedParent === parent.id ? 'rgba(255,255,255,0.2)' : '#EEF2FF'} />
                  <Text className={`font-bold ml-2 ${selectedParent === parent.id ? 'text-white' : colors.text}`} style={{ fontSize: fontSize.small }} numberOfLines={1}>
                    {parent.name} ({parent.student})
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <SectionHeader title="Message" />
            <View className="mb-4">
              <TextInput
                className={`${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-[#E5E7EB] text-gray-900'} border rounded-[16px] px-4 py-3 font-bold text-[13px]`}
                placeholder="Type your message..."
                placeholderTextColor={theme === 'dark' ? '#9CA3AF' : '#6B7280'}
                multiline numberOfLines={6} textAlignVertical="top" value={message} onChangeText={setMessage}
              />
            </View>

            <TouchableOpacity onPress={handleSend} className="rounded-[16px] py-4 items-center" style={{ backgroundColor: palette.navy }} activeOpacity={0.85}>
              <Text className="text-white font-black" style={{ fontSize: fontSize.small }}>Send Message</Text>
            </TouchableOpacity>
          </Card>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: theme === 'dark' ? colors.backgroundHex : '#FAFAF8' }}>
      <AuroraBackground />
      <ScreenHeader
        eyebrow="Parents"
        title="Messages"
        right={
          <View className="flex-row items-center">
            <TouchableOpacity onPress={() => navigation.goBack()} className={`w-14 h-14 rounded-[18px] items-center justify-center border mr-2 ${colors.surface} border-[#E5E7EB]`} activeOpacity={0.7}>
              <MaterialCommunityIcons name="arrow-left" size={24} color={theme === 'dark' ? '#FFF' : palette.navy} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setShowCompose(true)} className="w-11 h-11 rounded-[15px] items-center justify-center mr-1" style={{ backgroundColor: palette.navy }} activeOpacity={0.85}>
              <MaterialCommunityIcons name="plus" size={22} color="white" />
            </TouchableOpacity>
            <StickerIcon source={DISCUSSION} box={48} size={30} tint="#EEF2FF" />
          </View>
        }
      />

      <ScrollView className="flex-1 px-6" showsVerticalScrollIndicator={false}>
        {parents.map((parent) => (
          <Card key={parent.id} className="mb-3">
            <View className="flex-row items-center">
              <StickerIcon source={FAMILY} box={44} size={24} tint="#EEF2FF" />
              <View className="flex-1 ml-3 mr-2">
                <Text className={`font-black ${colors.text} tracking-tight`} style={{ fontSize: fontSize.body }} numberOfLines={1}>{parent.name}</Text>
                <Text className={`${colors.textSecondary}`} style={{ fontSize: fontSize.tiny }} numberOfLines={1}>Parent of {parent.student}</Text>
                <Text className={`${colors.textTertiary}`} style={{ fontSize: fontSize.small }} numberOfLines={1}>{parent.lastMessage}</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={20} color={theme === 'dark' ? '#9CA3AF' : palette.chevron} />
            </View>
          </Card>
        ))}
        <View className="h-28" />
      </ScrollView>
    </SafeAreaView>
  );
}

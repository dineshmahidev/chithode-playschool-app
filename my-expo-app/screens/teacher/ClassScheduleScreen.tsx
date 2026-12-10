import React from 'react';
import { View, ScrollView, TouchableOpacity } from 'react-native';
import { Text } from '../../components/ui/AppText';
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

interface ClassScheduleScreenProps {
  navigation: NavigationProps;
}

const CALENDAR = require('../../assets/icons/calendar.webp');
const NOTE_BOOK = require('../../assets/icons/note-book.webp');

export default function ClassScheduleScreen({ navigation }: ClassScheduleScreenProps) {
  const { colors, theme } = useTheme();

  const schedule = [
    { id: '1', time: '08:00 - 09:00', class: '10-A', subject: 'Mathematics', room: 'Room 101' },
    { id: '2', time: '09:00 - 10:00', class: '10-B', subject: 'Mathematics', room: 'Room 102' },
    { id: '3', time: '10:30 - 11:30', class: '9-A', subject: 'Algebra', room: 'Room 101' },
    { id: '4', time: '11:30 - 12:30', class: '9-B', subject: 'Algebra', room: 'Room 102' },
    { id: '5', time: '14:00 - 15:00', class: '8-A', subject: 'Basic Math', room: 'Room 103' },
  ];

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: theme === 'dark' ? colors.backgroundHex : '#FAFAF8' }}>
      <AuroraBackground />
      <ScreenHeader
        eyebrow="Schedule"
        title="Class Schedule"
        right={
          <View className="flex-row items-center">
            <TouchableOpacity onPress={() => navigation.goBack()} className={`w-14 h-14 rounded-[18px] items-center justify-center border mr-2 ${colors.surface} border-[#E5E7EB]`} activeOpacity={0.7}>
              <MaterialCommunityIcons name="arrow-left" size={24} color={theme === 'dark' ? '#FFF' : palette.navy} />
            </TouchableOpacity>
            <StickerIcon source={CALENDAR} box={48} size={30} tint="#EEF2FF" />
          </View>
        }
      />

      <ScrollView className="flex-1 px-6" showsVerticalScrollIndicator={false}>
        <SectionHeader title="Today's Classes" />

        {schedule.map((item) => (
          <Card key={item.id} className="mb-3">
            <View className="flex-row items-center mb-2">
              <StickerIcon source={NOTE_BOOK} box={44} size={24} tint="#FEF3C7" />
              <View className="flex-1 ml-3 mr-2">
                <Text className={`font-black ${colors.text} tracking-tight`} style={{ fontSize: fontSize.body }} numberOfLines={1}>{item.subject}</Text>
                <Text className={`${colors.textSecondary}`} style={{ fontSize: fontSize.tiny }}>Class {item.class}</Text>
              </View>
            </View>
            <View className="flex-row items-center justify-between mt-1">
              <View className="flex-row items-center">
                <MaterialCommunityIcons name="map-marker" size={14} color={theme === 'dark' ? '#9CA3AF' : palette.muted} />
                <Text className={`${colors.textTertiary}`} style={{ fontSize: fontSize.small }} numberOfLines={1}>{item.room}</Text>
              </View>
              <Text className={`${colors.textTertiary} font-bold`} style={{ fontSize: fontSize.small }}>{item.time}</Text>
            </View>
          </Card>
        ))}
        <View className="h-28" />
      </ScrollView>
    </SafeAreaView>
  );
}

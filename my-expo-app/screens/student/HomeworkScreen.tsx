import React from 'react';
import { View, ScrollView, TouchableOpacity } from 'react-native';
import { Text } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import Card from '../../components/ui/Card';
import ScreenHeader from '../../components/ui/ScreenHeader';
import StickerIcon from '../../components/ui/StickerIcon';
import AuroraBackground from '../../components/ui/AuroraBackground';
import { palette, fontSize } from '../../components/ui/tokens';

interface NavigationProps {
  navigate: (screen: string) => void;
  goBack: () => void;
}

interface HomeworkScreenProps {
  navigation: NavigationProps;
}

const NOTE_BOOK = require('../../assets/icons/note-book.webp');

export default function HomeworkScreen({ navigation }: HomeworkScreenProps) {
  const { colors, theme } = useTheme();

  const homeworkList = [
    {
      id: '1',
      subject: 'Mathematics',
      title: 'Chapter 5 - Algebra',
      description: 'Complete exercises 1-10 on page 45',
      dueDate: '2024-02-20',
      status: 'pending',
      priority: 'high',
    },
    {
      id: '2',
      subject: 'Science',
      title: 'Lab Report',
      description: 'Write a report on the photosynthesis experiment',
      dueDate: '2024-02-22',
      status: 'pending',
      priority: 'medium',
    },
    {
      id: '3',
      subject: 'English',
      title: 'Essay Writing',
      description: 'Write a 500-word essay on "My Future Goals"',
      dueDate: '2024-02-18',
      status: 'completed',
      priority: 'low',
    },
  ];

  const getPriorityStyle = (priority: string) => {
    switch (priority) {
      case 'high': return { bg: '#FEE2E2', ink: '#991B1B' };
      case 'medium': return { bg: '#FEF3C7', ink: '#92400E' };
      case 'low': return { bg: '#DCFCE7', ink: '#166534' };
      default: return { bg: '#F1F5F9', ink: '#475569' };
    }
  };

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: theme === 'dark' ? colors.backgroundHex : '#FAFAF8' }}>
      <AuroraBackground />
      <ScreenHeader
        eyebrow="Assignments"
        title="My Homework"
        subtitle="Pending tasks"
        right={
          <View className="flex-row items-center">
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              className="w-14 h-14 rounded-[18px] items-center justify-center border mr-2"
              style={{ backgroundColor: palette.surface, borderColor: palette.border }}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="arrow-left" size={24} color={palette.navy} />
            </TouchableOpacity>
            <StickerIcon source={NOTE_BOOK} box={48} size={30} tint="#EEF2FF" />
          </View>
        }
      />

      <ScrollView className="flex-1 px-6" showsVerticalScrollIndicator={false}>
        {homeworkList.map((homework) => {
          const p = getPriorityStyle(homework.priority);
          return (
            <Card key={homework.id} className="mb-3">
              <View className="flex-row items-start justify-between mb-2">
                <View className="flex-1 mr-3">
                  <View className="flex-row items-center mb-1.5">
                    <View className="px-2.5 py-1 rounded-full mr-2" style={{ backgroundColor: p.bg }}>
                      <Text className="font-black uppercase" style={{ color: p.ink, fontSize: fontSize.micro }}>{homework.priority}</Text>
                    </View>
                    {homework.status === 'completed' && (
                      <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: '#DCFCE7' }}>
                        <Text className="font-black uppercase" style={{ color: '#166534', fontSize: fontSize.micro }}>Done</Text>
                      </View>
                    )}
                  </View>
                  <Text className="uppercase tracking-widest" style={{ color: colors.textSecondary, fontSize: fontSize.micro }}>
                    {homework.subject}
                  </Text>
                  <Text className="font-black tracking-tight mt-1" style={{ color: palette.ink, fontSize: fontSize.body }}>{homework.title}</Text>
                  <Text className="mt-1" style={{ color: colors.textSecondary, fontSize: fontSize.small }}>{homework.description}</Text>
                  <View className="flex-row items-center mt-2">
                    <StickerIcon source={require('../../assets/icons/calendar.webp')} box={22} size={14} tint="#FEF3C7" />
                    <Text className="ml-1.5" style={{ color: colors.textTertiary, fontSize: fontSize.tiny }}>Due: {homework.dueDate}</Text>
                  </View>
                </View>
              </View>

              {homework.status === 'pending' && (
                <TouchableOpacity
                  className="rounded-[16px] py-3 items-center mt-1"
                  style={{ backgroundColor: palette.navy }}
                  activeOpacity={0.85}
                >
                  <Text className="text-white font-black" style={{ fontSize: fontSize.small }}>Mark as Complete</Text>
                </TouchableOpacity>
              )}
            </Card>
          );
        })}

        <View className="h-28" />
      </ScrollView>
    </SafeAreaView>
  );
}

import React from 'react';
import { View, ScrollView, TouchableOpacity } from 'react-native';
import { Text } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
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

interface RewardsScreenProps {
  navigation: NavigationProps;
}

const STICKER = {
  star: require('../../assets/icons/exam-results.webp'),
  book: require('../../assets/icons/note-book.webp'),
  calendar: require('../../assets/icons/calendar.webp'),
  team: require('../../assets/icons/team.webp'),
  art: require('../../assets/icons/painting.webp'),
  sport: require('../../assets/icons/player.webp'),
  good: require('../../assets/icons/family.webp'),
  lunch: require('../../assets/icons/kindergarten.webp'),
};

export default function RewardsScreen({ navigation }: RewardsScreenProps) {
  const { user } = useAuth();
  const { colors, theme } = useTheme();

  const totalPoints = 850;
  const level = 5;
  const nextLevelPoints = 1000;
  const progressPercentage = (totalPoints / nextLevelPoints) * 100;

  const achievements = [
    { id: '1', title: 'Perfect Week', sticker: STICKER.star, earned: true, points: 100 },
    { id: '2', title: 'Homework Hero', sticker: STICKER.book, earned: true, points: 50 },
    { id: '3', title: 'Attendance Star', sticker: STICKER.calendar, earned: true, points: 75 },
    { id: '4', title: 'Good Behavior', sticker: STICKER.good, earned: true, points: 50 },
    { id: '5', title: 'Art Master', sticker: STICKER.art, earned: false, points: 100 },
    { id: '6', title: 'Sports Champion', sticker: STICKER.sport, earned: false, points: 100 },
  ];

  const recentRewards = [
    { id: '1', title: 'Completed all homework', points: 50, date: 'Today', sticker: STICKER.book },
    { id: '2', title: 'Perfect attendance this week', points: 75, date: 'Yesterday', sticker: STICKER.calendar },
    { id: '3', title: 'Helped a classmate', points: 25, date: '2 days ago', sticker: STICKER.good },
  ];

  const prizes = [
    { id: '1', title: 'Extra Playtime', points: 200, sticker: STICKER.sport, available: true },
    { id: '2', title: 'Sticker Pack', points: 150, sticker: STICKER.art, available: true },
    { id: '3', title: 'Homework Pass', points: 500, sticker: STICKER.book, available: true },
    { id: '4', title: 'Special Lunch', points: 300, sticker: STICKER.lunch, available: false },
  ];

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: theme === 'dark' ? colors.backgroundHex : '#FAFAF8' }}>
      <AuroraBackground />
      <ScreenHeader
        eyebrow="Rewards"
        title="My Rewards"
        subtitle="Points & achievements"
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
            <StickerIcon source={STICKER.star} box={48} size={30} tint="#FEF3C7" />
          </View>
        }
      />

      <ScrollView className="flex-1 px-6" showsVerticalScrollIndicator={false}>
        {/* Points & Level Card */}
        <Card className="mb-5">
          <View className="flex-row items-center justify-between mb-3">
            <View>
              <Text className="uppercase font-bold tracking-widest" style={{ color: colors.textSecondary, fontSize: fontSize.small }}>
                Total Points
              </Text>
              <Text className="font-black mt-1" style={{ color: palette.navy, fontSize: 32 }}>{totalPoints}</Text>
            </View>
            <View className="items-center">
              <View className="w-16 h-16 rounded-full items-center justify-center" style={{ backgroundColor: palette.amberSoft, borderWidth: 3, borderColor: palette.amber }}>
                <Text className="font-black" style={{ color: palette.amberInk, fontSize: fontSize.title }}>{level}</Text>
              </View>
              <Text className="mt-1 font-bold" style={{ color: colors.textTertiary, fontSize: fontSize.micro }}>Level</Text>
            </View>
          </View>

          {/* Progress to Next Level */}
          <View className="mt-2">
            <View className="flex-row justify-between mb-1.5">
              <Text className="font-bold" style={{ color: colors.textSecondary, fontSize: fontSize.tiny }}>Next Level Progress</Text>
              <Text className="font-bold" style={{ color: colors.textSecondary, fontSize: fontSize.tiny }}>{totalPoints}/{nextLevelPoints}</Text>
            </View>
            <View className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: theme === 'dark' ? '#374151' : '#E5E7EB' }}>
              <View className="h-full rounded-full" style={{ width: `${progressPercentage}%`, backgroundColor: palette.navy }} />
            </View>
          </View>
        </Card>

        {/* Achievements */}
        <SectionHeader title="Achievements" />
        <View className="flex-row flex-wrap justify-between mb-5">
          {achievements.map((achievement) => (
            <Card key={achievement.id} className={`mb-3 w-[48%] ${!achievement.earned ? 'opacity-50' : ''}`}>
              <StickerIcon source={achievement.sticker} box={44} size={26} tint={achievement.earned ? '#FEF3C7' : '#F1F5F9'} />
              <Text className="font-black mt-2" style={{ color: palette.ink, fontSize: fontSize.small }} numberOfLines={1}>{achievement.title}</Text>
              <View className="flex-row items-center mt-1">
                <MaterialCommunityIcons name="star" size={12} color={palette.amber} />
                <Text className="ml-1 font-bold" style={{ color: colors.textSecondary, fontSize: fontSize.tiny }}>{achievement.points} pts</Text>
              </View>
            </Card>
          ))}
        </View>

        {/* Recent Rewards */}
        <SectionHeader title="Recent Rewards" />
        {recentRewards.map((reward) => (
          <Card key={reward.id} className="mb-3">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center flex-1 mr-2">
                <StickerIcon source={reward.sticker} box={44} size={24} tint="#DCFCE7" />
                <View className="flex-1 ml-3">
                  <Text className="font-black" style={{ color: palette.ink, fontSize: fontSize.small }} numberOfLines={1}>{reward.title}</Text>
                  <Text style={{ color: colors.textSecondary, fontSize: fontSize.tiny }}>{reward.date}</Text>
                </View>
              </View>
              <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: '#EEF2FF' }}>
                <Text className="font-black" style={{ color: palette.navy, fontSize: fontSize.small }}>+{reward.points}</Text>
              </View>
            </View>
          </Card>
        ))}

        {/* Prize Shop */}
        <SectionHeader title="Prize Shop" />
        {prizes.map((prize) => (
          <TouchableOpacity key={prize.id} activeOpacity={0.85} disabled={!prize.available} className={!prize.available ? 'opacity-50' : ''}>
            <Card className="mb-3">
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center flex-1 mr-2">
                  <StickerIcon source={prize.sticker} box={44} size={26} tint="#FEF3C7" />
                  <View className="flex-1 ml-3">
                    <Text className="font-black" style={{ color: palette.ink, fontSize: fontSize.small }} numberOfLines={1}>{prize.title}</Text>
                    <View className="flex-row items-center mt-1">
                      <MaterialCommunityIcons name="star" size={12} color={palette.amber} />
                      <Text className="ml-1 font-bold" style={{ color: colors.textSecondary, fontSize: fontSize.tiny }}>{prize.points} points</Text>
                    </View>
                  </View>
                </View>
                <View className="px-3 py-1.5 rounded-full" style={{ backgroundColor: prize.available ? palette.navy : '#9CA3AF' }}>
                  <Text className="text-white font-black" style={{ fontSize: fontSize.tiny }}>{prize.available ? 'Redeem' : 'Locked'}</Text>
                </View>
              </View>
            </Card>
          </TouchableOpacity>
        ))}

        <View className="h-28" />
      </ScrollView>
    </SafeAreaView>
  );
}

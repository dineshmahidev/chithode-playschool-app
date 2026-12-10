import React from 'react';
import { View, ScrollView, TouchableOpacity, Linking, Alert } from 'react-native';
import { Text } from '../../components/ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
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

interface EmergencyContactScreenProps {
  navigation: NavigationProps;
}

const SCHOOL_OFFICE = '9787751430';
const CORRESPONDENT_NUMBER = '9500553568';

const CUSTOMER = require('../../assets/icons/customer.webp');
const FAMILY = require('../../assets/icons/family.webp');
const TEAM = require('../../assets/icons/team.webp');
const KINDERGARTEN = require('../../assets/icons/kindergarten.webp');
const DOCTOR = require('../../assets/icons/doctor.webp');

export default function EmergencyContactScreen({ navigation }: EmergencyContactScreenProps) {
  const { colors, theme } = useTheme();
  const { user } = useAuth();

  const emergencyContacts = [
    { id: '1', name: 'Father', relation: 'Parent', phone: user?.fatherPhone || '', sticker: CUSTOMER, tint: '#DBEAFE' },
    { id: '2', name: 'Mother', relation: 'Parent', phone: user?.motherPhone || '', sticker: FAMILY, tint: '#FEF3C7' },
    ...(user?.guardianPhone || user?.parentName
      ? [{ id: 'guardian', name: user?.parentName || 'Guardian', relation: user?.guardianRelation || 'Guardian', phone: user?.guardianPhone || '', sticker: TEAM, tint: '#EEF2FF' }]
      : []),
    { id: 'correspondent', name: 'Correspondent', relation: 'Management', phone: CORRESPONDENT_NUMBER, sticker: TEAM, tint: '#E0E7FF' },
    { id: '3', name: 'School Office', relation: 'Administration', phone: SCHOOL_OFFICE, sticker: KINDERGARTEN, tint: '#FEF3C7' },
  ];

  const handleCall = (phone: string, name: string) => {
    if (!phone) {
      Alert.alert('Info', `No phone number updated for ${name}.`);
      return;
    }
    Alert.alert('Make Call', `Do you want to call ${name}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Call', onPress: () => { Linking.openURL(`tel:${phone}`); } },
    ]);
  };

  return (
    <SafeAreaView edges={['top']} className="flex-1" style={{ backgroundColor: theme === 'dark' ? colors.backgroundHex : '#FAFAF8' }}>
      <AuroraBackground />
      <ScreenHeader
        eyebrow="Emergency"
        title="Contacts"
        subtitle="Quick dial"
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
            <StickerIcon source={DOCTOR} box={48} size={30} tint="#FEE2E2" />
          </View>
        }
      />

      <ScrollView className="flex-1 px-6" showsVerticalScrollIndicator={false}>
        <SectionHeader title="Quick Dial" />

        {emergencyContacts.map((contact) => (
          <TouchableOpacity key={contact.id} onPress={() => handleCall(contact.phone, contact.name)} activeOpacity={0.85}>
            <Card className="mb-3">
              <View className="flex-row items-center">
                <StickerIcon source={contact.sticker} box={48} size={28} tint={contact.tint} />
                <View className="flex-1 ml-3 mr-2">
                  <Text className="font-black tracking-tight" style={{ color: palette.ink, fontSize: fontSize.body }} numberOfLines={1}>{contact.name}</Text>
                  <Text className="mt-0.5" style={{ color: colors.textSecondary, fontSize: fontSize.tiny }} numberOfLines={1}>{contact.relation}</Text>
                  <View className="flex-row items-center mt-1">
                    <MaterialCommunityIcons name="phone" size={12} color={colors.textTertiary} />
                    <Text className="ml-1.5 font-bold" style={{ color: colors.textTertiary, fontSize: fontSize.small }} numberOfLines={1}>{contact.phone || 'Not updated'}</Text>
                  </View>
                </View>
                <View className="w-11 h-11 rounded-[15px] items-center justify-center" style={{ backgroundColor: '#DCFCE7' }}>
                  <MaterialCommunityIcons name="phone" size={18} color="#16A34A" />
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

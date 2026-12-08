import React from 'react';
import { View, Modal, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Text } from './ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';

interface ChoiceOption {
  label: string;
  onPress: () => void;
  icon?: string;
  type?: 'primary' | 'secondary' | 'destructive' | 'warning';
}

interface ChoiceModalProps {
  visible: boolean;
  title: string;
  message?: string;
  options: ChoiceOption[];
  onClose: () => void;
  iconName?: string;
  accentColor?: string;
}

export default function ChoiceModal({
  visible,
  title,
  message,
  options,
  onClose,
  iconName = 'help-circle-outline',
  accentColor = '#1E3A8A',
}: ChoiceModalProps) {
  const { theme, colors } = useTheme();
  const isDark = theme === 'dark';

  const getOptionColors = (type?: string) => {
    switch (type) {
      case 'destructive':
        return {
          rowBg: isDark ? 'rgba(239,68,68,0.12)' : '#FEF2F2',
          iconBg: isDark ? 'rgba(239,68,68,0.22)' : '#FEE2E2',
          iconColor: '#EF4444',
          textColor: isDark ? '#FCA5A5' : '#B91C1C',
        };
      case 'warning':
        return {
          rowBg: isDark ? 'rgba(245,158,11,0.12)' : '#FFFBEB',
          iconBg: isDark ? 'rgba(245,158,11,0.22)' : '#FEF3C7',
          iconColor: '#D97706',
          textColor: isDark ? '#FCD34D' : '#92400E',
        };
      case 'secondary':
        return {
          rowBg: isDark ? 'rgba(255,255,255,0.05)' : '#F8FAFC',
          iconBg: isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9',
          iconColor: isDark ? '#94A3B8' : '#64748B',
          textColor: colors.text,
        };
      default:
        return {
          rowBg: isDark ? 'rgba(255,255,255,0.05)' : '#F8FAFC',
          iconBg: isDark ? 'rgba(30,58,138,0.35)' : '#EEF2FF',
          iconColor: isDark ? '#93C5FD' : accentColor,
          textColor: isDark ? '#FFFFFF' : '#1E3A8A',
        };
    }
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        activeOpacity={1}
        onPress={onClose}
        style={styles.overlay}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => {}}
          className={`${isDark ? 'bg-[#1E293B]' : 'bg-white'} rounded-[28px] w-[88%] overflow-hidden`}
          style={{
            maxHeight: '82%',
            elevation: 20,
            shadowColor: '#0F172A',
            shadowOpacity: 0.18,
            shadowRadius: 24,
            shadowOffset: { width: 0, height: 10 },
          }}
        >
          {/* Header */}
          <View className="px-6 pt-6 pb-4 flex-row items-center justify-between">
            <View className="flex-row items-center flex-1 mr-3">
              <View
                className="w-11 h-11 rounded-[15px] items-center justify-center mr-3"
                style={{ backgroundColor: isDark ? 'rgba(30,58,138,0.35)' : '#EEF2FF' }}
              >
                <MaterialCommunityIcons
                  name={iconName as any}
                  size={22}
                  color={isDark ? '#93C5FD' : accentColor}
                />
              </View>
              <View className="flex-1">
                <Text
                  className="text-[17px] font-black tracking-tight"
                  style={{ color: isDark ? '#FFFFFF' : '#1E3A8A' }}
                  numberOfLines={1}
                >
                  {title}
                </Text>
                {message && (
                  <Text
                    className={`text-[11px] font-bold mt-0.5 leading-4 ${colors.textSecondary}`}
                    numberOfLines={2}
                  >
                    {message}
                  </Text>
                )}
              </View>
            </View>

            <TouchableOpacity
              onPress={onClose}
              activeOpacity={0.8}
              className={`w-9 h-9 rounded-[12px] items-center justify-center ${isDark ? 'bg-white/10' : 'bg-gray-100'}`}
            >
              <MaterialCommunityIcons name="close" size={18} color={isDark ? '#FFFFFF' : '#475569'} />
            </TouchableOpacity>
          </View>

          {/* Option List */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20, gap: 10 }}
          >
            {options.map((option, index) => {
              const optColors = getOptionColors(option.type);
              return (
                <TouchableOpacity
                  key={index}
                  activeOpacity={0.8}
                  onPress={() => {
                    option.onPress();
                    onClose();
                  }}
                  className="flex-row items-center p-3.5 rounded-[18px]"
                  style={{ backgroundColor: optColors.rowBg }}
                >
                  {option.icon && (
                    <View
                      className="w-10 h-10 rounded-[13px] items-center justify-center mr-3"
                      style={{ backgroundColor: optColors.iconBg }}
                    >
                      <MaterialCommunityIcons
                        name={option.icon as any}
                        size={20}
                        color={optColors.iconColor}
                      />
                    </View>
                  )}
                  <Text
                    style={{ color: optColors.textColor }}
                    className="flex-1 font-black text-[14px] tracking-tight"
                    numberOfLines={1}
                  >
                    {option.label}
                  </Text>
                  <MaterialCommunityIcons
                    name="chevron-right"
                    size={18}
                    color={isDark ? '#64748B' : '#CBD5E1'}
                  />
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onClose}
              className={`mt-1 py-3.5 rounded-[16px] items-center ${isDark ? 'bg-white/10' : 'bg-gray-100'}`}
            >
              <Text className={`font-black text-[11px] uppercase tracking-widest ${colors.textTertiary}`}>
                Cancel
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

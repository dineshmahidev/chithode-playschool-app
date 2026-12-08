import React from 'react';
import { View, TouchableOpacity, TextInput, ScrollView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from './AppText';
import { useTheme } from '../../contexts/ThemeContext';

const NAVY = '#1E3A8A';

export interface SortOption<T extends string = string> {
  key: T;
  label: string;
}

interface SearchInputBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
}

/** Search bar matching the Play School Aurora UI card style. */
export const SearchInputBar: React.FC<SearchInputBarProps> = ({
  value,
  onChangeText,
  placeholder = 'Search by name or ID...',
}) => {
  const { colors, theme: appTheme } = useTheme();
  const isDark = appTheme === 'dark';

  return (
    <View
      className={`${
        isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'
      } px-4 py-3 rounded-[18px] border flex-row items-center`}
      style={{ elevation: 2 }}
    >
      <MaterialCommunityIcons name="magnify" size={20} color="#9CA3AF" />
      <TextInput
        className={`ml-3 flex-1 font-bold ${colors.text} text-[13px] p-0`}
        placeholder={placeholder}
        placeholderTextColor={isDark ? '#64748B' : '#9CA3AF'}
        value={value}
        onChangeText={onChangeText}
        autoCapitalize="none"
        autoCorrect={false}
      />
      {value.length > 0 && (
        <TouchableOpacity onPress={() => onChangeText('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <MaterialCommunityIcons name="close-circle" size={18} color="#9CA3AF" />
        </TouchableOpacity>
      )}
    </View>
  );
};

interface SortPillsBarProps<T extends string> {
  options: SortOption<T>[];
  selected: T;
  onSelect: (key: T) => void;
}

/** Horizontal sort option pills. */
export function SortPillsBar<T extends string>({
  options,
  selected,
  onSelect,
}: SortPillsBarProps<T>) {
  const { theme: appTheme } = useTheme();
  const isDark = appTheme === 'dark';

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ alignItems: 'center', paddingVertical: 2 }}
    >
      <View className="flex-row items-center mr-2">
        <MaterialCommunityIcons name="sort" size={15} color="#64748B" />
        <Text className="text-[10px] font-black uppercase tracking-widest ml-1" style={{ color: '#64748B' }}>
          Sort:
        </Text>
      </View>
      {options.map((opt) => {
        const active = selected === opt.key;
        return (
          <TouchableOpacity
            key={opt.key}
            activeOpacity={0.8}
            onPress={() => onSelect(opt.key)}
            className="px-3.5 py-1.5 rounded-full mr-2 border"
            style={
              active
                ? { backgroundColor: NAVY, borderColor: NAVY }
                : {
                    backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                    borderColor: isDark ? '#334155' : '#E5E7EB',
                  }
            }
          >
            <Text
              className="text-[10px] font-black uppercase tracking-wider"
              style={{ color: active ? '#FFFFFF' : isDark ? '#CBD5E1' : '#475569' }}
            >
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

interface PaginationBarProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  showAll: boolean;
  onPageChange: (page: number) => void;
  onToggleShowAll: () => void;
}

/** Client-side UI pagination controls with Prev / Next and Show All toggle. */
export const PaginationBar: React.FC<PaginationBarProps> = ({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  showAll,
  onPageChange,
  onToggleShowAll,
}) => {
  const { theme: appTheme } = useTheme();
  const isDark = appTheme === 'dark';

  if (totalItems <= pageSize) return null;

  const startIdx = showAll ? 1 : (currentPage - 1) * pageSize + 1;
  const endIdx = showAll ? totalItems : Math.min(currentPage * pageSize, totalItems);

  return (
    <View
      className={`mt-2 mb-4 px-4 py-3 rounded-[18px] border flex-row items-center justify-between ${
        isDark ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-[#E5E7EB]'
      }`}
      style={{ elevation: 2 }}
    >
      <Text className="text-[10px] font-black uppercase tracking-wider" style={{ color: '#64748B' }}>
        {startIdx}–{endIdx} of {totalItems}
      </Text>

      <View className="flex-row items-center">
        {!showAll && (
          <>
            <TouchableOpacity
              disabled={currentPage <= 1}
              onPress={() => onPageChange(currentPage - 1)}
              activeOpacity={0.8}
              className="w-8 h-8 rounded-[10px] items-center justify-center border mr-1.5"
              style={{
                backgroundColor: currentPage <= 1 ? (isDark ? '#0F172A' : '#F8FAFC') : '#EEF2FF',
                borderColor: isDark ? '#334155' : '#E0E7FF',
                opacity: currentPage <= 1 ? 0.45 : 1,
              }}
            >
              <MaterialCommunityIcons name="chevron-left" size={18} color={NAVY} />
            </TouchableOpacity>

            <View className="px-2.5 py-1 rounded-[10px] mr-1.5" style={{ backgroundColor: '#FEF3C7' }}>
              <Text className="text-[10px] font-black" style={{ color: '#92400E' }}>
                {currentPage} / {totalPages}
              </Text>
            </View>

            <TouchableOpacity
              disabled={currentPage >= totalPages}
              onPress={() => onPageChange(currentPage + 1)}
              activeOpacity={0.8}
              className="w-8 h-8 rounded-[10px] items-center justify-center border mr-2"
              style={{
                backgroundColor: currentPage >= totalPages ? (isDark ? '#0F172A' : '#F8FAFC') : '#EEF2FF',
                borderColor: isDark ? '#334155' : '#E0E7FF',
                opacity: currentPage >= totalPages ? 0.45 : 1,
              }}
            >
              <MaterialCommunityIcons name="chevron-right" size={18} color={NAVY} />
            </TouchableOpacity>
          </>
        )}

        <TouchableOpacity
          onPress={onToggleShowAll}
          activeOpacity={0.8}
          className="px-3 py-1.5 rounded-[10px]"
          style={{ backgroundColor: showAll ? NAVY : '#EEF2FF' }}
        >
          <Text
            className="text-[9px] font-black uppercase tracking-widest"
            style={{ color: showAll ? '#FFFFFF' : NAVY }}
          >
            {showAll ? 'Paged' : 'All'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export type CommonSortKey = 'name_asc' | 'name_desc' | 'id_asc';

/** Slice items for client-side pagination and compute total pages. */
export function paginateItems<T>(
  items: T[],
  page: number,
  pageSize: number,
  showAll: boolean
): { pagedItems: T[]; totalPages: number; safePage: number } {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  if (showAll) {
    return { pagedItems: items, totalPages, safePage: 1 };
  }
  const start = (safePage - 1) * pageSize;
  return {
    pagedItems: items.slice(start, start + pageSize),
    totalPages,
    safePage,
  };
}

/** Sort user records by name or ID cleanly. */
export function sortUserRecords<T extends { id: any; name?: string; studentId?: any; student_id?: any; teacherId?: any }>(
  items: T[],
  sortBy: CommonSortKey
): T[] {
  const copy = [...items];
  copy.sort((a, b) => {
    if (sortBy === 'name_asc') {
      return (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' });
    }
    if (sortBy === 'name_desc') {
      return (b.name || '').localeCompare(a.name || '', undefined, { sensitivity: 'base' });
    }
    const idA = String(a.studentId || a.student_id || a.teacherId || a.id || '');
    const idB = String(b.studentId || b.student_id || b.teacherId || b.id || '');
    return idA.localeCompare(idB, undefined, { numeric: true, sensitivity: 'base' });
  });
  return copy;
}


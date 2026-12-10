import React, { memo, useEffect, useMemo, useState } from 'react';
import { View, TouchableOpacity, Modal, Image } from 'react-native';
import { Text } from './ui/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { buildFeeReceiptHtml, getChkLogoBase64 } from '../utils/feeReceiptHtml';

interface ReceiptPreviewModalProps {
  visible: boolean;
  onClose: () => void;
  payment: any;
  student?: any;
  theme?: string;
  onDownload?: (payment: any, mode: 'view' | 'download') => void;
}

const SCHOOL_NAME = 'Chithode Happykids';

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

const ReceiptPreviewModal = memo(
  ({ visible, onClose, payment, student, theme = 'light', onDownload }: ReceiptPreviewModalProps) => {
    const insets = useSafeAreaInsets();
    const [logoBase64, setLogoBase64] = useState<string | null>(null);

    useEffect(() => {
      if (visible && !logoBase64) {
        getChkLogoBase64().then((b64) => {
          if (b64) setLogoBase64(b64);
        });
      }
    }, [visible, logoBase64]);

    const previewHtml = useMemo(() => {
      if (!payment) return '';
      return buildFeeReceiptHtml(
        {
          ...payment,
          student_id: student?.studentId || payment.student_id,
          payer_name:
            payment.payer_name ||
            payment.parent_name ||
            payment.father_name ||
            student?.parentName ||
            student?.fatherName ||
            '',
          phone:
            payment.phone ||
            student?.phone ||
            student?.fatherPhone ||
            student?.motherPhone ||
            '',
          grade: student?.category || payment.grade || 'Playschool / Pre-KG',
        },
        { forPreview: true, logoBase64 }
      );
    }, [payment, student, logoBase64]);

    // Keep the early return AFTER all hooks so the hook order never changes.
    if (!payment) return null;

    const isPaid = String(payment.status || 'paid').toLowerCase() === 'paid';
    const dueDate = payment.due_date ? new Date(payment.due_date) : null;
    const isOverdue =
      !isPaid && !!dueDate && !isNaN(dueDate.getTime()) && dueDate < startOfToday();

    const statusLabel = isPaid ? 'Paid' : isOverdue ? 'Overdue' : 'Due';
    const amountValue = Number(
      payment.paid_amount && Number(payment.paid_amount) > 0 ? payment.paid_amount : (payment.amount ?? 0)
    );

    const invoiceNo = `HK-${new Date(payment.paid_at || payment.date || Date.now()).getFullYear()}${String(
      payment.id ?? '0'
    )
      .replace(/[^0-9]/g, '')
      .slice(-4)
      .padStart(4, '0')}`;
    const studentIdValue = student?.studentId || payment.student_id || 'N/A';

    const handleAction = (mode: 'view' | 'download') => {
      onDownload?.(payment, mode);
    };

    return (
      <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.72)',
            paddingTop: Math.max(insets.top, 14) + 8,
            paddingBottom: Math.max(insets.bottom, 14) + 8,
            paddingHorizontal: 12,
          }}
        >
          <View
            className={`${theme === 'dark' ? 'bg-[#1E293B]' : 'bg-white'} rounded-[24px] border-2 border-[#1D7ED8] overflow-hidden`}
            style={{ flex: 1, minHeight: 0, width: '100%', maxWidth: 480, alignSelf: 'center' }}
          >
            {/* Branded top bar: logo + school name + receipt meta */}
            <View className="bg-[#1D7ED8] px-4 pt-3.5 pb-3" style={{ flexShrink: 0 }}>
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center flex-1 mr-2">
                  <View className="bg-white w-11 h-11 rounded-[13px] items-center justify-center mr-3 overflow-hidden p-1">
                    <Image
                      source={require('../assets/images/chk_logo_3.webp')}
                      style={{ width: 34, height: 34 }}
                      resizeMode="contain"
                    />
                  </View>
                  <View className="flex-1">
                    <Text className="text-white text-[15px] font-black tracking-tight" numberOfLines={1}>
                      {SCHOOL_NAME}
                    </Text>
                    <Text
                      className="text-[#FDE047] text-[8px] font-bold uppercase tracking-[1.5px]"
                      numberOfLines={1}
                    >
                      Fee Receipt · {statusLabel} · A4 Preview
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={onClose}
                  activeOpacity={0.8}
                  className="bg-white/20 w-8 h-8 rounded-full items-center justify-center"
                >
                  <MaterialCommunityIcons name="close" size={18} color="white" />
                </TouchableOpacity>
              </View>

              <View className="flex-row gap-2 mt-3">
                <View className="flex-1 bg-white/15 rounded-[10px] px-2.5 py-1.5">
                  <Text className="text-white/70 text-[7px] font-black uppercase tracking-wider">Receipt No</Text>
                  <Text className="text-white text-[10px] font-black mt-0.5" numberOfLines={1}>
                    {invoiceNo}
                  </Text>
                </View>
                <View className="flex-1 bg-white/15 rounded-[10px] px-2.5 py-1.5">
                  <Text className="text-white/70 text-[7px] font-black uppercase tracking-wider">Student ID</Text>
                  <Text className="text-white text-[10px] font-black mt-0.5" numberOfLines={1}>
                    {studentIdValue}
                  </Text>
                </View>
                <View className="flex-1 bg-white/15 rounded-[10px] px-2.5 py-1.5">
                  <Text className="text-white/70 text-[7px] font-black uppercase tracking-wider">
                    {statusLabel}
                  </Text>
                  <Text
                    className="text-[10px] font-black mt-0.5"
                    style={{ color: isPaid ? '#FDE047' : '#FCA5A5' }}
                    numberOfLines={1}
                  >
                    ₹{amountValue.toLocaleString('en-IN')}
                  </Text>
                </View>
              </View>
            </View>

            {/* Exact A4 HTML preview */}
            <View
              style={{
                flex: 1,
                flexBasis: 0,
                flexShrink: 1,
                minHeight: 0,
                backgroundColor: '#EAF7FE',
                overflow: 'hidden',
              }}
            >
              <WebView
                originWhitelist={['*']}
                source={{ html: previewHtml }}
                scalesPageToFit={true}
                showsVerticalScrollIndicator={true}
                style={{ flex: 1, backgroundColor: '#EAF7FE' }}
              />
            </View>

            {/* Always-visible bottom actions */}
            <View
              className={`px-3.5 py-3 flex-row gap-2 border-t ${
                theme === 'dark' ? 'bg-[#1E293B] border-gray-800' : 'bg-white border-gray-100'
              }`}
              style={{ flexShrink: 0 }}
            >
              <TouchableOpacity
                onPress={onClose}
                activeOpacity={0.8}
                className="px-3.5 py-3 rounded-[12px] items-center justify-center bg-gray-100 dark:bg-gray-800"
              >
                <Text className="text-[11px] font-black uppercase tracking-wider text-gray-600 dark:text-gray-300">
                  Close
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleAction('view')}
                activeOpacity={0.85}
                className="flex-1 py-3 rounded-[12px] items-center justify-center flex-row border border-[#1D7ED8]"
              >
                <MaterialCommunityIcons
                  name="printer-outline"
                  size={17}
                  color={theme === 'dark' ? '#FFF' : '#1D7ED8'}
                />
                <Text
                  className="text-[11px] font-black uppercase tracking-wider ml-1.5"
                  style={{ color: theme === 'dark' ? '#FFF' : '#1D7ED8' }}
                >
                  Print
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleAction('download')}
                activeOpacity={0.85}
                className="flex-1 bg-[#1D7ED8] py-3 rounded-[12px] items-center justify-center flex-row"
              >
                <MaterialCommunityIcons name="file-pdf-box" size={17} color="#FDE047" />
                <Text className="text-white text-[11px] font-black uppercase tracking-wider ml-1.5">PDF</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  }
);

export default ReceiptPreviewModal;

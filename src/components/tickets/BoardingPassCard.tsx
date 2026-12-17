import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { Check, Copy, Maximize2, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import Svg, { Rect } from 'react-native-svg';
import { Fonts, Palette, Radii, Shadows } from '@/constants/theme';
import type { CachedTicketEntry } from '@/types/order.types';
import {
  formatDateTime,
  formatIDR,
  formatShortDate,
  formatTimeRange,
} from '@/utils/format';

/** Deterministic thin 1D barcode pattern matching Web ConcertTicketPass.tsx */
function buildBarcodeBars(seed: string): number[] {
  const input = (seed || 'CG-TICKET').toUpperCase();
  const widths: number[] = [2, 1, 1, 2];
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let i = 0; i < 28; i++) {
    hash = Math.imul(hash ^ (i + 17), 16777619);
    const bit = Math.abs(hash) % 4;
    widths.push(bit === 0 ? 3 : bit === 1 ? 2 : 1);
  }
  widths.push(2, 1, 2);
  return widths;
}

function TicketBarcode({ code }: { code: string }) {
  const { rects, totalWidth } = useMemo(() => {
    const bars = buildBarcodeBars(code);
    let x = 0;
    const out: Array<{ x: number; w: number }> = [];
    bars.forEach((w, idx) => {
      if (idx % 2 === 0) out.push({ x, w });
      x += w;
    });
    return { rects: out, totalWidth: x };
  }, [code]);

  return (
    <Svg width={132} height={22} viewBox={`0 0 ${totalWidth} 22`}>
      {rects.map((bar, idx) => (
        <Rect
          key={idx}
          x={bar.x}
          y={0}
          width={bar.w}
          height={22}
          fill={Palette.black}
        />
      ))}
    </Svg>
  );
}

interface BoardingPassCardProps {
  entry: CachedTicketEntry;
  holderName: string;
  compact?: boolean;
  onPress?: () => void;
}

export function BoardingPassCard({
  entry,
  holderName,
  compact = false,
  onPress,
}: BoardingPassCardProps) {
  const [copied, setCopied] = useState(false);
  const [fullscreenQr, setFullscreenQr] = useState(false);

  const { ticket } = entry;
  const qrValue = ticket.qrToken || ticket.ticketCode;

  const stamp =
    ticket.status === 'REVOKED'
      ? { label: 'VOID · DICABUT', bg: Palette.dangerBg, text: Palette.danger }
      : ticket.status === 'USED'
        ? { label: 'CHECKED IN', bg: Palette.bgSecondary, text: Palette.mocha }
        : { label: 'ADMIT ONE · VALID', bg: Palette.sageBg, text: Palette.sage };

  const handleCopy = async () => {
    await Clipboard.setStringAsync(ticket.ticketCode);
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {},
      );
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const content = (
    <View style={styles.ticketShell}>
      {/* Solid Espresso Printed Masthead */}
      <View style={styles.masthead}>
        <Text style={styles.mastheadBrand} numberOfLines={1}>
          CONCERT-GO · OFFICIAL E-TICKET
        </Text>
        <View style={[styles.stampPill, { backgroundColor: stamp.bg }]}>
          <Text style={[styles.stampText, { color: stamp.text }]}>
            {stamp.label}
          </Text>
        </View>
      </View>

      {/* Main Ticket Body */}
      <View style={styles.body}>
        <Text style={styles.eventTitle} numberOfLines={2}>
          {entry.eventName}
        </Text>

        <View style={styles.metaGrid}>
          <View style={styles.metaCell}>
            <Text style={styles.metaLabel}>TANGGAL</Text>
            <Text style={styles.metaValue}>
              {formatShortDate(entry.eventDate)}
            </Text>
          </View>
          <View style={styles.metaCell}>
            <Text style={styles.metaLabel}>WAKTU</Text>
            <Text style={styles.metaValue}>
              {formatTimeRange(entry.eventDate, entry.eventEndDate)}
            </Text>
          </View>
          <View style={[styles.metaCell, styles.metaFull]}>
            <Text style={styles.metaLabel}>VENUE</Text>
            <Text style={styles.metaValue} numberOfLines={1}>
              {entry.eventVenue}
              {entry.eventCity ? `, ${entry.eventCity}` : ''}
            </Text>
          </View>
          <View style={styles.metaCell}>
            <Text style={styles.metaLabel}>KELAS / SECTION</Text>
            <Text style={styles.metaValue}>{entry.ticketTypeName}</Text>
          </View>
          <View style={styles.metaCell}>
            <Text style={styles.metaLabel}>KURSI / SEAT</Text>
            <Text style={styles.metaValue}>
              {entry.seatLabel || 'AREA / GA'}
            </Text>
          </View>
          <View style={styles.metaCell}>
            <Text style={styles.metaLabel}>PEMEGANG</Text>
            <Text style={styles.metaValue} numberOfLines={1}>
              {holderName || entry.buyerEmail}
            </Text>
          </View>
          <View style={styles.metaCell}>
            <Text style={styles.metaLabel}>HARGA</Text>
            <Text style={styles.metaValue}>
              {entry.unitPrice ? formatIDR(entry.unitPrice) : 'Lunas'}
            </Text>
          </View>
        </View>

        {ticket.checkedInAt ? (
          <View style={styles.checkedInNotice}>
            <Text style={styles.checkedInText}>
              Sudah dipindai pada {formatDateTime(ticket.checkedInAt)}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Perforated Tear Line with Circular Side Notches */}
      <View style={styles.perforationRow}>
        <View style={styles.notchLeft} />
        <View style={styles.dashedLine} />
        <View style={styles.notchRight} />
      </View>

      {/* QR Code Stub Section */}
      <View style={styles.stub}>
        <Pressable
          onPress={() => (compact && onPress ? onPress() : setFullscreenQr(true))}
          style={styles.qrFrame}
          accessibilityLabel="Perbesar QR Code tiket"
        >
          <QRCode
            value={qrValue}
            size={compact ? 112 : 168}
            color={Palette.black}
            backgroundColor={Palette.white}
          />
        </Pressable>

        <View style={styles.barcodeWrap}>
          <TicketBarcode code={ticket.ticketCode} />
        </View>

        <View style={styles.codeRow}>
          <Text style={styles.ticketCode}>{ticket.ticketCode}</Text>
          <Pressable
            onPress={handleCopy}
            style={styles.copyBtn}
            accessibilityLabel="Salin kode tiket"
          >
            {copied ? (
              <Check size={14} color={Palette.sage} />
            ) : (
              <Copy size={14} color={Palette.espresso} />
            )}
            <Text style={styles.copyText}>{copied ? 'Tersalin' : 'Salin'}</Text>
          </Pressable>
        </View>

        {!compact ? (
          <Pressable
            onPress={() => setFullscreenQr(true)}
            style={styles.fullscreenPill}
          >
            <Maximize2 size={14} color={Palette.espresso} />
            <Text style={styles.fullscreenText}>
              Perbesar QR untuk Scan Gerbang
            </Text>
          </Pressable>
        ) : null}
      </View>

      {/* Fullscreen High-Contrast QR Modal */}
      <Modal
        visible={fullscreenQr}
        animationType="fade"
        transparent
        onRequestClose={() => setFullscreenQr(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle} numberOfLines={1}>
                {entry.eventName}
              </Text>
              <Pressable
                onPress={() => setFullscreenQr(false)}
                style={styles.modalClose}
              >
                <X size={20} color={Palette.espresso} />
              </Pressable>
            </View>
            <Text style={styles.modalSub}>
              Tunjukkan QR Code ini kepada petugas di gerbang venue
            </Text>
            <View style={styles.modalQrWrap}>
              <QRCode
                value={qrValue}
                size={240}
                color={Palette.black}
                backgroundColor={Palette.white}
              />
            </View>
            <Text style={styles.modalCode}>{ticket.ticketCode}</Text>
            <Text style={styles.modalTier}>{entry.ticketTypeName}</Text>
          </View>
        </View>
      </Modal>
    </View>
  );

  if (onPress && compact) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.95 }}>
        {content}
      </Pressable>
    );
  }
  return content;
}

const styles = StyleSheet.create({
  ticketShell: {
    backgroundColor: Palette.bgCard,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    overflow: 'hidden',
    ...Shadows.md,
  },
  masthead: {
    backgroundColor: Palette.espresso,
    paddingHorizontal: 16,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  mastheadBrand: {
    flex: 1,
    fontFamily: Fonts?.mono,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
    color: Palette.bgPrimary,
  },
  stampPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  stampText: {
    fontFamily: Fonts?.mono,
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  body: {
    padding: 16,
    gap: 12,
  },
  eventTitle: {
    fontFamily: Fonts?.serif,
    fontSize: 19,
    fontWeight: '800',
    color: Palette.espresso,
    lineHeight: 24,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metaCell: {
    width: '47%',
    gap: 2,
  },
  metaFull: {
    width: '100%',
  },
  metaLabel: {
    fontFamily: Fonts?.mono,
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: Palette.latte,
  },
  metaValue: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.espresso,
  },
  checkedInNotice: {
    backgroundColor: Palette.bgSecondary,
    borderRadius: Radii.sm,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  checkedInText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.mocha,
  },
  perforationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 24,
    position: 'relative',
  },
  notchLeft: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Palette.bgPrimary,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    marginLeft: -10,
  },
  notchRight: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Palette.bgPrimary,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    marginRight: -10,
  },
  dashedLine: {
    flex: 1,
    borderTopWidth: 1.5,
    borderStyle: 'dashed',
    borderTopColor: Palette.borderStrong,
    marginHorizontal: 6,
  },
  stub: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 18,
    gap: 12,
    backgroundColor: Palette.bgCard,
  },
  qrFrame: {
    padding: 14,
    backgroundColor: Palette.white,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.bgMuted,
  },
  barcodeWrap: {
    alignItems: 'center',
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  ticketCode: {
    fontFamily: Fonts?.mono,
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: Palette.espresso,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    backgroundColor: Palette.bgSecondary,
    borderWidth: 1,
    borderColor: Palette.borderSubtle,
  },
  copyText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Palette.espresso,
  },
  fullscreenPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.pill,
    backgroundColor: Palette.bgSecondary,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
  },
  fullscreenText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Palette.espresso,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: Palette.overlayDark,
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: Palette.bgCard,
    borderRadius: Radii.xl,
    padding: 22,
    alignItems: 'center',
    gap: 12,
  },
  modalHead: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  modalTitle: {
    flex: 1,
    fontFamily: Fonts?.serif,
    fontSize: 17,
    fontWeight: '800',
    color: Palette.espresso,
  },
  modalClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Palette.bgSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSub: {
    fontSize: 13,
    color: Palette.mocha,
    textAlign: 'center',
  },
  modalQrWrap: {
    padding: 18,
    backgroundColor: Palette.white,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.bgMuted,
  },
  modalCode: {
    fontFamily: Fonts?.mono,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1,
    color: Palette.espresso,
  },
  modalTier: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.caramel,
  },
});
